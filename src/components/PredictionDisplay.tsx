import React from 'react';
import {
  IndianRupee,
  Zap,
  CalendarDays,
  TrendingUp,
  Sparkles,
  Layers,
  BrainCircuit,
  Award,
  CheckCircle2,
  Cpu,
  BarChart3,
  Flame,
  Info,
  ShieldCheck,
  Receipt,
  Scale
} from 'lucide-react';
import { PredictionResult, MLPredictionResult, ModelMetricsData } from '../types';
import { EnergyConsumptionForecast } from './EnergyConsumptionForecast';

interface PredictionDisplayProps {
  result: PredictionResult | null;
  mlResult: MLPredictionResult | null;
  modelMetrics: ModelMetricsData | null;
  isLoadingML?: boolean;
}

export function PredictionDisplay({
  result,
  mlResult,
  modelMetrics,
  isLoadingML = false,
}: PredictionDisplayProps) {
  const safeNum = (val: any, fallback = 0): number => {
    if (val === null || val === undefined || typeof val !== 'number' || isNaN(val) || !isFinite(val)) {
      return fallback;
    }
    return val;
  };

  const formatNum = (num: any, decimals = 2) => {
    const valid = safeNum(num, 0);
    return Number.isInteger(valid) ? valid.toString() : valid.toFixed(decimals);
  };

  const formatCurrency = (amount: any) => {
    const valid = safeNum(amount, 0);
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 2,
    }).format(valid);
  };

  const bestModelName = modelMetrics?.best_model || 'Gradient Boosting Regressor';

  // Loading skeleton state
  if (isLoadingML && !result && !mlResult) {
    return (
      <div id="prediction-loading-state" className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 p-10 sm:p-14 text-center flex flex-col items-center justify-center gap-4">
        <div className="w-16 h-16 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center animate-pulse-glow">
          <BrainCircuit className="w-8 h-8 animate-spin text-emerald-600 dark:text-emerald-400" />
        </div>
        <div>
          <h3 className="text-lg font-bold text-zinc-900 dark:text-white">
            AI is analyzing your energy consumption...
          </h3>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 max-w-sm">
            Executing 100,000-record Gradient Boosting Regressor inference and computing AP LT-1 statutory telescopic slabs.
          </p>
        </div>
        <div className="w-48 h-1.5 bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden mt-2">
          <div className="h-full bg-emerald-500 rounded-full animate-[pulse_1.5s_ease-in-out_infinite] w-3/4"></div>
        </div>
      </div>
    );
  }

  if (!result && !mlResult) {
    return (
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 shadow-xs p-10 sm:p-14 text-center flex flex-col items-center justify-center gap-3 text-zinc-400">
        <div className="w-16 h-16 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-1">
          <Zap className="w-8 h-8 stroke-[1.5]" />
        </div>
        <h3 className="text-base font-bold text-zinc-800 dark:text-zinc-200">No prediction calculated yet</h3>
        <p className="text-xs text-zinc-500 dark:text-zinc-400 max-w-md leading-relaxed">
          Provide your From Date, To Date, Meter Units, State, and Subsidy status on the left, then click &quot;Predict Bill&quot; to run both the AP Telescopic Tariff Engine and the Trained Machine Learning Model.
        </p>
      </div>
    );
  }

  // Values for the AI & Tariff Display
  const currentUnits = safeNum(result?.unitsConsumed, 0);
  const currentEnergyCharge = safeNum(result?.currentTariffBreakdown?.energyCharge ?? result?.currentEnergyCharge, 0);

  const projectedEnergyCharge = safeNum(result?.projectedTariffBreakdown?.energyCharge ?? result?.projectedEnergyCharge, 0);
  const projectedNetBill = safeNum(result?.projectedTariffBreakdown?.netBill, 0);

  const predictedMonthlyUnits = safeNum(mlResult?.predictedMonthlyUnits ?? result?.projectedMonthlyUnits, 0);
  const predictedMonthlyBill = safeNum(
    mlResult?.predictedNetBill ?? result?.projectedTariffBreakdown?.netBill ?? result?.projectedEnergyCharge,
    0
  );

  // Prediction Validation calculations:
  const ruleBasedEstimate = projectedNetBill > 0 ? projectedNetBill : projectedEnergyCharge;
  const predictionDifference = predictedMonthlyBill - ruleBasedEstimate;
  const predictionDifferencePercent = ruleBasedEstimate > 0
    ? (predictionDifference / ruleBasedEstimate) * 100
    : 0;

  return (
    <div id="prediction-results-container" className="flex flex-col gap-6 sm:gap-8">
      {/* 🌟 1. ML FORECAST (ENERGY PREDICTION) */}
      <div
        id="ai-prediction-section"
        className="bg-zinc-900 dark:bg-zinc-950 text-white rounded-2xl border border-zinc-800 shadow-sm p-6 sm:p-8 flex flex-col gap-6 relative overflow-hidden"
      >
        <div className="absolute top-0 right-0 w-80 h-80 bg-emerald-500/10 dark:bg-emerald-500/15 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20"></div>
        <div className="absolute bottom-0 left-1/3 w-80 h-80 bg-blue-500/10 dark:bg-blue-500/15 rounded-full blur-3xl pointer-events-none -mb-20"></div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-zinc-800 gap-3 relative z-10">
          <div>
            <div className="flex items-center gap-2">
              <span className="flex h-2 w-2 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              <span className="text-xs font-bold text-emerald-400 uppercase tracking-widest flex items-center gap-1.5">
                <BrainCircuit className="w-3.5 h-3.5" />
                Energy Prediction Engine
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight mt-0.5">
              ML FORECAST
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-3 py-1 bg-emerald-950/80 border border-emerald-800/80 text-emerald-300 text-xs font-semibold rounded-lg flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5 text-amber-400" />
              100,000 Trained Samples
            </span>
            <span className="px-3 py-1 bg-zinc-800 text-zinc-300 text-xs font-medium rounded-lg">
              Model: {mlResult?.modelUsed || bestModelName}
            </span>
          </div>
        </div>

        {/* Top Two Hero Predicted Metrics */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5 relative z-10">
          {/* Predicted Monthly Consumption */}
          <div
            id="predicted-monthly-consumption-card"
            className="bg-zinc-800/80 backdrop-blur-sm rounded-2xl border border-zinc-700/80 p-5 sm:p-6 flex flex-col justify-between"
          >
            <div className="flex items-center justify-between text-zinc-400 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-zinc-300">
                PREDICTED MONTHLY CONSUMPTION
              </span>
              <div className="w-9 h-9 rounded-xl bg-blue-500/20 text-blue-400 flex items-center justify-center">
                <Sparkles className="w-4 h-4" />
              </div>
            </div>
            <div>
              <div className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
                {formatNum(predictedMonthlyUnits)}
                <span className="text-sm font-semibold text-zinc-400 ml-1.5">kWh</span>
              </div>
              <p className="text-xs text-zinc-400 mt-2">
                Estimated consumption for full monthly cycle ({result?.fromMonthName || 'Current Month'})
              </p>
            </div>
          </div>

          {/* Predicted Monthly Bill */}
          <div
            id="predicted-monthly-bill-card"
            className="bg-gradient-to-br from-emerald-900/90 to-teal-900/90 rounded-2xl border border-emerald-500/40 p-5 sm:p-6 flex flex-col justify-between shadow-sm shadow-emerald-950/50"
          >
            <div className="flex items-center justify-between text-emerald-200 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-200">
                PREDICTED MONTHLY BILL (NET BILL)
              </span>
              <div className="w-9 h-9 rounded-xl bg-emerald-500 text-white flex items-center justify-center shadow-xs">
                <IndianRupee className="w-4 h-4" />
              </div>
            </div>
            <div>
              <div className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
                {isLoadingML ? (
                  <span className="text-xl font-normal text-emerald-200 animate-pulse">Calculating ML...</span>
                ) : (
                  formatCurrency(predictedMonthlyBill)
                )}
              </div>
              <p className="text-xs text-emerald-200 mt-2">
                ML Predicted Net Payable Amount (accounting for Fixed, ED, FPPCA &amp; Subsidy)
              </p>
            </div>
          </div>
        </div>

        {/* Secondary Comparison Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1 relative z-10">
          <div
            id="ai-current-energy-charge-box"
            className="bg-zinc-800/50 rounded-xl border border-zinc-700/60 p-4 flex items-center justify-between"
          >
            <div>
              <span className="text-xs text-zinc-400 font-medium block">
                Current Period Energy Charge:
              </span>
              <span className="text-xl font-bold text-zinc-200 mt-0.5 block">
                {formatCurrency(currentEnergyCharge)}
              </span>
            </div>
            <span className="text-[11px] text-zinc-400 bg-zinc-700/50 px-2.5 py-1 rounded-md">
              {formatNum(currentUnits)} units recorded
            </span>
          </div>

          <div
            id="ai-projected-energy-charge-box"
            className="bg-zinc-800/50 rounded-xl border border-zinc-700/60 p-4 flex items-center justify-between"
          >
            <div>
              <span className="text-xs text-zinc-400 font-medium block">
                Projected Monthly Energy Charge:
              </span>
              <span className="text-xl font-bold text-emerald-400 mt-0.5 block">
                {formatCurrency(projectedEnergyCharge)}
              </span>
            </div>
            <span className="text-[11px] text-emerald-400/90 bg-emerald-950/60 border border-emerald-800/50 px-2.5 py-1 rounded-md">
              AP LT-1 Slabs
            </span>
          </div>
        </div>

        {/* Prediction Validation (ML vs Rule-Based Tariff Engine) */}
        <div
          id="prediction-validation-card"
          className="bg-zinc-950/60 rounded-2xl border border-zinc-800 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs relative z-10"
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/20 text-emerald-300 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-4 h-4" />
            </div>
            <div>
              <span className="font-bold text-zinc-200 block text-sm">
                Prediction Validation (ML vs. Statutory Slabs)
              </span>
              <span className="text-zinc-400 text-xs block mt-0.5">
                Formula: Difference = ML ({formatCurrency(predictedMonthlyBill)}) − Tariff Estimate ({formatCurrency(ruleBasedEstimate)})
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4 bg-zinc-900/90 px-4 py-2.5 rounded-xl border border-zinc-800 self-start sm:self-auto">
            <div>
              <span className="text-[10px] uppercase font-bold text-zinc-400 block">Variance</span>
              <span className={`font-mono font-bold text-sm ${predictionDifference >= 0 ? 'text-emerald-300' : 'text-blue-300'}`}>
                {predictionDifference >= 0 ? '+' : ''}{formatCurrency(predictionDifference)}
              </span>
            </div>
            <div className="h-6 w-px bg-zinc-700"></div>
            <div>
              <span className="text-[10px] uppercase font-bold text-zinc-400 block">Difference %</span>
              <span className="font-mono font-bold text-sm text-zinc-200">
                {predictionDifferencePercent >= 0 ? '+' : ''}{predictionDifferencePercent.toFixed(2)}%
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 🌟 2. OFFICIAL AP TARIFF BREAKDOWN RECEIPT / INVOICE (CURRENT USAGE) */}
      {result && (
        <div
          id="current-bill-estimate-section"
          className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 shadow-xs p-6 sm:p-8 flex flex-col gap-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-zinc-100 dark:border-zinc-800 gap-3">
            <div>
              <div className="flex items-center gap-2">
                <Receipt className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <h3 className="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-widest">
                  Statutory Billing Engine
                </h3>
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-zinc-900 dark:text-white tracking-tight mt-0.5">
                RULE-BASED BILL ESTIMATE
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <span className="px-3 py-1 bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 text-xs font-semibold rounded-lg">
                State: {result.state} (LT-1 Domestic)
              </span>
              <span className="px-3 py-1 bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 text-xs font-semibold rounded-lg">
                Subsidy: {result.subsidy}
              </span>
            </div>
          </div>

          {/* 4 Summary Cards for Current Bill Estimate */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Units Consumed */}
            <div
              id="current-units-card"
              className="bg-zinc-50 dark:bg-zinc-800/60 rounded-2xl border border-zinc-200/80 dark:border-zinc-700/60 p-4 sm:p-5 flex flex-col justify-between"
            >
              <div className="flex items-center justify-between text-zinc-500 dark:text-zinc-400 mb-2">
                <span className="text-xs font-bold uppercase tracking-wider">
                  Units Consumed
                </span>
                <Zap className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              </div>
              <div>
                <div className="text-2xl sm:text-3xl font-light text-zinc-900 dark:text-white">
                  {formatNum(result.unitsConsumed)}
                  <span className="text-xs font-semibold text-zinc-400 ml-1">kWh</span>
                </div>
                <p className="text-[11px] text-zinc-400 mt-1">Recorded in period</p>
              </div>
            </div>

            {/* Billing Days */}
            <div
              id="current-billing-days-card"
              className="bg-zinc-50 dark:bg-zinc-800/60 rounded-2xl border border-zinc-200/80 dark:border-zinc-700/60 p-4 sm:p-5 flex flex-col justify-between"
            >
              <div className="flex items-center justify-between text-zinc-500 dark:text-zinc-400 mb-2">
                <span className="text-xs font-bold uppercase tracking-wider">
                  Billing Days
                </span>
                <CalendarDays className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <div className="text-2xl sm:text-3xl font-light text-zinc-900 dark:text-white">
                  {result.billingDays}
                  <span className="text-xs font-semibold text-zinc-400 ml-1">days</span>
                </div>
                <p className="text-[11px] text-zinc-400 mt-1">
                  ({result.toDate} - {result.fromDate}) + 1
                </p>
              </div>
            </div>

            {/* Average Daily Consumption */}
            <div
              id="current-avg-daily-card"
              className="bg-zinc-50 dark:bg-zinc-800/60 rounded-2xl border border-zinc-200/80 dark:border-zinc-700/60 p-4 sm:p-5 flex flex-col justify-between"
            >
              <div className="flex items-center justify-between text-zinc-500 dark:text-zinc-400 mb-2">
                <span className="text-xs font-bold uppercase tracking-wider">
                  Avg. Daily Pace
                </span>
                <TrendingUp className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              </div>
              <div>
                <div className="text-2xl sm:text-3xl font-light text-zinc-900 dark:text-white">
                  {formatNum(result.averageDailyUnits)}
                  <span className="text-xs font-semibold text-zinc-400 ml-1">kWh/d</span>
                </div>
                <p className="text-[11px] text-zinc-400 mt-1">Units ÷ Billing Days</p>
              </div>
            </div>

            {/* Current Net Bill Card */}
            <div
              id="current-energy-charge-card"
              className="bg-emerald-600 dark:bg-emerald-600 text-white rounded-2xl p-4 sm:p-5 flex flex-col justify-between shadow-sm"
            >
              <div className="flex items-center justify-between text-emerald-100 mb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-100">
                  Current Net Bill
                </span>
                <IndianRupee className="w-4 h-4 text-white" />
              </div>
              <div>
                <div className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                  {formatCurrency(result.currentTariffBreakdown?.netBill ?? result.currentEnergyCharge)}
                </div>
                <p className="text-[11px] text-emerald-100 mt-1">
                  AP Statutory Net Bill (EC: {formatCurrency(result.currentTariffBreakdown?.energyCharge ?? result.currentEnergyCharge)})
                </p>
              </div>
            </div>
          </div>

          {/* 10 Line Items Receipt Table for Current Units */}
          {result.currentTariffBreakdown && (
            <div className="bg-zinc-50/90 dark:bg-zinc-800/40 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 p-4 sm:p-6 flex flex-col gap-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 border-b border-zinc-200 dark:border-zinc-700/80 pb-3">
                <div className="flex items-center gap-2">
                  <Layers className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span className="text-xs font-bold uppercase tracking-wider text-zinc-800 dark:text-zinc-200">
                    Official AP Tariff Surcharge Breakdown ({formatNum(result.unitsConsumed)} Units)
                  </span>
                </div>
                <span className="text-[11px] text-zinc-500 dark:text-zinc-400 font-medium">
                  Gross Bill = Energy + Fixed + Customer + ED + FPPCA + Other &bull; Net Bill = Gross − Subsidy
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
                {/* 1. Energy Charge */}
                <div className="bg-white dark:bg-zinc-800 p-3 rounded-xl border border-zinc-200 dark:border-zinc-700 flex justify-between items-center">
                  <div>
                    <span className="text-zinc-500 dark:text-zinc-400 block font-medium">1. Energy Charge</span>
                    <span className="text-[10px] text-zinc-400">Progressive Slabs</span>
                  </div>
                  <span className="font-mono font-bold text-zinc-800 dark:text-zinc-100 text-sm">
                    {formatCurrency(result.currentTariffBreakdown.energyCharge)}
                  </span>
                </div>

                {/* 2. Fixed Charge */}
                <div className="bg-white dark:bg-zinc-800 p-3 rounded-xl border border-zinc-200 dark:border-zinc-700 flex justify-between items-center">
                  <div>
                    <span className="text-zinc-500 dark:text-zinc-400 block font-medium">2. Fixed Charge</span>
                    <span className="text-[10px] text-zinc-400">AP LT-1 Demand</span>
                  </div>
                  <span className="font-mono font-bold text-zinc-800 dark:text-zinc-100 text-sm">
                    {formatCurrency(result.currentTariffBreakdown.fixedCharge)}
                  </span>
                </div>

                {/* 3. Customer Charge */}
                <div className="bg-white dark:bg-zinc-800 p-3 rounded-xl border border-zinc-200 dark:border-zinc-700 flex justify-between items-center">
                  <div>
                    <span className="text-zinc-500 dark:text-zinc-400 block font-medium">3. Customer Charge</span>
                    <span className="text-[10px] text-zinc-400">DISCOM Service</span>
                  </div>
                  <span className="font-mono font-bold text-zinc-800 dark:text-zinc-100 text-sm">
                    {formatCurrency(result.currentTariffBreakdown.customerCharge)}
                  </span>
                </div>

                {/* 4. Electricity Duty */}
                <div className="bg-white dark:bg-zinc-800 p-3 rounded-xl border border-zinc-200 dark:border-zinc-700 flex justify-between items-center">
                  <div>
                    <span className="text-zinc-500 dark:text-zinc-400 block font-medium">4. Electricity Duty</span>
                    <span className="text-[10px] text-zinc-400">Statutory 6P/u</span>
                  </div>
                  <span className="font-mono font-bold text-zinc-800 dark:text-zinc-100 text-sm">
                    {formatCurrency(result.currentTariffBreakdown.electricityDuty)}
                  </span>
                </div>

                {/* 5. FPPCA-2 Charge */}
                <div className="bg-white dark:bg-zinc-800 p-3 rounded-xl border border-zinc-200 dark:border-zinc-700 flex justify-between items-center">
                  <div>
                    <span className="text-zinc-500 dark:text-zinc-400 block font-medium">5. FPPCA-2 Charge</span>
                    <span className="text-[10px] text-zinc-400">Fuel Adj. Surcharge</span>
                  </div>
                  <span className="font-mono font-bold text-zinc-800 dark:text-zinc-100 text-sm">
                    {formatCurrency(result.currentTariffBreakdown.fppcaCharge)}
                  </span>
                </div>

                {/* 6. Other Charges */}
                <div className="bg-white dark:bg-zinc-800 p-3 rounded-xl border border-zinc-200 dark:border-zinc-700 flex justify-between items-center">
                  <div>
                    <span className="text-zinc-500 dark:text-zinc-400 block font-medium">6. Other Charges</span>
                    <span className="text-[10px] text-zinc-400">Meter / Surcharges</span>
                  </div>
                  <span className="font-mono font-bold text-zinc-800 dark:text-zinc-100 text-sm">
                    {formatCurrency(result.currentTariffBreakdown.otherCharges)}
                  </span>
                </div>

                {/* 7. Gross Bill */}
                <div className="bg-white dark:bg-zinc-800 p-3 rounded-xl border border-zinc-200 dark:border-zinc-700 flex justify-between items-center">
                  <div>
                    <span className="text-zinc-700 dark:text-zinc-300 block font-bold">7. Gross Bill</span>
                    <span className="text-[10px] text-zinc-400">Sum of 6 Items</span>
                  </div>
                  <span className="font-mono font-bold text-blue-600 dark:text-blue-400 text-sm">
                    {formatCurrency(result.currentTariffBreakdown.grossBill)}
                  </span>
                </div>

                {/* 8. Government Subsidy */}
                <div className="bg-white dark:bg-zinc-800 p-3 rounded-xl border border-zinc-200 dark:border-zinc-700 flex justify-between items-center">
                  <div>
                    <span className="text-zinc-500 dark:text-zinc-400 block font-medium">8. Govt Subsidy</span>
                    <span className="text-[10px] text-zinc-400">Lifeline Deduct</span>
                  </div>
                  <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400 text-sm">
                    -{formatCurrency(result.currentTariffBreakdown.govtSubsidy)}
                  </span>
                </div>

                {/* 9. Other Adjustment */}
                <div className="bg-white dark:bg-zinc-800 p-3 rounded-xl border border-zinc-200 dark:border-zinc-700 flex justify-between items-center">
                  <div>
                    <span className="text-zinc-500 dark:text-zinc-400 block font-medium">9. Adjustment</span>
                    <span className="text-[10px] text-zinc-400">Rounding</span>
                  </div>
                  <span className="font-mono font-bold text-zinc-800 dark:text-zinc-100 text-sm">
                    +{formatCurrency(result.currentTariffBreakdown.otherAdjustment)}
                  </span>
                </div>

                {/* 10. Final Net Bill */}
                <div className="bg-emerald-50 dark:bg-emerald-950/60 p-3 rounded-xl border border-emerald-300 dark:border-emerald-800 flex justify-between items-center">
                  <div>
                    <span className="text-emerald-950 dark:text-emerald-100 block font-extrabold">10. Final Net Bill</span>
                    <span className="text-[10px] text-emerald-700 dark:text-emerald-300">Payable Total</span>
                  </div>
                  <span className="font-mono font-extrabold text-emerald-700 dark:text-emerald-300 text-base">
                    {formatCurrency(result.currentTariffBreakdown.netBill)}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Telescopic Slab Breakdown for Current Units */}
          {result.currentSlabs.length > 0 && (
            <div className="bg-zinc-50 dark:bg-zinc-800/40 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 p-4 sm:p-5">
              <div className="flex items-center gap-2 mb-3">
                <Layers className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span className="text-xs font-bold uppercase tracking-wider text-zinc-700 dark:text-zinc-300">
                  Telescopic Progressive Slabs ({formatNum(result.unitsConsumed)} Units)
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2.5">
                {result.currentSlabs.map((slab) => (
                  <div key={slab.label} className="bg-white dark:bg-zinc-800 p-3 rounded-xl border border-zinc-200 dark:border-zinc-700 text-xs flex flex-col justify-between">
                    <div className="flex items-center justify-between text-zinc-500 dark:text-zinc-400 font-medium">
                      <span>{slab.slabRange}</span>
                    </div>
                    <div className="text-[11px] text-zinc-400 mt-0.5">@ ₹{slab.rate.toFixed(2)}/unit</div>
                    <div className="mt-2 pt-2 border-t border-zinc-100 dark:border-zinc-700/80 flex items-center justify-between font-mono">
                      <span className="text-zinc-600 dark:text-zinc-300">{formatNum(slab.units)} u</span>
                      <span className="font-semibold text-emerald-600 dark:text-emerald-400">₹{slab.amount.toFixed(2)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 🌟 3. PROJECTED FULL MONTH AP TARIFF BILL */}
      {result && (
        <div
          id="projected-monthly-bill-section"
          className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 shadow-xs p-6 sm:p-8 flex flex-col gap-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-zinc-100 dark:border-zinc-800 gap-3">
            <div>
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <h3 className="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-widest">
                  Statutory Tariff Extrapolation
                </h3>
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-zinc-900 dark:text-white tracking-tight mt-0.5">
                RULE-BASED PROJECTED BILL ESTIMATE
              </h2>
            </div>
            <div className="text-xs text-zinc-500 dark:text-zinc-400 font-medium">
              Based on {result.daysInFromMonth} days in {result.fromMonthName}
            </div>
          </div>

          {/* 2 Main KPI Cards for Projected Monthly Bill */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {/* Projected Monthly Units */}
            <div
              id="projected-monthly-units-card"
              className="bg-zinc-50 dark:bg-zinc-800/60 rounded-2xl border border-zinc-200/80 dark:border-zinc-700/60 p-5 sm:p-6 flex flex-col justify-between"
            >
              <div className="flex items-center justify-between text-zinc-500 dark:text-zinc-400 mb-3">
                <span className="text-xs font-bold uppercase tracking-wider">
                  Projected Monthly Units
                </span>
                <div className="w-9 h-9 rounded-xl bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400 flex items-center justify-center">
                  <Sparkles className="w-4 h-4" />
                </div>
              </div>
              <div>
                <div className="text-3xl sm:text-4xl font-light text-zinc-900 dark:text-white">
                  {formatNum(result.projectedMonthlyUnits)}
                  <span className="text-sm font-semibold text-zinc-400 ml-1.5">kWh</span>
                </div>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-2 font-mono">
                  {formatNum(result.averageDailyUnits)} units/day × {result.daysInFromMonth} days ({result.fromMonthName})
                </p>
              </div>
            </div>

            {/* Projected Net Bill */}
            <div
              id="projected-energy-charge-card"
              className="bg-emerald-50 dark:bg-emerald-950/40 rounded-2xl border border-emerald-200 dark:border-emerald-800/60 p-5 sm:p-6 flex flex-col justify-between"
            >
              <div className="flex items-center justify-between text-emerald-800 dark:text-emerald-300 mb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                  Projected Net Bill (AP Rule-Based)
                </span>
                <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-xs">
                  <IndianRupee className="w-4 h-4" />
                </div>
              </div>
              <div>
                <div className="text-3xl sm:text-4xl font-extrabold text-emerald-950 dark:text-emerald-100 tracking-tight">
                  {formatCurrency(result.projectedTariffBreakdown?.netBill ?? result.projectedEnergyCharge)}
                </div>
                <p className="text-xs text-emerald-700 dark:text-emerald-300 mt-2 font-medium">
                  Full month Net Payable Amount (Energy Charge: {formatCurrency(result.projectedTariffBreakdown?.energyCharge ?? result.projectedEnergyCharge)})
                </p>
              </div>
            </div>
          </div>

          {/* 10 Line Items Table for Projected Units */}
          {result.projectedTariffBreakdown && (
            <div className="bg-zinc-50/90 dark:bg-zinc-800/40 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 p-4 sm:p-6 flex flex-col gap-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 border-b border-zinc-200 dark:border-zinc-700/80 pb-3">
                <div className="flex items-center gap-2">
                  <Layers className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span className="text-xs font-bold uppercase tracking-wider text-zinc-800 dark:text-zinc-200">
                    Projected Full Month AP Tariff Breakdown ({formatNum(result.projectedMonthlyUnits)} Units)
                  </span>
                </div>
                <span className="text-[11px] text-zinc-500 dark:text-zinc-400 font-medium">
                  Telescopic Progressive AP Schedule &bull; Subsidy: {result.subsidy}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
                <div className="bg-white dark:bg-zinc-800 p-3 rounded-xl border border-zinc-200 dark:border-zinc-700 flex justify-between items-center">
                  <div>
                    <span className="text-zinc-500 dark:text-zinc-400 block font-medium">1. Energy Charge</span>
                    <span className="text-[10px] text-zinc-400">Progressive Slabs</span>
                  </div>
                  <span className="font-mono font-bold text-zinc-800 dark:text-zinc-100 text-sm">
                    {formatCurrency(result.projectedTariffBreakdown.energyCharge)}
                  </span>
                </div>

                <div className="bg-white dark:bg-zinc-800 p-3 rounded-xl border border-zinc-200 dark:border-zinc-700 flex justify-between items-center">
                  <div>
                    <span className="text-zinc-500 dark:text-zinc-400 block font-medium">2. Fixed Charge</span>
                    <span className="text-[10px] text-zinc-400">AP LT-1 Demand</span>
                  </div>
                  <span className="font-mono font-bold text-zinc-800 dark:text-zinc-100 text-sm">
                    {formatCurrency(result.projectedTariffBreakdown.fixedCharge)}
                  </span>
                </div>

                <div className="bg-white dark:bg-zinc-800 p-3 rounded-xl border border-zinc-200 dark:border-zinc-700 flex justify-between items-center">
                  <div>
                    <span className="text-zinc-500 dark:text-zinc-400 block font-medium">3. Customer Charge</span>
                    <span className="text-[10px] text-zinc-400">DISCOM Service</span>
                  </div>
                  <span className="font-mono font-bold text-zinc-800 dark:text-zinc-100 text-sm">
                    {formatCurrency(result.projectedTariffBreakdown.customerCharge)}
                  </span>
                </div>

                <div className="bg-white dark:bg-zinc-800 p-3 rounded-xl border border-zinc-200 dark:border-zinc-700 flex justify-between items-center">
                  <div>
                    <span className="text-zinc-500 dark:text-zinc-400 block font-medium">4. Electricity Duty</span>
                    <span className="text-[10px] text-zinc-400">Statutory Duty</span>
                  </div>
                  <span className="font-mono font-bold text-zinc-800 dark:text-zinc-100 text-sm">
                    {formatCurrency(result.projectedTariffBreakdown.electricityDuty)}
                  </span>
                </div>

                <div className="bg-white dark:bg-zinc-800 p-3 rounded-xl border border-zinc-200 dark:border-zinc-700 flex justify-between items-center">
                  <div>
                    <span className="text-zinc-500 dark:text-zinc-400 block font-medium">5. FPPCA-2 Charge</span>
                    <span className="text-[10px] text-zinc-400">Fuel Adj. Surcharge</span>
                  </div>
                  <span className="font-mono font-bold text-zinc-800 dark:text-zinc-100 text-sm">
                    {formatCurrency(result.projectedTariffBreakdown.fppcaCharge)}
                  </span>
                </div>

                <div className="bg-white dark:bg-zinc-800 p-3 rounded-xl border border-zinc-200 dark:border-zinc-700 flex justify-between items-center">
                  <div>
                    <span className="text-zinc-500 dark:text-zinc-400 block font-medium">6. Other Charges</span>
                    <span className="text-[10px] text-zinc-400">Meter / Surcharges</span>
                  </div>
                  <span className="font-mono font-bold text-zinc-800 dark:text-zinc-100 text-sm">
                    {formatCurrency(result.projectedTariffBreakdown.otherCharges)}
                  </span>
                </div>

                <div className="bg-white dark:bg-zinc-800 p-3 rounded-xl border border-zinc-200 dark:border-zinc-700 flex justify-between items-center">
                  <div>
                    <span className="text-zinc-700 dark:text-zinc-300 block font-bold">7. Gross Bill</span>
                    <span className="text-[10px] text-zinc-400">Sum of 6 Items</span>
                  </div>
                  <span className="font-mono font-bold text-blue-600 dark:text-blue-400 text-sm">
                    {formatCurrency(result.projectedTariffBreakdown.grossBill)}
                  </span>
                </div>

                <div className="bg-white dark:bg-zinc-800 p-3 rounded-xl border border-zinc-200 dark:border-zinc-700 flex justify-between items-center">
                  <div>
                    <span className="text-zinc-500 dark:text-zinc-400 block font-medium">8. Govt Subsidy</span>
                    <span className="text-[10px] text-zinc-400">Lifeline Deduct</span>
                  </div>
                  <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400 text-sm">
                    -{formatCurrency(result.projectedTariffBreakdown.govtSubsidy)}
                  </span>
                </div>

                <div className="bg-white dark:bg-zinc-800 p-3 rounded-xl border border-zinc-200 dark:border-zinc-700 flex justify-between items-center">
                  <div>
                    <span className="text-zinc-500 dark:text-zinc-400 block font-medium">9. Adjustment</span>
                    <span className="text-[10px] text-zinc-400">Rounding</span>
                  </div>
                  <span className="font-mono font-bold text-zinc-800 dark:text-zinc-100 text-sm">
                    +{formatCurrency(result.projectedTariffBreakdown.otherAdjustment)}
                  </span>
                </div>

                <div className="bg-emerald-50 dark:bg-emerald-950/60 p-3 rounded-xl border border-emerald-300 dark:border-emerald-800 flex justify-between items-center">
                  <div>
                    <span className="text-emerald-950 dark:text-emerald-100 block font-extrabold">10. Final Net Bill</span>
                    <span className="text-[10px] text-emerald-700 dark:text-emerald-300">Payable Total</span>
                  </div>
                  <span className="font-mono font-extrabold text-emerald-700 dark:text-emerald-300 text-base">
                    {formatCurrency(result.projectedTariffBreakdown.netBill)}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Telescopic Slab Breakdown */}
          {result.projectedSlabs.length > 0 && (
            <div className="bg-zinc-50 dark:bg-zinc-800/40 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 p-4 sm:p-5">
              <div className="flex items-center gap-2 mb-3">
                <Layers className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span className="text-xs font-bold uppercase tracking-wider text-zinc-700 dark:text-zinc-300">
                  Telescopic Slab Breakdown for {formatNum(result.projectedMonthlyUnits)} Projected Units
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2.5">
                {result.projectedSlabs.map((slab) => (
                  <div key={slab.label} className="bg-white dark:bg-zinc-800 p-3 rounded-xl border border-zinc-200 dark:border-zinc-700 text-xs flex flex-col justify-between">
                    <div className="flex items-center justify-between text-zinc-500 dark:text-zinc-400 font-medium">
                      <span>{slab.slabRange}</span>
                    </div>
                    <div className="text-[11px] text-zinc-400 mt-0.5">@ ₹{slab.rate.toFixed(2)}/unit</div>
                    <div className="mt-2 pt-2 border-t border-zinc-100 dark:border-zinc-700/80 flex items-center justify-between font-mono">
                      <span className="text-zinc-600 dark:text-zinc-300">{formatNum(slab.units)} u</span>
                      <span className="font-semibold text-emerald-600 dark:text-emerald-400">₹{slab.amount.toFixed(2)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 🌟 4. EMBEDDED FORECAST COMPONENT */}
      <EnergyConsumptionForecast
        result={result}
        mlResult={mlResult}
        isEmbedded={true}
      />
    </div>
  );
}
