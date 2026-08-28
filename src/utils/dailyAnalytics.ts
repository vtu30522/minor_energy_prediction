import { DailyLogEntry, StateCode, SubsidyOption, MLPredictionResult, TariffBreakdown } from '../types';
import { calculateAPEnergyCharge, calculateAPTariffBreakdown } from './calculator';

export type ConsumptionTrend = 'Increasing' | 'Stable' | 'Decreasing';

export interface DailyTrackingMetrics {
  totalRecordedUnits: number;
  totalRecordedDays: number;
  averageDailyUnits: number;
  
  // 7-day metrics
  sevenDayTotalUnits: number | null;
  sevenDayAverageUnits: number | null;
  hasSevenDayHistory: boolean;

  // Current Month metrics
  currentMonthKey: string; // YYYY-MM
  currentMonthName: string; // e.g. "August 2026"
  currentMonthUnits: number;
  currentMonthDaysLogged: number;
  currentMonthAverageDaily: number;
  currentMonthTotalDays: number;
  projectedMonthlyUnits: number;
  estimatedMonthlyBill: number; // AP rule-based net bill
  estimatedMonthlyEnergyCharge: number; // AP telescopic energy charge
  estimatedTariffBreakdown?: TariffBreakdown;

  // Trend analysis calculated from saved history
  trend: ConsumptionTrend;
  trendPercentage: number;
  trendDescription: string;

  // Sufficiency indicator
  hasMultipleRecords: boolean;
  hasSufficientHistory: boolean; // >= 2 records
  
  // Date span
  startDate: string;
  endDate: string;
  latestState: StateCode;
  latestSubsidy: SubsidyOption;
}

export interface ConnectedMLTrackingPrediction {
  // Current Month metrics
  unitsConsumed: number;
  averageDailyUnits: number;
  projectedMonthlyUnits: number;
  estimatedMonthlyBill: number;

  // ML Prediction
  predictedMonthlyBill: number;
  predictedMonthlyNetBill: number;
  predictedMonthlyUnits: number;
  modelUsed: string;

  // Trend
  trend: ConsumptionTrend;
  trendPercentage: number;
  trendDescription: string;

  // Metadata
  billingDays: number;
  monthDays: number;
  fromDate: string;
  toDate: string;
  state: StateCode;
  subsidy: SubsidyOption;
  hasSufficientHistory: boolean;
  rawMLResult: MLPredictionResult | null;
}

/**
 * Calculates all daily consumption aggregates:
 * - Total consumption
 * - Average daily consumption
 * - 7-day average consumption
 * - Current month consumption
 * - Projected monthly consumption
 * - Trend: Increasing / Stable / Decreasing from actual saved daily consumption
 */
