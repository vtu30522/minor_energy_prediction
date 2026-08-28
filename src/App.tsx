import React, { useState, useEffect } from 'react';

import { useAuth } from './context/AuthContext';
import { useMigration } from './hooks/useMigration';
import { SignInView } from './components/SignInView';
import { AddMeterModal } from './components/AddMeterModal';
import { Header, NavigationTab } from './components/Header';
import { DashboardOverview } from './components/DashboardOverview';
import { EnergyForm } from './components/EnergyForm';
import { PredictionDisplay } from './components/PredictionDisplay';
import { MLModelAnalysis } from './components/MLModelAnalysis';
import { EnergyConsumptionForecast } from './components/EnergyConsumptionForecast';
import { DailyEnergyTracking } from './components/DailyEnergyTracking';
import { SevenDayEnergyAnalysis } from './components/SevenDayEnergyAnalysis';
import { PredictionValidationView } from './components/PredictionValidationView';
import { PredictionHistory } from './components/PredictionHistory';
import { ReportView } from './components/ReportView';
import { GeminiChat } from './components/GeminiChat';
import { EnergyFormData, PredictionResult, MLPredictionResult, ModelMetricsData } from './types';
import { collection, addDoc } from 'firebase/firestore';
import { db } from './firebase';
import { calculateEnergyPrediction } from './utils/calculator';

export default function App() {

  const { user, loading, meters, selectedMeter } = useAuth();
  useMigration();
  const [activeTab, setActiveTab] = useState<NavigationTab>('dashboard');
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('smart_energy_theme');
      if (saved) return saved === 'dark';
      return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    } catch {
      return false;
    }
  });

  const [formData, setFormData] = useState<EnergyFormData>({
    fromDate: '2026-08-01',
    toDate: '2026-08-03',
    unitsConsumed: '128',
    state: 'AP',
    subsidy: 'Yes',
  });

  const [result, setResult] = useState<PredictionResult | null>(() => {
    const initialCalc = calculateEnergyPrediction({
      fromDate: '2026-08-01',
      toDate: '2026-08-03',
      unitsConsumed: '128',
      state: 'AP',
      subsidy: 'Yes',
    });
    return initialCalc.result || null;
  });

  const [mlResult, setMlResult] = useState<MLPredictionResult | null>({
    predictedMonthlyUnits: 1322.67,
    predictedNetBill: 11473.31,
    billingDays: 3,
    avgUnits: 42.6667,
    monthDays: 31,
    modelUsed: 'Gradient Boosting Regressor',
    features: {
      meter_units: 128,
      billing_days: 3,
      avg_units: 42.6667,
      month: 8,
      month_days: 31,
      projected_monthly_units: 1322.67,
      state_AP: 1,
      subsidy_available: 1
    }
  });

  const [modelMetrics, setModelMetrics] = useState<ModelMetricsData | null>(null);
  const [isLoadingML, setIsLoadingML] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Sync dark mode class on HTML document
  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
      try {
        localStorage.setItem('smart_energy_theme', 'dark');
      } catch (e) {
        console.error(e);
      }
    } else {
      document.documentElement.classList.remove('dark');
      try {
        localStorage.setItem('smart_energy_theme', 'light');
      } catch (e) {
        console.error(e);
      }
    }
  }, [isDark]);

  const toggleTheme = () => {
    setIsDark((prev) => !prev);
  };

  // Fetch model metrics on load
  useEffect(() => {
    fetch('/api/model-metrics')
      .then((res) => {
        if (res.ok) return res.json();
        throw new Error('Failed to fetch metrics');
      })
      .then((data) => {
        setModelMetrics(data);
      })
      .catch((err) => {
        console.warn('Metrics loaded fallback:', err);
      });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // 1. Calculate tariff baseline
    const { result: calculatedResult, error: calcError } = calculateEnergyPrediction(formData);

    if (calcError) {
      setError(calcError);
      setResult(null);
      setMlResult(null);
      return;
    }

    if (calculatedResult) {
      setResult(calculatedResult);
    }

    // 2. Fetch ML prediction from backend
    setIsLoadingML(true);
    try {
      const response = await fetch('/api/predict', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from_date: formData.fromDate,
          to_date: formData.toDate,
          meter_units: formData.unitsConsumed,
          state: formData.state,
          subsidy_available: formData.subsidy,
          fromDate: formData.fromDate,
          toDate: formData.toDate,
          unitsConsumed: formData.unitsConsumed,
          subsidy: formData.subsidy
        }),
      });

      if (!response.ok) {
        throw new Error(`Server returned ${response.status}`);
      }

      const mlData = await response.json();
      const mlRes = {
        predictedMonthlyUnits: mlData.predicted_monthly_units,
        predictedNetBill: mlData.predicted_net_bill,
        billingDays: mlData.billing_days,
        avgUnits: mlData.avg_units,
        monthDays: mlData.month_days,
        modelUsed: mlData.model_used || 'Gradient Boosting Regressor',
        features: mlData.features
      };
      setMlResult(mlRes);

      // Save to Firestore history
      if (user && selectedMeter) {
        try {
          await addDoc(collection(db, `users/${user.uid}/meters/${selectedMeter.id}/predictions`), {
            from_date: formData.fromDate,
            to_date: formData.toDate,
            meter_units: Number(formData.unitsConsumed),
            state: formData.state,
            subsidy_available: formData.subsidy,
            projected_monthly_units: mlData.predicted_monthly_units,
            predicted_monthly_bill: mlData.predicted_bill || mlData.predicted_net_bill, // Note: rules check for predicted_monthly_bill and predicted_monthly_net_bill
            predicted_monthly_net_bill: mlData.predicted_net_bill,
            created_at: Date.now()
          });
        } catch (fbErr) {
          console.error("Failed to save prediction history:", fbErr);
        }
      }
    } catch (err: any) {
      console.warn('Backend ML API fetch failed:', err);
      setError('Unable to fetch ML prediction from server. Please ensure the Python ML service is active.');
    } finally {
      setIsLoadingML(false);
    }
  };

  const handleReset = () => {
    setFormData({
      fromDate: '',
      toDate: '',
      unitsConsumed: '',
      state: 'AP',
      subsidy: 'Yes',
    });
    setResult(null);
    setMlResult(null);
    setError(null);
  };

  
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-50 dark:bg-zinc-950">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-zinc-900 dark:border-white"></div>
      </div>
    );
  }

  if (!user) {
    return <SignInView />;
  }
  
  if (meters.length === 0) {
    return (
      <div className="min-h-screen flex flex-col bg-zinc-50 dark:bg-zinc-950 font-sans text-zinc-900 dark:text-zinc-100 transition-colors duration-200">
        <Header activeTab={activeTab} onTabChange={setActiveTab} isDark={isDark} onToggleTheme={toggleTheme} />
        <main className="flex-1 w-full max-w-7xl mx-auto p-4 sm:p-6 lg:p-8 flex items-center justify-center">
          <AddMeterModal isFirstMeter={true} />
        </main>
      </div>
    );
  }
