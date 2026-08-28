import React, { useMemo } from 'react';
import {
  Zap,
  TrendingUp,
  TrendingDown,
  Calendar,
  AlertTriangle,
  ArrowRight,
  Activity,
  IndianRupee,
  Info,
  Clock
} from 'lucide-react';
import { NavigationTab } from './Header';
import { PredictionResult, MLPredictionResult, ModelMetricsData, DailyLogEntry } from '../types';
import { useEnergyLogs } from '../hooks/useEnergyLogs';
import { useAuth } from '../context/AuthContext';
import { useCountUp } from '../hooks/useCountUp';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip
} from 'recharts';

interface DashboardOverviewProps {
  onNavigate: (tab: NavigationTab) => void;
  result: PredictionResult | null;
  mlResult: MLPredictionResult | null;
  modelMetrics: ModelMetricsData | null;
}

function AnimatedNumber({ value, decimals = 0 }: { value: number, decimals?: number }) {
  const animatedValue = useCountUp(value, 1500);
  return <>{Number.isInteger(animatedValue) && decimals === 0 ? Math.round(animatedValue).toString() : animatedValue.toFixed(decimals)}</>;
}

function AnimatedCurrency({ value }: { value: number }) {
  const animatedValue = useCountUp(value, 1500);
  return <>{new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(animatedValue)}</>;
}

function getLocalDayString(date: Date) {
  const offset = date.getTimezoneOffset();
  const adjusted = new Date(date.getTime() - (offset * 60 * 1000));
  return adjusted.toISOString().split('T')[0];
}

