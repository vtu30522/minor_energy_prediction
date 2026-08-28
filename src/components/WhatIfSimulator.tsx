import React, { useState, useMemo } from 'react';
import { Leaf, ArrowDown, TrendingDown, IndianRupee, Zap, Sparkles } from 'lucide-react';
import { PredictionResult } from '../types';
import { calculateAPTariffBreakdown } from '../utils/calculator';

interface WhatIfSimulatorProps {
  result: PredictionResult;
}

export function WhatIfSimulator({ result }: WhatIfSimulatorProps) {
  const [reductionPercent, setReductionPercent] = useState<number>(10); // Default to 10%

  const currentUnits = result.projectedMonthlyUnits;
  const currentBill = result.projectedTariffBreakdown.netBill;
  const subsidy = result.subsidy;

  const simulatedData = useMemo(() => {
    if (currentUnits <= 0) {
      return { newUnits: 0, newBill: 0, saving: 0 };
    }
    
    // Do not allow reduction above 100% or below 0%
    const safePercent = Math.max(0, Math.min(100, reductionPercent));
    
    const newUnits = currentUnits * (1 - safePercent / 100);
    const newTariff = calculateAPTariffBreakdown(newUnits, subsidy);
    const newBill = newTariff.netBill;
    const saving = currentBill - newBill;

    return {
      newUnits,
      newBill,
      saving: Math.max(0, saving)
    };
  }, [currentUnits, currentBill, subsidy, reductionPercent]);

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 2,
    }).format(val);
  };

  const formatUnits = (val: number) => {
    return val.toFixed(2);
  };

  return (
    <div id="what-if-simulator" className="bg-white dark:bg-zinc-900 rounded-2xl border border-emerald-200 dark:border-emerald-900/40 shadow-sm p-6 sm:p-8 flex flex-col gap-6 relative overflow-hidden mt-6">
      <div className="absolute top-0 right-0 w-80 h-80 bg-emerald-500/10 dark:bg-emerald-500/15 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20"></div>
      
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-emerald-100 dark:border-emerald-900/30 gap-3 relative z-10">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-2 w-2 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-widest flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              Interactive Simulator
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-zinc-900 dark:text-white tracking-tight mt-0.5">
            WHAT IF I REDUCE MY ENERGY USAGE?
          </h2>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 relative z-10">
        
        {/* Left Column: Controls */}
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-2">
            <label className="text-sm font-bold text-zinc-700 dark:text-zinc-300 flex justify-between">
              <span>Target Reduction: {reductionPercent}%</span>
            </label>
            <input 
              type="range" 
              min="0" 
              max="30" 
              step="1"
              value={reductionPercent}
              onChange={(e) => setReductionPercent(Number(e.target.value))}
              className="w-full h-2 bg-zinc-200 dark:bg-zinc-700 rounded-lg appearance-none cursor-pointer accent-emerald-600"
            />
            <div className="flex justify-between text-xs text-zinc-500 font-medium px-1 mt-1">
              <span>0%</span>
              <span>15%</span>
              <span>30%</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {[5, 10, 15, 20].map((preset) => (
              <button
                key={preset}
                onClick={() => setReductionPercent(preset)}
                className={`flex-1 py-2 px-3 rounded-xl border text-sm font-bold transition-all ${
                  reductionPercent === preset
                    ? 'bg-emerald-100 border-emerald-300 text-emerald-800 dark:bg-emerald-900/40 dark:border-emerald-600 dark:text-emerald-300'
                    : 'bg-white border-zinc-200 text-zinc-600 hover:bg-zinc-50 dark:bg-zinc-800 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-700/70'
                }`}
              >
                -{preset}%
              </button>
            ))}
          </div>

          <div className="bg-zinc-50 dark:bg-zinc-800/50 p-4 rounded-2xl border border-zinc-100 dark:border-zinc-700/50">
            <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
              Slide to simulate a reduction in your projected monthly consumption. 
              The simulator uses the exact statutory tariff slabs to calculate your new estimated net bill.
            </p>
          </div>
        </div>

        {/* Right Column: Visual Comparison */}
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-4">
            
            {/* Current State */}
            <div className="bg-zinc-100 dark:bg-zinc-800/80 rounded-2xl p-4 sm:p-5 border border-zinc-200 dark:border-zinc-700/60 flex flex-col justify-between">
              <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-3">
                Current
              </span>
              <div>
                <div className="flex items-center gap-1.5 text-zinc-900 dark:text-white font-extrabold text-lg sm:text-xl font-mono tracking-tight">
                  <Zap className="w-4 h-4 text-amber-500" />
                  {formatUnits(currentUnits)} <span className="text-sm font-normal text-zinc-500 dark:text-zinc-400">kWh</span>
                </div>
                <div className="flex items-center gap-1.5 text-zinc-900 dark:text-white font-extrabold text-xl sm:text-2xl mt-1 tracking-tight">
                  {formatCurrency(currentBill)}
                </div>
              </div>
            </div>

            {/* Simulated State */}
            <div className="bg-emerald-50 dark:bg-emerald-900/30 rounded-2xl p-4 sm:p-5 border border-emerald-200 dark:border-emerald-800/60 flex flex-col justify-between relative overflow-hidden shadow-inner">
              <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 mb-3 z-10 relative">
                After Reduction
              </span>
              <div className="z-10 relative">
                <div className="flex items-center gap-1.5 text-emerald-900 dark:text-emerald-100 font-extrabold text-lg sm:text-xl font-mono tracking-tight">
                  <Leaf className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  {formatUnits(simulatedData.newUnits)} <span className="text-sm font-normal text-emerald-700 dark:text-emerald-300/70">kWh</span>
                </div>
                <div className="flex items-center gap-1.5 text-emerald-900 dark:text-emerald-100 font-extrabold text-xl sm:text-2xl mt-1 tracking-tight">
                  {formatCurrency(simulatedData.newBill)}
                </div>
              </div>
            </div>
            
          </div>

          {/* Potential Saving Result */}
          <div className="bg-gradient-to-r from-emerald-600 to-teal-500 dark:from-emerald-700 dark:to-teal-600 rounded-2xl p-5 sm:p-6 text-white shadow-sm flex items-center justify-between">
            <div>
              <span className="text-xs sm:text-sm font-bold uppercase tracking-wider text-emerald-100 block mb-1">
                Potential Monthly Saving
              </span>
              <div className="text-3xl sm:text-4xl font-extrabold tracking-tight">
                {formatCurrency(simulatedData.saving)}
              </div>
            </div>
            <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center shrink-0">
              <TrendingDown className="w-6 h-6 text-white" />
            </div>
          </div>
          
        </div>
      </div>
    </div>
  );
}
