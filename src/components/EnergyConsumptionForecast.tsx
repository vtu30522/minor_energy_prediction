import React, { useState, useMemo } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Line,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
  Area
} from 'recharts';
import {
  Calendar,
  Zap,
  TrendingUp,
  AlertTriangle,
  BarChart2,
  Activity
} from 'lucide-react';
import { PredictionResult, MLPredictionResult } from '../types';

interface EnergyConsumptionForecastProps {
  result: PredictionResult | null;
  mlResult: MLPredictionResult | null;
  onNavigateToPredictor?: () => void;
  isEmbedded?: boolean;
}

export type ConsumptionTier = 'Low' | 'Normal' | 'High' | 'Very High';

export function getConsumptionTier(projectedUnits: number): {
  tier: ConsumptionTier;
  color: string;
  bgColor: string;
  borderColor: string;
  textColor: string;
  badgeBg: string;
  description: string;
  isUnusuallyHigh: boolean;
} {
  if (projectedUnits <= 100) {
    return {
      tier: 'Low',
      color: '#10b981',
      bgColor: 'bg-emerald-50 dark:bg-emerald-950/40',
      borderColor: 'border-emerald-200 dark:border-emerald-800',
      textColor: 'text-emerald-800 dark:text-emerald-300',
      badgeBg: 'bg-emerald-600 text-white',
      description: 'Highly energy-efficient domestic consumption. Qualifies for maximum government subsidy tier & lowest slab rates (₹1.90 - ₹3.00/unit).',
      isUnusuallyHigh: false,
    };
  }
  if (projectedUnits <= 200) {
    return {
      tier: 'Normal',
      color: '#0284c7',
      bgColor: 'bg-blue-50 dark:bg-blue-950/40',
      borderColor: 'border-blue-200 dark:border-blue-800',
      textColor: 'text-blue-800 dark:text-blue-300',
      badgeBg: 'bg-blue-600 text-white',
      description: 'Moderate domestic power consumption within typical household appliance load ranges (₹4.50 - ₹6.00/unit).',
      isUnusuallyHigh: false,
    };
  }
  if (projectedUnits <= 400) {
    return {
      tier: 'High',
      color: '#f59e0b',
      bgColor: 'bg-amber-50 dark:bg-amber-950/40',
      borderColor: 'border-amber-300 dark:border-amber-800',
      textColor: 'text-amber-900 dark:text-amber-200',
      badgeBg: 'bg-amber-600 text-white',
      description: 'High power consumption exceeding 200 kWh. Reaches upper domestic telescopic tariff slabs (₹8.75/unit).',
      isUnusuallyHigh: true,
    };
  }
  return {
    tier: 'Very High',
    color: '#ef4444',
    bgColor: 'bg-rose-50 dark:bg-rose-950/40',
    borderColor: 'border-rose-300 dark:border-rose-800',
    textColor: 'text-rose-900 dark:text-rose-200',
    badgeBg: 'bg-rose-600 text-white',
    description: 'Unusually heavy consumption exceeding 400 kWh/month. Billed at peak tariff rates (₹9.75/unit) with zero government subsidy.',
    isUnusuallyHigh: true,
  };
}

