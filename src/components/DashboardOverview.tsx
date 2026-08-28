import React, { useMemo, useState, useEffect } from 'react';
import {
  Zap,
  TrendingUp,
  TrendingDown,
  Calendar,
  IndianRupee,
  Activity,
  AlertTriangle,
  CheckCircle2,
  BrainCircuit,
  ArrowRight,
  ShieldCheck,
  Award,
  Sparkles,
  BarChart3,
  CalendarDays,
  Flame,
  Layers,
  FileText,
  Clock
} from 'lucide-react';
import { NavigationTab } from './Header';
import { PredictionResult, MLPredictionResult, ModelMetricsData, DailyLogEntry } from '../types';
import { calculateDailyTrackingMetrics, DailyTrackingMetrics, fetchMLPredictionForDailyHistory, ConnectedMLTrackingPrediction } from '../utils/dailyAnalytics';
import { WhatIfSimulator } from './WhatIfSimulator';
import { EnergyAdvisor } from './EnergyAdvisor';
import { useCountUp } from '../hooks/useCountUp';

// Component for rendering animated number
function AnimatedNumber({ value, decimals = 0 }: { value: number, decimals?: number }) {
  const animatedValue = useCountUp(value, 1500);
  return <>{Number.isInteger(animatedValue) && decimals === 0 ? Math.round(animatedValue).toString() : animatedValue.toFixed(decimals)}</>;
}

// Component for rendering animated currency
function AnimatedCurrency({ value }: { value: number }) {
  const animatedValue = useCountUp(value, 1500);
  return <>{new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(animatedValue)}</>;
}

interface DashboardOverviewProps {
  onNavigate: (tab: NavigationTab) => void;
  result: PredictionResult | null;
  mlResult: MLPredictionResult | null;
  modelMetrics: ModelMetricsData | null;
}

const STORAGE_KEY = 'smart_energy_daily_logs_v1';

