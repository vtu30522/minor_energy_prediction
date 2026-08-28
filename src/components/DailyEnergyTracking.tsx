import React, { useState, useEffect, useMemo } from 'react';
import {
  ResponsiveContainer,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
  Area,
  ComposedChart
} from 'recharts';
import {
  Calendar,
  Zap,
  TrendingUp,
  TrendingDown,
  CheckCircle2,
  Trash2,
  Bell,
  ArrowRight,
  Flame,
  Activity,
  History,
  Sparkles,
  Info,
  LineChart as LineChartIcon,
  CalendarDays,
  Minus,
  BrainCircuit,
  Cpu,
  Loader2
} from 'lucide-react';
import { StateCode, SubsidyOption, DailyLogEntry, DailyComparisonResult } from '../types';
import {
  calculateDailyTrackingMetrics,
  fetchMLPredictionForDailyHistory,
  DailyTrackingMetrics,
  ConnectedMLTrackingPrediction
} from '../utils/dailyAnalytics';

const STORAGE_KEY = 'smart_energy_daily_logs_v1';

function getTodayString(): string {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatDateDisplay(dateStr: string): string {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length === 3) {
    return `${parts[2]}-${parts[1]}-${parts[0]}`;
  }
  return dateStr;
}

interface DailyEnergyTrackingProps {
  onNavigateToSevenDay?: () => void;
}