export function DashboardOverview({
  onNavigate,
  result,
  mlResult,
}: DashboardOverviewProps) {
  const { logs: dailyLogs } = useEnergyLogs();
  const { user } = useAuth();

  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);

  const todayStr = getLocalDayString(today);
  const yesterdayStr = getLocalDayString(yesterday);

  const todayLog = dailyLogs.find(l => l.date === todayStr);
  const yesterdayLog = dailyLogs.find(l => l.date === yesterdayStr);

  const todayConsumption = todayLog?.meter_units;
  const yesterdayConsumption = yesterdayLog?.meter_units;

  let comparisonText = "No previous data";
  let comparisonColor = "text-zinc-500 dark:text-zinc-400";
  let ComparisonIcon = null;
  let statusText = "Normal";
  let statusColor = "text-emerald-600 dark:text-emerald-400";
  let statusBg = "bg-emerald-50 dark:bg-emerald-500/10";
  let statusDesc = "Your current consumption is within your recent usage pattern.";
  let isAlert = false;

  if (todayConsumption !== undefined && yesterdayConsumption !== undefined && yesterdayConsumption > 0) {
    const diff = todayConsumption - yesterdayConsumption;
    const percentChange = (diff / yesterdayConsumption) * 100;
    
    if (diff > 0) {
      comparisonText = `↑ ${percentChange.toFixed(1)}%`;
      comparisonColor = "text-rose-600 dark:text-rose-400";
      ComparisonIcon = TrendingUp;
      
      if (percentChange > 20) {
        statusText = "Very High";
        statusColor = "text-rose-600 dark:text-rose-400";
        statusBg = "bg-rose-50 dark:bg-rose-500/10";
        statusDesc = "Your consumption is significantly higher than yesterday.";
        isAlert = true;
      } else if (percentChange > 5) {
        statusText = "High";
        statusColor = "text-amber-600 dark:text-amber-400";
        statusBg = "bg-amber-50 dark:bg-amber-500/10";
        statusDesc = "Your consumption is slightly higher than yesterday.";
        isAlert = true;
      }
    } else if (diff < 0) {
      comparisonText = `↓ ${Math.abs(percentChange).toFixed(1)}%`;
      comparisonColor = "text-emerald-600 dark:text-emerald-400";
      ComparisonIcon = TrendingDown;
    } else {
      comparisonText = "No change";
      comparisonColor = "text-zinc-600 dark:text-zinc-400";
    }
  }

  const isML = !!mlResult;
  const projectedUnits = isML ? mlResult.predictedMonthlyUnits : (result ? result.projectedMonthlyUnits : 0);
  const estimatedBill = isML ? mlResult.predictedNetBill : (result?.projectedTariffBreakdown?.netBill || 0);
  
  const disclaimerType = isML ? "Approximate ML prediction" : "Estimated tariff-based bill";

  const chartData = useMemo(() => {
    const sorted = [...dailyLogs].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    return sorted.slice(-14).map(log => ({
      date: new Date(log.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      units: log.meter_units
    }));
  }, [dailyLogs]);

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-12 animate-in fade-in duration-500">
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-zinc-200 dark:border-zinc-800 pb-6">
        <div>
          <h1 className="text-3xl font-light tracking-tight text-zinc-900 dark:text-white">Welcome, {user?.displayName?.split(' ')[0] || 'User'} 👋</h1>
          <p className="text-zinc-500 dark:text-zinc-400 mt-1">Monitor your consumption, understand your usage and estimate your monthly electricity bill.</p>
        </div>
        <div className="flex items-center gap-2 text-sm font-medium text-zinc-600 dark:text-zinc-300 bg-zinc-100 dark:bg-zinc-800/50 px-4 py-2 rounded-lg">
          <Calendar className="w-4 h-4" />
          {today.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
        </div>
      </div>

      {/* SMART ALERT */}
      {isAlert && (
        <div className="bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20 rounded-2xl p-4 flex items-start gap-4">
          <div className="p-2 bg-rose-100 dark:bg-rose-500/20 rounded-full shrink-0">
            <AlertTriangle className="w-5 h-5 text-rose-600 dark:text-rose-400" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-rose-800 dark:text-rose-300">⚠ High Energy Consumption</h3>
            <p className="text-sm text-rose-600 dark:text-rose-400 mt-1">Your recent consumption is higher than your normal usage.</p>
          </div>
        </div>
      )}

      {/* TOP ROW: TODAY'S ENERGY & STATUS */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Today's Energy */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-6 shadow-sm hover:shadow-md transition-shadow">
          <h2 className="text-sm font-medium text-zinc-500 dark:text-zinc-400 mb-4 flex items-center gap-2">
            <Activity className="w-4 h-4" /> Today's Consumption
          </h2>
          <div className="text-5xl font-light text-zinc-900 dark:text-white tracking-tight mb-2">
            {todayConsumption !== undefined ? <AnimatedNumber value={todayConsumption} decimals={1} /> : "--"} <span className="text-2xl text-zinc-400 dark:text-zinc-500 font-normal">kWh</span>
          </div>
          <div className="flex items-center gap-2 mt-4 text-sm font-medium text-zinc-500 dark:text-zinc-400">
            Compared with yesterday:
            <span className={`flex items-center gap-1 ml-1 ${comparisonColor}`}>
              {ComparisonIcon && <ComparisonIcon className="w-4 h-4" />}
              {comparisonText}
            </span>
          </div>
        </div>

        {/* Energy Status */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-6 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between">
          <div>
            <h2 className="text-sm font-medium text-zinc-500 dark:text-zinc-400 mb-4 flex items-center gap-2">
              <Zap className="w-4 h-4" /> Consumption Status
            </h2>
            <div className="flex items-center gap-3 mb-3 mt-2">
              <div className={`px-4 py-1.5 rounded-full text-sm font-semibold ${statusBg} ${statusColor}`}>
                {statusText}
              </div>
            </div>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">{statusDesc}</p>
          </div>
        </div>
      </div>

      {/* MIDDLE ROW: PROJECTIONS */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-zinc-50 dark:bg-zinc-800/30 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-6 shadow-sm">
          <h2 className="text-sm font-medium text-zinc-500 dark:text-zinc-400 mb-4">Projected Monthly Consumption</h2>
          <div className="text-4xl font-light text-zinc-900 dark:text-white tracking-tight">
            <AnimatedNumber value={projectedUnits} /> <span className="text-xl text-zinc-400 dark:text-zinc-500 font-normal">kWh</span>
          </div>
        </div>
        
        <div className="bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 rounded-3xl p-6 relative overflow-hidden group shadow-sm hover:shadow-md transition-shadow">
          <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:scale-110 group-hover:rotate-12 transition-transform duration-500">
            <IndianRupee className="w-32 h-32" />
          </div>
          <div className="relative z-10 flex flex-col h-full justify-between gap-6">
            <div>
              <h2 className="text-sm font-medium text-zinc-400 dark:text-zinc-500 mb-4">Estimated Monthly Bill</h2>
              <div className="text-4xl font-light tracking-tight">
                <AnimatedCurrency value={estimatedBill} />
              </div>
            </div>
            
            <div className="bg-zinc-800/50 dark:bg-zinc-100/50 rounded-xl p-3 border border-zinc-700/50 dark:border-zinc-200/50 backdrop-blur-sm">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-300 dark:text-zinc-600 mb-1">
                <Info className="w-3.5 h-3.5" />
                {disclaimerType}
              </div>
              <p className="text-[11px] text-zinc-400 dark:text-zinc-500 leading-tight">
                Estimated bill — approximate prediction, not an exact electricity-board bill. Actual bill may vary based on applicable tariff rates, charges, subsidies, adjustments and other electricity-board billing factors.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* BOTTOM ROW: CHART & ACTIONS */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Chart */}
        <div className="lg:col-span-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-6 shadow-sm">
          <h2 className="text-sm font-medium text-zinc-500 dark:text-zinc-400 mb-6 flex items-center gap-2">
            <Activity className="w-4 h-4" /> Energy Consumption
          </h2>
          <div className="h-64 w-full">
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorUnits" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-border)" opacity={0.5} />
                  <XAxis 
                    dataKey="date" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fontSize: 12, fill: '#71717a' }} 
                    dy={10}
                  />
                  <YAxis 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fontSize: 12, fill: '#71717a' }} 
                  />
                  <Tooltip 
                    contentStyle={{ borderRadius: '12px', border: '1px solid #e4e4e7', backgroundColor: '#ffffff', color: '#09090b', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                    cursor={{ stroke: '#a1a1aa', strokeWidth: 1, strokeDasharray: '4 4' }}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="units" 
                    name="Consumption (kWh)"
                    stroke="#3b82f6" 
                    strokeWidth={2}
                    fillOpacity={1} 
                    fill="url(#colorUnits)" 
                    animationDuration={1500}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center text-zinc-400 dark:text-zinc-500 gap-2">
                <Clock className="w-8 h-8 opacity-50" />
                <p className="text-sm">No recent consumption data available.</p>
              </div>
            )}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-6 shadow-sm flex flex-col">
          <h2 className="text-sm font-medium text-zinc-500 dark:text-zinc-400 mb-6 flex items-center gap-2">
            <Zap className="w-4 h-4" /> Quick Actions
          </h2>
          <div className="flex flex-col gap-3 flex-grow justify-center">
            <button
              onClick={() => onNavigate('daily')}
              className="w-full py-4 px-4 bg-zinc-50 hover:bg-zinc-100 dark:bg-zinc-800/50 dark:hover:bg-zinc-800 text-zinc-900 dark:text-white rounded-2xl flex items-center justify-between transition-colors group border border-transparent hover:border-zinc-200 dark:hover:border-zinc-700"
            >
              <span className="font-medium text-sm">Enter Today's Usage</span>
              <ArrowRight className="w-4 h-4 text-zinc-400 group-hover:text-zinc-600 dark:group-hover:text-zinc-300 transition-colors" />
            </button>
            <button
              onClick={() => onNavigate('predictor')}
              className="w-full py-4 px-4 bg-zinc-50 hover:bg-zinc-100 dark:bg-zinc-800/50 dark:hover:bg-zinc-800 text-zinc-900 dark:text-white rounded-2xl flex items-center justify-between transition-colors group border border-transparent hover:border-zinc-200 dark:hover:border-zinc-700"
            >
              <span className="font-medium text-sm">Predict Bill</span>
              <ArrowRight className="w-4 h-4 text-zinc-400 group-hover:text-zinc-600 dark:group-hover:text-zinc-300 transition-colors" />
            </button>
            <button
              onClick={() => onNavigate('report')}
              className="w-full py-4 px-4 bg-zinc-50 hover:bg-zinc-100 dark:bg-zinc-800/50 dark:hover:bg-zinc-800 text-zinc-900 dark:text-white rounded-2xl flex items-center justify-between transition-colors group border border-transparent hover:border-zinc-200 dark:hover:border-zinc-700"
            >
              <span className="font-medium text-sm">View Report</span>
              <ArrowRight className="w-4 h-4 text-zinc-400 group-hover:text-zinc-600 dark:group-hover:text-zinc-300 transition-colors" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