export function DashboardOverview({
  onNavigate,
  result,
  mlResult,
  modelMetrics,
}: DashboardOverviewProps) {
  // Read daily logs from localStorage for real live tracking stats
  const dailyLogs: DailyLogEntry[] = useMemo(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          return parsed.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        }
      }
    } catch (e) {
      console.error(e);
    }
    return [];
  }, []);

  const trackingMetrics: DailyTrackingMetrics | null = useMemo(() => {
    return calculateDailyTrackingMetrics(dailyLogs);
  }, [dailyLogs]);

  const [liveMLPrediction, setLiveMLPrediction] = useState<ConnectedMLTrackingPrediction | null>(null);
  const [isLiveMLFetching, setIsLiveMLFetching] = useState(false);

  useEffect(() => {
    if (trackingMetrics && trackingMetrics.hasSufficientHistory) {
      setIsLiveMLFetching(true);
      fetchMLPredictionForDailyHistory(trackingMetrics)
        .then(res => {
          setLiveMLPrediction(res);
          setIsLiveMLFetching(false);
        })
        .catch(err => {
          console.error(err);
          setIsLiveMLFetching(false);
        });
    }
  }, [trackingMetrics]);

  // Formatted date string for today
  const formattedToday = useMemo(() => {
    const d = new Date();
    return d.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  }, []);

  // Format currencies
  const formatCurrency = (val: number | null | undefined) => {
    if (val === null || val === undefined || isNaN(val) || !isFinite(val)) return '₹0.00';
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 2,
    }).format(val);
  };

  const formatUnits = (val: number | null | undefined, decimals = 2) => {
    if (val === null || val === undefined || isNaN(val) || !isFinite(val)) return '0';
    return Number.isInteger(val) ? val.toString() : val.toFixed(decimals);
  };

  // Derive top summary metrics
  const todayUnits = useMemo(() => {
    if (dailyLogs.length > 0) {
      return dailyLogs[0].meter_units;
    }
    if (result?.unitsConsumed !== undefined) {
      return result.unitsConsumed;
    }
    return 128;
  }, [dailyLogs, result]);

  const yesterdayUnits = useMemo(() => {
    if (dailyLogs.length > 1) {
      return dailyLogs[1].meter_units;
    }
    return 100;
  }, [dailyLogs]);

  const dayDifference = useMemo(() => {
    if (dailyLogs.length > 1) {
      return dailyLogs[0].meter_units - dailyLogs[1].meter_units;
    }
    return todayUnits - yesterdayUnits;
  }, [dailyLogs, todayUnits, yesterdayUnits]);

  const dayPercentageChange = useMemo(() => {
    if (yesterdayUnits > 0) {
      return (dayDifference / yesterdayUnits) * 100;
    }
    return 0;
  }, [dayDifference, yesterdayUnits]);

  const avgDailyUnits = useMemo(() => {
    if (trackingMetrics?.averageDailyUnits) {
      return trackingMetrics.averageDailyUnits;
    }
    if (result?.averageDailyUnits) {
      return result.averageDailyUnits;
    }
    return 42.67;
  }, [trackingMetrics, result]);

  const projectedMonthlyUnits = useMemo(() => {
    if (mlResult?.predictedMonthlyUnits) {
      return mlResult.predictedMonthlyUnits;
    }
    if (result?.projectedMonthlyUnits) {
      return result.projectedMonthlyUnits;
    }
    return avgDailyUnits * 31;
  }, [mlResult, result, avgDailyUnits]);

  const estimatedMonthlyBill = useMemo(() => {
    if (mlResult?.predictedNetBill) {
      return mlResult.predictedNetBill;
    }
    if (result?.projectedTariffBreakdown?.netBill) {
      return result.projectedTariffBreakdown.netBill;
    }
    if (trackingMetrics?.estimatedMonthlyBill) {
      return trackingMetrics.estimatedMonthlyBill;
    }
    return 11473.31;
  }, [mlResult, result, trackingMetrics]);

  const bestModelName = modelMetrics?.best_model || 'Gradient Boosting Regressor';

  // Smart alert calculation
  const alertData = useMemo(() => {
    // Do not show alerts when insufficient historical data exists
    if (!trackingMetrics || !trackingMetrics.hasMultipleRecords || dailyLogs.length === 0) {
      return null;
    }

    const currentUsage = dailyLogs[0].meter_units;
    const recentAvg = trackingMetrics.sevenDayAverageUnits ?? trackingMetrics.averageDailyUnits;
    
    if (!recentAvg || recentAvg <= 0) return null;

    const diff = currentUsage - recentAvg;
    const percentIncrease = (diff / recentAvg) * 100;

    let status = 'NORMAL';
    if (percentIncrease > 50) {
      status = 'UNUSUAL';
    } else if (percentIncrease > 25) {
      status = 'HIGH';
    } else if (percentIncrease > 10) {
      status = 'INCREASING';
    }

    return {
      currentUsage,
      recentAvg,
      diff,
      percentIncrease,
      status
    };
  }, [trackingMetrics, dailyLogs]);

  return (
    <div id="dashboard-overview" className="w-full flex flex-col gap-6 sm:gap-8">
      {/* 🌟 1. HERO BANNER: Smart Energy Intelligence */}
      <div className="relative overflow-hidden rounded-2xl bg-zinc-900 dark:bg-zinc-950 text-white border border-zinc-800 shadow-sm p-6 sm:p-8 lg:p-10">
        {/* Subtle Ambient Energy Glow Background */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-500/10 dark:bg-emerald-500/15 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20"></div>
        <div className="absolute bottom-0 left-1/3 w-80 h-80 bg-blue-500/10 dark:bg-blue-500/15 rounded-full blur-3xl pointer-events-none -mb-20"></div>

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-2xl">
            {/* System Status and Date Pill */}
            <div className="flex flex-wrap items-center gap-3 mb-3">
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-950/80 text-emerald-300 border border-emerald-800/80 shadow-xs">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                </span>
                ● System Operational
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-zinc-800/90 text-zinc-300 border border-zinc-700/80">
                <Calendar className="w-3.5 h-3.5 text-blue-400" />
                {formattedToday}
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-white leading-tight">
              Smart Energy Intelligence
            </h1>
            <p className="text-sm sm:text-base text-zinc-300 mt-2 leading-relaxed">
              Monitor consumption, estimate electricity bills and understand your energy usage with Machine Learning.
            </p>

            {/* Quick Action Navigation Buttons */}
            <div className="flex flex-wrap items-center gap-3 mt-5">
              <button
                id="hero-predict-bill-btn"
                onClick={() => onNavigate('predictor')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-bold shadow-sm shadow-emerald-900/40 transition-all hover:scale-[1.02] cursor-pointer"
              >
                <Zap className="w-4 h-4 fill-current" />
                <span>Calculate & Predict Bill</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                id="hero-daily-track-btn"
                onClick={() => onNavigate('daily')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs sm:text-sm font-semibold border border-zinc-700 transition-all cursor-pointer"
              >
                <Activity className="w-4 h-4 text-amber-400" />
                <span>Track Daily Meter</span>
              </button>
              <button
                id="hero-ml-metrics-btn"
                onClick={() => onNavigate('analysis')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs sm:text-sm font-semibold border border-zinc-700 transition-all cursor-pointer"
              >
                <BrainCircuit className="w-4 h-4 text-indigo-400" />
                <span>ML Model Analysis</span>
              </button>
            </div>
          </div>

          {/* Model Status Card */}
          <div className="bg-zinc-800/80 backdrop-blur-md rounded-2xl border border-zinc-700/80 p-5 lg:w-72 shrink-0 flex flex-col gap-3 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-indigo-300 uppercase tracking-wider flex items-center gap-1.5">
                <Award className="w-4 h-4 text-amber-400" />
                Best Model
              </span>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-950 text-emerald-300 border border-emerald-800">
                100,000 Samples
              </span>
            </div>
            <div>
              <p className="text-base font-bold text-white leading-snug">
                {bestModelName}
              </p>
              <p className="text-xs text-zinc-400 mt-0.5">
                R² = {modelMetrics?.models?.['Gradient Boosting Regressor']?.r2 ?? '0.9938'} &bull; MAE = ₹{modelMetrics?.models?.['Gradient Boosting Regressor']?.mae ?? '12.95'}
              </p>
            </div>
            <div className="pt-2 border-t border-zinc-700/60 flex items-center justify-between text-xs">
              <span className="text-zinc-400">AP LT-1 Slabs:</span>
              <span className="font-semibold text-emerald-400">Telescopic Mode</span>
            </div>
          </div>
        </div>
      </div>

      {/* 🌟 2. SUMMARY CARDS (KPIs): 4 Cards with Smooth Lift */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        {/* Card 1: Today's Consumption */}
        <div
          id="kpi-today-consumption"
          className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 shadow-xs p-5 sm:p-6 flex flex-col justify-between transition-all duration-200 hover:-tranzinc-y-1 hover:shadow-sm cursor-pointer group"
          onClick={() => onNavigate('daily')}
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Today&apos;s Consumption
            </span>
            <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center transition-transform group-hover:scale-110">
              <Zap className="w-5 h-5 fill-current" />
            </div>
          </div>
          <div>
            <div className="text-3xl font-bold text-zinc-900 dark:text-white tracking-tight">
              <AnimatedNumber value={todayUnits} decimals={2} />
              <span className="text-sm font-semibold text-zinc-500 dark:text-zinc-400 ml-1.5">kWh</span>
            </div>
            <div className="flex items-center gap-1.5 mt-2">
              {dayDifference > 0 ? (
                <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-amber-600 dark:text-amber-400">
                  <TrendingUp className="w-3.5 h-3.5" />
                  ↑ <AnimatedNumber value={Math.abs(dayPercentageChange)} decimals={1} />% from yesterday
                </span>
              ) : dayDifference < 0 ? (
                <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                  <TrendingDown className="w-3.5 h-3.5" />
                  ↓ <AnimatedNumber value={Math.abs(dayPercentageChange)} decimals={1} />% from yesterday
                </span>
              ) : (
                <span className="text-xs text-zinc-500 dark:text-zinc-400">
                  Consistent with yesterday
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Card 2: Average Daily Consumption */}
        <div
          id="kpi-avg-daily"
          className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 shadow-xs p-5 sm:p-6 flex flex-col justify-between transition-all duration-200 hover:-tranzinc-y-1 hover:shadow-sm cursor-pointer group"
          onClick={() => onNavigate('seven-day')}
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Average Daily Consumption
            </span>
            <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center transition-transform group-hover:scale-110">
              <Activity className="w-5 h-5" />
            </div>
          </div>
          <div>
            <div className="text-3xl font-bold text-zinc-900 dark:text-white tracking-tight">
              <AnimatedNumber value={avgDailyUnits} decimals={2} />
              <span className="text-sm font-semibold text-zinc-500 dark:text-zinc-400 ml-1.5">kWh/day</span>
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-2">
              Mean pace across recorded period
            </p>
          </div>
        </div>

        {/* Card 3: Projected Monthly Units */}
        <div
          id="kpi-projected-units"
          className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 shadow-xs p-5 sm:p-6 flex flex-col justify-between transition-all duration-200 hover:-tranzinc-y-1 hover:shadow-sm cursor-pointer group"
          onClick={() => onNavigate('forecast')}
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Projected Monthly Units
            </span>
            <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center transition-transform group-hover:scale-110">
              <Sparkles className="w-5 h-5" />
            </div>
          </div>
          <div>
            <div className="text-3xl font-bold text-zinc-900 dark:text-white tracking-tight">
              <AnimatedNumber value={projectedMonthlyUnits} decimals={2} />
              <span className="text-sm font-semibold text-zinc-500 dark:text-zinc-400 ml-1.5">kWh</span>
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-2">
              Extrapolated for 31-day cycle
            </p>
          </div>
        </div>

        {/* Card 4: Estimated Monthly Bill */}
        <div
          id="kpi-estimated-bill"
          className="bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 rounded-2xl shadow-sm p-5 sm:p-6 flex flex-col justify-between transition-all duration-200 hover:-tranzinc-y-1 hover:shadow-sm cursor-pointer group"
          onClick={() => onNavigate('predictor')}
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-100">
              Estimated Monthly Bill
            </span>
            <div className="w-10 h-10 rounded-xl bg-white/20 text-white flex items-center justify-center transition-transform group-hover:scale-110">
              <IndianRupee className="w-5 h-5" />
            </div>
          </div>
          <div>
            <div className="text-3xl font-extrabold text-white tracking-tight">
              <AnimatedCurrency value={estimatedMonthlyBill} />
            </div>
            <p className="text-xs text-emerald-100 mt-2 flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" />
              ML Net Bill &bull; AP Telescopic
            </p>
          </div>
        </div>
      </div>

      {/* 🌟 3. SMART ALERTS: Inline notification banner */}
      <div id="dashboard-smart-alerts">
        {!alertData ? null : alertData.status === 'UNUSUAL' ? (
          <div className="p-5 sm:p-6 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-800 text-rose-950 dark:text-rose-200 shadow-sm">
            <div className="flex items-center gap-2 mb-3">
              <AlertTriangle className="w-5 h-5 text-rose-600 dark:text-rose-400" />
              <h4 className="text-sm font-bold uppercase tracking-wider text-rose-800 dark:text-rose-300">⚠ Unusual Energy Consumption</h4>
            </div>
            <p className="text-sm mb-4 text-rose-700 dark:text-rose-300">Today&apos;s usage is significantly higher than your recent average.</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
              <div className="bg-white/50 dark:bg-black/20 p-3 rounded-xl border border-rose-200/50 dark:border-rose-900/50">
                <span className="text-[10px] font-semibold uppercase opacity-80 block mb-1 text-rose-800 dark:text-rose-300">Today&apos;s Usage</span>
                <span className="text-lg font-bold font-mono text-rose-900 dark:text-rose-100">{formatUnits(alertData.currentUsage, 2)} <span className="text-xs font-medium">kWh</span></span>
              </div>
              <div className="bg-white/50 dark:bg-black/20 p-3 rounded-xl border border-rose-200/50 dark:border-rose-900/50">
                <span className="text-[10px] font-semibold uppercase opacity-80 block mb-1 text-rose-800 dark:text-rose-300">Recent Average</span>
                <span className="text-lg font-bold font-mono text-rose-900 dark:text-rose-100">{formatUnits(alertData.recentAvg, 2)} <span className="text-xs font-medium">kWh</span></span>
              </div>
              <div className="bg-white/50 dark:bg-black/20 p-3 rounded-xl border border-rose-200/50 dark:border-rose-900/50">
                <span className="text-[10px] font-semibold uppercase opacity-80 block mb-1 text-rose-800 dark:text-rose-300">Difference</span>
                <span className="text-lg font-bold font-mono text-rose-900 dark:text-rose-100">{alertData.diff > 0 ? '+' : ''}{formatUnits(alertData.diff, 2)} <span className="text-xs font-medium">kWh</span></span>
              </div>
              <div className="bg-white/50 dark:bg-black/20 p-3 rounded-xl border border-rose-200/50 dark:border-rose-900/50">
                <span className="text-[10px] font-semibold uppercase opacity-80 block mb-1 text-rose-800 dark:text-rose-300">Percentage Increase</span>
                <span className="text-lg font-bold font-mono text-rose-900 dark:text-rose-100">{alertData.percentIncrease > 0 ? '+' : ''}{formatUnits(alertData.percentIncrease, 1)}%</span>
              </div>
            </div>
          </div>
        ) : alertData.status === 'HIGH' ? (
          <div className="p-5 sm:p-6 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-amber-950 dark:text-amber-200 shadow-sm">
            <div className="flex items-center gap-2 mb-3">
              <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400" />
              <h4 className="text-sm font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">⚠ High Energy Consumption</h4>
            </div>
            <p className="text-sm mb-4 text-amber-700 dark:text-amber-300">Today&apos;s usage is considerably higher than your recent average.</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
              <div className="bg-white/50 dark:bg-black/20 p-3 rounded-xl border border-amber-200/50 dark:border-amber-900/50">
                <span className="text-[10px] font-semibold uppercase opacity-80 block mb-1 text-amber-800 dark:text-amber-300">Today&apos;s Usage</span>
                <span className="text-lg font-bold font-mono text-amber-900 dark:text-amber-100">{formatUnits(alertData.currentUsage, 2)} <span className="text-xs font-medium">kWh</span></span>
              </div>
              <div className="bg-white/50 dark:bg-black/20 p-3 rounded-xl border border-amber-200/50 dark:border-amber-900/50">
                <span className="text-[10px] font-semibold uppercase opacity-80 block mb-1 text-amber-800 dark:text-amber-300">Recent Average</span>
                <span className="text-lg font-bold font-mono text-amber-900 dark:text-amber-100">{formatUnits(alertData.recentAvg, 2)} <span className="text-xs font-medium">kWh</span></span>
              </div>
              <div className="bg-white/50 dark:bg-black/20 p-3 rounded-xl border border-amber-200/50 dark:border-amber-900/50">
                <span className="text-[10px] font-semibold uppercase opacity-80 block mb-1 text-amber-800 dark:text-amber-300">Difference</span>
                <span className="text-lg font-bold font-mono text-amber-900 dark:text-amber-100">{alertData.diff > 0 ? '+' : ''}{formatUnits(alertData.diff, 2)} <span className="text-xs font-medium">kWh</span></span>
              </div>
              <div className="bg-white/50 dark:bg-black/20 p-3 rounded-xl border border-amber-200/50 dark:border-amber-900/50">
                <span className="text-[10px] font-semibold uppercase opacity-80 block mb-1 text-amber-800 dark:text-amber-300">Percentage Increase</span>
                <span className="text-lg font-bold font-mono text-amber-900 dark:text-amber-100">{alertData.percentIncrease > 0 ? '+' : ''}{formatUnits(alertData.percentIncrease, 1)}%</span>
              </div>
            </div>
          </div>
        ) : alertData.status === 'INCREASING' ? (
          <div className="p-5 sm:p-6 rounded-2xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 text-blue-950 dark:text-blue-200 shadow-sm">
            <div className="flex items-center gap-2 mb-3">
              <TrendingUp className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              <h4 className="text-sm font-bold uppercase tracking-wider text-blue-800 dark:text-blue-300">↗ Increasing Energy Consumption</h4>
            </div>
            <p className="text-sm mb-4 text-blue-700 dark:text-blue-300">Your current consumption is trending above your recent average.</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
              <div className="bg-white/50 dark:bg-black/20 p-3 rounded-xl border border-blue-200/50 dark:border-blue-900/50">
                <span className="text-[10px] font-semibold uppercase opacity-80 block mb-1 text-blue-800 dark:text-blue-300">Today&apos;s Usage</span>
                <span className="text-lg font-bold font-mono text-blue-900 dark:text-blue-100">{formatUnits(alertData.currentUsage, 2)} <span className="text-xs font-medium">kWh</span></span>
              </div>
              <div className="bg-white/50 dark:bg-black/20 p-3 rounded-xl border border-blue-200/50 dark:border-blue-900/50">
                <span className="text-[10px] font-semibold uppercase opacity-80 block mb-1 text-blue-800 dark:text-blue-300">Recent Average</span>
                <span className="text-lg font-bold font-mono text-blue-900 dark:text-blue-100">{formatUnits(alertData.recentAvg, 2)} <span className="text-xs font-medium">kWh</span></span>
              </div>
              <div className="bg-white/50 dark:bg-black/20 p-3 rounded-xl border border-blue-200/50 dark:border-blue-900/50">
                <span className="text-[10px] font-semibold uppercase opacity-80 block mb-1 text-blue-800 dark:text-blue-300">Difference</span>
                <span className="text-lg font-bold font-mono text-blue-900 dark:text-blue-100">{alertData.diff > 0 ? '+' : ''}{formatUnits(alertData.diff, 2)} <span className="text-xs font-medium">kWh</span></span>
              </div>
              <div className="bg-white/50 dark:bg-black/20 p-3 rounded-xl border border-blue-200/50 dark:border-blue-900/50">
                <span className="text-[10px] font-semibold uppercase opacity-80 block mb-1 text-blue-800 dark:text-blue-300">Percentage Increase</span>
                <span className="text-lg font-bold font-mono text-blue-900 dark:text-blue-100">{alertData.percentIncrease > 0 ? '+' : ''}{formatUnits(alertData.percentIncrease, 1)}%</span>
              </div>
            </div>
          </div>
        ) : (
          <div className="p-5 sm:p-6 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-950 dark:text-emerald-200 shadow-sm">
            <div className="flex items-center gap-2 mb-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              <h4 className="text-sm font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">✓ Energy Usage Normal</h4>
            </div>
            <p className="text-sm mb-4 text-emerald-700 dark:text-emerald-300">Your current consumption is within your recent usage pattern.</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
              <div className="bg-white/50 dark:bg-black/20 p-3 rounded-xl border border-emerald-200/50 dark:border-emerald-900/50">
                <span className="text-[10px] font-semibold uppercase opacity-80 block mb-1 text-emerald-800 dark:text-emerald-300">Today&apos;s Usage</span>
                <span className="text-lg font-bold font-mono text-emerald-900 dark:text-emerald-100">{formatUnits(alertData.currentUsage, 2)} <span className="text-xs font-medium">kWh</span></span>
              </div>
              <div className="bg-white/50 dark:bg-black/20 p-3 rounded-xl border border-emerald-200/50 dark:border-emerald-900/50">
                <span className="text-[10px] font-semibold uppercase opacity-80 block mb-1 text-emerald-800 dark:text-emerald-300">Recent Average</span>
                <span className="text-lg font-bold font-mono text-emerald-900 dark:text-emerald-100">{formatUnits(alertData.recentAvg, 2)} <span className="text-xs font-medium">kWh</span></span>
              </div>
              <div className="bg-white/50 dark:bg-black/20 p-3 rounded-xl border border-emerald-200/50 dark:border-emerald-900/50">
                <span className="text-[10px] font-semibold uppercase opacity-80 block mb-1 text-emerald-800 dark:text-emerald-300">Difference</span>
                <span className="text-lg font-bold font-mono text-emerald-900 dark:text-emerald-100">{alertData.diff > 0 ? '+' : ''}{formatUnits(alertData.diff, 2)} <span className="text-xs font-medium">kWh</span></span>
              </div>
              <div className="bg-white/50 dark:bg-black/20 p-3 rounded-xl border border-emerald-200/50 dark:border-emerald-900/50">
                <span className="text-[10px] font-semibold uppercase opacity-80 block mb-1 text-emerald-800 dark:text-emerald-300">Percentage Change</span>
                <span className="text-lg font-bold font-mono text-emerald-900 dark:text-emerald-100">{alertData.percentIncrease > 0 ? '+' : ''}{formatUnits(alertData.percentIncrease, 1)}%</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 🌟 SMART CONSUMPTION PREDICTION (New Section) */}
      <div id="dashboard-smart-prediction" className="bg-zinc-900 dark:bg-zinc-950 text-white rounded-2xl border border-zinc-800 shadow-sm p-6 sm:p-8 flex flex-col gap-6 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-blue-500/10 dark:bg-blue-500/15 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20"></div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-zinc-800 gap-3 relative z-10">
          <div>
            <div className="flex items-center gap-2">
              <span className="flex h-2 w-2 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
              </span>
              <span className="text-xs font-bold text-blue-400 uppercase tracking-widest flex items-center gap-1.5">
                <BrainCircuit className="w-3.5 h-3.5" />
                Live Tracking Prediction
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight mt-0.5">
              SMART CONSUMPTION PREDICTION
            </h2>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 relative z-10">
          {/* Current Consumption */}
          <div className="bg-zinc-800/80 rounded-2xl border border-zinc-700/80 p-5 flex flex-col justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-zinc-400 mb-2">Current Consumption</span>
            <div>
              <div className="text-2xl font-extrabold text-white tracking-tight">
                {formatUnits(todayUnits, 2)} <span className="text-sm text-zinc-400">kWh</span>
              </div>
              <p className="text-xs text-zinc-500 mt-1">Today&apos;s Units</p>
            </div>
          </div>
          
          {/* Average Daily */}
          <div className="bg-zinc-800/80 rounded-2xl border border-zinc-700/80 p-5 flex flex-col justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-zinc-400 mb-2">Daily Average</span>
            <div>
              <div className="text-2xl font-extrabold text-white tracking-tight">
                {formatUnits(avgDailyUnits, 2)} <span className="text-sm text-zinc-400">kWh/day</span>
              </div>
              <p className="text-xs text-zinc-500 mt-1">Mean pace</p>
            </div>
          </div>

          {/* Calculated Monthly Projection */}
          <div className="bg-zinc-800/80 rounded-2xl border border-zinc-700/80 p-5 flex flex-col justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-400 mb-2">Calculated Projection</span>
            <div>
              <div className="text-2xl font-extrabold text-emerald-400 tracking-tight">
                {formatUnits(projectedMonthlyUnits, 2)} <span className="text-sm text-emerald-500/70">kWh</span>
              </div>
              <p className="text-[10px] text-zinc-400 mt-2 leading-tight border-t border-zinc-700/50 pt-2">
                Calculated projection uses the current daily consumption rate.
              </p>
            </div>
          </div>

          {/* ML Prediction */}
          <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-blue-500/40 p-5 flex flex-col justify-between shadow-sm shadow-blue-950/50">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-300 mb-2">ML Prediction</span>
            <div>
              {isLiveMLFetching ? (
                <div className="text-lg font-normal text-blue-200 animate-pulse py-1">Predicting...</div>
              ) : liveMLPrediction ? (
                <>
                  <div className="text-2xl font-extrabold text-white tracking-tight">
                    {formatUnits(liveMLPrediction.predictedMonthlyUnits, 2)} <span className="text-sm text-blue-200">kWh</span>
                  </div>
                  <p className="text-[10px] text-blue-200 mt-2 leading-tight border-t border-blue-500/30 pt-2">
                    ML prediction is generated by the trained {liveMLPrediction.modelUsed || 'Gradient Boosting Regressor'}.
                  </p>
                </>
              ) : (
                <div className="text-sm font-medium text-blue-200">Insufficient history (Need ≥2 logs)</div>
              )}
            </div>
          </div>
        </div>

        {liveMLPrediction && !isLiveMLFetching && (
          <div className="bg-zinc-950/60 rounded-xl border border-zinc-800 p-5 flex items-center justify-between mt-2 relative z-10 flex-col sm:flex-row gap-3">
            <div className="flex items-center gap-2">
              <IndianRupee className="w-5 h-5 text-emerald-400" />
              <span className="text-sm text-zinc-300 font-semibold uppercase tracking-wider">Predicted Monthly Bill (ML Net Bill)</span>
            </div>
            <div className="text-2xl sm:text-3xl font-extrabold text-emerald-400 tracking-tight">
              {formatCurrency(liveMLPrediction.predictedMonthlyBill)}
            </div>
          </div>
        )}
      </div>
      
      {/* WHAT IF SIMULATOR */}
      {result && <WhatIfSimulator result={result} />}

      {/* ENERGY ADVISOR */}
      <EnergyAdvisor result={result} trackingMetrics={trackingMetrics} dailyLogs={dailyLogs} />

      {/* 🌟 4. YESTERDAY VS TODAY DUAL CARDS & QUICK PREDICTOR PREVIEW */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column (2 cols): Yesterday vs Today Visual Comparison */}
        <div className="lg:col-span-2 bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 shadow-xs p-6 flex flex-col justify-between gap-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-zinc-100 dark:border-zinc-800 pb-3">
            <div>
              <h3 className="text-base font-bold text-zinc-900 dark:text-white flex items-center gap-2">
                <Activity className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                Day-over-Day Consumption Comparison
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Direct comparative differential between consecutive recording dates
              </p>
            </div>
            <button
              onClick={() => onNavigate('daily')}
              className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1 self-start sm:self-auto cursor-pointer"
            >
              <span>Add Meter Entry</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Yesterday Card */}
            <div className="p-5 rounded-xl bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200 dark:border-zinc-700/60 flex flex-col justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                YESTERDAY
              </span>
              <div className="mt-3">
                <span className="text-3xl sm:text-4xl font-light text-zinc-800 dark:text-zinc-100">
                  {formatUnits(yesterdayUnits, 2)}
                </span>
                <span className="text-sm font-semibold text-zinc-400 ml-1.5">kWh</span>
              </div>
              <span className="text-[11px] text-zinc-400 dark:text-zinc-500 mt-2 block">
                Preceding reading baseline
              </span>
            </div>

            {/* Today Card */}
            <div className="p-5 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 flex flex-col justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                TODAY
              </span>
              <div className="mt-3">
                <span className="text-3xl sm:text-4xl font-bold text-emerald-950 dark:text-emerald-100">
                  {formatUnits(todayUnits, 2)}
                </span>
                <span className="text-sm font-semibold text-emerald-700 dark:text-emerald-400 ml-1.5">kWh</span>
              </div>
              <span className="text-[11px] text-emerald-700/80 dark:text-emerald-400/80 mt-2 block">
                Current active meter units
              </span>
            </div>
          </div>

          {/* Differential Bar */}
          <div className="p-4 rounded-xl bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-3">
              <span className="font-semibold text-zinc-700 dark:text-zinc-300">Variance:</span>
              <span
                className={`font-mono font-bold text-sm px-2.5 py-1 rounded-md ${
                  dayDifference > 0
                    ? 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200 border border-amber-300 dark:border-amber-800'
                    : dayDifference < 0
                    ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-800'
                    : 'bg-zinc-200 text-zinc-800 dark:bg-zinc-700 dark:text-zinc-200'
                }`}
              >
                {dayDifference >= 0 ? `+${formatUnits(dayDifference, 2)}` : formatUnits(dayDifference, 2)} kWh
              </span>
              <span className="font-mono text-xs text-zinc-600 dark:text-zinc-400">
                ({dayPercentageChange >= 0 ? `+${dayPercentageChange.toFixed(1)}%` : `${dayPercentageChange.toFixed(1)}%`})
              </span>
            </div>

            <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
              {dayDifference > 0 ? 'Usage expanded compared to prior day' : 'Usage optimized compared to prior day'}
            </span>
          </div>
        </div>

        {/* Right Column (1 col): AP Tariff & ML Dual-Engine Box */}
        <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 shadow-xs p-6 flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <div className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                <BrainCircuit className="w-4 h-4" />
              </div>
              <h3 className="text-base font-bold text-zinc-900 dark:text-white">
                Dual Engine Architecture
              </h3>
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
              Combines official Andhra Pradesh LT-1 statutory telescopic tariffs with trained Gradient Boosting Machine Learning.
            </p>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="p-3 rounded-lg bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200 dark:border-zinc-700/60 flex justify-between items-center">
              <span className="text-zinc-600 dark:text-zinc-400">Rule-Based Slabs:</span>
              <span className="font-bold text-zinc-900 dark:text-zinc-100">0 to &gt;400 kWh</span>
            </div>
            <div className="p-3 rounded-lg bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200 dark:border-zinc-700/60 flex justify-between items-center">
              <span className="text-zinc-600 dark:text-zinc-400">ML Model R²:</span>
              <span className="font-bold text-emerald-600 dark:text-emerald-400">99.38% Accuracy</span>
            </div>
            <div className="p-3 rounded-lg bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200 dark:border-zinc-700/60 flex justify-between items-center">
              <span className="text-zinc-600 dark:text-zinc-400">Fixed & Duty Charges:</span>
              <span className="font-bold text-blue-600 dark:text-blue-400">Included in Net Bill</span>
            </div>
          </div>

          <button
            onClick={() => onNavigate('validation')}
            className="w-full py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-white text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
          >
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>Validate Model vs. Tariff</span>
          </button>
        </div>
      </div>

      {/* 🌟 5. BENTO NAVIGATION GRID TO ALL MODULES */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
        {/* Module 1: Bill Prediction */}
        <div
          onClick={() => onNavigate('predictor')}
          className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 p-5 flex flex-col justify-between hover:border-emerald-500/50 hover:shadow-sm transition-all duration-200 cursor-pointer group"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center transition-transform group-hover:scale-110">
              <Zap className="w-5 h-5 fill-current" />
            </div>
            <ArrowRight className="w-4 h-4 text-zinc-400 group-hover:text-emerald-500 transition-colors" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-zinc-900 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
              Bill Predictor Engine
            </h4>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 leading-relaxed">
              Calculate exact statutory energy bills and generate 31-day ML machine learning projections.
            </p>
          </div>
        </div>

        {/* Module 2: Daily Tracking */}
        <div
          onClick={() => onNavigate('daily')}
          className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 p-5 flex flex-col justify-between hover:border-amber-500/50 hover:shadow-sm transition-all duration-200 cursor-pointer group"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center transition-transform group-hover:scale-110">
              <CalendarDays className="w-5 h-5" />
            </div>
            <ArrowRight className="w-4 h-4 text-zinc-400 group-hover:text-amber-500 transition-colors" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-zinc-900 dark:text-white group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors">
              Daily Energy Tracking
            </h4>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 leading-relaxed">
              Log daily meter units into local persistence, track day-over-day changes and inspect consumption charts.
            </p>
          </div>
        </div>

        {/* Module 3: 7-Day Analysis */}
        <div
          onClick={() => onNavigate('seven-day')}
          className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 p-5 flex flex-col justify-between hover:border-blue-500/50 hover:shadow-sm transition-all duration-200 cursor-pointer group"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center transition-transform group-hover:scale-110">
              <Activity className="w-5 h-5" />
            </div>
            <ArrowRight className="w-4 h-4 text-zinc-400 group-hover:text-blue-500 transition-colors" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-zinc-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
              7-Day Energy Analysis
            </h4>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 leading-relaxed">
              Dynamic rolling 7-day average, peak usage detection, rate of change, and smart high-load alerts.
            </p>
          </div>
        </div>

        {/* Module 4: Energy Forecast */}
        <div
          onClick={() => onNavigate('forecast')}
          className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 p-5 flex flex-col justify-between hover:border-indigo-500/50 hover:shadow-sm transition-all duration-200 cursor-pointer group"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center transition-transform group-hover:scale-110">
              <Sparkles className="w-5 h-5" />
            </div>
            <ArrowRight className="w-4 h-4 text-zinc-400 group-hover:text-indigo-500 transition-colors" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-zinc-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
              Monthly Energy Forecast
            </h4>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 leading-relaxed">
              Cumulative month burn-rate graph, slab category threshold crossing warnings, and pace calculations.
            </p>
          </div>
        </div>

        {/* Module 5: ML Model Analysis */}
        <div
          onClick={() => onNavigate('analysis')}
          className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 p-5 flex flex-col justify-between hover:border-emerald-500/50 hover:shadow-sm transition-all duration-200 cursor-pointer group"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center transition-transform group-hover:scale-110">
              <BarChart3 className="w-5 h-5" />
            </div>
            <ArrowRight className="w-4 h-4 text-zinc-400 group-hover:text-emerald-500 transition-colors" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-zinc-900 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
              ML Model Benchmarks
            </h4>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 leading-relaxed">
              Gradient Boosting vs Random Forest vs Linear Regression evaluations, MAE/RMSE comparisons, and features.
            </p>
          </div>
        </div>

        {/* Module 6: Executive Reports */}
        <div
          onClick={() => onNavigate('report')}
          className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 p-5 flex flex-col justify-between hover:border-purple-500/50 hover:shadow-sm transition-all duration-200 cursor-pointer group"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center transition-transform group-hover:scale-110">
              <FileText className="w-5 h-5" />
            </div>
            <ArrowRight className="w-4 h-4 text-zinc-400 group-hover:text-purple-500 transition-colors" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-zinc-900 dark:text-white group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors">
              Executive PDF Reports
            </h4>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 leading-relaxed">
              Printable and high-resolution PDF download of complete energy intelligence metrics and billing breakdowns.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