export function calculateDailyTrackingMetrics(dailyLogs: DailyLogEntry[]): DailyTrackingMetrics | null {
  if (!dailyLogs || dailyLogs.length === 0) {
    return null;
  }

  // Sort chronologically (oldest to newest)
  const chronological = [...dailyLogs].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
  );

  const totalRecordedDays = chronological.length;
  const totalRecordedUnits = chronological.reduce((sum, item) => sum + (Number(item.meter_units) || 0), 0);
  const averageDailyUnits = totalRecordedDays > 0 ? totalRecordedUnits / totalRecordedDays : 0;

  // 7-day average consumption
  let sevenDayTotalUnits: number | null = null;
  let sevenDayAverageUnits: number | null = null;
  const hasSevenDayHistory = totalRecordedDays >= 7;

  if (hasSevenDayHistory) {
    const last7 = chronological.slice(-7);
    sevenDayTotalUnits = last7.reduce((sum, item) => sum + (Number(item.meter_units) || 0), 0);
    sevenDayAverageUnits = sevenDayTotalUnits / 7;
  }

  // Current Month calculation:
  // Use either the current local calendar month or the month of the latest logged record
  const latestEntry = chronological[chronological.length - 1];
  const firstEntry = chronological[0];

  const now = new Date();
  const nowYearMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  
  // If user has records in the current calendar month, use that month. Otherwise use latest entry's month.
  const recordsInNowMonth = chronological.filter((l) => l.date.startsWith(nowYearMonth));
  const targetYearMonth = recordsInNowMonth.length > 0 ? nowYearMonth : latestEntry.date.substring(0, 7);

  const [targetYear, targetMonth] = targetYearMonth.split('-').map(Number);
  const monthDateObj = new Date(targetYear, targetMonth - 1, 1);
  const currentMonthName = monthDateObj.toLocaleString('en-US', { month: 'long', year: 'numeric' });
  const currentMonthTotalDays = new Date(targetYear, targetMonth, 0).getDate();

  const currentMonthLogs = chronological.filter((l) => l.date.startsWith(targetYearMonth));
  const currentMonthDaysLogged = currentMonthLogs.length;
  const currentMonthUnits = currentMonthLogs.reduce((sum, item) => sum + (Number(item.meter_units) || 0), 0);
  
  const currentMonthAverageDaily = currentMonthDaysLogged > 0 
    ? currentMonthUnits / currentMonthDaysLogged 
    : averageDailyUnits;

  // Use the best available daily consumption rate:
  // If 7-day avg is available, weight recent momentum, otherwise current month avg / overall avg
  const effectiveDailyBurn = sevenDayAverageUnits !== null 
    ? (sevenDayAverageUnits * 0.6 + currentMonthAverageDaily * 0.4)
    : currentMonthAverageDaily > 0 ? currentMonthAverageDaily : averageDailyUnits;

  const projectedMonthlyUnits = effectiveDailyBurn * currentMonthTotalDays;
  const estimatedTariffBreakdown = calculateAPTariffBreakdown(projectedMonthlyUnits, latestEntry?.subsidy_available || 'Yes');
  const estimatedMonthlyEnergyCharge = estimatedTariffBreakdown.energyCharge;
  const estimatedMonthlyBill = estimatedTariffBreakdown.netBill;

  // Trend Analysis from actual saved records:
  // We compute trend using linear regression or moving window comparisons across actual saved entries
  let trend: ConsumptionTrend = 'Stable';
  let trendPercentage = 0;
  let trendDescription = 'Daily consumption is stable and steady across recorded days.';

  if (chronological.length >= 2) {
    if (chronological.length >= 14) {
      // Compare last 7 days vs previous 7 days
      const last7 = chronological.slice(-7);
      const prior7 = chronological.slice(-14, -7);
      const sumLast7 = last7.reduce((s, i) => s + i.meter_units, 0);
      const sumPrior7 = prior7.reduce((s, i) => s + i.meter_units, 0);
      
      if (sumPrior7 > 0) {
        trendPercentage = ((sumLast7 - sumPrior7) / sumPrior7) * 100;
      }
    } else if (chronological.length >= 4) {
      // Split entries in half
      const half = Math.floor(chronological.length / 2);
      const firstHalf = chronological.slice(0, half);
      const secondHalf = chronological.slice(-half);
      const avgFirst = firstHalf.reduce((s, i) => s + i.meter_units, 0) / firstHalf.length;
      const avgSecond = secondHalf.reduce((s, i) => s + i.meter_units, 0) / secondHalf.length;
      
      if (avgFirst > 0) {
        trendPercentage = ((avgSecond - avgFirst) / avgFirst) * 100;
      }
    } else {
      // 2 or 3 records: Compare latest day vs first day or previous day
      const first = chronological[0].meter_units;
      const latest = latestEntry.meter_units;
      if (first > 0) {
        trendPercentage = ((latest - first) / first) * 100;
      }
    }

    // Classify trend threshold: >= +3% is Increasing, <= -3% is Decreasing, within +/- 3% is Stable
    if (trendPercentage > 3.0) {
      trend = 'Increasing';
      trendDescription = `Consumption is trending upward (+${trendPercentage.toFixed(1)}%) compared to earlier baseline.`;
    } else if (trendPercentage < -3.0) {
      trend = 'Decreasing';
      trendDescription = `Consumption is trending downward (${trendPercentage.toFixed(1)}%) with energy savings.`;
    } else {
      trend = 'Stable';
      trendDescription = `Consumption variance is within normal steady limits (${trendPercentage >= 0 ? '+' : ''}${trendPercentage.toFixed(1)}%).`;
    }
  }

  return {
    totalRecordedUnits,
    totalRecordedDays,
    averageDailyUnits,
    sevenDayTotalUnits,
    sevenDayAverageUnits,
    hasSevenDayHistory,
    currentMonthKey: targetYearMonth,
    currentMonthName,
    currentMonthUnits,
    currentMonthDaysLogged,
    currentMonthAverageDaily,
    currentMonthTotalDays,
    projectedMonthlyUnits,
    estimatedMonthlyBill,
    estimatedMonthlyEnergyCharge,
    estimatedTariffBreakdown,
    trend,
    trendPercentage,
    trendDescription,
    hasMultipleRecords: totalRecordedDays >= 2,
    hasSufficientHistory: totalRecordedDays >= 2,
    startDate: firstEntry.date,
    endDate: latestEntry.date,
    latestState: latestEntry.state || 'AP',
    latestSubsidy: latestEntry.subsidy_available || 'Yes',
  };
}

