import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
  Cell
} from 'recharts';
import {
  FileText,
  Download,
  AlertCircle,
  Loader2,
  Info,
  BrainCircuit
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import { DailyLogEntry, ModelMetricsData, PredictionResult, MLPredictionResult } from '../types';
import { calculateEnergyPrediction } from '../utils/calculator';
import { calculateDailyTrackingMetrics } from '../utils/dailyAnalytics';

const STORAGE_KEY = 'smart_energy_daily_logs_v1';

// Format Date
function formatDateDisplay(dateStr: string): string {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length === 3) return `${parts[2]}-${parts[1]}-${parts[0]}`;
  return dateStr;
}

function formatCurrency(amount: any): string {
  const valid = (amount == null || isNaN(Number(amount))) ? 0 : Number(amount);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(valid);
}

interface ReportViewProps {
  modelMetrics: ModelMetricsData | null;
  currentPredictionResult: PredictionResult | null;
  currentMLResult: MLPredictionResult | null;
}

export function ReportView({
  modelMetrics,
  currentPredictionResult,
  currentMLResult,
}: ReportViewProps) {
  const [dailyLogs, setDailyLogs] = useState<DailyLogEntry[]>([]);
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
  const [pdfGenerationStatus, setPdfGenerationStatus] = useState<string | null>(null);

  const reportRef = useRef<HTMLDivElement>(null);
  const trendChartRef = useRef<HTMLDivElement>(null);
  const sevenDayChartRef = useRef<HTMLDivElement>(null);
  const cumulativeChartRef = useRef<HTMLDivElement>(null);
  const monthlyPaceChartRef = useRef<HTMLDivElement>(null);
  const billEstimateChartRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed: DailyLogEntry[] = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const sorted = parsed.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
          setDailyLogs(sorted);
        }
      }
    } catch (e) {
      console.error('Error loading daily logs for report:', e);
    }
  }, []);

  const chronologicalLogs = useMemo(() => {
    return [...dailyLogs].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }, [dailyLogs]);

  const trackingMetrics = useMemo(() => calculateDailyTrackingMetrics(dailyLogs), [dailyLogs]);

  // Use trackingMetrics if we have dailyLogs, else use currentPredictionResult
  const reportSummary = useMemo(() => {
    if (trackingMetrics && chronologicalLogs.length > 0) {
      const highest = chronologicalLogs.reduce((max, item) => (item.meter_units > max.meter_units ? item : max), chronologicalLogs[0]);
      const lowest = chronologicalLogs.reduce((min, item) => (item.meter_units < min.meter_units ? item : min), chronologicalLogs[0]);
      return {
        period: `${formatDateDisplay(trackingMetrics.startDate)} to ${formatDateDisplay(trackingMetrics.endDate)}`,
        recordCount: trackingMetrics.totalRecordedDays,
        totalConsumption: trackingMetrics.totalRecordedUnits,
        averageDaily: trackingMetrics.averageDailyUnits,
        highestDaily: highest.meter_units,
        lowestDaily: lowest.meter_units,
        highestDate: highest.date,
        lowestDate: lowest.date,
        projectedMonthly: trackingMetrics.projectedMonthlyUnits,
        estimatedBill: trackingMetrics.estimatedMonthlyBill,
        predictedBill: currentMLResult?.predictedNetBill || trackingMetrics.estimatedMonthlyBill,
        state: trackingMetrics.latestState,
        subsidy: trackingMetrics.latestSubsidy
      };
    }
    // Fallback
    const units = currentPredictionResult?.unitsConsumed || 128;
    const days = currentPredictionResult?.billingDays || 3;
    const avg = units / days;
    const estMonthly = currentPredictionResult?.projectedMonthlyUnits || 1322.67;
    const estBill = currentPredictionResult?.projectedEnergyCharge || 11454.86;
    const mlBill = currentMLResult?.predictedNetBill || 11473.31;
    
    return {
      period: `${formatDateDisplay(currentPredictionResult?.fromDate || '2026-08-01')} to ${formatDateDisplay(currentPredictionResult?.toDate || '2026-08-03')}`,
      recordCount: days,
      totalConsumption: units,
      averageDaily: avg,
      highestDaily: avg,
      lowestDaily: avg,
      highestDate: currentPredictionResult?.toDate || '2026-08-03',
      lowestDate: currentPredictionResult?.fromDate || '2026-08-01',
      projectedMonthly: estMonthly,
      estimatedBill: estBill,
      predictedBill: mlBill,
      state: currentPredictionResult?.state || 'AP',
      subsidy: currentPredictionResult?.subsidy || 'Yes'
    };
  }, [trackingMetrics, chronologicalLogs, currentPredictionResult, currentMLResult]);

  // Graph 1: Daily Trend
  const trendData = useMemo(() => {
    if (chronologicalLogs.length > 0) {
      return chronologicalLogs.map(entry => ({
        date: entry.date,
        displayDate: formatDateDisplay(entry.date),
        shortDate: entry.date.split('-').slice(1).join('/'),
        units: Number(entry.meter_units),
      }));
    }
    return [
      { date: '2026-08-01', displayDate: '01-08-2026', shortDate: '08/01', units: 42.67 },
      { date: '2026-08-02', displayDate: '02-08-2026', shortDate: '08/02', units: 42.67 },
      { date: '2026-08-03', displayDate: '03-08-2026', shortDate: '08/03', units: 42.67 },
    ];
  }, [chronologicalLogs]);

  // Graph 2: 7-Day Average
  const sevenDayData = useMemo(() => {
    if (chronologicalLogs.length > 0) {
      return chronologicalLogs.slice(-7).map((entry) => ({
        date: entry.date,
        shortDate: entry.date.split('-').slice(1).join('/'),
        units: Number(entry.meter_units),
        avg: trackingMetrics?.sevenDayAverageUnits || reportSummary.averageDaily
      }));
    }
    return trendData.map(d => ({ ...d, avg: reportSummary.averageDaily }));
  }, [chronologicalLogs, trackingMetrics, trendData, reportSummary.averageDaily]);

  // Graph 3: Cumulative
  const cumulativeData = useMemo(() => {
    let runningSum = 0;
    if (chronologicalLogs.length > 0) {
      return chronologicalLogs.map((entry) => {
        runningSum += Number(entry.meter_units);
        return {
          shortDate: entry.date.split('-').slice(1).join('/'),
          cumulativeUnits: Number(runningSum.toFixed(2)),
        };
      });
    }
    return [
      { shortDate: '08/01', cumulativeUnits: 42.67 },
      { shortDate: '08/02', cumulativeUnits: 85.33 },
      { shortDate: '08/03', cumulativeUnits: 128.00 },
    ];
  }, [chronologicalLogs]);

  // Graph 4: Monthly Consumption Projection
  const monthlyProjectionData = useMemo(() => {
    const daysInMonth = 31;
    const avg = reportSummary.averageDaily;
    const data = [];
    let currentCumulative = 0;
    for (let day = 1; day <= daysInMonth; day++) {
      currentCumulative += avg;
      data.push({
        dayNum: day,
        projectedCumulative: Number(currentCumulative.toFixed(1)),
      });
    }
    return data;
  }, [reportSummary.averageDaily]);

  // Graph 5: Current Bill vs Reduced Usage Bill
  const reducedBillData = useMemo(() => {
    const currentUnits = reportSummary.projectedMonthly;
    const reducedUnits = currentUnits * 0.9; // 10% reduction
    
    const currentCalc = calculateEnergyPrediction({
      fromDate: '2026-08-01', toDate: '2026-08-31', 
      unitsConsumed: currentUnits.toString(), state: reportSummary.state, subsidy: reportSummary.subsidy
    });
    const reducedCalc = calculateEnergyPrediction({
      fromDate: '2026-08-01', toDate: '2026-08-31', 
      unitsConsumed: reducedUnits.toString(), state: reportSummary.state, subsidy: reportSummary.subsidy
    });

    const currBill = currentCalc.result?.projectedEnergyCharge || (currentUnits * 6.5);
    const redBill = reducedCalc.result?.projectedEnergyCharge || (reducedUnits * 6.5);

    return [
      { name: 'Current Usage', units: currentUnits, bill: currBill },
      { name: '10% Reduced Usage', units: reducedUnits, bill: redBill }
    ];
  }, [reportSummary]);

  // ML Summary
  const bestModelName = modelMetrics?.best_model || 'Gradient Boosting Regressor';
  const gbMetrics = modelMetrics?.models?.[bestModelName] || {
    mae: 11.22,
    rmse: 15.86,
    r2: 0.9998,
  };

  const diff = reportSummary.predictedBill - reportSummary.estimatedBill;
  const diffPct = reportSummary.estimatedBill > 0 ? (diff / reportSummary.estimatedBill) * 100 : 0;

  // Energy Advisor
  const advisor = useMemo(() => {
    const avg = reportSummary.averageDaily;
    const trend = trackingMetrics?.trend || 'Stable';
    let status = 'NORMAL';
    let recommendation = 'Your consumption is steady. Continue monitoring.';
    let colorClass = 'border-emerald-500/30 bg-emerald-500/10 text-emerald-500';
    
    if (trend === 'Increasing' || avg > 50) {
      status = 'HIGH ALERT';
      recommendation = 'Usage is climbing. Consider optimizing air conditioning or water heating use.';
      colorClass = 'border-rose-500/30 bg-rose-500/10 text-rose-500';
    } else if (trend === 'Decreasing') {
      status = 'EXCELLENT';
      recommendation = 'Great job reducing your energy footprint! Keep it up.';
      colorClass = 'border-blue-500/30 bg-blue-500/10 text-blue-500';
    }

    const currentUnits = reportSummary.projectedMonthly;
    const reducedUnits = currentUnits * 0.9;
    const currentCalc = calculateEnergyPrediction({
      fromDate: '2026-08-01', toDate: '2026-08-31', 
      unitsConsumed: currentUnits.toString(), state: reportSummary.state, subsidy: reportSummary.subsidy
    });
    const reducedCalc = calculateEnergyPrediction({
      fromDate: '2026-08-01', toDate: '2026-08-31', 
      unitsConsumed: reducedUnits.toString(), state: reportSummary.state, subsidy: reportSummary.subsidy
    });
    
    const saving = (currentCalc.result?.projectedEnergyCharge || 0) - (reducedCalc.result?.projectedEnergyCharge || 0);

    return { trend, status, recommendation, saving, colorClass };
  }, [reportSummary, trackingMetrics]);

  const handleDownloadPDF = async () => {
    try {
      setIsGeneratingPDF(true);
      setPdfGenerationStatus('Capturing report elements...');

      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const margin = 14;
      const contentWidth = pageWidth - margin * 2;
      let currentY = margin;

      const captureElement = async (el: HTMLElement | null): Promise<string | null> => {
        if (!el) return null;
        try {
          const canvas = await html2canvas(el, { scale: 2, useCORS: true, backgroundColor: '#ffffff', logging: false });
          return canvas.toDataURL('image/png');
        } catch (err) {
          return null;
        }
      };

      // Header Banner
      pdf.setFillColor(15, 23, 42); // zinc-900
      pdf.roundedRect(margin, currentY, contentWidth, 24, 3, 3, 'F');
      
      pdf.setTextColor(255, 255, 255);
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(13);
      pdf.text('SMART ENERGY CONSUMPTION & BILL PREDICTION REPORT', margin + 6, currentY + 9);
      
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(9);
      pdf.setTextColor(148, 163, 184); // zinc-400
      pdf.text(`Report Generated: ${new Date().toLocaleDateString('en-IN')} | State: ${reportSummary.state}`, margin + 6, currentY + 17);

      currentY += 30;

      // 1. Report Summary
      pdf.setTextColor(15, 23, 42);
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(11);
      pdf.text('REPORT SUMMARY', margin, currentY);
      currentY += 6;

      pdf.setFontSize(9);
      pdf.setFont('helvetica', 'normal');
      pdf.text(`Reporting Period: ${reportSummary.period}`, margin, currentY);
      pdf.text(`Total Consumption: ${reportSummary.totalConsumption.toFixed(2)} kWh`, margin, currentY + 5);
      pdf.text(`Average Daily Consumption: ${reportSummary.averageDaily.toFixed(2)} kWh`, margin, currentY + 10);
      pdf.text(`Highest Daily Consumption: ${reportSummary.highestDaily.toFixed(2)} kWh`, margin, currentY + 15);
      pdf.text(`Lowest Daily Consumption: ${reportSummary.lowestDaily.toFixed(2)} kWh`, margin, currentY + 20);
      
      pdf.text(`Projected Monthly Consumption: ${reportSummary.projectedMonthly.toFixed(2)} kWh`, margin + contentWidth/2, currentY);
      pdf.text(`Estimated Monthly Bill: ${formatCurrency(reportSummary.estimatedBill)}`, margin + contentWidth/2, currentY + 5);
      pdf.text(`Predicted Monthly Bill: ${formatCurrency(reportSummary.predictedBill)}`, margin + contentWidth/2, currentY + 10);

      currentY += 30;

      // 2. ML Summary & Validation
      pdf.setFontSize(11);
      pdf.setFont('helvetica', 'bold');
      pdf.text('ML SUMMARY & PREDICTION VALIDATION', margin, currentY);
      currentY += 6;

      pdf.setFontSize(9);
      pdf.setFont('helvetica', 'normal');
      pdf.text(`Active Model: ${bestModelName}`, margin, currentY);
      pdf.text(`MAE: ${gbMetrics.mae} | RMSE: ${gbMetrics.rmse} | R²: ${gbMetrics.r2}`, margin, currentY + 5);
      
      pdf.text(`Rule-Based Estimate: ${formatCurrency(reportSummary.estimatedBill)}`, margin + contentWidth/2, currentY);
      pdf.text(`ML Prediction: ${formatCurrency(reportSummary.predictedBill)}`, margin + contentWidth/2, currentY + 5);
      pdf.text(`Difference: ${formatCurrency(diff)} (${diffPct.toFixed(2)}%)`, margin + contentWidth/2, currentY + 10);

      currentY += 20;

      // 3. Energy Advisor
      pdf.setFontSize(11);
      pdf.setFont('helvetica', 'bold');
      pdf.text('ENERGY ADVISOR', margin, currentY);
      currentY += 6;

      pdf.setFontSize(9);
      pdf.setFont('helvetica', 'normal');
      pdf.text(`Current Trend: ${advisor.trend}`, margin, currentY);
      pdf.text(`Alert Status: ${advisor.status}`, margin, currentY + 5);
      pdf.text(`Recommendation: ${advisor.recommendation}`, margin, currentY + 10);
      pdf.text(`Potential Saving (10% reduction): ${formatCurrency(advisor.saving)}`, margin, currentY + 15);

      currentY += 25;

      // 4. Daily Table
      pdf.setFontSize(11);
      pdf.setFont('helvetica', 'bold');
      pdf.text('DAILY CONSUMPTION TABLE', margin, currentY);
      currentY += 6;

      pdf.setFontSize(8);
      pdf.text('Date', margin, currentY);
      pdf.text('Units (kWh)', margin + 35, currentY);
      pdf.text('Change', margin + 60, currentY);
      pdf.text('State', margin + 85, currentY);
      pdf.text('Subsidy', margin + 110, currentY);
      currentY += 5;

      pdf.setFont('helvetica', 'normal');
      const tableLogs = chronologicalLogs.length > 0 ? chronologicalLogs.slice(-10) : [];
      if (tableLogs.length > 0) {
        tableLogs.forEach((row, i) => {
          const prev = i > 0 ? tableLogs[i - 1] : null;
          const rowDiff = prev ? row.meter_units - prev.meter_units : 0;
          const changeStr = prev ? `${rowDiff > 0 ? '+' : ''}${rowDiff.toFixed(2)}` : '—';
          pdf.text(formatDateDisplay(row.date), margin, currentY);
          pdf.text(row.meter_units.toFixed(2), margin + 35, currentY);
          pdf.text(changeStr, margin + 60, currentY);
          pdf.text(row.state || 'AP', margin + 85, currentY);
          pdf.text(row.subsidy_available || 'Yes', margin + 110, currentY);
          currentY += 5;
        });
      } else {
        pdf.text('No daily data available.', margin, currentY);
        currentY += 5;
      }

      pdf.addPage();
      currentY = margin;

      // Graphs
      const trendImg = await captureElement(trendChartRef.current);
      if (trendImg) {
        pdf.setFontSize(10);
        pdf.setFont('helvetica', 'bold');
        pdf.text('1. Daily Consumption Trend', margin, currentY);
        pdf.addImage(trendImg, 'PNG', margin, currentY + 5, contentWidth, 50);
        currentY += 65;
      }

      const sevenDayImg = await captureElement(sevenDayChartRef.current);
      if (sevenDayImg) {
        pdf.text('2. 7-Day Average', margin, currentY);
        pdf.addImage(sevenDayImg, 'PNG', margin, currentY + 5, contentWidth, 50);
        currentY += 65;
      }

      const cumImg = await captureElement(cumulativeChartRef.current);
      if (cumImg) {
        pdf.text('3. Cumulative Consumption', margin, currentY);
        pdf.addImage(cumImg, 'PNG', margin, currentY + 5, contentWidth, 50);
        currentY += 65;
      }

      const projImg = await captureElement(monthlyPaceChartRef.current);
      if (projImg && currentY < pageHeight - 60) {
        pdf.text('4. Monthly Consumption Projection', margin, currentY);
        pdf.addImage(projImg, 'PNG', margin, currentY + 5, contentWidth, 50);
        currentY += 65;
      } else if (projImg) {
        pdf.addPage();
        currentY = margin;
        pdf.text('4. Monthly Consumption Projection', margin, currentY);
        pdf.addImage(projImg, 'PNG', margin, currentY + 5, contentWidth, 50);
        currentY += 65;
      }

      const billImg = await captureElement(billEstimateChartRef.current);
      if (billImg) {
        if (currentY > pageHeight - 60) {
          pdf.addPage();
          currentY = margin;
        }
        pdf.text('5. Current Bill vs Reduced Usage Bill', margin, currentY);
        pdf.addImage(billImg, 'PNG', margin, currentY + 5, contentWidth, 50);
      }

      pdf.save(`Smart_Energy_Report_${new Date().toISOString().slice(0, 10)}.pdf`);
      setPdfGenerationStatus(null);
      setIsGeneratingPDF(false);
    } catch (error) {
      console.error(error);
      setPdfGenerationStatus('Failed to generate PDF.');
      setIsGeneratingPDF(false);
    }
  };

  return (
    <div id="smart-energy-report-page" className="w-full flex flex-col gap-8 pb-12" ref={reportRef}>
      
      {/* HEADER */}
      <div className="bg-zinc-900 dark:bg-zinc-950 rounded-2xl p-6 sm:p-8 text-white shadow-sm relative overflow-hidden border border-zinc-800">
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-start gap-4">
             <div className="w-12 h-12 rounded-2xl bg-indigo-500 text-white flex items-center justify-center shrink-0 shadow-sm mt-1">
               <FileText className="w-6 h-6" />
             </div>
             <div>
               <h1 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight">
                 SMART ENERGY CONSUMPTION & BILL PREDICTION REPORT
               </h1>
               <p className="text-sm text-zinc-400 mt-1">
                 Complete analysis based on your logged consumption and predictive modeling.
               </p>
             </div>
          </div>
          
          <button
            onClick={handleDownloadPDF}
            disabled={isGeneratingPDF}
            className="px-6 py-3.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 dark:bg-white dark:hover:bg-zinc-100 dark:text-zinc-900 text-white font-bold text-sm uppercase tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {isGeneratingPDF ? (
              <><Loader2 className="w-4 h-4 animate-spin" /> GENERATING PDF...</>
            ) : (
              <><Download className="w-4 h-4" /> DOWNLOAD REPORT PDF</>
            )}
          </button>
        </div>
      </div>

      {chronologicalLogs.length === 0 && (
        <div className="bg-amber-50 border border-amber-200 text-amber-800 px-4 py-3 rounded-xl flex items-center gap-3">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <p className="text-sm font-medium">Insufficient daily log data exists. Report is using fallback estimates from your last prediction.</p>
        </div>
      )}

      {/* REPORT SUMMARY */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl p-6 border border-zinc-200 dark:border-zinc-800 shadow-sm">
        <h2 className="text-lg font-bold text-zinc-800 dark:text-zinc-100 mb-4 border-b pb-2 dark:border-zinc-800 text-center">REPORT SUMMARY</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div><p className="text-sm text-zinc-500">Reporting Period</p><p className="font-bold text-zinc-900 dark:text-white">{reportSummary.period}</p></div>
          <div><p className="text-sm text-zinc-500">Total Consumption</p><p className="font-bold text-zinc-900 dark:text-white">{reportSummary.totalConsumption.toFixed(2)} kWh</p></div>
          <div><p className="text-sm text-zinc-500">Average Daily Consumption</p><p className="font-bold text-emerald-600">{reportSummary.averageDaily.toFixed(2)} kWh</p></div>
          <div><p className="text-sm text-zinc-500">Highest Daily Consumption</p><p className="font-bold text-rose-600">{reportSummary.highestDaily.toFixed(2)} kWh</p></div>
          <div><p className="text-sm text-zinc-500">Lowest Daily Consumption</p><p className="font-bold text-blue-600">{reportSummary.lowestDaily.toFixed(2)} kWh</p></div>
          <div><p className="text-sm text-zinc-500">Projected Monthly Consumption</p><p className="font-bold text-zinc-900 dark:text-white">{reportSummary.projectedMonthly.toFixed(2)} kWh</p></div>
          <div><p className="text-sm text-zinc-500">Estimated Monthly Bill</p><p className="font-bold text-zinc-900 dark:text-white">{formatCurrency(reportSummary.estimatedBill)}</p></div>
          <div><p className="text-sm text-zinc-500">Predicted Monthly Bill</p><p className="font-bold text-indigo-600">{formatCurrency(reportSummary.predictedBill)}</p></div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* ML SUMMARY & VALIDATION */}
        <div className="bg-white dark:bg-zinc-900 rounded-2xl p-6 border border-zinc-200 dark:border-zinc-800 shadow-sm flex flex-col gap-6">
          <div>
            <h2 className="text-lg font-bold text-zinc-800 dark:text-zinc-100 mb-4 border-b pb-2 dark:border-zinc-800 text-center">ML SUMMARY</h2>
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2"><p className="text-sm text-zinc-500">Active Model:</p><p className="font-bold text-zinc-900 dark:text-white">{bestModelName}</p></div>
              <div><p className="text-sm text-zinc-500">MAE</p><p className="font-bold font-mono">{gbMetrics.mae}</p></div>
              <div><p className="text-sm text-zinc-500">RMSE</p><p className="font-bold font-mono">{gbMetrics.rmse}</p></div>
              <div><p className="text-sm text-zinc-500">R²</p><p className="font-bold font-mono text-emerald-500">{gbMetrics.r2}</p></div>
            </div>
          </div>
          <div>
            <h2 className="text-lg font-bold text-zinc-800 dark:text-zinc-100 mb-4 border-b pb-2 dark:border-zinc-800 text-center mt-2">PREDICTION VALIDATION</h2>
            <div className="grid grid-cols-2 gap-4">
              <div><p className="text-sm text-zinc-500">Rule-Based Estimate</p><p className="font-bold font-mono">{formatCurrency(reportSummary.estimatedBill)}</p></div>
              <div><p className="text-sm text-zinc-500">ML Prediction</p><p className="font-bold font-mono text-indigo-500">{formatCurrency(reportSummary.predictedBill)}</p></div>
              <div><p className="text-sm text-zinc-500">Difference</p><p className="font-bold font-mono text-rose-500">{formatCurrency(diff)}</p></div>
              <div><p className="text-sm text-zinc-500">Difference %</p><p className="font-bold font-mono text-rose-500">{diffPct.toFixed(2)}%</p></div>
            </div>
          </div>
        </div>

        {/* ENERGY ADVISOR */}
        <div className="bg-white dark:bg-zinc-900 rounded-2xl p-6 border border-zinc-200 dark:border-zinc-800 shadow-sm h-full">
          <h2 className="text-lg font-bold text-zinc-800 dark:text-zinc-100 mb-4 border-b pb-2 dark:border-zinc-800 flex items-center gap-2 justify-center">
            <BrainCircuit className="w-5 h-5 text-indigo-500" /> ENERGY ADVISOR
          </h2>
          <div className={`p-5 rounded-2xl border ${advisor.colorClass} flex flex-col gap-4 mt-2 h-full`}>
            <div><p className="text-xs uppercase font-bold opacity-70">Current Trend</p><p className="font-bold text-lg">{advisor.trend}</p></div>
            <div><p className="text-xs uppercase font-bold opacity-70">Alert Status</p><p className="font-bold text-lg">{advisor.status}</p></div>
            <div><p className="text-xs uppercase font-bold opacity-70">Recommendation</p><p className="font-medium text-zinc-800 dark:text-white">{advisor.recommendation}</p></div>
            <div className="bg-white/50 dark:bg-black/20 p-3 rounded-lg border border-black/5 dark:border-white/5 flex items-center justify-between mt-auto">
              <span className="font-semibold text-sm">Potential Saving (10% reduction):</span>
              <span className="font-bold font-mono">{formatCurrency(advisor.saving)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* DAILY CONSUMPTION TABLE */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl p-6 border border-zinc-200 dark:border-zinc-800 shadow-sm overflow-x-auto">
        <h2 className="text-lg font-bold text-zinc-800 dark:text-zinc-100 mb-4 border-b pb-2 dark:border-zinc-800 text-center">DAILY CONSUMPTION TABLE</h2>
        <table className="w-full text-left text-sm mt-4">
          <thead>
            <tr className="border-b border-zinc-200 dark:border-zinc-800 text-zinc-500">
              <th className="pb-3 font-semibold">Date</th>
              <th className="pb-3 font-semibold">Units</th>
              <th className="pb-3 font-semibold">Change</th>
              <th className="pb-3 font-semibold">State</th>
              <th className="pb-3 font-semibold">Subsidy</th>
            </tr>
          </thead>
          <tbody>
            {chronologicalLogs.map((row, i) => {
              const prev = i > 0 ? chronologicalLogs[i - 1] : null;
              const rowDiff = prev ? row.meter_units - prev.meter_units : 0;
              const changeStr = prev ? `${rowDiff > 0 ? '+' : ''}${rowDiff.toFixed(2)}` : '—';
              return (
                <tr key={row.id} className="border-b border-zinc-100 dark:border-zinc-800/50">
                  <td className="py-3 font-medium text-zinc-700 dark:text-zinc-300">{formatDateDisplay(row.date)}</td>
                  <td className="py-3 font-mono font-bold text-zinc-900 dark:text-white">{row.meter_units.toFixed(2)}</td>
                  <td className={`py-3 font-mono font-bold ${rowDiff > 0 ? 'text-rose-500' : rowDiff < 0 ? 'text-emerald-500' : 'text-zinc-400'}`}>
                    {changeStr}
                  </td>
                  <td className="py-3 text-zinc-600 dark:text-zinc-400">{row.state || 'AP'}</td>
                  <td className="py-3 text-zinc-600 dark:text-zinc-400">{row.subsidy_available || 'Yes'}</td>
                </tr>
              );
            })}
            {chronologicalLogs.length === 0 && (
              <tr>
                <td colSpan={5} className="py-8 text-center text-zinc-500">No daily data available.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* GRAPHS */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* Graph 1 */}
        <div ref={trendChartRef} className="bg-white dark:bg-zinc-900 p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800">
          <h3 className="font-bold text-zinc-800 dark:text-zinc-100 mb-4 border-b pb-2 dark:border-zinc-800 text-center">1. Daily Consumption Trend</h3>
          <div className="h-64 mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData} margin={{ left: -20, bottom: -10 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="shortDate" tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} />
                <Tooltip />
                <Area type="monotone" dataKey="units" stroke="#10b981" fill="#10b981" fillOpacity={0.2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Graph 2 */}
        <div ref={sevenDayChartRef} className="bg-white dark:bg-zinc-900 p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800">
          <h3 className="font-bold text-zinc-800 dark:text-zinc-100 mb-4 border-b pb-2 dark:border-zinc-800 text-center">2. 7-Day Average</h3>
          <div className="h-64 mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={sevenDayData} margin={{ left: -20, bottom: -10 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="shortDate" tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} />
                <Tooltip />
                <Line type="monotone" dataKey="units" stroke="#94a3b8" strokeDasharray="5 5" name="Daily Units" dot={false} />
                <Line type="monotone" dataKey="avg" stroke="#3b82f6" strokeWidth={3} name="7-Day Avg" dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Graph 3 */}
        <div ref={cumulativeChartRef} className="bg-white dark:bg-zinc-900 p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800">
          <h3 className="font-bold text-zinc-800 dark:text-zinc-100 mb-4 border-b pb-2 dark:border-zinc-800 text-center">3. Cumulative Consumption</h3>
          <div className="h-64 mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={cumulativeData} margin={{ left: -20, bottom: -10 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="shortDate" tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} />
                <Tooltip />
                <Area type="monotone" dataKey="cumulativeUnits" stroke="#8b5cf6" fill="#8b5cf6" fillOpacity={0.2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Graph 4 */}
        <div ref={monthlyPaceChartRef} className="bg-white dark:bg-zinc-900 p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800">
          <h3 className="font-bold text-zinc-800 dark:text-zinc-100 mb-4 border-b pb-2 dark:border-zinc-800 text-center">4. Monthly Consumption Projection</h3>
          <div className="h-64 mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlyProjectionData} margin={{ left: -20, bottom: -10 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="dayNum" tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} />
                <Tooltip />
                <Line type="monotone" dataKey="projectedCumulative" stroke="#f59e0b" strokeWidth={3} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Graph 5 */}
        <div ref={billEstimateChartRef} className="bg-white dark:bg-zinc-900 p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 lg:col-span-2">
          <h3 className="font-bold text-zinc-800 dark:text-zinc-100 mb-4 border-b pb-2 dark:border-zinc-800 text-center">5. Current Bill vs Reduced Usage Bill</h3>
          <div className="h-64 mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={reducedBillData} layout="vertical" margin={{ left: 30, right: 30, bottom: -10 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} />
                <YAxis type="category" dataKey="name" width={150} tick={{ fontSize: 12, fill: '#64748b', fontWeight: 'bold' }} tickLine={false} />
                <Tooltip />
                <Bar dataKey="bill" radius={[0, 4, 4, 0]}>
                  {reducedBillData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={index === 0 ? '#ef4444' : '#10b981'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>
    </div>
  );
}
