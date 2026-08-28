import React from 'react';
import { Sparkles, RotateCcw, Calendar, Gauge, MapPin, Award, Zap } from 'lucide-react';
import { EnergyFormData, StateCode, SubsidyOption } from '../types';

interface EnergyFormProps {
  formData: EnergyFormData;
  setFormData: React.Dispatch<React.SetStateAction<EnergyFormData>>;
  onSubmit: (e: React.FormEvent) => void;
  onReset: () => void;
  error?: string | null;
}

export function EnergyForm({
  formData,
  setFormData,
  onSubmit,
  onReset,
  error,
}: EnergyFormProps) {
  const handleChange = (
    field: keyof EnergyFormData,
    value: string
  ) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const setSample128 = () => {
    setFormData({
      fromDate: '2026-08-01',
      toDate: '2026-08-03',
      unitsConsumed: '128',
      state: 'AP',
      subsidy: 'Yes',
    });
  };

  const setSample316 = () => {
    setFormData({
      fromDate: '2026-08-01',
      toDate: '2026-08-31',
      unitsConsumed: '316',
      state: 'AP',
      subsidy: 'Yes',
    });
  };

  return (
    <div id="energy-form-card" className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 shadow-xs p-6 sm:p-7 flex flex-col gap-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-zinc-100 dark:border-zinc-800 gap-2">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-zinc-900 dark:text-white flex items-center gap-2">
            <Zap className="w-4 h-4 text-emerald-600 dark:text-emerald-400 fill-current" />
            Input Parameters
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
            Enter billing period &amp; power consumption
          </p>
        </div>

        {/* Quick Sample Presets */}
        <div className="flex flex-wrap items-center gap-1.5 self-start sm:self-auto">
          <button
            id="sample-data-btn"
            type="button"
            onClick={setSample128}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 rounded-lg transition-colors cursor-pointer border border-emerald-200 dark:border-emerald-800"
            title="Fill with 128 units 3-day sample"
          >
            Sample (128u)
          </button>
          <button
            id="sample-316-btn"
            type="button"
            onClick={setSample316}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900/60 rounded-lg transition-colors cursor-pointer border border-blue-200 dark:border-blue-800"
            title="Fill with 316 units full month validation sample"
          >
            Sample (316u)
          </button>
        </div>
      </div>

      {error && (
        <div
          id="form-error-alert"
          className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs font-medium flex items-start gap-2"
          role="alert"
        >
          <span className="text-rose-500 font-bold">•</span>
          <span>{error}</span>
        </div>
      )}

      <form id="prediction-form" onSubmit={onSubmit} className="space-y-4">
        {/* From Date */}
        <div>
          <label
            htmlFor="from_date"
            className="flex items-center gap-1.5 text-xs font-bold text-zinc-600 dark:text-zinc-400 uppercase tracking-wider mb-1.5"
          >
            <Calendar className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            From Date
          </label>
          <input
            type="date"
            id="from_date"
            required
            value={formData.fromDate}
            onChange={(e) => handleChange('fromDate', e.target.value)}
            className="w-full px-3.5 py-2.5 bg-zinc-50 dark:bg-zinc-800/80 border border-zinc-200 dark:border-zinc-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 text-zinc-900 dark:text-white text-sm"
          />
        </div>

        {/* To Date */}
        <div>
          <label
            htmlFor="to_date"
            className="flex items-center gap-1.5 text-xs font-bold text-zinc-600 dark:text-zinc-400 uppercase tracking-wider mb-1.5"
          >
            <Calendar className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            To Date
          </label>
          <input
            type="date"
            id="to_date"
            required
            value={formData.toDate}
            onChange={(e) => handleChange('toDate', e.target.value)}
            className="w-full px-3.5 py-2.5 bg-zinc-50 dark:bg-zinc-800/80 border border-zinc-200 dark:border-zinc-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 text-zinc-900 dark:text-white text-sm"
          />
        </div>

        {/* Units Consumed */}
        <div>
          <label
            htmlFor="units"
            className="flex items-center gap-1.5 text-xs font-bold text-zinc-600 dark:text-zinc-400 uppercase tracking-wider mb-1.5"
          >
            <Gauge className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            Units Consumed (kWh)
          </label>
          <div className="relative">
            <input
              type="number"
              id="units"
              min="0"
              step="any"
              required
              placeholder="e.g. 128"
              value={formData.unitsConsumed}
              onChange={(e) => handleChange('unitsConsumed', e.target.value)}
              className="w-full px-3.5 py-2.5 bg-zinc-50 dark:bg-zinc-800/80 border border-zinc-200 dark:border-zinc-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 text-zinc-900 dark:text-white text-sm pr-14 font-medium"
            />
            <span className="absolute right-3.5 top-1/2 -tranzinc-y-1/2 text-xs font-semibold text-zinc-400">
              kWh
            </span>
          </div>
        </div>

        {/* State & Subsidy */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="state"
              className="flex items-center gap-1 text-xs font-bold text-zinc-600 dark:text-zinc-400 uppercase tracking-wider mb-1.5"
            >
              <MapPin className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
              State
            </label>
            <select
              id="state"
              value={formData.state}
              onChange={(e) => handleChange('state', e.target.value as StateCode)}
              className="w-full px-3 py-2.5 bg-zinc-50 dark:bg-zinc-800/80 border border-zinc-200 dark:border-zinc-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 text-zinc-900 dark:text-white text-sm cursor-pointer"
            >
              <option value="AP">AP (Andhra Pradesh)</option>
              <option value="TN">TN (Tamil Nadu)</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="subsidy"
              className="flex items-center gap-1 text-xs font-bold text-zinc-600 dark:text-zinc-400 uppercase tracking-wider mb-1.5"
            >
              <Award className="w-3.5 h-3.5 text-amber-500" />
              Government Subsidy
            </label>
            <select
              id="subsidy"
              value={formData.subsidy}
              onChange={(e) => handleChange('subsidy', e.target.value as SubsidyOption)}
              className="w-full px-3 py-2.5 bg-zinc-50 dark:bg-zinc-800/80 border border-zinc-200 dark:border-zinc-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 text-zinc-900 dark:text-white text-sm cursor-pointer"
            >
              <option value="Yes">Yes (Eligible)</option>
              <option value="No">No (Standard)</option>
            </select>
          </div>
        </div>

        {/* Predict Button */}
        <div className="pt-2 flex flex-col gap-2.5">
          <button
            id="predict-bill-btn"
            type="submit"
            className="w-full py-3.5 bg-zinc-900 hover:bg-zinc-800 dark:bg-white dark:hover:bg-zinc-100 dark:text-zinc-900 text-white font-bold rounded-xl transition-all shadow-sm shadow-emerald-600/30 flex items-center justify-center gap-2 cursor-pointer active:scale-[0.99]"
          >
            <Sparkles className="w-4 h-4" />
            <span>Predict Consumption &amp; Calculate Bill</span>
          </button>
          <button
            id="reset-btn"
            type="button"
            onClick={onReset}
            className="w-full py-2.5 bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 text-xs font-semibold rounded-xl transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Inputs
          </button>
        </div>
      </form>
    </div>
  );
}