export function EnergyConsumptionForecast({
  result,
  mlResult,
  onNavigateToPredictor,
  isEmbedded = false,
}: EnergyConsumptionForecastProps) {
  const [chartMode, setChartMode] = useState<'cumulative' | 'daily'>('cumulative');

  const fromDateStr = result?.fromDate || '2026-08-01';
  const toDateStr = result?.toDate || '2026-08-03';
  const unitsConsumed = result?.unitsConsumed ?? 128;
  const billingDays = result?.billingDays ?? 3;
  const avgDailyUnits = result?.averageDailyUnits ?? (billingDays > 0 ? unitsConsumed / billingDays : 42.67);
  const daysInMonth = result?.daysInFromMonth ?? 31;
  const monthName = result?.fromMonthName || 'August 2026';
  const projectedMonthlyUnits = result?.projectedMonthlyUnits ?? (avgDailyUnits * daysInMonth);
  const projectedMonthlyBill = mlResult?.predictedNetBill ?? result?.projectedEnergyCharge ?? 11473.31;

  const tierInfo = useMemo(() => getConsumptionTier(projectedMonthlyUnits), [projectedMonthlyUnits]);

  const chartData = useMemo(() => {
    const [, fromM, fromD] = fromDateStr.split('-').map(Number);
    const [, , toD] = toDateStr.split('-').map(Number);

    const data: Array<{
      dayNumber: number;
      dayLabel: string;
      dateStr: string;
      actualDaily: number | null;
      projectedDaily: number | null;
      actualCumulative: number | null;
      projectedCumulative: number | null;
      isRecordedPeriod: boolean;
    }> = [];

    let runningActual = 0;
    let runningProjected = 0;

    for (let day = 1; day <= daysInMonth; day++) {
      const isRecorded = day >= fromD && day <= toD;
      const isPastOrRecorded = day <= toD;
      
      const dateFormatted = `${String(day).padStart(2, '0')}/${String(fromM || 8).padStart(2, '0')}`;

      if (isPastOrRecorded) {
        if (day >= fromD) {
          runningActual += avgDailyUnits;
        }
        runningProjected += avgDailyUnits;

        data.push({
          dayNumber: day,
          dayLabel: `Day ${day}`,
          dateStr: dateFormatted,
          actualDaily: day >= fromD ? Math.round(avgDailyUnits * 100) / 100 : 0,
          projectedDaily: null,
          actualCumulative: Math.round(runningActual * 100) / 100,
          projectedCumulative: Math.round(runningProjected * 100) / 100,
          isRecordedPeriod: isRecorded,
        });
      } else {
        runningProjected += avgDailyUnits;

        data.push({
          dayNumber: day,
          dayLabel: `Day ${day}`,
          dateStr: dateFormatted,
          actualDaily: null,
          projectedDaily: Math.round(avgDailyUnits * 100) / 100,
          actualCumulative: null,
          projectedCumulative: Math.round(runningProjected * 100) / 100,
          isRecordedPeriod: false,
        });
      }
    }

    return data;
  }, [fromDateStr, toDateStr, avgDailyUnits, daysInMonth]);

  const safeNumber = (val: any, fallback = 0): number => {
    if (val === null || val === undefined || typeof val !== 'number' || isNaN(val) || !isFinite(val)) {
      return fallback;
    }
    return val;
  };

  const formatCurrency = (amt: any) => {
    const valid = safeNumber(amt, 0);
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 2,
    }).format(valid);
  };

  const formatNumber = (num: any, decimals = 2) => {
    const valid = safeNumber(num, 0);
    return Number.isInteger(valid) ? valid.toString() : valid.toFixed(decimals);
  };

  return (
    <div id="energy-consumption-forecast-section" className="w-full flex flex-col gap-6">
      {/* Top Section Header */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl p-6 sm:p-7 border border-zinc-200/80 dark:border-zinc-800 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-zinc-100 dark:border-zinc-800">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 mb-2">
              <Activity className="w-3.5 h-3.5" />
              Dynamic Daily Extrapolation
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-zinc-900 dark:text-white tracking-tight">
              ENERGY CONSUMPTION FORECAST
            </h2>
            <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 mt-1">
              Visual trajectory and daily burn rate projection calculated from actual recorded meter periods.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className={`px-3.5 py-1.5 rounded-xl border flex items-center gap-2 ${tierInfo.bgColor} ${tierInfo.borderColor}`}>
              <span className="text-xs font-medium text-zinc-600 dark:text-zinc-400">Status:</span>
              <span className={`px-2 py-0.5 rounded-md text-xs font-bold ${tierInfo.badgeBg}`}>
                {tierInfo.tier}
              </span>
            </div>
            {!isEmbedded && onNavigateToPredictor && (
              <button
                onClick={onNavigateToPredictor}
                className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-zinc-900 dark:bg-emerald-600 hover:bg-zinc-800 dark:hover:bg-emerald-500 text-white text-xs font-semibold transition-all cursor-pointer shadow-xs"
              >
                <Zap className="w-3.5 h-3.5 text-emerald-400 dark:text-white" />
                Change Inputs
              </button>
            )}
          </div>
        </div>

        {/* High Consumption Alert Banner */}
        {tierInfo.isUnusuallyHigh && (
          <div className="mt-5 p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-amber-950 dark:text-amber-100 flex items-start gap-3 shadow-xs">
            <div className="w-8 h-8 rounded-xl bg-amber-200 dark:bg-amber-900 text-amber-800 dark:text-amber-200 flex items-center justify-center shrink-0 mt-0.5">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-amber-900 dark:text-amber-200">
                  Unusually High Consumption Alert
                </span>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-600 text-white">
                  {tierInfo.tier} Tier
                </span>
              </div>
              <p className="text-xs text-amber-900/90 dark:text-amber-300 mt-1 leading-relaxed">
                Projected monthly usage of <strong>{formatNumber(projectedMonthlyUnits)} units</strong> is running at an average pace of <strong>{formatNumber(avgDailyUnits)} units/day</strong>. This usage crosses into peak domestic telescopic tariff slabs (up to ₹9.75/unit), resulting in a projected bill of <strong>{formatCurrency(projectedMonthlyBill)}</strong>. Consider moderating heavy HVAC/appliance loads.
              </p>
            </div>
          </div>
        )}

        {/* Grid: CURRENT USAGE vs MONTHLY FORECAST */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mt-6">
          {/* CURRENT USAGE BOX */}
          <div className="p-5 rounded-2xl bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200 dark:border-zinc-700/60 flex flex-col justify-between">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-200 dark:border-zinc-700">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-400 flex items-center justify-center">
                  <Calendar className="w-4 h-4" />
                </div>
                <h3 className="text-xs font-bold text-zinc-800 dark:text-white uppercase tracking-wider">
                  CURRENT USAGE
                </h3>
              </div>
              <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 bg-white dark:bg-zinc-900 px-2 py-0.5 rounded border border-zinc-200 dark:border-zinc-700">
                Recorded Period
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 my-4">
              <div className="bg-white dark:bg-zinc-900 p-3 rounded-xl border border-zinc-200/80 dark:border-zinc-700">
                <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 block">From Date</span>
                <span className="text-sm font-bold text-zinc-800 dark:text-zinc-100 font-mono mt-0.5 block">
                  {fromDateStr}
                </span>
              </div>

              <div className="bg-white dark:bg-zinc-900 p-3 rounded-xl border border-zinc-200/80 dark:border-zinc-700">
                <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 block">To Date</span>
                <span className="text-sm font-bold text-zinc-800 dark:text-zinc-100 font-mono mt-0.5 block">
                  {toDateStr}
                </span>
              </div>

              <div className="bg-white dark:bg-zinc-900 p-3 rounded-xl border border-zinc-200/80 dark:border-zinc-700">
                <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 block">Billing Days</span>
                <span className="text-sm font-bold text-zinc-800 dark:text-zinc-100 mt-0.5 block">
                  {billingDays} <span className="text-xs font-normal text-zinc-500">days</span>
                </span>
              </div>

              <div className="bg-white dark:bg-zinc-900 p-3 rounded-xl border border-zinc-200/80 dark:border-zinc-700 col-span-2 sm:col-span-1">
                <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 block">Units Consumed</span>
                <span className="text-base font-bold text-blue-700 dark:text-blue-400 mt-0.5 block">
                  {formatNumber(unitsConsumed)} <span className="text-xs font-medium text-zinc-500">kWh</span>
                </span>
              </div>

              <div className="bg-white dark:bg-zinc-900 p-3 rounded-xl border border-blue-200 dark:border-blue-800/80 col-span-2">
                <span className="text-[11px] font-semibold text-blue-700 dark:text-blue-300 block">Average Daily Consumption</span>
                <div className="flex items-baseline gap-1 mt-0.5">
                  <span className="text-lg font-bold text-blue-900 dark:text-blue-200 font-mono">
                    {formatNumber(avgDailyUnits, 2)}
                  </span>
                  <span className="text-xs text-blue-700 dark:text-blue-400 font-medium">units/day</span>
                  <span className="text-[11px] text-zinc-400 ml-auto">
                    ({unitsConsumed} ÷ {billingDays} days)
                  </span>
                </div>
              </div>
            </div>

            <p className="text-[11px] text-zinc-500 dark:text-zinc-400 leading-normal">
              Based on the measured interval of <strong>{billingDays} days</strong>, the consumer is using energy at an exact baseline rate of <strong>{formatNumber(avgDailyUnits)} units/day</strong>.
            </p>
          </div>

          {/* MONTHLY FORECAST BOX */}
          <div className="p-5 rounded-2xl bg-gradient-to-br from-zinc-900 to-indigo-950 text-white border border-zinc-800 flex flex-col justify-between shadow-sm">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                  <TrendingUp className="w-4 h-4" />
                </div>
                <h3 className="text-xs font-bold text-emerald-400 uppercase tracking-wider">
                  MONTHLY FORECAST
                </h3>
              </div>
              <span className="text-[11px] font-medium text-zinc-300 bg-zinc-800 px-2.5 py-0.5 rounded border border-zinc-700">
                {monthName} ({daysInMonth} Days)
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 my-4">
              <div className="bg-zinc-800/80 p-4 rounded-xl border border-zinc-700">
                <span className="text-xs font-bold uppercase tracking-wider text-zinc-400 block">
                  Projected Monthly Units
                </span>
                <div className="text-2xl sm:text-3xl font-light text-white mt-1">
                  {formatNumber(projectedMonthlyUnits)}
                  <span className="text-xs font-semibold text-zinc-400 ml-1">kWh</span>
                </div>
                <p className="text-[11px] text-zinc-400 mt-1 font-mono">
                  {formatNumber(avgDailyUnits)} u/d × {daysInMonth} days
                </p>
              </div>

              <div className="bg-emerald-950/80 p-4 rounded-xl border border-emerald-500/40">
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-300 block">
                  Projected Monthly Bill
                </span>
                <div className="text-2xl sm:text-3xl font-bold text-emerald-300 mt-1">
                  {formatCurrency(projectedMonthlyBill)}
                </div>
                <p className="text-[11px] text-emerald-400/80 mt-1">
                  Estimated Net Payable Amount
                </p>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-zinc-800/60 border border-zinc-700/80 text-xs text-zinc-300 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-zinc-400">Consumption Tier:</span>
                <span className={`px-2 py-0.5 rounded font-bold text-[11px] ${tierInfo.badgeBg}`}>
                  {tierInfo.tier}
                </span>
              </div>
              <span className="text-zinc-400 text-[11px] hidden sm:inline">
                AP LT-1 Domestic Tariff
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Forecast Chart */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl p-6 sm:p-7 border border-zinc-200/80 dark:border-zinc-800 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-zinc-900 dark:text-white tracking-tight flex items-center gap-2">
              <BarChart2 className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              Actual vs Projected Consumption Trajectory
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Visual forecast across all {daysInMonth} days of {monthName} using dynamic rate extrapolation.
            </p>
          </div>

          <div className="flex items-center bg-zinc-100 dark:bg-zinc-800 p-1 rounded-xl border border-zinc-200 dark:border-zinc-700 self-start sm:self-auto">
            <button
              onClick={() => setChartMode('cumulative')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                chartMode === 'cumulative'
                  ? 'bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white shadow-xs'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
              }`}
            >
              Cumulative Monthly Trajectory
            </button>
            <button
              onClick={() => setChartMode('daily')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                chartMode === 'daily'
                  ? 'bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white shadow-xs'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
              }`}
            >
              Daily Consumption Pace
            </button>
          </div>
        </div>

        {/* Chart View */}
        <div className="h-80 sm:h-96 w-full">
          <ResponsiveContainer width="100%" height="100%">
            {chartMode === 'cumulative' ? (
              <ComposedChart data={chartData} margin={{ top: 20, right: 30, left: 10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155" opacity={0.2} />
                <XAxis 
                  dataKey="dayNumber" 
                  tick={{ fill: '#94a3b8', fontSize: 11 }}
                  tickFormatter={(val) => `D${val}`}
                />
                <YAxis 
                  tick={{ fill: '#94a3b8', fontSize: 11 }}
                  unit=" u"
                  label={{ value: 'Cumulative Units (kWh)', angle: -90, position: 'insideLeft', fill: '#94a3b8', fontSize: 12 }}
                />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '12px', color: '#f8fafc', fontSize: '12px' }}
                  formatter={(val: any, name: any) => [
                    `${Number(val).toFixed(2)} units`,
                    name === 'actualCumulative' ? 'Actual Recorded Total' : 'Projected Trajectory'
                  ]}
                  labelFormatter={(label) => `Day ${label} of ${monthName}`}
                />
                <Legend 
                  verticalAlign="top" 
                  height={36}
                  formatter={(value) => (
                    <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                      {value === 'actualCumulative' ? 'Actual Recorded Consumption' : 'Projected Consumption (Forecast)'}
                    </span>
                  )}
                />
                <ReferenceLine 
                  y={projectedMonthlyUnits} 
                  stroke="#ef4444" 
                  strokeDasharray="4 4"
                  strokeWidth={2}
                  label={{ 
                    value: `Projected Monthly: ${formatNumber(projectedMonthlyUnits)} units`, 
                    fill: '#ef4444', 
                    position: 'top',
                    fontSize: 11,
                    fontWeight: 'bold'
                  }} 
                />

                <Area 
                  type="monotone" 
                  dataKey="projectedCumulative" 
                  fill="#e0e7ff" 
                  stroke="#6366f1" 
                  strokeWidth={2}
                  strokeDasharray="4 4"
                  name="projectedCumulative"
                />
                <Line 
                  type="monotone" 
                  dataKey="actualCumulative" 
                  stroke="#0284c7" 
                  strokeWidth={3.5}
                  dot={{ r: 4, fill: '#0284c7', strokeWidth: 2, stroke: '#ffffff' }}
                  activeDot={{ r: 6 }}
                  name="actualCumulative"
                />
              </ComposedChart>
            ) : (
              <ComposedChart data={chartData} margin={{ top: 20, right: 30, left: 10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155" opacity={0.2} />
                <XAxis 
                  dataKey="dayNumber" 
                  tick={{ fill: '#94a3b8', fontSize: 11 }}
                  tickFormatter={(val) => `D${val}`}
                />
                <YAxis 
                  tick={{ fill: '#94a3b8', fontSize: 11 }}
                  unit=" u"
                  label={{ value: 'Daily Consumption (kWh/day)', angle: -90, position: 'insideLeft', fill: '#94a3b8', fontSize: 12 }}
                />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '12px', color: '#f8fafc', fontSize: '12px' }}
                  formatter={(val: any, name: any) => [
                    `${Number(val).toFixed(2)} units/day`,
                    name === 'actualDaily' ? 'Actual Recorded Daily' : 'Projected Daily Pace'
                  ]}
                  labelFormatter={(label) => `Day ${label} (${monthName})`}
                />
                <Legend 
                  verticalAlign="top" 
                  height={36}
                  formatter={(value) => (
                    <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                      {value === 'actualDaily' ? 'Actual Recorded Daily Rate' : 'Projected Daily Rate'}
                    </span>
                  )}
                />
                <ReferenceLine 
                  y={avgDailyUnits} 
                  stroke="#0284c7" 
                  strokeDasharray="3 3"
                  label={{ 
                    value: `Daily Avg: ${formatNumber(avgDailyUnits)} u/d`, 
                    fill: '#0284c7', 
                    position: 'insideTopRight',
                    fontSize: 11,
                    fontWeight: 'bold'
                  }} 
                />

                <Bar 
                  dataKey="actualDaily" 
                  name="actualDaily" 
                  fill="#0284c7" 
                  radius={[4, 4, 0, 0]} 
                />
                <Bar 
                  dataKey="projectedDaily" 
                  name="projectedDaily" 
                  fill="#94a3b8" 
                  stroke="#64748b" 
                  strokeDasharray="2 2"
                  radius={[4, 4, 0, 0]} 
                />
              </ComposedChart>
            )}
          </ResponsiveContainer>
        </div>

        <div className="mt-4 p-3.5 rounded-2xl bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200 dark:border-zinc-700/60 flex flex-wrap items-center justify-between gap-3 text-xs text-zinc-600 dark:text-zinc-400">
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-blue-600 inline-block"></span>
            <span>Recorded interval: <strong>{fromDateStr} to {toDateStr} ({billingDays} days, {unitsConsumed} units)</strong></span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-0.5 border-t-2 border-dashed border-red-500 inline-block"></span>
            <span>Horizontal threshold: <strong>Projected Monthly Total ({formatNumber(projectedMonthlyUnits)} units)</strong></span>
          </div>
        </div>
      </div>
    </div>
  );
}
