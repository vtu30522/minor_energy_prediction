import React, { useMemo } from 'react';
import { BrainCircuit, AlertTriangle, Lightbulb, CheckCircle2, TrendingUp } from 'lucide-react';
import { PredictionResult, DailyLogEntry } from '../types';
import { DailyTrackingMetrics } from '../utils/dailyAnalytics';
import { calculateAPTariffBreakdown } from '../utils/calculator';

interface EnergyAdvisorProps {
  result: PredictionResult | null;
  trackingMetrics: DailyTrackingMetrics | null;
  dailyLogs: DailyLogEntry[];
}

export function EnergyAdvisor({ result, trackingMetrics, dailyLogs }: EnergyAdvisorProps) {
  const advice = useMemo(() => {
    // Defaults
    let statusLabel = 'Normal Pattern';
    let observation = 'Your energy consumption is currently within your recent pattern.';
    let action = 'Continue your current energy habits to maintain this baseline.';
    let potentialSaving = 0;
    let icon = <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />;
    let colorClass = 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200';

    // 1. Calculate savings (10% reduction) if result exists
    if (result && result.projectedMonthlyUnits > 0) {
      const currentBill = result.projectedTariffBreakdown.netBill;
      const reducedUnits = result.projectedMonthlyUnits * 0.9; // 10% reduction
      const reducedTariff = calculateAPTariffBreakdown(reducedUnits, result.subsidy);
      potentialSaving = Math.max(0, currentBill - reducedTariff.netBill);
    }

    // 2. Evaluate rules deterministically
    if (trackingMetrics && trackingMetrics.hasMultipleRecords && dailyLogs.length > 0) {
      const currentUsage = dailyLogs[0].meter_units;
      const recentAvg = trackingMetrics.sevenDayAverageUnits ?? trackingMetrics.averageDailyUnits;
      
      if (recentAvg && recentAvg > 0) {
        const percentIncrease = ((currentUsage - recentAvg) / recentAvg) * 100;
        
        if (percentIncrease > 50) {
          statusLabel = 'Unusually High';
          observation = "Today's usage is significantly higher than your recent average.";
          action = "Possible contributors include ACs, water heaters and other high-power appliances.";
          icon = <AlertTriangle className="w-5 h-5 text-rose-600 dark:text-rose-400" />;
          colorClass = 'bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-800 text-rose-950 dark:text-rose-200';
        } else if (percentIncrease > 25) {
          statusLabel = 'High Usage';
          observation = "Today's usage is considerably higher than your recent average.";
          action = "Possible contributors include ACs, water heaters and other high-power appliances.";
          icon = <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400" />;
          colorClass = 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-800 text-amber-950 dark:text-amber-200';
        } else if (trackingMetrics.trend === 'Increasing') {
          statusLabel = 'Trending Upward';
          observation = "Your energy consumption is trending upward.";
          action = "Consider reviewing high-power appliances.";
          icon = <TrendingUp className="w-5 h-5 text-amber-600 dark:text-amber-400" />;
          colorClass = 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-800 text-amber-950 dark:text-amber-200';
        }
      }
    }
    
    // Tier check fallback if normal or increasing, but projected to cross tier
    if ((statusLabel === 'Normal Pattern' || statusLabel === 'Trending Upward') && result) {
        // AP Tiers: 30, 75, 125, 225, 400
        const pUnits = result.projectedMonthlyUnits;
        const isNearTier = (pUnits > 65 && pUnits <= 75) || 
                           (pUnits > 115 && pUnits <= 125) || 
                           (pUnits > 210 && pUnits <= 225) || 
                           (pUnits > 380 && pUnits <= 400);
                           
        if (isNearTier) {
            statusLabel = 'Approaching Tariff Tier';
            observation = "Your projected monthly consumption may result in a higher tariff tier.";
            action = "Reducing daily usage could lower your estimated bill.";
            icon = <Lightbulb className="w-5 h-5 text-blue-600 dark:text-blue-400" />;
            colorClass = 'bg-blue-50 dark:bg-blue-950/40 border-blue-300 dark:border-blue-800 text-blue-950 dark:text-blue-200';
        }
    }

    return { statusLabel, observation, action, potentialSaving, icon, colorClass };
  }, [result, trackingMetrics, dailyLogs]);

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(val);
  };

  return (
    <div id="energy-advisor" className="bg-white dark:bg-zinc-900 rounded-2xl p-6 sm:p-8 border border-zinc-200 dark:border-zinc-800 shadow-sm relative overflow-hidden mt-6">
      <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none -mr-10 -mt-10"></div>
      
      <div className="flex items-center gap-2 mb-6 relative z-10 border-b border-zinc-100 dark:border-zinc-800 pb-4">
         <div className="w-8 h-8 rounded-xl bg-indigo-100 dark:bg-indigo-500/20 flex items-center justify-center">
            <BrainCircuit className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
         </div>
         <h2 className="text-xl sm:text-2xl font-extrabold text-zinc-900 dark:text-white tracking-tight">
           AI ENERGY ADVISOR
         </h2>
      </div>

      <div className={`p-5 rounded-2xl border ${advice.colorClass} flex flex-col gap-4 relative z-10`}>
         <div className="flex items-center gap-2 border-b border-black/5 dark:border-white/10 pb-3">
             {advice.icon}
             <span className="font-bold uppercase tracking-wider text-sm opacity-90">Status: {advice.statusLabel}</span>
         </div>
         
         <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
           <div>
              <span className="text-[11px] font-bold uppercase tracking-wider opacity-70 block mb-1">Main Observation</span>
              <p className="font-medium text-zinc-800 dark:text-inherit text-sm sm:text-base">{advice.observation}</p>
           </div>

           <div>
              <span className="text-[11px] font-bold uppercase tracking-wider opacity-70 block mb-1">Recommended Action</span>
              <p className="font-medium text-zinc-800 dark:text-inherit text-sm sm:text-base">{advice.action}</p>
           </div>
         </div>

         {advice.potentialSaving > 0 && (
            <div className="mt-2 bg-white/60 dark:bg-black/20 rounded-xl p-3 flex items-center justify-between border border-black/5 dark:border-white/5">
                <span className="text-sm font-semibold opacity-90">Potential monthly saving with 10% reduction:</span>
                <span className="font-extrabold text-lg font-mono">{formatCurrency(advice.potentialSaving)}</span>
            </div>
         )}
      </div>
    </div>
  );
}