export function DailyEnergyTracking({ onNavigateToSevenDay }: DailyEnergyTrackingProps = {}) {
  // Form State
  const [selectedDate, setSelectedDate] = useState<string>(getTodayString());
  const [unitsInput, setUnitsInput] = useState<string>('');
  const [stateCode, setStateCode] = useState<StateCode>('AP');
  const [subsidy, setSubsidy] = useState<SubsidyOption>('Yes');
  const [isSaving, setIsSaving] = useState<boolean>(false);

  // Logs state
  const [dailyLogs, setDailyLogs] = useState<DailyLogEntry[]>([]);
  const [, setLastSavedId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState<string | null>(null);

  // Connected ML Prediction State
  const [mlTrackingPrediction, setMlTrackingPrediction] = useState<ConnectedMLTrackingPrediction | null>(null);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed: DailyLogEntry[] = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          const sorted = parsed.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
          setDailyLogs(sorted);
        }
      }
    } catch (e) {
      console.error('Failed to load daily logs from localStorage:', e);
    }
  }, []);

  const persistLogs = (logs: DailyLogEntry[]) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(logs));
      setDailyLogs(logs);
    } catch (e) {
      console.error('Failed to save daily logs to localStorage:', e);
    }
  };

  const todayStr = getTodayString();
  const isTodayRecorded = useMemo(() => {
    return dailyLogs.some((entry) => entry.date === todayStr);
  }, [dailyLogs, todayStr]);

  const trackingMetrics: DailyTrackingMetrics | null = useMemo(() => {
    return calculateDailyTrackingMetrics(dailyLogs);
  }, [dailyLogs]);

  useEffect(() => {
    let isCancelled = false;

    async function loadMLPrediction() {
      if (!trackingMetrics || !trackingMetrics.hasSufficientHistory) {
        setMlTrackingPrediction(null);
        return;
      }

      try {
        const result = await fetchMLPredictionForDailyHistory(trackingMetrics);
        if (!isCancelled && result) {
          setMlTrackingPrediction(result);
        }
      } catch (err) {
        console.warn('Error fetching connected ML prediction for daily logs:', err);
      }
    }

    loadMLPrediction();

    return () => {
      isCancelled = true;
    };
  }, [trackingMetrics]);

  const comparisonResult: DailyComparisonResult | null = useMemo(() => {
    if (dailyLogs.length === 0) return null;

    const currentEntry = dailyLogs.find((l) => l.date === selectedDate) || dailyLogs[0];
    if (!currentEntry) return null;

    const currentDateMs = new Date(currentEntry.date).getTime();
    const olderEntries = dailyLogs
      .filter((l) => new Date(l.date).getTime() < currentDateMs)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    if (olderEntries.length === 0) {
      return {
        hasYesterday: false,
        todayUnits: currentEntry.meter_units,
      };
    }

    const prevEntry = olderEntries[0];
    const diff = currentEntry.meter_units - prevEntry.meter_units;
    const pct = prevEntry.meter_units > 0 ? (diff / prevEntry.meter_units) * 100 : 0;
    const isHigh = diff > 0 && (pct >= 20 || diff >= 25);

    let changeType: 'increase' | 'decrease' | 'unchanged' = 'unchanged';
    if (diff > 0) changeType = 'increase';
    else if (diff < 0) changeType = 'decrease';

    return {
      hasYesterday: true,
      yesterdayUnits: prevEntry.meter_units,
      todayUnits: currentEntry.meter_units,
      difference: diff,
      percentageChange: pct,
      changeType,
      isHighConsumptionAlert: isHigh,
    };
  }, [dailyLogs, selectedDate]);

  const chronologicalLogs = useMemo(() => {
    return [...dailyLogs].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }, [dailyLogs]);

  const graphData = useMemo(() => {
    return chronologicalLogs.map((entry) => {
      const parts = entry.date.split('-');
      const shortFormatted = parts.length === 3 ? `${parts[2]}/${parts[1]}` : entry.date;
      return {
        date: entry.date,
        displayDate: formatDateDisplay(entry.date),
        shortDate: shortFormatted,
        units: Number(entry.meter_units),
        state: entry.state,
        subsidy: entry.subsidy_available,
      };
    });
  }, [chronologicalLogs]);

  const averageDailyUnits = useMemo(() => {
    if (dailyLogs.length === 0) return 0;
    const sum = dailyLogs.reduce((acc, curr) => acc + (Number(curr.meter_units) || 0), 0);
    return sum / dailyLogs.length;
  }, [dailyLogs]);

  const highestConsumptionDay = useMemo(() => {
    if (dailyLogs.length === 0) return null;
    return dailyLogs.reduce((max, curr) => (curr.meter_units > max.meter_units ? curr : max), dailyLogs[0]);
  }, [dailyLogs]);

  const lowestConsumptionDay = useMemo(() => {
    if (dailyLogs.length === 0) return null;
    return dailyLogs.reduce((min, curr) => (curr.meter_units < min.meter_units ? curr : min), dailyLogs[0]);
  }, [dailyLogs]);

  const sevenDaySummary = useMemo(() => {
    if (chronologicalLogs.length < 7) return null;
    const last7 = chronologicalLogs.slice(-7);
    const totalUnits = last7.reduce((sum, item) => sum + item.meter_units, 0);
    const avgUnits = totalUnits / 7;
    const maxEntry = last7.reduce((max, curr) => (curr.meter_units > max.meter_units ? curr : max), last7[0]);
    const minEntry = last7.reduce((min, curr) => (curr.meter_units < min.meter_units ? curr : min), last7[0]);

    let prior7Total: number | null = null;
    let changeVsPrior7Pct: number | null = null;
    if (chronologicalLogs.length >= 14) {
      const prior7 = chronologicalLogs.slice(-14, -7);
      prior7Total = prior7.reduce((sum, item) => sum + item.meter_units, 0);
      if (prior7Total > 0) {
        changeVsPrior7Pct = ((totalUnits - prior7Total) / prior7Total) * 100;
      }
    }

    return {
      count: 7,
      startDate: last7[0].date,
      endDate: last7[last7.length - 1].date,
      totalUnits,
      avgUnits,
      maxEntry,
      minEntry,
      prior7Total,
      changeVsPrior7Pct,
    };
  }, [chronologicalLogs]);

  const formatUnits = (num: number | null | undefined, decimals = 2) => {
    if (num === null || num === undefined || isNaN(num) || !isFinite(num)) return '0';
    return Number.isInteger(num) ? num.toString() : num.toFixed(decimals);
  };

  const formatCurrency = (amount: number | null | undefined) => {
    if (amount === null || amount === undefined || isNaN(amount) || !isFinite(amount)) return '₹0.00';
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 2,
    }).format(amount);
  };

  const handleSaveUsage = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSaveSuccessMsg(null);
    setIsSaving(true);

    const units = parseFloat(unitsInput);
    if (isNaN(units) || units < 0) {
      setFormError('Please enter a valid non-negative meter unit value (e.g. 12.5 or 100).');
      setIsSaving(false);
      return;
    }

    if (!selectedDate) {
      setFormError('Please select a valid date.');
      setIsSaving(false);
      return;
    }

    const existingIndex = dailyLogs.findIndex((l) => l.date === selectedDate);
    const newEntry: DailyLogEntry = {
      id: existingIndex >= 0 ? dailyLogs[existingIndex].id : `log_${Date.now()}`,
      date: selectedDate,
      meter_units: units,
      state: stateCode,
      subsidy_available: subsidy,
      createdAt: new Date().toISOString(),
    };

    let updatedList: DailyLogEntry[];
    if (existingIndex >= 0) {
      updatedList = [...dailyLogs];
      updatedList[existingIndex] = newEntry;
    } else {
      updatedList = [newEntry, ...dailyLogs];
    }

    updatedList.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    setTimeout(() => {
      persistLogs(updatedList);
      setLastSavedId(newEntry.id);
      setIsSaving(false);
      setSaveSuccessMsg(`Energy usage of ${units} units for ${formatDateDisplay(selectedDate)} recorded successfully.`);
    }, 200);
  };

  const handleDeleteLog = (id: string) => {
    const updated = dailyLogs.filter((l) => l.id !== id);
    persistLogs(updated);
  };

  const handleSelectLogToEdit = (entry: DailyLogEntry) => {
    setSelectedDate(entry.date);
    setUnitsInput(entry.meter_units.toString());
    setStateCode(entry.state);
    setSubsidy(entry.subsidy_available);
    setSaveSuccessMsg(null);
    setFormError(null);
  };

  return (
    <div id="daily-energy-tracking-container" className="w-full flex flex-col gap-6 sm:gap-8">
      {/* 🔔 1. DAILY REMINDER / STATUS ALERT BANNER */}
      <div id="daily-status-banner">
        {isTodayRecorded ? (
          <div className="p-4 sm:p-5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/80 text-emerald-950 dark:text-emerald-100 flex items-start sm:items-center justify-between gap-4 shadow-xs">
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm sm:text-base font-bold text-emerald-950 dark:text-emerald-100">
                  Today&apos;s energy usage has been recorded successfully.
                </h3>
                <p className="text-xs text-emerald-800/90 dark:text-emerald-300 mt-0.5">
                  Your consumption for today ({formatDateDisplay(todayStr)}) is logged and actively synchronized with your historical forecast.
                </p>
              </div>
            </div>
            <span className="hidden md:inline-flex px-3 py-1 rounded-full text-xs font-bold bg-emerald-200/80 dark:bg-emerald-900/60 text-emerald-900 dark:text-emerald-200">
              Recorded Today
            </span>
          </div>
        ) : (
          <div className="p-4 sm:p-5 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800/80 text-amber-950 dark:text-amber-100 flex items-start sm:items-center justify-between gap-4 shadow-xs">
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-2xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-xs">
                <Bell className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm sm:text-base font-bold text-amber-950 dark:text-amber-100">
                  Please enter today&apos;s electricity consumption.
                </h3>
                <p className="text-xs text-amber-900/90 dark:text-amber-300 mt-0.5">
                  Keep your daily burn rate and monthly forecast accurate by logging today&apos;s meter units below.
                </p>
              </div>
            </div>
            <span className="hidden md:inline-flex px-3 py-1 rounded-full text-xs font-bold bg-amber-200 dark:bg-amber-900/60 text-amber-900 dark:text-amber-200">
              Pending Entry
            </span>
          </div>
        )}
      </div>

      {/* ⚠️ 2. HIGH USAGE ALERT BANNER (Conditional) */}
      {comparisonResult?.isHighConsumptionAlert && comparisonResult.hasYesterday && (
        <div id="high-energy-consumption-alert" className="p-4 sm:p-5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-800 text-rose-950 dark:text-rose-100 flex items-start gap-3.5 shadow-xs">
          <div className="w-10 h-10 rounded-2xl bg-rose-600 text-white flex items-center justify-center shrink-0 mt-0.5 shadow-xs">
            <Flame className="w-5 h-5" />
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <h3 className="text-sm sm:text-base font-bold text-rose-900 dark:text-rose-200 uppercase tracking-tight">
                High Energy Consumption Alert
              </h3>
              <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-rose-600 text-white">
                +{comparisonResult.percentageChange?.toFixed(1)}% vs. Yesterday
              </span>
            </div>
            <p className="text-xs text-rose-900/90 dark:text-rose-300 mt-1 leading-relaxed">
              Today&apos;s recorded consumption of <strong>{comparisonResult.todayUnits} units</strong> is significantly higher than yesterday ({comparisonResult.yesterdayUnits} units). 
              Difference: <strong className="text-rose-700 dark:text-rose-300">+{comparisonResult.difference} units</strong> (+{comparisonResult.percentageChange?.toFixed(1)}%). 
              Check for continuous air conditioning or heavy appliances.
            </p>
          </div>
        </div>
      )}

      {/* 📊 3. MAIN SECTION: INPUT FORM & YESTERDAY COMPARISON */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
        {/* Left Column: Daily Input Form */}
        <div className="lg:col-span-5 bg-white dark:bg-zinc-900 rounded-2xl p-6 sm:p-7 border border-zinc-200/80 dark:border-zinc-800 shadow-xs">
          <div className="flex items-center gap-2 pb-4 border-b border-zinc-100 dark:border-zinc-800">
            <div className="w-8 h-8 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 flex items-center justify-center">
              <Calendar className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-zinc-900 dark:text-white">
                Daily Energy Tracking
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Log single-day meter readings directly
              </p>
            </div>
          </div>

          <form onSubmit={handleSaveUsage} className="flex flex-col gap-4 mt-5">
            {/* Today's Date */}
            <div>
              <label htmlFor="daily-date-input" className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5">
                Reading Date
              </label>
              <div className="relative">
                <input
                  id="daily-date-input"
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/80 text-sm font-medium text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                  required
                />
              </div>
              <span className="text-[11px] text-zinc-400 mt-1 block">
                Defaults to today ({formatDateDisplay(todayStr)})
              </span>
            </div>

            {/* Today's Meter Units */}
            <div>
              <label htmlFor="daily-units-input" className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5">
                Meter Units Consumed (kWh)
              </label>
              <div className="relative">
                <input
                  id="daily-units-input"
                  type="number"
                  step="any"
                  min="0"
                  placeholder="e.g. 12.5"
                  value={unitsInput}
                  onChange={(e) => setUnitsInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/80 text-sm font-medium text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-emerald-500 pr-14 font-mono"
                  required
                />
                <span className="absolute right-3.5 top-2.5 text-xs font-semibold text-zinc-400">
                  kWh
                </span>
              </div>
            </div>

            {/* State */}
            <div>
              <label htmlFor="daily-state-select" className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5">
                State Jurisdiction
              </label>
              <select
                id="daily-state-select"
                value={stateCode}
                onChange={(e) => setStateCode(e.target.value as StateCode)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/80 text-sm font-medium text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-emerald-500 cursor-pointer"
              >
                <option value="AP">Andhra Pradesh (AP)</option>
                <option value="TN">Tamil Nadu (TN)</option>
              </select>
            </div>

            {/* Government Subsidy */}
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5">
                Government Subsidy
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  id="daily-subsidy-yes-btn"
                  onClick={() => setSubsidy('Yes')}
                  className={`py-2 px-3 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                    subsidy === 'Yes'
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                      : 'bg-zinc-50 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100'
                  }`}
                >
                  Yes (Subsidized)
                </button>
                <button
                  type="button"
                  id="daily-subsidy-no-btn"
                  onClick={() => setSubsidy('No')}
                  className={`py-2 px-3 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                    subsidy === 'No'
                      ? 'bg-zinc-900 dark:bg-zinc-700 text-white border-zinc-900 dark:border-zinc-700 shadow-xs'
                      : 'bg-zinc-50 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100'
                  }`}
                >
                  No (Standard)
                </button>
              </div>
            </div>

            {formError && (
              <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs font-medium">
                {formError}
              </div>
            )}

            {saveSuccessMsg && (
              <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs font-medium flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>{saveSuccessMsg}</span>
              </div>
            )}

            {/* Submit Button */}
            <button
              id="save-todays-usage-btn"
              type="submit"
              disabled={isSaving}
              className="mt-2 w-full py-3.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs uppercase tracking-wider transition-all shadow-sm shadow-emerald-600/30 cursor-pointer flex items-center justify-center gap-2 disabled:opacity-75"
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Saving Reading...
                </>
              ) : (
                <>
                  <Zap className="w-4 h-4 fill-current" />
                  SAVE TODAY&apos;S USAGE
                </>
              )}
            </button>
          </form>
        </div>

        {/* Right Column: Yesterday Comparison Box & Stats */}
        <div className="lg:col-span-7 flex flex-col gap-6">
          {/* CONSUMPTION COMPARISON CARD */}
          <div id="consumption-comparison-card" className="bg-white dark:bg-zinc-900 rounded-2xl p-6 sm:p-7 border border-zinc-200/80 dark:border-zinc-800 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-zinc-100 dark:border-zinc-800 gap-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400 flex items-center justify-center">
                  <Activity className="w-4 h-4" />
                </div>
                <h3 className="text-base font-bold text-zinc-900 dark:text-white">
                  Consumption Comparison
                </h3>
              </div>
              
              {trackingMetrics?.hasMultipleRecords && (
                <div className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold uppercase tracking-wider border ${
                  trackingMetrics.trend === 'Increasing' ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-800/60' :
                  trackingMetrics.trend === 'Decreasing' ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-800/60' :
                  'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-400 dark:border-blue-800/60'
                }`}>
                  {trackingMetrics.trend === 'Increasing' ? <TrendingUp className="w-3.5 h-3.5" /> : 
                   trackingMetrics.trend === 'Decreasing' ? <TrendingDown className="w-3.5 h-3.5" /> : 
                   <Minus className="w-3.5 h-3.5" />}
                  <span>Trend: {trackingMetrics.trend}</span>
                </div>
              )}
            </div>

            {comparisonResult?.hasYesterday ? (
              <div className="mt-5 flex flex-col gap-4">
                {/* 4 Metric Stats Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {/* Yesterday */}
                  <div className="p-3.5 rounded-2xl bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200 dark:border-zinc-700/60">
                    <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 block uppercase tracking-wider">Yesterday</span>
                    <span className="text-xl font-bold text-zinc-800 dark:text-zinc-100 mt-1 block font-mono tracking-tight">
                      {comparisonResult.yesterdayUnits} <span className="text-xs font-normal text-zinc-500">kWh</span>
                    </span>
                  </div>

                  {/* Today */}
                  <div className="p-3.5 rounded-2xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800/60">
                    <span className="text-[11px] font-semibold text-blue-700 dark:text-blue-300 block uppercase tracking-wider">Today</span>
                    <span className="text-xl font-bold text-blue-900 dark:text-blue-100 mt-1 block font-mono tracking-tight">
                      {comparisonResult.todayUnits} <span className="text-xs font-normal text-blue-600">kWh</span>
                    </span>
                  </div>

                  {/* Difference */}
                  <div className={`p-3.5 rounded-2xl border ${
                    (comparisonResult.difference ?? 0) > 0
                      ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800/60 text-amber-900 dark:text-amber-200'
                      : (comparisonResult.difference ?? 0) < 0
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800/60 text-emerald-900 dark:text-emerald-200'
                      : 'bg-zinc-50 dark:bg-zinc-800 border-zinc-200 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200'
                  }`}>
                    <span className="text-[11px] font-medium block uppercase tracking-wider">
                      {(comparisonResult.difference ?? 0) > 0 ? 'Increase' : (comparisonResult.difference ?? 0) < 0 ? 'Decrease' : 'Difference'}
                    </span>
                    <span className="text-xl font-bold mt-1 block font-mono tracking-tight">
                      {(comparisonResult.difference ?? 0) > 0 ? `+${comparisonResult.difference}` : comparisonResult.difference} <span className="text-xs font-normal">kWh</span>
                    </span>
                  </div>

                  {/* Percentage Change */}
                  <div className={`p-3.5 rounded-2xl border ${
                    (comparisonResult.difference ?? 0) > 0
                      ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800/60 text-amber-900 dark:text-amber-200'
                      : (comparisonResult.difference ?? 0) < 0
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800/60 text-emerald-900 dark:text-emerald-200'
                      : 'bg-zinc-50 dark:bg-zinc-800 border-zinc-200 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200'
                  }`}>
                    <span className="text-[11px] font-medium block uppercase tracking-wider">
                      {(comparisonResult.difference ?? 0) > 0 ? 'Increase' : (comparisonResult.difference ?? 0) < 0 ? 'Decrease' : 'Change'}
                    </span>
                    <span className="text-xl font-bold mt-1 block font-mono tracking-tight">
                      {(comparisonResult.percentageChange ?? 0) > 0 ? `+${comparisonResult.percentageChange?.toFixed(2)}%` : `${comparisonResult.percentageChange?.toFixed(2)}%`}
                    </span>
                  </div>
                </div>

                {/* Additional Context Stats */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-1">
                  <div className="p-4 rounded-2xl bg-zinc-900 dark:bg-zinc-950 text-zinc-100 border border-zinc-800 flex items-center justify-between shadow-inner">
                    <span className="text-[11px] text-zinc-400 font-semibold uppercase tracking-wider">7-Day Average</span>
                    <span className="font-bold text-white font-mono text-base tracking-tight">
                      {trackingMetrics?.sevenDayAverageUnits !== null && trackingMetrics?.sevenDayAverageUnits !== undefined 
                        ? `${formatUnits(trackingMetrics.sevenDayAverageUnits, 2)} kWh`
                        : 'N/A'}
                    </span>
                  </div>
                  <div className="p-4 rounded-2xl bg-zinc-900 dark:bg-zinc-950 text-zinc-100 border border-zinc-800 flex items-center justify-between shadow-inner">
                    <span className="text-[11px] text-zinc-400 font-semibold uppercase tracking-wider">Month Average</span>
                    <span className="font-bold text-emerald-400 font-mono text-base tracking-tight">
                      {trackingMetrics?.currentMonthAverageDaily 
                        ? `${formatUnits(trackingMetrics.currentMonthAverageDaily, 2)} kWh` 
                        : 'N/A'}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="my-6 text-center flex flex-col items-center justify-center p-8 rounded-2xl bg-zinc-50 dark:bg-zinc-800/40 border border-dashed border-zinc-200 dark:border-zinc-700">
                <Info className="w-8 h-8 text-zinc-400 mb-2" />
                <p className="text-sm font-semibold text-zinc-700 dark:text-zinc-200">
                  Insufficient historical data.
                </p>
                <p className="text-xs text-zinc-400 mt-1 max-w-sm mx-auto">
                  Save multiple daily readings to unlock consumption comparison, trends, and moving averages.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 🚀 Connected ML & Month Tracking Section */}
      {trackingMetrics && trackingMetrics.hasMultipleRecords && (
        <div
          id="daily-ml-connected-forecast-section"
          className="bg-gradient-to-br from-zinc-900 via-zinc-900 to-indigo-950 text-white rounded-2xl border border-zinc-800 shadow-sm p-6 sm:p-7 flex flex-col gap-6 relative overflow-hidden"
        >
          <div className="absolute top-0 right-0 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20"></div>

          {/* Section Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-zinc-800 gap-3 relative z-10">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 flex items-center justify-center">
                <BrainCircuit className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="flex h-2 w-2 relative">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                  </span>
                  <h3 className="text-base sm:text-lg font-bold text-white tracking-tight">
                    Daily History Connected ML Prediction &amp; Month Trajectory
                  </h3>
                </div>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Trained Gradient Boosting model forecast powered directly by your {trackingMetrics.totalRecordedDays} saved daily records
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
              <span className="px-3 py-1 rounded-full text-xs font-semibold bg-indigo-500/20 border border-indigo-500/40 text-indigo-300">
                {trackingMetrics.currentMonthName}
              </span>
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5" />
                {mlTrackingPrediction?.modelUsed || 'Gradient Boosting Regressor'}
              </span>
            </div>
          </div>

          {/* Primary Metrics Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 relative z-10">
            {/* 1. CURRENT MONTH BLOCK */}
            <div className="bg-zinc-800/80 backdrop-blur-md rounded-2xl p-5 border border-zinc-700/80 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between pb-3 border-b border-zinc-700">
                  <span className="text-xs font-bold text-zinc-300 uppercase tracking-wider flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 text-blue-400" />
                    CURRENT MONTH
                  </span>
                  <span className="text-[11px] font-medium text-zinc-400">
                    {trackingMetrics.currentMonthDaysLogged} days logged
                  </span>
                </div>

                <div className="flex flex-col gap-3.5 mt-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-zinc-400">Units Consumed</span>
                    <span className="text-sm font-bold text-white font-mono">
                      {formatUnits(trackingMetrics.currentMonthUnits, 1)}{' '}
                      <span className="text-xs text-zinc-400 font-normal">kWh</span>
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-xs text-zinc-400">Average Daily Units</span>
                    <span className="text-sm font-bold text-blue-400 font-mono">
                      {formatUnits(trackingMetrics.currentMonthAverageDaily, 2)}{' '}
                      <span className="text-xs text-zinc-400 font-normal">kWh/day</span>
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-xs text-zinc-400">Projected Monthly Units</span>
                    <span className="text-sm font-bold text-emerald-400 font-mono">
                      {formatUnits(trackingMetrics.projectedMonthlyUnits, 1)}{' '}
                      <span className="text-xs text-zinc-400 font-normal">kWh</span>
                    </span>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-zinc-700/60">
                    <span className="text-xs text-zinc-300 font-semibold">Estimated Monthly Bill</span>
                    <span className="text-base font-bold text-amber-300 font-mono">
                      {formatCurrency(trackingMetrics.estimatedMonthlyBill)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-zinc-700/60 text-[11px] text-zinc-400 flex items-center justify-between">
                <span>Month Total: {trackingMetrics.currentMonthTotalDays} days</span>
                <span>AP Slab Baseline</span>
              </div>
            </div>

            {/* 2. ML PREDICTION BLOCK */}
            <div className="bg-gradient-to-b from-indigo-950/70 to-zinc-800/80 backdrop-blur-md rounded-2xl p-5 border border-indigo-500/40 flex flex-col justify-between shadow-sm">
              <div>
                <div className="flex items-center justify-between pb-3 border-b border-indigo-500/30">
                  <span className="text-xs font-bold text-indigo-300 uppercase tracking-wider flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-indigo-400" />
                    ML PREDICTION
                  </span>
                  <span className="text-[10px] font-bold bg-indigo-500/30 text-indigo-200 px-2 py-0.5 rounded border border-indigo-500/40">
                    Trained Model
                  </span>
                </div>

                <div className="flex flex-col gap-4 mt-4">
                  <div className="p-3.5 rounded-xl bg-indigo-950/90 border border-indigo-500/30">
                    <span className="text-[11px] font-semibold text-indigo-300 block">
                      Predicted Monthly Bill
                    </span>
                    <div className="flex items-baseline gap-1 mt-1">
                      <span className="text-2xl sm:text-3xl font-black text-white font-mono tracking-tight">
                        {formatCurrency(
                          mlTrackingPrediction?.predictedMonthlyBill ?? trackingMetrics.estimatedMonthlyBill
                        )}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-zinc-900/60 border border-zinc-700/60">
                    <span className="text-xs text-zinc-300">Predicted Net Bill</span>
                    <span className="text-sm font-bold text-emerald-400 font-mono">
                      {formatCurrency(
                        mlTrackingPrediction?.predictedMonthlyNetBill ?? trackingMetrics.estimatedMonthlyBill
                      )}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-xs text-zinc-400 px-1">
                    <span>Forecast Units (ML)</span>
                    <span className="font-bold text-zinc-200 font-mono">
                      {formatUnits(mlTrackingPrediction?.predictedMonthlyUnits ?? trackingMetrics.projectedMonthlyUnits, 1)} kWh
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-indigo-500/30 text-[11px] text-indigo-300/80 flex items-center justify-between">
                <span>Model: {mlTrackingPrediction?.modelUsed || 'Gradient Boosting'}</span>
                <span>/api/predict synced</span>
              </div>
            </div>

            {/* 3. TREND BLOCK */}
            <div className={`backdrop-blur-md rounded-2xl p-5 border flex flex-col justify-between ${
              trackingMetrics.trend === 'Increasing'
                ? 'bg-amber-950/30 border-amber-500/40'
                : trackingMetrics.trend === 'Decreasing'
                ? 'bg-emerald-950/30 border-emerald-500/40'
                : 'bg-zinc-800/80 border-zinc-700/80'
            }`}>
              <div>
                <div className="flex items-center justify-between pb-3 border-b border-zinc-700/60">
                  <span className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 text-zinc-300">
                    <Activity className="w-4 h-4 text-emerald-400" />
                    CONSUMPTION TREND
                  </span>
                  <span className={`px-2.5 py-0.5 rounded-lg text-[11px] font-bold ${
                    trackingMetrics.trend === 'Increasing'
                      ? 'bg-amber-500/30 text-amber-300 border border-amber-500/40'
                      : trackingMetrics.trend === 'Decreasing'
                      ? 'bg-emerald-500/30 text-emerald-300 border border-emerald-500/40'
                      : 'bg-blue-500/30 text-blue-300 border border-blue-500/40'
                  }`}>
                    {trackingMetrics.trend}
                  </span>
                </div>

                <div className="mt-4 flex flex-col gap-3">
                  <div className="flex items-center gap-3">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
                      trackingMetrics.trend === 'Increasing'
                        ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                        : trackingMetrics.trend === 'Decreasing'
                        ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                        : 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                    }`}>
                      {trackingMetrics.trend === 'Increasing' ? (
                        <TrendingUp className="w-6 h-6" />
                      ) : trackingMetrics.trend === 'Decreasing' ? (
                        <TrendingDown className="w-6 h-6" />
                      ) : (
                        <Minus className="w-6 h-6" />
                      )}
                    </div>

                    <div>
                      <span className="text-xs text-zinc-400 block">Directional Trajectory</span>
                      <span className={`text-xl font-bold font-mono ${
                        trackingMetrics.trend === 'Increasing'
                          ? 'text-amber-400'
                          : trackingMetrics.trend === 'Decreasing'
                          ? 'text-emerald-400'
                          : 'text-blue-300'
                      }`}>
                        {trackingMetrics.trend}
                        <span className="text-xs font-normal text-zinc-400 ml-1.5">
                          ({trackingMetrics.trendPercentage >= 0 ? '+' : ''}{trackingMetrics.trendPercentage.toFixed(1)}%)
                        </span>
                      </span>
                    </div>
                  </div>

                  <p className="text-xs text-zinc-300 mt-1 leading-relaxed bg-zinc-900/60 p-3 rounded-xl border border-zinc-800">
                    {trackingMetrics.trendDescription}
                  </p>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-zinc-700/60 text-[11px] text-zinc-400 flex items-center justify-between">
                <span>Computed from actual saved readings</span>
                <span>Real historical data</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 📈 4. DAILY CONSUMPTION GRAPH & STATISTICAL INSIGHTS */}
      <div id="daily-consumption-graph-section" className="bg-white dark:bg-zinc-900 rounded-2xl p-6 sm:p-7 border border-zinc-200/80 dark:border-zinc-800 shadow-xs flex flex-col gap-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-zinc-100 dark:border-zinc-800">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-400 flex items-center justify-center">
              <LineChartIcon className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-zinc-900 dark:text-white">
                Daily Consumption Graph
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Interactive time-series of recorded meter units (kWh) from local history
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="px-3 py-1 rounded-lg text-xs font-semibold bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300">
              {dailyLogs.length} Data Points
            </span>
          </div>
        </div>

        {/* 4 Analytics Indicator Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200 dark:border-zinc-700/60 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-zinc-600 dark:text-zinc-400">Average Daily</span>
              <Activity className="w-4 h-4 text-zinc-400" />
            </div>
            <div className="mt-2">
              <span className="text-xl sm:text-2xl font-bold text-zinc-900 dark:text-white font-mono">
                {dailyLogs.length > 0 ? formatUnits(averageDailyUnits, 2) : '—'}
              </span>
              <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400 ml-1">kWh / day</span>
            </div>
            <span className="text-[11px] text-zinc-400 mt-1 block">
              {dailyLogs.length > 0 ? `Across ${dailyLogs.length} records` : 'No records yet'}
            </span>
          </div>

          <div className="p-4 rounded-2xl bg-rose-50/70 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-rose-900 dark:text-rose-200">Highest Peak Day</span>
              <Flame className="w-4 h-4 text-rose-500" />
            </div>
            <div className="mt-2">
              <span className="text-xl sm:text-2xl font-bold text-rose-900 dark:text-rose-100 font-mono">
                {highestConsumptionDay ? formatUnits(highestConsumptionDay.meter_units, 2) : '—'}
              </span>
              <span className="text-xs font-medium text-rose-700 dark:text-rose-300 ml-1">kWh</span>
            </div>
            <span className="text-[11px] text-rose-700/90 dark:text-rose-300 font-medium mt-1 block">
              {highestConsumptionDay ? `Date: ${formatDateDisplay(highestConsumptionDay.date)}` : 'No records'}
            </span>
          </div>

          <div className="p-4 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-emerald-900 dark:text-emerald-200">Lowest Day</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div className="mt-2">
              <span className="text-xl sm:text-2xl font-bold text-emerald-900 dark:text-emerald-100 font-mono">
                {lowestConsumptionDay ? formatUnits(lowestConsumptionDay.meter_units, 2) : '—'}
              </span>
              <span className="text-xs font-medium text-emerald-700 dark:text-emerald-300 ml-1">kWh</span>
            </div>
            <span className="text-[11px] text-emerald-700/90 dark:text-emerald-300 font-medium mt-1 block">
              {lowestConsumptionDay ? `Date: ${formatDateDisplay(lowestConsumptionDay.date)}` : 'No records'}
            </span>
          </div>

          <div className="p-4 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/60 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-indigo-900 dark:text-indigo-200">Today vs. Yesterday</span>
              <TrendingUp className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            </div>
            <div className="mt-2">
              {comparisonResult?.hasYesterday ? (
                <>
                  <span className={`text-xl sm:text-2xl font-bold font-mono ${
                    (comparisonResult.difference ?? 0) > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'
                  }`}>
                    {(comparisonResult.difference ?? 0) > 0 ? `+${comparisonResult.difference}` : comparisonResult.difference}
                  </span>
                  <span className="text-xs font-medium text-indigo-800 dark:text-indigo-300 ml-1">
                    units ({(comparisonResult.percentageChange ?? 0) > 0 ? '+' : ''}{comparisonResult.percentageChange?.toFixed(1)}%)
                  </span>
                </>
              ) : (
                <span className="text-sm text-zinc-400 font-medium">— Baseline —</span>
              )}
            </div>
            <span className="text-[11px] text-indigo-700/90 dark:text-indigo-300 mt-1 block">
              {comparisonResult?.hasYesterday 
                ? `Today (${comparisonResult.todayUnits} u) vs Y'day (${comparisonResult.yesterdayUnits} u)`
                : 'Requires at least 2 saved daily readings'}
            </span>
          </div>
        </div>

        {/* 7-DAY SUMMARY BANNER */}
        {sevenDaySummary && (
          <div id="seven-day-summary-card" className="p-5 rounded-2xl bg-gradient-to-r from-blue-50/80 to-indigo-50/80 dark:from-blue-950/40 dark:to-indigo-950/40 border border-blue-200 dark:border-blue-800/60">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-blue-200/60 dark:border-blue-800/40">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center">
                  <CalendarDays className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-blue-950 dark:text-blue-100">
                    7-Day Rolling Consumption Summary
                  </h4>
                  <p className="text-[11px] text-blue-800/80 dark:text-blue-300">
                    {formatDateDisplay(sevenDaySummary.startDate)} to {formatDateDisplay(sevenDaySummary.endDate)}
                  </p>
                </div>
              </div>
              {onNavigateToSevenDay && (
                <button
                  onClick={onNavigateToSevenDay}
                  className="px-3 py-1 rounded-xl text-xs font-bold bg-white dark:bg-zinc-800 text-blue-900 dark:text-blue-200 border border-blue-200 dark:border-blue-700 hover:bg-blue-50 transition-colors cursor-pointer flex items-center gap-1 self-start sm:self-auto"
                >
                  <span>Full 7-Day Analysis</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-3">
              <div className="bg-white/80 dark:bg-zinc-900/80 p-3 rounded-2xl border border-blue-100 dark:border-zinc-800">
                <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 block">7-Day Total</span>
                <span className="text-lg font-bold text-zinc-900 dark:text-white font-mono mt-0.5 block">
                  {formatUnits(sevenDaySummary.totalUnits, 2)} <span className="text-xs font-normal text-zinc-500">kWh</span>
                </span>
              </div>
              <div className="bg-white/80 dark:bg-zinc-900/80 p-3 rounded-2xl border border-blue-100 dark:border-zinc-800">
                <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 block">7-Day Daily Avg</span>
                <span className="text-lg font-bold text-blue-900 dark:text-blue-300 font-mono mt-0.5 block">
                  {formatUnits(sevenDaySummary.avgUnits, 2)} <span className="text-xs font-normal text-blue-600">kWh/d</span>
                </span>
              </div>
              <div className="bg-white/80 dark:bg-zinc-900/80 p-3 rounded-2xl border border-blue-100 dark:border-zinc-800">
                <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 block">Peak Day</span>
                <span className="text-lg font-bold text-rose-800 dark:text-rose-300 font-mono mt-0.5 block">
                  {formatUnits(sevenDaySummary.maxEntry.meter_units, 2)} <span className="text-xs font-normal text-rose-600">kWh</span>
                </span>
              </div>
              <div className="bg-white/80 dark:bg-zinc-900/80 p-3 rounded-2xl border border-blue-100 dark:border-zinc-800">
                <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 block">Lowest Day</span>
                <span className="text-lg font-bold text-emerald-800 dark:text-emerald-300 font-mono mt-0.5 block">
                  {formatUnits(sevenDaySummary.minEntry.meter_units, 2)} <span className="text-xs font-normal text-emerald-600">kWh</span>
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Recharts Interactive Line Chart Container */}
        <div className="mt-1">
          {dailyLogs.length > 0 ? (
            <div className="w-full h-80 pt-2">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart
                  data={graphData}
                  margin={{ top: 15, right: 20, left: -10, bottom: 5 }}
                >
                  <defs>
                    <linearGradient id="dailyUnitsGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155" opacity={0.2} />
                  <XAxis
                    dataKey="shortDate"
                    tickLine={false}
                    axisLine={{ stroke: '#475569' }}
                    tick={{ fill: '#94a3b8', fontSize: 11 }}
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={{ stroke: '#475569' }}
                    tick={{ fill: '#94a3b8', fontSize: 11 }}
                    unit=" u"
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const data = payload[0].payload;
                        const diffFromAvg = averageDailyUnits > 0 ? data.units - averageDailyUnits : 0;
                        return (
                          <div className="bg-zinc-900 text-white p-3 rounded-2xl shadow-sm border border-zinc-700 text-xs flex flex-col gap-1.5 min-w-[170px]">
                            <div className="flex items-center justify-between border-b border-zinc-800 pb-1 font-semibold text-zinc-300">
                              <span>{data.displayDate}</span>
                              <span className="text-[10px] bg-zinc-800 px-1.5 py-0.5 rounded text-emerald-400">
                                {data.state}
                              </span>
                            </div>
                            <div className="flex items-center justify-between text-sm font-bold">
                              <span className="text-zinc-400">Consumption:</span>
                              <span className="text-emerald-400 font-mono">{data.units} kWh</span>
                            </div>
                            {averageDailyUnits > 0 && (
                              <div className="flex items-center justify-between text-[11px]">
                                <span className="text-zinc-400">vs. Average:</span>
                                <span className={`font-medium ${diffFromAvg >= 0 ? 'text-amber-400' : 'text-emerald-300'}`}>
                                  {diffFromAvg >= 0 ? '+' : ''}{diffFromAvg.toFixed(1)} kWh
                                </span>
                              </div>
                            )}
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Legend
                    verticalAlign="top"
                    align="right"
                    wrapperStyle={{ paddingBottom: '10px', fontSize: '11px' }}
                  />
                  {averageDailyUnits > 0 && (
                    <ReferenceLine
                      y={averageDailyUnits}
                      stroke="#f59e0b"
                      strokeDasharray="4 4"
                      label={{
                        value: `Avg: ${averageDailyUnits.toFixed(1)} u`,
                        fill: '#d97706',
                        fontSize: 10,
                        position: 'insideTopRight'
                      }}
                    />
                  )}
                  <Area
                    type="monotone"
                    dataKey="units"
                    stroke="#10b981"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#dailyUnitsGrad)"
                    name="Daily Units (kWh)"
                    activeDot={{ r: 6, fill: '#10b981', stroke: '#ffffff', strokeWidth: 2 }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-60 flex flex-col items-center justify-center rounded-2xl bg-zinc-50 dark:bg-zinc-800/40 border border-dashed border-zinc-200 dark:border-zinc-700 text-center p-6">
              <LineChartIcon className="w-9 h-9 text-zinc-400 mb-2" />
              <p className="text-sm font-semibold text-zinc-700 dark:text-zinc-200">
                No Graph Data to Display
              </p>
              <p className="text-xs text-zinc-400 mt-1 max-w-sm">
                Save daily electricity readings using the form above to display the time-series chart.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* 📜 5. DAILY USAGE HISTORY TABLE SECTION */}
      <div id="daily-usage-history-section" className="bg-white dark:bg-zinc-900 rounded-2xl p-6 sm:p-7 border border-zinc-200/80 dark:border-zinc-800 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-zinc-100 dark:border-zinc-800">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 flex items-center justify-center">
              <History className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-zinc-900 dark:text-white">
                Daily Usage History
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Chronological log of saved readings (Newest first, stored in local storage)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="px-3 py-1 rounded-lg text-xs font-semibold bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300">
              {dailyLogs.length} {dailyLogs.length === 1 ? 'Record' : 'Records'}
            </span>
          </div>
        </div>

        {dailyLogs.length > 0 ? (
          <div className="overflow-x-auto mt-4">
            <table className="w-full text-left text-xs text-zinc-700 dark:text-zinc-300 border-collapse">
              <thead>
                <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-800/60 text-[11px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                  <th className="py-3 px-3.5 rounded-l-xl">Date</th>
                  <th className="py-3 px-3.5">Units</th>
                  <th className="py-3 px-3.5">State</th>
                  <th className="py-3 px-3.5">Subsidy</th>
                  <th className="py-3 px-3.5">Change from Previous Day</th>
                  <th className="py-3 px-3.5 text-right rounded-r-xl">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {dailyLogs.map((entry) => {
                  const olderEntries = dailyLogs
                    .filter((l) => new Date(l.date).getTime() < new Date(entry.date).getTime())
                    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
                  
                  const prev = olderEntries[0];
                  let diffBadge = <span className="text-zinc-400">— (First record)</span>;

                  if (prev) {
                    const diff = entry.meter_units - prev.meter_units;
                    const pct = prev.meter_units > 0 ? (diff / prev.meter_units) * 100 : 0;
                    if (diff > 0) {
                      diffBadge = (
                        <span className="inline-flex items-center gap-1 font-semibold text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 rounded-md border border-amber-200 dark:border-amber-800">
                          <TrendingUp className="w-3 h-3" />
                          +{diff} u (+{pct.toFixed(1)}%)
                        </span>
                      );
                    } else if (diff < 0) {
                      diffBadge = (
                        <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded-md border border-emerald-200 dark:border-emerald-800">
                          <TrendingDown className="w-3 h-3" />
                          {diff} u ({pct.toFixed(1)}%)
                        </span>
                      );
                    } else {
                      diffBadge = (
                        <span className="inline-flex items-center gap-1 font-semibold text-zinc-600 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 rounded-md">
                          0 u (0.0%)
                        </span>
                      );
                    }
                  }

                  const isToday = entry.date === todayStr;

                  return (
                    <tr key={entry.id} className="hover:bg-zinc-50/80 dark:hover:bg-zinc-800/40 transition-colors">
                      <td className="py-3.5 px-3.5 font-medium text-zinc-900 dark:text-white whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <span className="font-mono">{formatDateDisplay(entry.date)}</span>
                          {isToday && (
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-300">
                              Today
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-3.5 font-bold text-zinc-800 dark:text-zinc-100 font-mono">
                        {entry.meter_units} <span className="font-normal text-zinc-400">kWh</span>
                      </td>
                      <td className="py-3.5 px-3.5 font-medium text-zinc-600 dark:text-zinc-400">
                        {entry.state}
                      </td>
                      <td className="py-3.5 px-3.5">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          entry.subsidy_available === 'Yes'
                            ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300'
                            : 'bg-zinc-200 dark:bg-zinc-700 text-zinc-700 dark:text-zinc-300'
                        }`}>
                          {entry.subsidy_available}
                        </span>
                      </td>
                      <td className="py-3.5 px-3.5 whitespace-nowrap">
                        {diffBadge}
                      </td>
                      <td className="py-3.5 px-3.5 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => handleSelectLogToEdit(entry)}
                            className="p-1.5 rounded-lg text-zinc-500 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 transition-colors cursor-pointer"
                            title="Edit / Load in Form"
                          >
                            <Calendar className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteLog(entry.id)}
                            className="p-1.5 rounded-lg text-zinc-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/60 transition-colors cursor-pointer"
                            title="Delete this record"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-8 text-center rounded-2xl bg-zinc-50 dark:bg-zinc-800/40 border border-zinc-100 dark:border-zinc-800 mt-4 flex flex-col items-center justify-center">
            <History className="w-8 h-8 text-zinc-400 mb-2" />
            <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
              No daily records logged yet.
            </p>
            <p className="text-xs text-zinc-400 mt-1">
              Enter your current meter reading in the form above and click &quot;SAVE TODAY&apos;S USAGE&quot; to start your log.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