return (
    <div id="app-root" className="min-h-screen bg-zinc-50 dark:bg-zinc-950 flex flex-col font-sans text-zinc-900 dark:text-zinc-100 transition-colors duration-200">
      <Header
        activeTab={activeTab}
        onTabChange={setActiveTab}
        isDark={isDark}
        onToggleTheme={toggleTheme}
      />

      <main id="main-content" className="flex-1 w-full max-w-7xl mx-auto p-4 sm:p-6 lg:p-8 animate-slide-in-bottom">
        {activeTab === 'dashboard' ? (
          <DashboardOverview
            onNavigate={setActiveTab}
            result={result}
            mlResult={mlResult}
            modelMetrics={modelMetrics}
          />
        ) : activeTab === 'predictor' ? (
          <div className="flex flex-col lg:flex-row gap-6 lg:gap-8 items-start">
            {/* Left Column: Form and Status Card */}
            <div className="w-full lg:w-[390px] shrink-0 flex flex-col gap-5 sticky lg:top-20">
              <EnergyForm
                formData={formData}
                setFormData={setFormData}
                onSubmit={handleSubmit}
                onReset={handleReset}
                error={error}
              />

              <div className="bg-zinc-900 dark:bg-zinc-900 text-zinc-300 p-5 sm:p-6 rounded-2xl border border-zinc-800 flex flex-col justify-center shadow-xs">
                <div className="flex items-center gap-2 mb-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-zinc-400 animate-pulse"></span>
                  <p className="text-[11px] font-mono uppercase tracking-wider text-zinc-400 font-bold">
                    Dual Engine Architecture
                  </p>
                </div>
                <p className="text-xs text-zinc-300 leading-relaxed">
                  Calculates official AP LT-1 domestic telescopic slab tariffs alongside a 100,000-sample trained ML regression model predicting net payable bill with zero data leakage.
                </p>
                <div className="mt-4 pt-3 border-t border-zinc-800 flex flex-col gap-2">
                  <button
                    onClick={() => setActiveTab('daily')}
                    className="text-xs text-zinc-400 hover:text-zinc-300 font-semibold text-left flex items-center justify-between cursor-pointer group"
                  >
                    <span>Track Daily Meter Readings</span>
                    <span className="transition-transform group-hover:translate-x-1">&rarr;</span>
                  </button>
                  <button
                    onClick={() => setActiveTab('seven-day')}
                    className="text-xs text-zinc-400 hover:text-zinc-300 font-semibold text-left flex items-center justify-between cursor-pointer group"
                  >
                    <span>7-Day Energy Analysis</span>
                    <span className="transition-transform group-hover:translate-x-1">&rarr;</span>
                  </button>
                  <button
                    onClick={() => setActiveTab('forecast')}
                    className="text-xs text-zinc-400 hover:text-zinc-300 font-semibold text-left flex items-center justify-between cursor-pointer group"
                  >
                    <span>View Energy Consumption Forecast</span>
                    <span className="transition-transform group-hover:translate-x-1">&rarr;</span>
                  </button>
                  <button
                    onClick={() => setActiveTab('validation')}
                    className="text-xs text-zinc-400 hover:text-zinc-300 font-semibold text-left flex items-center justify-between cursor-pointer group"
                  >
                    <span>Prediction Validation View</span>
                    <span className="transition-transform group-hover:translate-x-1">&rarr;</span>
                  </button>
                  <button
                    onClick={() => setActiveTab('analysis')}
                    className="text-xs text-zinc-300 hover:text-white font-semibold text-left flex items-center justify-between cursor-pointer group"
                  >
                    <span>View ML Model Analysis &amp; Evaluation</span>
                    <span className="transition-transform group-hover:translate-x-1">&rarr;</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Right Column: Prediction Results */}
            <div className="flex-1 w-full flex flex-col gap-6">
              <PredictionDisplay
                result={result}
                mlResult={mlResult}
                modelMetrics={modelMetrics}
                isLoadingML={isLoadingML}
              />
            </div>
          </div>
        ) : activeTab === 'daily' ? (
          <DailyEnergyTracking onNavigateToSevenDay={() => setActiveTab('seven-day')} />
        ) : activeTab === 'seven-day' ? (
          <SevenDayEnergyAnalysis onNavigateToDaily={() => setActiveTab('daily')} />
        ) : activeTab === 'forecast' ? (
          <div className="flex flex-col lg:flex-row gap-6 lg:gap-8 items-start">
            {/* Left Column: Form */}
            <div className="w-full lg:w-[390px] shrink-0 flex flex-col gap-5 sticky lg:top-20">
              <EnergyForm
                formData={formData}
                setFormData={setFormData}
                onSubmit={handleSubmit}
                onReset={handleReset}
                error={error}
              />

              <div className="bg-white dark:bg-zinc-900 p-5 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 shadow-xs flex flex-col gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  Forecast Method
                </span>
                <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed">
                  Computes exact daily pace ({result ? `${result.averageDailyUnits.toFixed(2)} units/day` : '42.67 units/day'}) and projects full month consumption dynamically across all remaining calendar days.
                </p>
              </div>
            </div>

            {/* Right Column: Dedicated Forecast Component */}
            <div className="flex-1 w-full flex flex-col gap-6">
              <EnergyConsumptionForecast
                result={result}
                mlResult={mlResult}
                onNavigateToPredictor={() => setActiveTab('predictor')}
              />
            </div>
          </div>
        ) : activeTab === 'validation' ? (
          <PredictionValidationView
            result={result}
            mlResult={mlResult}
            modelMetrics={modelMetrics}
            onNavigateToPredictor={() => setActiveTab('predictor')}
          />
        ) : activeTab === 'history' ? (
          <PredictionHistory />
        ) : activeTab === 'report' ? (
          <ReportView
            modelMetrics={modelMetrics}
            currentPredictionResult={result}
            currentMLResult={mlResult}
          />
        ) : (
          <MLModelAnalysis 
            metrics={modelMetrics} 
            onNavigateToPredictor={() => setActiveTab('predictor')} 
          />
        )}
      </main>

      {/* Footer */}
      <footer id="main-footer" className="bg-white dark:bg-zinc-950 border-t border-zinc-200 dark:border-zinc-800 py-4 text-center text-xs text-zinc-500 dark:text-zinc-400 mt-auto transition-colors duration-200">
        <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-2">
          <p className="font-semibold text-zinc-700 dark:text-zinc-300">
            Smart Energy Intelligence &bull; Machine Learning Edition
          </p>
          <p className="text-zinc-400 dark:text-zinc-500">
            AP LT-1 Telescopic slabs: 0–30 @ ₹1.90, 31–75 @ ₹3.00, 76–125 @ ₹4.50, 126–225 @ ₹6.00, 226–400 @ ₹8.75, &gt;400 @ ₹9.75
          </p>
        </div>
      </footer>
    </div>
  );
}
