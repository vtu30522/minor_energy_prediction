import React, { useEffect, useState } from 'react';
import { collection, query, orderBy, onSnapshot, getDocs } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { DBPrediction } from '../types';
import { History, Calendar, Zap, IndianRupee } from 'lucide-react';

export function PredictionHistory() {
  const { user, selectedMeter } = useAuth();
  const [predictions, setPredictions] = useState<DBPrediction[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user || !selectedMeter) {
      setPredictions([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const q = query(
      collection(db, `users/${user.uid}/meters/${selectedMeter.id}/predictions`),
      orderBy('created_at', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const preds: DBPrediction[] = [];
      snapshot.forEach(doc => {
        preds.push({ id: doc.id, ...doc.data() } as DBPrediction);
      });
      setPredictions(preds);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user, selectedMeter]);

  const formatDate = (ts: number) => {
    return new Date(ts).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-12 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-zinc-200 dark:border-zinc-800 pb-6">
        <div>
          <h1 className="text-2xl font-light tracking-tight text-zinc-900 dark:text-white flex items-center gap-2">
            <History className="w-6 h-6" />
            Prediction History
          </h1>
          <p className="text-zinc-500 dark:text-zinc-400 mt-1">
            View past bill predictions generated for {selectedMeter?.meter_name || 'this meter'}.
          </p>
        </div>
      </div>

      <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-zinc-200 dark:border-zinc-800 shadow-sm overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-zinc-900 dark:border-white"></div>
          </div>
        ) : predictions.length === 0 ? (
          <div className="text-center py-16 px-4">
            <History className="w-12 h-12 text-zinc-300 dark:text-zinc-700 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-zinc-900 dark:text-white">No Predictions Yet</h3>
            <p className="text-zinc-500 dark:text-zinc-400 mt-2">
              Generate a prediction in the Predictor tab to see it saved here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-zinc-50 dark:bg-zinc-950/50 text-zinc-500 dark:text-zinc-400 border-b border-zinc-200 dark:border-zinc-800">
                <tr>
                  <th className="px-6 py-4 font-medium uppercase tracking-wider text-xs">Date Saved</th>
                  <th className="px-6 py-4 font-medium uppercase tracking-wider text-xs">Target Range</th>
                  <th className="px-6 py-4 font-medium uppercase tracking-wider text-xs text-right">Proj. Units</th>
                  <th className="px-6 py-4 font-medium uppercase tracking-wider text-xs text-right">Predicted Bill</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                {predictions.map(pred => (
                  <tr key={pred.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap text-zinc-900 dark:text-zinc-100">
                      {formatDate(pred.created_at)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-zinc-600 dark:text-zinc-400">
                      {pred.from_date} to {pred.to_date}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right font-mono text-zinc-900 dark:text-zinc-100">
                      {pred.projected_monthly_units.toFixed(0)} <span className="text-zinc-400 text-xs font-sans">kWh</span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right font-medium text-emerald-600 dark:text-emerald-400">
                      ₹{pred.predicted_monthly_net_bill.toFixed(0)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
