import { useState, useEffect } from 'react';
import { collection, query, orderBy, onSnapshot, doc, setDoc, deleteDoc, getDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { DailyLogEntry } from '../types';

export function useEnergyLogs() {
  const [logs, setLogs] = useState<DailyLogEntry[]>([]);
  const { user, selectedMeter } = useAuth();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user || !selectedMeter) {
      setLogs([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const q = query(
      collection(db, `users/${user.uid}/meters/${selectedMeter.id}/daily_usage`), 
      orderBy('date', 'desc')
    );
    
    const unsubscribeSnapshot = onSnapshot(q, (snapshot) => {
      const newLogs: DailyLogEntry[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        newLogs.push({
          id: docSnap.id,
          date: data.date,
          meter_units: data.meter_units,
          state: selectedMeter.state as any,
          subsidy_available: 'Yes',
          createdAt: new Date(data.created_at).toISOString()
        });
      });
      setLogs(newLogs);
      setLoading(false);
    }, (error) => {
      console.error("Error fetching logs:", error);
      setLoading(false);
    });

    return () => unsubscribeSnapshot();
  }, [user, selectedMeter]);

  const addLog = async (log: DailyLogEntry) => {
    if (!user || !selectedMeter) return;
    const docRef = doc(db, `users/${user.uid}/meters/${selectedMeter.id}/daily_usage`, log.id);
    await setDoc(docRef, {
      date: log.date,
      meter_units: log.meter_units,
      created_at: Date.now()
    });
  };

  const removeLog = async (id: string) => {
    if (!user || !selectedMeter) return;
    await deleteDoc(doc(db, `users/${user.uid}/meters/${selectedMeter.id}/daily_usage`, id));
  };

  return { logs, addLog, removeLog, loading };
}