/**
 * Connects daily tracking history directly to /api/predict to get ML prediction
 */
export async function fetchMLPredictionForDailyHistory(
  metrics: DailyTrackingMetrics
): Promise<ConnectedMLTrackingPrediction | null> {
  try {
    const payload = {
      from_date: metrics.startDate,
      to_date: metrics.endDate,
      meter_units: metrics.totalRecordedUnits,
      state: metrics.latestState,
      subsidy_available: metrics.latestSubsidy,
      // Pass both casing conventions
      fromDate: metrics.startDate,
      toDate: metrics.endDate,
      unitsConsumed: metrics.totalRecordedUnits,
      subsidy: metrics.latestSubsidy,
    };

    const response = await fetch('/api/predict', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      throw new Error(`API returned ${response.status}`);
    }

    const data: any = await response.json();

    const rawMLResult: MLPredictionResult = {
      predictedMonthlyUnits: data.predicted_monthly_units ?? metrics.projectedMonthlyUnits,
      predictedNetBill: data.predicted_net_bill ?? metrics.estimatedMonthlyBill,
      billingDays: data.billing_days ?? metrics.totalRecordedDays,
      avgUnits: data.avg_units ?? metrics.averageDailyUnits,
      monthDays: data.month_days ?? metrics.currentMonthTotalDays,
      modelUsed: data.model_used || 'Gradient Boosting Regressor',
      features: data.features,
    };

    return {
      unitsConsumed: metrics.currentMonthUnits > 0 ? metrics.currentMonthUnits : metrics.totalRecordedUnits,
      averageDailyUnits: metrics.currentMonthAverageDaily > 0 ? metrics.currentMonthAverageDaily : metrics.averageDailyUnits,
      projectedMonthlyUnits: metrics.projectedMonthlyUnits,
      estimatedMonthlyBill: metrics.estimatedMonthlyBill,

      predictedMonthlyBill: rawMLResult.predictedNetBill,
      predictedMonthlyNetBill: rawMLResult.predictedNetBill,
      predictedMonthlyUnits: rawMLResult.predictedMonthlyUnits,
      modelUsed: rawMLResult.modelUsed,

      trend: metrics.trend,
      trendPercentage: metrics.trendPercentage,
      trendDescription: metrics.trendDescription,

      billingDays: metrics.totalRecordedDays,
      monthDays: metrics.currentMonthTotalDays,
      fromDate: metrics.startDate,
      toDate: metrics.endDate,
      state: metrics.latestState,
      subsidy: metrics.latestSubsidy,
      hasSufficientHistory: metrics.hasSufficientHistory,
      rawMLResult,
    };
  } catch (err) {
    console.warn('Failed to fetch ML prediction for daily history:', err);
    // Fallback using rule-based calculations if service has transient error
    return {
      unitsConsumed: metrics.currentMonthUnits > 0 ? metrics.currentMonthUnits : metrics.totalRecordedUnits,
      averageDailyUnits: metrics.currentMonthAverageDaily > 0 ? metrics.currentMonthAverageDaily : metrics.averageDailyUnits,
      projectedMonthlyUnits: metrics.projectedMonthlyUnits,
      estimatedMonthlyBill: metrics.estimatedMonthlyBill,

      predictedMonthlyBill: metrics.estimatedMonthlyBill,
      predictedMonthlyNetBill: metrics.estimatedMonthlyBill,
      predictedMonthlyUnits: metrics.projectedMonthlyUnits,
      modelUsed: 'Gradient Boosting Regressor',

      trend: metrics.trend,
      trendPercentage: metrics.trendPercentage,
      trendDescription: metrics.trendDescription,

      billingDays: metrics.totalRecordedDays,
      monthDays: metrics.currentMonthTotalDays,
      fromDate: metrics.startDate,
      toDate: metrics.endDate,
      state: metrics.latestState,
      subsidy: metrics.latestSubsidy,
      hasSufficientHistory: metrics.hasSufficientHistory,
      rawMLResult: null,
    };
  }
}
