import React, { useState } from 'react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  Legend, 
  Cell 
} from 'recharts';
import { 
  CheckCircle2, 
  ShieldAlert, 
  Cpu, 
  Database, 
  GitBranch, 
  Award, 
  TrendingUp, 
  Layers, 
  Lock,
  Activity,
  Zap,
  ArrowRight
} from 'lucide-react';
import { ModelMetricsData } from '../types';

interface MLModelAnalysisProps {
  metrics: ModelMetricsData | null;
  onNavigateToPredictor?: () => void;
}

export function MLModelAnalysis({ metrics, onNavigateToPredictor }: MLModelAnalysisProps) {
  const [activeChartMetric, setActiveChartMetric] = useState<'errors' | 'r2'>('errors');

  // Fallback defaults if metrics are still loading
  const modelsData = metrics?.models || {
    'Linear Regression': { mae: 141.03, rmse: 184.88, r2: 0.9796, train_time_sec: 0.04 },
    'Random Forest Regressor': { mae: 11.31, rmse: 16.49, r2: 0.9998, train_time_sec: 22.09 },
    'Gradient Boosting Regressor': { mae: 11.22, rmse: 15.86, r2: 0.9998, train_time_sec: 30.42 }
  };

  const totalDatasetRows = metrics?.total_dataset_rows || 100000;
  const trainRows = metrics?.train_rows || 80000;
  const testRows = metrics?.test_rows || 20000;
  const bestModelName = metrics?.best_model || 'Gradient Boosting Regressor';

  // Format table data
  const tableRows = [
    {
      name: 'Linear Regression',
      mae: modelsData['Linear Regression']?.mae ?? 141.03,
      rmse: modelsData['Linear Regression']?.rmse ?? 184.88,
      r2: modelsData['Linear Regression']?.r2 ?? 0.9796,
      time: modelsData['Linear Regression']?.train_time_sec ?? 0.04,
      isBest: false,
      status: 'Baseline Model'
    },
    {
      name: 'Random Forest Regressor',
      mae: modelsData['Random Forest Regressor']?.mae ?? 11.31,
      rmse: modelsData['Random Forest Regressor']?.rmse ?? 16.49,
      r2: modelsData['Random Forest Regressor']?.r2 ?? 0.9998,
      time: modelsData['Random Forest Regressor']?.train_time_sec ?? 22.09,
      isBest: false,
      status: 'High Precision'
    },
    {
      name: 'Gradient Boosting Regressor',
      mae: modelsData['Gradient Boosting Regressor']?.mae ?? 11.22,
      rmse: modelsData['Gradient Boosting Regressor']?.rmse ?? 15.86,
      r2: modelsData['Gradient Boosting Regressor']?.r2 ?? 0.9998,
      time: modelsData['Gradient Boosting Regressor']?.train_time_sec ?? 30.42,
      isBest: true,
      status: 'Best Model'
    }
  ];

  // Prepare chart datasets
  const errorChartData = [
    {
      name: 'Linear Reg',
      fullName: 'Linear Regression',
      MAE: modelsData['Linear Regression']?.mae ?? 141.03,
      RMSE: modelsData['Linear Regression']?.rmse ?? 184.88,
    },
    {
      name: 'Random Forest',
      fullName: 'Random Forest Regressor',
      MAE: modelsData['Random Forest Regressor']?.mae ?? 11.31,
      RMSE: modelsData['Random Forest Regressor']?.rmse ?? 16.49,
    },
    {
      name: 'Gradient Boost',
      fullName: 'Gradient Boosting Regressor',
      MAE: modelsData['Gradient Boosting Regressor']?.mae ?? 11.22,
      RMSE: modelsData['Gradient Boosting Regressor']?.rmse ?? 15.86,
    }
  ];

  const r2ChartData = [
    {
      name: 'Linear Reg',
      fullName: 'Linear Regression',
      R2: (modelsData['Linear Regression']?.r2 ?? 0.9796) * 100,
      r2Raw: modelsData['Linear Regression']?.r2 ?? 0.9796,
      fill: '#94a3b8'
    },
    {
      name: 'Random Forest',
      fullName: 'Random Forest Regressor',
      R2: (modelsData['Random Forest Regressor']?.r2 ?? 0.9998) * 100,
      r2Raw: modelsData['Random Forest Regressor']?.r2 ?? 0.9998,
      fill: '#38bdf8'
    },
    {
      name: 'Gradient Boost',
      fullName: 'Gradient Boosting Regressor',
      R2: (modelsData['Gradient Boosting Regressor']?.r2 ?? 0.9998) * 100,
      r2Raw: modelsData['Gradient Boosting Regressor']?.r2 ?? 0.9998,
      fill: '#10b981'
    }
  ];

  // Features list specifications
  const featuresUsed = [
    { name: 'from_date', type: 'Date / String', desc: 'Start date of the billing measurement window' },
    { name: 'to_date', type: 'Date / String', desc: 'End date of the billing measurement window' },
    { name: 'billing_days', type: 'Integer', desc: 'Active duration in days: (to_date - from_date) + 1' },
    { name: 'meter_units', type: 'Float / Numeric', desc: 'Meter units consumed during the measured window' },
    { name: 'state', type: 'Categorical (AP)', desc: 'State jurisdiction (encoded as binary state_AP = 1)' },
    { name: 'subsidy_available', type: 'Binary (1 / 0)', desc: 'Eligibility flag for government domestic tariff subsidies' },
    { name: 'avg_units', type: 'Float', desc: 'Daily rate of power consumption: meter_units / billing_days' },
    { name: 'month', type: 'Integer (1–12)', desc: 'Calendar month of billing cycle extracted from from_date' },
    { name: 'month_days', type: 'Integer (28–31)', desc: 'Total calendar days in the respective billing month' },
    { name: 'projected_monthly_units', type: 'Float', desc: 'Extrapolated monthly consumption: avg_units × month_days' }
  ];

  const featuresExcluded = [
    { name: 'energy_charge', reason: 'Telescopic slab subtotal derived downstream' },
    { name: 'fixed_charge', reason: 'Connected load & category fixed base charge' },
    { name: 'electricity_duty', reason: 'State tax percentage applied on billed energy' },
    { name: 'fppca_charge', reason: 'Fuel & power purchase cost adjustment surcharge' },
    { name: 'other_charges', reason: 'Customer service, meter rent, and cess fees' },
    { name: 'bill_amount', reason: 'Gross calculated total before subsidy deductions' },
    { name: 'govt_subsidy', reason: 'Government rebate calculated from gross bill' },
    { name: 'net_bill', reason: 'Target output variable (ground truth for regression)' }
  ];

  const workflowSteps = [
    {
      step: 1,
      title: 'User Input',
      icon: <Database className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />,
      desc: 'User provides from_date, to_date, meter_units, state, and subsidy_available.'
    },
    {
      step: 2,
      title: 'Date & Consumption Processing',
      icon: <Activity className="w-5 h-5 text-blue-600 dark:text-blue-400" />,
      desc: 'System computes billing_days (inclusive duration) and extracts month_days for the target cycle.'
    },
    {
      step: 3,
      title: 'Feature Engineering',
      icon: <Layers className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />,
      desc: 'Derives avg_units (daily pace), projected_monthly_units (monthly burn rate), state_AP, and subsidy binary.'
    },
    {
      step: 4,
      title: 'Trained Gradient Boosting Model',
      icon: <Cpu className="w-5 h-5 text-amber-600 dark:text-amber-400" />,
      desc: 'The trained Gradient Boosting Regressor (model.pkl, R² = 0.9998) processes the 8 clean feature inputs.'
    },
    {
      step: 5,
      title: 'Monthly Bill Prediction',
      icon: <TrendingUp className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />,
      desc: 'Outputs the final predicted net electricity bill (in ₹) with low error (MAE ₹11.22, RMSE ₹15.86).'
    },
    {
      step: 6,
      title: 'Results Dashboard',
      icon: <Award className="w-5 h-5 text-purple-600 dark:text-purple-400" />,
      desc: 'Presents current period stats, monthly projections, AP telescopic slab breakdown, and tier alerts.'
    }
  ];

  return (
    <div id="ml-model-analysis-view" className="w-full flex flex-col gap-6 sm:gap-8">
      {/* Top Banner & Metadata */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl p-6 sm:p-8 border border-zinc-200/80 dark:border-zinc-800 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-zinc-100 dark:border-zinc-800">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 mb-2">
              <Award className="w-3.5 h-3.5" />
              Machine Learning Benchmarking
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-zinc-900 dark:text-white tracking-tight">
              ML Model Analysis &amp; Evaluation
            </h2>
            <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1 max-w-3xl">
              Performance metrics, architectural design, data leakage prevention, and end-to-end inference flow trained on the 100,000-record Smart Energy billing dataset.
            </p>
          </div>
          {onNavigateToPredictor && (
            <button
              onClick={onNavigateToPredictor}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-zinc-900 dark:bg-emerald-600 hover:bg-zinc-800 dark:hover:bg-emerald-500 text-white text-xs font-semibold transition-all shadow-xs shrink-0 self-start md:self-center cursor-pointer"
            >
              <Zap className="w-4 h-4 text-emerald-400 dark:text-white" />
              Open Live Predictor
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* 4 Metadata Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
          <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200/80 dark:border-zinc-700/60">
            <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider block">Dataset Size</span>
            <span className="text-xl sm:text-2xl font-bold text-zinc-900 dark:text-white mt-1 block">
              {totalDatasetRows.toLocaleString()}
            </span>
            <span className="text-[11px] text-zinc-500 dark:text-zinc-400 font-medium mt-0.5 block">
              Electricity billing records
            </span>
          </div>

          <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200/80 dark:border-zinc-700/60">
            <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider block">Train / Test Split</span>
            <span className="text-xl sm:text-2xl font-bold text-zinc-900 dark:text-white mt-1 block">
              80% / 20%
            </span>
            <span className="text-[11px] text-zinc-500 dark:text-zinc-400 font-medium mt-0.5 block">
              {trainRows.toLocaleString()} train &bull; {testRows.toLocaleString()} test
            </span>
          </div>

          <div className="p-4 rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60">
            <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider block">Best Model</span>
            <span className="text-lg sm:text-xl font-bold text-emerald-900 dark:text-emerald-200 mt-1 block truncate">
              {bestModelName}
            </span>
            <span className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium mt-0.5 block">
              Lowest MAE &amp; Lowest RMSE
            </span>
          </div>

          <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200/80 dark:border-zinc-700/60">
            <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider block">Target Accuracy</span>
            <span className="text-xl sm:text-2xl font-bold text-zinc-900 dark:text-white mt-1 block">
              R² = {modelsData['Gradient Boosting Regressor']?.r2 ?? 0.9998}
            </span>
            <span className="text-[11px] text-zinc-500 dark:text-zinc-400 font-medium mt-0.5 block">
              MAE ₹{modelsData['Gradient Boosting Regressor']?.mae ?? 11.22} &bull; RMSE ₹{modelsData['Gradient Boosting Regressor']?.rmse ?? 15.86}
            </span>
          </div>
        </div>
      </div>

      {/* Model Comparison Table */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl p-6 sm:p-8 border border-zinc-200/80 dark:border-zinc-800 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6">
          <div>
            <h3 className="text-lg font-bold text-zinc-900 dark:text-white tracking-tight flex items-center gap-2">
              <GitBranch className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              Model Performance Comparison
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Evaluated on 20,000 holdout test samples with 5-fold validation consistency.
            </p>
          </div>
          <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-800 px-3 py-1 rounded-full self-start sm:self-auto">
            Random State: 42
          </span>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-zinc-200 dark:border-zinc-800">
          <table className="w-full text-left text-sm">
            <thead className="bg-zinc-50 dark:bg-zinc-800/80 text-zinc-600 dark:text-zinc-300 text-xs font-semibold uppercase tracking-wider border-b border-zinc-200 dark:border-zinc-800">
              <tr>
                <th className="py-3.5 px-4 sm:px-6">Model</th>
                <th className="py-3.5 px-4 text-right">MAE (₹)</th>
                <th className="py-3.5 px-4 text-right">RMSE (₹)</th>
                <th className="py-3.5 px-4 text-right">R² Score</th>
                <th className="py-3.5 px-4 sm:px-6 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800 text-zinc-700 dark:text-zinc-300">
              {tableRows.map((row) => (
                <tr 
                  key={row.name}
                  className={`transition-colors ${
                    row.isBest 
                      ? 'bg-emerald-50/60 dark:bg-emerald-950/30 font-medium' 
                      : 'hover:bg-zinc-50/80 dark:hover:bg-zinc-800/40'
                  }`}
                >
                  <td className="py-4 px-4 sm:px-6">
                    <div className="flex items-center gap-2.5">
                      <div className={`w-2.5 h-2.5 rounded-full ${row.isBest ? 'bg-emerald-500 ring-4 ring-emerald-100 dark:ring-emerald-950' : 'bg-zinc-400'}`} />
                      <div>
                        <span className={`font-semibold ${row.isBest ? 'text-emerald-950 dark:text-emerald-300 text-base' : 'text-zinc-900 dark:text-white'}`}>
                          {row.name}
                        </span>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400 font-normal">
                          Train Time: {row.time}s
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="py-4 px-4 text-right font-mono font-medium">
                    ₹{row.mae.toFixed(2)}
                  </td>
                  <td className="py-4 px-4 text-right font-mono font-medium">
                    ₹{row.rmse.toFixed(2)}
                  </td>
                  <td className="py-4 px-4 text-right font-mono font-semibold text-zinc-900 dark:text-white">
                    {row.r2.toFixed(4)}
                  </td>
                  <td className="py-4 px-4 sm:px-6 text-center">
                    {row.isBest ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-600 text-white shadow-xs">
                        <Award className="w-3.5 h-3.5" />
                        Best Model
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400">
                        {row.status}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-4 p-3.5 rounded-2xl bg-emerald-50/50 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-900/60 text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span>
            <strong>Gradient Boosting Regressor</strong> achieved the lowest Mean Absolute Error (<strong>₹11.22</strong>) and lowest Root Mean Squared Error (<strong>₹15.86</strong>), and is selected as the primary production inference model.
          </span>
        </div>
      </div>

      {/* Model Benchmark Visualizations (Bar Charts) */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl p-6 sm:p-8 border border-zinc-200/80 dark:border-zinc-800 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h3 className="text-lg font-bold text-zinc-900 dark:text-white tracking-tight">
              Metric Visualizations &amp; Comparison
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Side-by-side graphical comparison of prediction error (MAE/RMSE) and explained variance (R²).
            </p>
          </div>
          <div className="flex items-center bg-zinc-100 dark:bg-zinc-800 p-1 rounded-xl self-start sm:self-auto border border-zinc-200 dark:border-zinc-700">
            <button
              onClick={() => setActiveChartMetric('errors')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                activeChartMetric === 'errors'
                  ? 'bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white shadow-xs'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
              }`}
            >
              Error Comparison (MAE &amp; RMSE)
            </button>
            <button
              onClick={() => setActiveChartMetric('r2')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                activeChartMetric === 'r2'
                  ? 'bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white shadow-xs'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
              }`}
            >
              R² Score Comparison
            </button>
          </div>
        </div>

        {activeChartMetric === 'errors' ? (
          <div>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={errorChartData} margin={{ top: 20, right: 30, left: 10, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155" opacity={0.3} />
                  <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 12, fontWeight: 500 }} />
                  <YAxis 
                    tick={{ fill: '#94a3b8', fontSize: 12 }} 
                    unit=" ₹" 
                    label={{ value: 'Error (₹ INR)', angle: -90, position: 'insideLeft', fill: '#94a3b8', fontSize: 12 }} 
                  />
                  <Tooltip 
                    formatter={(value: any) => [`₹${Number(value).toFixed(2)}`, '']}
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '12px', color: '#f8fafc', fontSize: '12px' }}
                    itemStyle={{ color: '#f8fafc' }}
                  />
                  <Legend wrapperStyle={{ paddingTop: '12px', fontSize: '12px' }} />
                  <Bar dataKey="MAE" name="Mean Absolute Error (MAE)" fill="#0284c7" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="RMSE" name="Root Mean Squared Error (RMSE)" fill="#0f766e" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <p className="text-xs text-center text-zinc-500 dark:text-zinc-400 mt-2">
              Lower is better &bull; Gradient Boosting Regressor demonstrates minimal error deviations across both metrics.
            </p>
          </div>
        ) : (
          <div>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={r2ChartData} margin={{ top: 20, right: 30, left: 10, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155" opacity={0.3} />
                  <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 12, fontWeight: 500 }} />
                  <YAxis 
                    domain={[95, 100]} 
                    tick={{ fill: '#94a3b8', fontSize: 12 }} 
                    unit="%" 
                    label={{ value: 'R² Accuracy %', angle: -90, position: 'insideLeft', fill: '#94a3b8', fontSize: 12 }} 
                  />
                  <Tooltip 
                    formatter={(value: any, name: any, props: any) => [`${props.payload.r2Raw.toFixed(4)} (${Number(value).toFixed(2)}%)`, 'R² Score']}
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '12px', color: '#f8fafc', fontSize: '12px' }}
                  />
                  <Bar dataKey="R2" name="R² Score (%)" radius={[6, 6, 0, 0]}>
                    {r2ChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <p className="text-xs text-center text-zinc-500 dark:text-zinc-400 mt-2">
              Higher is better &bull; Both tree-based models achieve &gt;0.999 explained variance on the 20,000-sample test set.
            </p>
          </div>
        )}
      </div>

      {/* Two Columns: Features Used vs Features Not Used */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8">
        {/* Section 1: Features Used for ML */}
        <div className="bg-white dark:bg-zinc-900 rounded-2xl p-6 sm:p-8 border border-zinc-200/80 dark:border-zinc-800 shadow-xs flex flex-col">
          <div className="flex items-center gap-2.5 pb-4 border-b border-zinc-100 dark:border-zinc-800">
            <div className="w-8 h-8 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 flex items-center justify-center text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-zinc-900 dark:text-white tracking-tight">
                FEATURES USED FOR ML
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">10 raw and engineered inputs passed to the model</p>
            </div>
          </div>

          <div className="mt-4 divide-y divide-zinc-100 dark:divide-zinc-800 flex-1">
            {featuresUsed.map((feat, idx) => (
              <div key={feat.name} className="py-2.5 flex items-start justify-between gap-3 text-xs">
                <div className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 font-mono text-[10px] font-bold flex items-center justify-center shrink-0">
                    {idx + 1}
                  </span>
                  <div>
                    <code className="font-mono font-bold text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 px-1.5 py-0.5 rounded border border-emerald-200 dark:border-emerald-800">
                      {feat.name}
                    </code>
                    <p className="text-zinc-500 dark:text-zinc-400 text-[11px] mt-0.5">{feat.desc}</p>
                  </div>
                </div>
                <span className="text-[11px] text-zinc-400 font-medium shrink-0">
                  {feat.type}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-5 p-3 rounded-2xl bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200 dark:border-zinc-700 text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
            <strong>Feature Engineering Note:</strong> Ratios like <code className="text-zinc-800 dark:text-zinc-200 font-mono">avg_units</code> and monthly extrapolated targets allow the model to generalize across arbitrary billing windows (e.g., 3 days, 15 days, 30 days).
          </div>
        </div>

        {/* Section 2: Features Excluded to Prevent Data Leakage */}
        <div className="bg-white dark:bg-zinc-900 rounded-2xl p-6 sm:p-8 border border-zinc-200/80 dark:border-zinc-800 shadow-xs flex flex-col">
          <div className="flex items-center gap-2.5 pb-4 border-b border-zinc-100 dark:border-zinc-800">
            <div className="w-8 h-8 rounded-xl bg-amber-100 dark:bg-amber-950/60 flex items-center justify-center text-amber-700 dark:text-amber-400">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-zinc-900 dark:text-white tracking-tight">
                FEATURES NOT USED AS INPUT
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">Excluded billing-output columns</p>
            </div>
          </div>

          {/* Data Leakage Callout Box */}
          <div className="mt-4 p-4 rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 leading-relaxed flex items-start gap-2.5">
            <ShieldAlert className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div>
              <strong className="font-semibold block mb-0.5">Data Leakage Prevention:</strong>
              These billing-output columns are strictly excluded from the model input feature matrix to prevent data leakage. In real-world inference, billing sub-charges and exact subsidy totals are computed downstream. Including them as inputs would artificially leak target calculations into features.
            </div>
          </div>

          <div className="mt-4 divide-y divide-zinc-100 dark:divide-zinc-800 flex-1">
            {featuresExcluded.map((feat) => (
              <div key={feat.name} className="py-2.5 flex items-start justify-between gap-3 text-xs">
                <div className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-red-50 dark:bg-red-950/60 text-red-600 dark:text-red-400 font-mono text-[10px] font-bold flex items-center justify-center shrink-0">
                    ✕
                  </span>
                  <div>
                    <code className="font-mono font-semibold text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/60 px-1.5 py-0.5 rounded border border-red-200 dark:border-red-800">
                      {feat.name}
                    </code>
                    <p className="text-zinc-500 dark:text-zinc-400 text-[11px] mt-0.5">{feat.reason}</p>
                  </div>
                </div>
                <span className="text-[10px] font-semibold uppercase tracking-wider text-red-500 dark:text-red-400 bg-red-50 dark:bg-red-950/60 px-2 py-0.5 rounded-full shrink-0">
                  Excluded
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Section 3: How the Prediction Works (Flow Diagram) */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl p-6 sm:p-8 border border-zinc-200/80 dark:border-zinc-800 shadow-xs">
        <div className="mb-6">
          <h3 className="text-lg font-bold text-zinc-900 dark:text-white tracking-tight flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            HOW THE PREDICTION WORKS
          </h3>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
            Sequential pipeline from user inputs to machine learning inference and final dashboard rendering.
          </p>
        </div>

        {/* Step Cards with Flow Connectors */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 relative">
          {workflowSteps.map((item) => (
            <div 
              key={item.step} 
              className="p-5 rounded-2xl bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200/80 dark:border-zinc-700/60 relative flex flex-col justify-between hover:border-zinc-300 dark:hover:border-zinc-600 transition-colors"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="w-9 h-9 rounded-xl bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 flex items-center justify-center shadow-xs">
                    {item.icon}
                  </div>
                  <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-md bg-zinc-200/80 dark:bg-zinc-700 text-zinc-700 dark:text-zinc-300">
                    Step {item.step}
                  </span>
                </div>
                <h4 className="text-sm font-bold text-zinc-900 dark:text-white mb-1">
                  {item.title}
                </h4>
                <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  {item.desc}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* Linear Flow Indicator */}
        <div className="mt-6 p-4 rounded-2xl bg-zinc-900 dark:bg-zinc-950 text-zinc-300 border border-zinc-800 flex flex-wrap items-center justify-center gap-2 text-xs font-medium">
          <span className="text-emerald-400 font-semibold">User Input</span>
          <span className="text-zinc-600">&rarr;</span>
          <span className="text-zinc-200">Date &amp; Consumption Processing</span>
          <span className="text-zinc-600">&rarr;</span>
          <span className="text-zinc-200">Feature Engineering</span>
          <span className="text-zinc-600">&rarr;</span>
          <span className="text-amber-300 font-semibold">Trained Gradient Boosting Model</span>
          <span className="text-zinc-600">&rarr;</span>
          <span className="text-emerald-300 font-semibold">Monthly Bill Prediction</span>
          <span className="text-zinc-600">&rarr;</span>
          <span className="text-purple-300">Results Dashboard</span>
        </div>
      </div>
    </div>
  );
}
