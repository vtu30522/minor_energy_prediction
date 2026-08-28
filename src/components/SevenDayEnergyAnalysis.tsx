import React, { useState, useEffect, useMemo } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Line,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine
} from 'recharts';
import {
  CalendarDays,
  TrendingUp,
  TrendingDown,
  Minus,
  AlertTriangle,
  CheckCircle2,
  Zap,
  Activity,
  Calendar,
  ArrowUpRight,
  ArrowDownRight,
  Info,
  Clock,
  Sparkles,
  ShieldCheck,
  RefreshCw
} from 'lucide-react';
import { DailyLogEntry } from '../types';
import { calculateAPTariffBreakdown } from '../utils/calculator';

const STORAGE_KEY = 'smart_energy_daily_logs_v1';

function formatCurrency(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || isNaN(amount) || !isFinite(amount)) return '₹0.00';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(amount);
}

interface SevenDayEnergyAnalysisProps {
  onNavigateToDaily?: () => void;
}

interface DailyChartDataPoint {
  date: string;
  displayDate: string;
  rawDate: string;
  units: number;
  sevenDayAvg: number | null;
  runningAvg: number;
}

export function SevenDayEnergyAnalysis({ onNavigateToDaily }: SevenDayEnergyAnalysisProps) {
  const [logs, setLogs] = useState<DailyLogEntry[]>([]);
  const [, setLastRefreshed] = useState<Date>(new Date());

  // Load actual saved records from localStorage
  const loadSavedRecords = () => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed: DailyLogEntry[] = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          const sorted = parsed.sort(
            (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
          );
          setLogs(sorted);
        } else {
          setLogs([]);
        }
      } else {
        setLogs([]);
      }
    } catch (err) {
      console.error('Failed to load daily logs for 7-day analysis:', err);
      setLogs([]);
    }
    setLastRefreshed(new Date());
  };

  useEffect(() => {
    loadSavedRecords();

    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) {
        loadSavedRecords();
      }
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  const analysis = useMemo(() => {
    const totalRecords = logs.length;
    if (totalRecords < 2) {
      return {
        hasMinimumData: false,
        totalRecords,
        hasSevenDays: false,
      };
    }

    const totalUnits = logs.reduce((sum, item) => sum + (Number(item.meter_units) || 0), 0);
    const avgDailyUnits = totalUnits / totalRecords;

    let highest = logs[0];
    let lowest = logs[0];

    for (const log of logs) {
      if (log.meter_units > highest.meter_units) {
        highest = log;
      }
      if (log.meter_units < lowest.meter_units) {
        lowest = log;
      }
    }

    const todayEntry = logs[totalRecords - 1];
    const todayUnits = todayEntry.meter_units;

    const yesterdayEntry = logs[totalRecords - 2];
    const yesterdayUnits = yesterdayEntry.meter_units;

    const dayDifference = todayUnits - yesterdayUnits;
    const percentageChange =
      yesterdayUnits > 0 ? (dayDifference / yesterdayUnits) * 100 : 0;

    const hasSevenDays = totalRecords >= 7;
    let sevenDayTotal: number | null = null;
    let sevenDayAvg: number | null = null;
    let highest7Day: DailyLogEntry | null = null;
    let lowest7Day: DailyLogEntry | null = null;

    if (hasSevenDays) {
      const last7Logs = logs.slice(-7);
      sevenDayTotal = last7Logs.reduce((sum, item) => sum + (Number(item.meter_units) || 0), 0);
      sevenDayAvg = sevenDayTotal / 7;

      highest7Day = last7Logs[0];
      lowest7Day = last7Logs[0];
      for (const log of last7Logs) {
        if (log.meter_units > highest7Day.meter_units) {
          highest7Day = log;
        }
        if (log.meter_units < lowest7Day.meter_units) {
          lowest7Day = log;
        }
      }
    }

    let trend: 'Increasing' | 'Stable' | 'Decreasing' = 'Stable';
    let trendPercentage = 0;

    if (totalRecords >= 14) {
      const recent7 = logs.slice(-7);
      const prior7 = logs.slice(-14, -7);
      const recentSum = recent7.reduce((s, i) => s + i.meter_units, 0);
      const priorSum = prior7.reduce((s, i) => s + i.meter_units, 0);
      if (priorSum > 0) {
        trendPercentage = ((recentSum - priorSum) / priorSum) * 100;
      }
    } else if (totalRecords >= 4) {
      const half = Math.floor(totalRecords / 2);
      const firstHalf = logs.slice(0, half);
      const secondHalf = logs.slice(-half);
      const firstAvg = firstHalf.reduce((s, i) => s + i.meter_units, 0) / firstHalf.length;
      const secondAvg = secondHalf.reduce((s, i) => s + i.meter_units, 0) / secondHalf.length;
      if (firstAvg > 0) {
        trendPercentage = ((secondAvg - firstAvg) / firstAvg) * 100;
      }
    } else {
      const first = logs[0].meter_units;
      const latest = todayUnits;
      if (first > 0) {
        trendPercentage = ((latest - first) / first) * 100;
      }
    }

    if (trendPercentage > 3.0) {
      trend = 'Increasing';
    } else if (trendPercentage < -3.0) {
      trend = 'Decreasing';
    } else {
      trend = 'Stable';
    }

    const latestDateObj = new Date(todayEntry.date);
    const targetYear = isNaN(latestDateObj.getFullYear()) ? new Date().getFullYear() : latestDateObj.getFullYear();
    const targetMonth = isNaN(latestDateObj.getMonth()) ? new Date().getMonth() + 1 : latestDateObj.getMonth() + 1;
    const monthDays = new Date(targetYear, targetMonth, 0).getDate();
    const monthName = new Date(targetYear, targetMonth - 1, 1).toLocaleString('en-US', {
      month: 'long',
      year: 'numeric'
    });

    const effectiveDailyUnits = sevenDayAvg !== null ? (sevenDayAvg * 0.65 + avgDailyUnits * 0.35) : avgDailyUnits;
    const projectedMonthlyUnits = Number((effectiveDailyUnits * monthDays).toFixed(2));

    const tariffBreakdown = calculateAPTariffBreakdown(
      projectedMonthlyUnits,
      todayEntry.subsidy_available || 'Yes'
    );

    const benchmarkAvg = sevenDayAvg !== null ? sevenDayAvg : avgDailyUnits;
    const isSignificantlyHigh = todayUnits > benchmarkAvg * 1.15 && (todayUnits - benchmarkAvg) >= 1.5;
    const isSignificantlyLow = todayUnits < benchmarkAvg * 0.85 && (benchmarkAvg - todayUnits) >= 1.5;

    const chartData: DailyChartDataPoint[] = logs.map((entry, index) => {
      let rolling7Avg: number | null = null;
      if (index >= 6) {
        const window7 = logs.slice(index - 6, index + 1);
        const winSum = window7.reduce((s, i) => s + i.meter_units, 0);
        rolling7Avg = Number((winSum / 7).toFixed(2));
      }

      const sliceUntil = logs.slice(0, index + 1);
      const runningSum = sliceUntil.reduce((s, i) => s + i.meter_units, 0);
      const runningAvg = Number((runningSum / sliceUntil.length).toFixed(2));

      const parts = entry.date.split('-');
      const formattedDate = parts.length === 3 ? `${parts[2]}/${parts[1]}` : entry.date;

      return {
        date: formattedDate,
        rawDate: entry.date,
        displayDate: entry.date,
        units: Number(entry.meter_units),
        sevenDayAvg: rolling7Avg,
        runningAvg: runningAvg
      };
    });

    return {
      hasMinimumData: true,
      totalRecords,
      hasSevenDays,
      totalUnits,
      avgDailyUnits,
      highest,
      lowest,
      todayEntry,
      todayUnits,
      yesterdayEntry,
      yesterdayUnits,
      dayDifference,
      percentageChange,
      sevenDayTotal,
      sevenDayAvg,
      highest7Day,
      lowest7Day,
      trend,
      trendPercentage,
      monthDays,
      monthName,
      projectedMonthlyUnits,
      tariffBreakdown,
      isSignificantlyHigh,
      isSignificantlyLow,
      benchmarkAvg,
      chartData
    };
  }, [logs]);

  const formatDateDisplay = (dateStr: string) => {
    if (!dateStr) return '';
    const parts = dateStr.split('-');
    if (parts.length === 3) {
      return `${parts[2]}-${parts[1]}-${parts[0]}`;
    }
    return dateStr;
  };

  return (
    <div id="seven-day-energy-analysis-root" className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white dark:bg-zinc-900 p-5 sm:p-7 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="p-1.5 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400">
              <Activity className="w-5 h-5" />
            </span>
            <h2 className="text-xl sm:text-2xl font-black text-zinc-900 dark:text-white tracking-tight">
              7-DAY ENERGY ANALYSIS
            </h2>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700">
              Live Saved Logs
            </span>
          </div>
          <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400">
            Real-time consumption analytics, comparative daily pace, trend classification, and dynamic monthly forecast.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-center shrink-0">
          <button
            onClick={loadSavedRecords}
            title="Refresh analytics from daily storage"
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-zinc-700 dark:text-zinc-300 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded-xl transition-colors cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Sync Logs</span>
          </button>
          {onNavigateToDaily && (
            <button
              onClick={onNavigateToDaily}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl transition-all shadow-xs cursor-pointer"
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Record Daily Reading</span>
            </button>
          )}
        </div>
      </div>

      {/* NO DATA HANDLING: If fewer than 2 days exist */}
      {!analysis.hasMinimumData && (
        <div id="no-data-alert" className="bg-white dark:bg-zinc-900 p-8 sm:p-12 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 shadow-xs text-center">
          <div className="w-14 h-14 bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-amber-200 dark:border-amber-800">
            <CalendarDays className="w-7 h-7" />
          </div>
          <h3 className="text-lg font-bold text-zinc-800 dark:text-white mb-2">
            Add more daily readings to generate consumption analysis.
          </h3>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 max-w-md mx-auto mb-6">
            The 7-Day Smart Energy Analysis requires at least 2 recorded daily meter readings from your Daily Energy Tracking to compute averages, trends, and projections.
          </p>
          <div className="inline-flex flex-col sm:flex-row items-center gap-3">
            {onNavigateToDaily && (
              <button
                onClick={onNavigateToDaily}
                className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-xs transition-colors flex items-center gap-2 cursor-pointer"
              >
                <Calendar className="w-4 h-4" />
                <span>Go to Daily Energy Tracking</span>
              </button>
            )}
            <span className="text-xs text-zinc-400">
              Current records saved: {analysis.totalRecords} / 2 minimum required
            </span>
          </div>
        </div>
      )}

      {/* WHEN AT LEAST 2 DAYS OF RECORDS EXIST */}
      {analysis.hasMinimumData && analysis.todayEntry && (
        <>
          {/* Smart Alert Notification Banner */}
          <div id="smart-alert-banner" className="transition-all">
            {analysis.isSignificantlyHigh ? (
              <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 rounded-2xl p-4 sm:p-5 flex items-start gap-3.5 shadow-xs">
                <div className="p-2 rounded-xl bg-amber-500 text-white shrink-0 mt-0.5">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-black text-amber-900 dark:text-amber-200 tracking-wide uppercase">
                      High Energy Consumption Alert
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-200 dark:bg-amber-900 text-amber-900 dark:text-amber-200">
                      +{analysis.percentageChange > 0 ? analysis.percentageChange.toFixed(1) : '0.0'}% vs Yesterday
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-amber-800 dark:text-amber-300 mt-1 font-medium leading-relaxed">
                    Today&apos;s consumption is higher than your recent average. Consider checking high-power appliances.
                  </p>
                  <p className="text-xs text-amber-700/80 dark:text-amber-400 mt-1 font-mono">
                    Latest entry ({formatDateDisplay(analysis.todayEntry.date)}): {analysis.todayUnits} units &bull; Benchmark Avg: {analysis.benchmarkAvg.toFixed(1)} units/day
                  </p>
                </div>
              </div>
            ) : analysis.isSignificantlyLow ? (
              <div className="bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 rounded-2xl p-4 sm:p-5 flex items-start gap-3.5 shadow-xs">
                <div className="p-2 rounded-xl bg-emerald-600 text-white shrink-0 mt-0.5">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div className="flex-1">
                  <span className="text-sm font-bold text-emerald-950 dark:text-emerald-100 block">
                    Energy Conservation Detected
                  </span>
                  <p className="text-xs sm:text-sm text-emerald-800 dark:text-emerald-300 mt-1 font-medium">
                    Your energy consumption is within your recent usage pattern (and trending efficiently below average).
                  </p>
                </div>
              </div>
            ) : (
              <div className="bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200 dark:border-zinc-700/80 rounded-2xl p-4 sm:p-5 flex items-start gap-3.5 shadow-xs">
                <div className="p-2 rounded-xl bg-blue-600 text-white shrink-0 mt-0.5">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div className="flex-1">
                  <span className="text-sm font-bold text-zinc-800 dark:text-zinc-100 block">
                    Normal Consumption Pattern
                  </span>
                  <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-300 mt-0.5 font-medium">
                    Your energy consumption is within your recent usage pattern.
                  </p>
                </div>
              </div>
            )}
          </div>

          {!analysis.hasSevenDays && (
            <div className="bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800/80 rounded-2xl p-3.5 text-xs text-blue-800 dark:text-blue-200 flex items-center justify-between gap-2 shadow-xs">
              <div className="flex items-center gap-2">
                <Info className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                <span>
                  7-day analysis will become available as more daily readings are recorded.
                </span>
              </div>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-blue-100 dark:bg-blue-900/60 text-blue-900 dark:text-blue-200 border border-blue-200 dark:border-blue-700">
                {7 - (analysis.totalRecords || 0)} more needed
              </span>
            </div>
          )}

          {/* Quick Summary Row */}
          <div className="bg-white dark:bg-zinc-900 p-4 sm:p-5 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3 text-sm font-medium">
            <div className="text-zinc-700 dark:text-zinc-300">
              Your average consumption is <span className="font-bold text-zinc-900 dark:text-white">{analysis.avgDailyUnits.toFixed(2)} kWh/day</span>.
            </div>
            <div className="text-zinc-700 dark:text-zinc-300">
              Your current trend is <span className={`font-bold ${
                analysis.trend === 'Increasing' ? 'text-amber-600 dark:text-amber-400' :
                analysis.trend === 'Decreasing' ? 'text-emerald-600 dark:text-emerald-400' :
                'text-blue-600 dark:text-blue-400'
              }`}>{analysis.trend}</span>.
            </div>
          </div>

          {/* PRIMARY METRICS GRID */}
          <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
            <div className="bg-white dark:bg-zinc-900 p-4 sm:p-5 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 shadow-xs flex flex-col justify-between">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                  1. Total Units Consumed
                </span>
                <span className="p-1.5 bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400 rounded-lg">
                  <Zap className="w-4 h-4" />
                </span>
              </div>
              <div>
                <span className="text-2xl sm:text-3xl font-black text-zinc-900 dark:text-white font-mono">
                  {analysis.totalUnits.toFixed(1)}
                </span>
                <span className="text-xs text-zinc-500 ml-1 font-medium">kWh</span>
              </div>
              <p className="text-[11px] text-zinc-400 mt-2">
                Across {analysis.totalRecords} saved reading days
              </p>
            </div>

            <div className="bg-white dark:bg-zinc-900 p-4 sm:p-5 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 shadow-xs flex flex-col justify-between">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                  2. Daily Average
                </span>
                <span className="p-1.5 bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 rounded-lg">
                  <Activity className="w-4 h-4" />
                </span>
              </div>
              <div>
                <span className="text-2xl sm:text-3xl font-black text-emerald-600 dark:text-emerald-400 font-mono">
                  {analysis.avgDailyUnits.toFixed(2)}
                </span>
                <span className="text-xs text-zinc-500 ml-1 font-medium">units/day</span>
              </div>
              <p className="text-[11px] text-zinc-400 mt-2">
                Average pace across all logs
              </p>
            </div>

            <div className="bg-white dark:bg-zinc-900 p-4 sm:p-5 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 shadow-xs flex flex-col justify-between">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                  3. Highest Usage
                </span>
                <span className="p-1.5 bg-rose-50 dark:bg-rose-950 text-rose-600 dark:text-rose-400 rounded-lg">
                  <TrendingUp className="w-4 h-4" />
                </span>
              </div>
              <div>
                <span className="text-2xl sm:text-3xl font-black text-rose-600 dark:text-rose-400 font-mono">
                  {analysis.highest ? analysis.highest.meter_units.toFixed(1) : '0.0'}
                </span>
                <span className="text-xs text-zinc-500 ml-1 font-medium">kWh</span>
              </div>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-2 font-mono">
                Date: {analysis.highest ? formatDateDisplay(analysis.highest.date) : '-'}
              </p>
            </div>

            <div className="bg-white dark:bg-zinc-900 p-4 sm:p-5 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 shadow-xs flex flex-col justify-between">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                  4. Lowest Usage
                </span>
                <span className="p-1.5 bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 rounded-lg">
                  <TrendingDown className="w-4 h-4" />
                </span>
              </div>
              <div>
                <span className="text-2xl sm:text-3xl font-black text-indigo-600 dark:text-indigo-400 font-mono">
                  {analysis.lowest ? analysis.lowest.meter_units.toFixed(1) : '0.0'}
                </span>
                <span className="text-xs text-zinc-500 ml-1 font-medium">kWh</span>
              </div>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-2 font-mono">
                Date: {analysis.lowest ? formatDateDisplay(analysis.lowest.date) : '-'}
              </p>
            </div>
          </div>

          {/* TODAY VS YESTERDAY COMPARISON */}
          <div className="bg-white dark:bg-zinc-900 p-5 sm:p-7 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 shadow-xs">
            <h3 className="text-sm font-bold text-zinc-800 dark:text-white uppercase tracking-wider mb-4 flex items-center gap-2">
              <Clock className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>Today vs Yesterday Day-over-Day Comparison</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
              <div className="bg-zinc-50 dark:bg-zinc-800/60 p-4 rounded-2xl border border-zinc-200 dark:border-zinc-700/60">
                <span className="text-zinc-500 dark:text-zinc-400 font-medium block">5. Today&apos;s Reading</span>
                <span className="text-zinc-400 text-[11px] font-mono block mb-1">
                  ({analysis.todayEntry ? formatDateDisplay(analysis.todayEntry.date) : 'Today'})
                </span>
                <div className="flex items-baseline gap-1">
                  <span className="text-2xl font-mono font-bold text-zinc-900 dark:text-white">
                    {analysis.todayUnits !== undefined ? analysis.todayUnits.toFixed(1) : '0.0'}
                  </span>
                  <span className="text-zinc-500 font-medium">kWh</span>
                </div>
              </div>

              <div className="bg-zinc-50 dark:bg-zinc-800/60 p-4 rounded-2xl border border-zinc-200 dark:border-zinc-700/60">
                <span className="text-zinc-500 dark:text-zinc-400 font-medium block">6. Yesterday&apos;s Reading</span>
                <span className="text-zinc-400 text-[11px] font-mono block mb-1">
                  ({analysis.yesterdayEntry ? formatDateDisplay(analysis.yesterdayEntry.date) : 'Prior Day'})
                </span>
                <div className="flex items-baseline gap-1">
                  <span className="text-2xl font-mono font-bold text-zinc-700 dark:text-zinc-200">
                    {analysis.yesterdayUnits !== undefined ? analysis.yesterdayUnits.toFixed(1) : '0.0'}
                  </span>
                  <span className="text-zinc-500 font-medium">kWh</span>
                </div>
              </div>

              <div className="bg-zinc-50 dark:bg-zinc-800/60 p-4 rounded-2xl border border-zinc-200 dark:border-zinc-700/60">
                <span className="text-zinc-500 dark:text-zinc-400 font-medium block">7. Day Difference</span>
                <span className="text-zinc-400 text-[11px] block mb-1">
                  (Today − Yesterday)
                </span>
                <div className="flex items-baseline gap-1">
                  <span
                    className={`text-2xl font-mono font-bold ${
                      (analysis.dayDifference || 0) > 0
                        ? 'text-rose-600 dark:text-rose-400'
                        : (analysis.dayDifference || 0) < 0
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-zinc-700 dark:text-zinc-200'
                    }`}
                  >
                    {(analysis.dayDifference || 0) > 0 ? '+' : ''}
                    {(analysis.dayDifference || 0).toFixed(1)}
                  </span>
                  <span className="text-zinc-500 font-medium">kWh</span>
                </div>
              </div>

              <div className="bg-zinc-50 dark:bg-zinc-800/60 p-4 rounded-2xl border border-zinc-200 dark:border-zinc-700/60">
                <span className="text-zinc-500 dark:text-zinc-400 font-medium block">8. Percentage Change</span>
                <span className="text-zinc-400 text-[11px] block mb-1">
                  Rate of change
                </span>
                <div className="flex items-center gap-2">
                  <span
                    className={`text-2xl font-mono font-bold ${
                      (analysis.percentageChange || 0) > 0
                        ? 'text-rose-600 dark:text-rose-400'
                        : (analysis.percentageChange || 0) < 0
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-zinc-700 dark:text-zinc-200'
                    }`}
                  >
                    {(analysis.percentageChange || 0) > 0 ? '+' : ''}
                    {(analysis.percentageChange || 0).toFixed(1)}%
                  </span>
                  {(analysis.percentageChange || 0) > 0 ? (
                    <ArrowUpRight className="w-5 h-5 text-rose-600 dark:text-rose-400" />
                  ) : (analysis.percentageChange || 0) < 0 ? (
                    <ArrowDownRight className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <Minus className="w-5 h-5 text-zinc-500" />
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* DEDICATED 7-DAY METRICS PANEL */}
          {analysis.hasSevenDays && (
            <div className="bg-emerald-900 text-white p-5 sm:p-7 rounded-2xl shadow-sm border border-emerald-800">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-emerald-300" />
                  <h3 className="text-base font-bold text-white tracking-wide">
                    7-Day Rolling Metrics Window
                  </h3>
                </div>
                <span className="text-xs font-mono font-semibold px-2.5 py-1 rounded-full bg-emerald-800 text-emerald-200 border border-emerald-700">
                  Last 7 Consecutive Readings
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-emerald-950/60 p-4 rounded-2xl border border-emerald-800/80">
                  <span className="text-xs text-emerald-300 block font-medium">7-Day Total</span>
                  <span className="text-2xl sm:text-3xl font-black font-mono text-white">
                    {analysis.sevenDayTotal?.toFixed(1)}
                  </span>
                  <span className="text-xs text-emerald-300 ml-1">units</span>
                  <p className="text-[11px] text-emerald-400 mt-1">Sum of last 7 entries</p>
                </div>

                <div className="bg-emerald-950/60 p-4 rounded-2xl border border-emerald-800/80">
                  <span className="text-xs text-emerald-300 block font-medium">7-Day Average</span>
                  <span className="text-2xl sm:text-3xl font-black font-mono text-emerald-200">
                    {analysis.sevenDayAvg?.toFixed(2)}
                  </span>
                  <span className="text-xs text-emerald-300 ml-1">units/day</span>
                  <p className="text-[11px] text-emerald-400 mt-1">Rolling average pace</p>
                </div>

                <div className="bg-emerald-950/60 p-4 rounded-2xl border border-emerald-800/80">
                  <span className="text-xs text-emerald-300 block font-medium">Highest Usage Day</span>
                  <span className="text-xl sm:text-2xl font-black font-mono text-amber-300">
                    {analysis.highest7Day?.meter_units.toFixed(1)}
                  </span>
                  <span className="text-xs text-emerald-300 ml-1">units</span>
                  <p className="text-[11px] text-emerald-400 mt-1 font-mono">
                    {analysis.highest7Day ? formatDateDisplay(analysis.highest7Day.date) : '-'}
                  </p>
                </div>

                <div className="bg-emerald-950/60 p-4 rounded-2xl border border-emerald-800/80">
                  <span className="text-xs text-emerald-300 block font-medium">Lowest Usage Day</span>
                  <span className="text-xl sm:text-2xl font-black font-mono text-emerald-300">
                    {analysis.lowest7Day?.meter_units.toFixed(1)}
                  </span>
                  <span className="text-xs text-emerald-300 ml-1">units</span>
                  <p className="text-[11px] text-emerald-400 mt-1 font-mono">
                    {analysis.lowest7Day ? formatDateDisplay(analysis.lowest7Day.date) : '-'}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TREND & PROJECTED USAGE ROW */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Dynamic Consumption Trend */}
            <div className="bg-white dark:bg-zinc-900 p-5 sm:p-7 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 shadow-xs flex flex-col justify-between">
              <div>
                <span className="text-xs font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider block mb-1">
                  Dynamic Pattern Evaluation
                </span>
                <h3 className="text-base font-bold text-zinc-900 dark:text-white mb-3">
                  Consumption Trend Analysis
                </h3>

                <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200 dark:border-zinc-700/60 flex items-center justify-between mb-4">
                  <div>
                    <span className="text-xs text-zinc-500 dark:text-zinc-400 block">Identified Trend</span>
                    <span className="text-lg sm:text-xl font-bold text-zinc-900 dark:text-white">
                      Consumption Trend:{' '}
                      <span
                        className={
                          analysis.trend === 'Increasing'
                            ? 'text-rose-600 dark:text-rose-400 font-black'
                            : analysis.trend === 'Decreasing'
                            ? 'text-emerald-600 dark:text-emerald-400 font-black'
                            : 'text-blue-600 dark:text-blue-400 font-black'
                        }
                      >
                        {analysis.trend}
                      </span>
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 shadow-xs">
                    {analysis.trend === 'Increasing' ? (
                      <TrendingUp className="w-6 h-6 text-rose-600 dark:text-rose-400" />
                    ) : analysis.trend === 'Decreasing' ? (
                      <TrendingDown className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <Minus className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                    )}
                  </div>
                </div>

                <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  {analysis.trend === 'Increasing' &&
                    `Recent readings show an upward variance (+${analysis.trendPercentage.toFixed(1)}%) compared to earlier consumption baseline. Monitor power-intensive equipment.`}
                  {analysis.trend === 'Decreasing' &&
                    `Energy usage has declined by ${Math.abs(analysis.trendPercentage).toFixed(1)}% compared to earlier baseline, indicating effective power conservation.`}
                  {analysis.trend === 'Stable' &&
                    `Daily consumption variance (${analysis.trendPercentage >= 0 ? '+' : ''}${analysis.trendPercentage.toFixed(1)}%) is steady within normal operating tolerance.`}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-zinc-100 dark:border-zinc-800 text-[11px] text-zinc-400 flex items-center justify-between">
                <span>Calculated dynamically from real logs</span>
                <span className="font-mono">{analysis.totalRecords} sample days analyzed</span>
              </div>
            </div>

            {/* Projected Monthly Usage & Estimated Bill */}
            <div className="bg-white dark:bg-zinc-900 p-5 sm:p-7 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 shadow-xs flex flex-col justify-between">
              <div>
                <span className="text-xs font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider block mb-1">
                  Month-End Projection Engine
                </span>
                <h3 className="text-base font-bold text-zinc-900 dark:text-white mb-3">
                  Projected Monthly Usage ({analysis.monthName})
                </h3>

                <div className="grid grid-cols-2 gap-3 mb-4">
                  <div className="bg-blue-50/70 dark:bg-blue-950/40 p-3.5 rounded-2xl border border-blue-200 dark:border-blue-800/60">
                    <span className="text-xs text-blue-900 dark:text-blue-300 font-semibold block">Projected Monthly Units</span>
                    <span className="text-xl sm:text-2xl font-black font-mono text-blue-900 dark:text-blue-100">
                      {analysis.projectedMonthlyUnits.toFixed(1)}
                    </span>
                    <span className="text-xs text-blue-800 dark:text-blue-300 ml-1">units</span>
                    <p className="text-[11px] text-blue-700/80 dark:text-blue-400 mt-0.5">
                      {analysis.avgDailyUnits.toFixed(2)} units/day × {analysis.monthDays} days
                    </p>
                  </div>

                  <div className="bg-emerald-50/70 dark:bg-emerald-950/40 p-3.5 rounded-2xl border border-emerald-200 dark:border-emerald-800/60">
                    <span className="text-xs text-emerald-950 dark:text-emerald-300 font-semibold block">Estimated Monthly Bill</span>
                    <span className="text-xl sm:text-2xl font-black font-mono text-emerald-800 dark:text-emerald-200">
                      {formatCurrency(analysis.tariffBreakdown?.netBill || 0)}
                    </span>
                    <p className="text-[11px] text-emerald-700/80 dark:text-emerald-400 mt-0.5">
                      AP LT-1 Net Payable
                    </p>
                  </div>
                </div>

                {analysis.tariffBreakdown && (
                  <div className="bg-zinc-50 dark:bg-zinc-800/60 p-3 rounded-2xl border border-zinc-200 dark:border-zinc-700/60 text-xs">
                    <span className="text-zinc-500 dark:text-zinc-400 font-bold uppercase tracking-wider text-[10px] block mb-2">
                      AP Tariff Calculation Breakdown
                    </span>
                    <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[11px]">
                      <div className="flex justify-between">
                        <span className="text-zinc-500 dark:text-zinc-400">Energy Charge:</span>
                        <span className="font-mono font-semibold text-zinc-800 dark:text-zinc-200">
                          {formatCurrency(analysis.tariffBreakdown.energyCharge)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-zinc-500 dark:text-zinc-400">Fixed Charge:</span>
                        <span className="font-mono font-semibold text-zinc-800 dark:text-zinc-200">
                          {formatCurrency(analysis.tariffBreakdown.fixedCharge)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-zinc-500 dark:text-zinc-400">FPPCA-2:</span>
                        <span className="font-mono font-semibold text-zinc-800 dark:text-zinc-200">
                          {formatCurrency(analysis.tariffBreakdown.fppcaCharge)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-zinc-500 dark:text-zinc-400">Govt Subsidy:</span>
                        <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                          -{formatCurrency(analysis.tariffBreakdown.govtSubsidy)}
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-4 pt-3 border-t border-zinc-100 dark:border-zinc-800 text-[11px] text-zinc-400">
                Formula: Average Daily Units × Total Month Days &bull; AP Statutory schedule applied
              </div>
            </div>
          </div>

          {/* INTERACTIVE GRAPH */}
          <div className="bg-white dark:bg-zinc-900 p-5 sm:p-7 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6">
              <div>
                <div className="flex items-center gap-2">
                  <CalendarDays className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                  <h3 className="text-base font-bold text-zinc-900 dark:text-white">
                    Daily Consumption &amp; 7-Day Trend Chart
                  </h3>
                </div>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                  Interactive time-series visualization using actual saved records from Daily Energy Tracking.
                </p>
              </div>

              <div className="flex items-center gap-3 text-xs font-semibold text-zinc-600 dark:text-zinc-400">
                <span className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-sm bg-blue-500"></span>
                  <span>Daily Units</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-3 h-0.5 bg-emerald-500 border-t-2 border-emerald-500"></span>
                  <span>7-Day Average</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-3 h-0.5 bg-amber-500 border-t border-dashed border-amber-500"></span>
                  <span>Overall Mean</span>
                </span>
              </div>
            </div>

            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart
                  data={analysis.chartData}
                  margin={{ top: 10, right: 20, left: -10, bottom: 20 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.2} vertical={false} />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 11, fill: '#94a3b8' }}
                    tickLine={false}
                    axisLine={{ stroke: '#475569' }}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#94a3b8' }}
                    tickLine={false}
                    axisLine={{ stroke: '#475569' }}
                    unit=" kWh"
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const data = payload[0].payload as DailyChartDataPoint;
                        return (
                          <div className="bg-zinc-900 text-white p-3 rounded-2xl shadow-sm text-xs border border-zinc-800">
                            <p className="font-bold text-zinc-200 mb-1 border-b border-zinc-700 pb-1">
                              Date: {formatDateDisplay(data.rawDate)}
                            </p>
                            <p className="text-blue-300 font-mono flex justify-between gap-4">
                              <span>Daily Consumption:</span>
                              <span className="font-bold">{data.units} kWh</span>
                            </p>
                            {data.sevenDayAvg !== null && (
                              <p className="text-emerald-300 font-mono flex justify-between gap-4">
                                <span>7-Day Rolling Avg:</span>
                                <span className="font-bold">{data.sevenDayAvg} kWh/day</span>
                              </p>
                            )}
                            <p className="text-zinc-400 font-mono flex justify-between gap-4">
                              <span>Overall Mean:</span>
                              <span>{analysis.avgDailyUnits.toFixed(2)} kWh/day</span>
                            </p>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <ReferenceLine
                    y={analysis.avgDailyUnits}
                    stroke="#f59e0b"
                    strokeDasharray="4 4"
                    label={{
                      value: `Mean: ${analysis.avgDailyUnits.toFixed(1)} u`,
                      fill: '#d97706',
                      fontSize: 10,
                      position: 'top',
                    }}
                  />
                  <Bar
                    dataKey="units"
                    name="Daily Units (kWh)"
                    fill="#3b82f6"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={45}
                  />
                  <Line
                    type="monotone"
                    dataKey="sevenDayAvg"
                    name="7-Day Average"
                    stroke="#10b981"
                    strokeWidth={2.5}
                    dot={{ r: 4, fill: '#10b981' }}
                    activeDot={{ r: 6 }}
                    connectNulls={true}
                  />
                  <Line
                    type="monotone"
                    dataKey="runningAvg"
                    name="Running Average"
                    stroke="#6366f1"
                    strokeWidth={1.5}
                    strokeDasharray="3 3"
                    dot={false}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>

            <div className="mt-4 pt-3 border-t border-zinc-100 dark:border-zinc-800 flex flex-wrap items-center justify-between text-xs text-zinc-500 dark:text-zinc-400 gap-2">
              <span>X-axis: Date &bull; Y-axis: Units (kWh)</span>
              <span className="font-mono text-zinc-400">Total data points: {analysis.totalRecords}</span>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
