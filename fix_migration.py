import re

with open('src/hooks/useMigration.ts', 'r') as f:
    code = f.read()

new_migration = """import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { collection, doc, writeBatch, getDocs } from 'firebase/firestore';
import { db } from '../firebase';
import { DailyLogEntry } from '../types';

export function useMigration() {
  const { user, meters } = useAuth();
  const [isMigrating, setIsMigrating] = useState(false);

  useEffect(() => {
    async function migrate() {
      if (!user) return;
      if (meters.length === 0) return; // Wait until they have at least one meter
      
      const migratedKey = `migrated_${user.uid}`;
      if (localStorage.getItem(migratedKey)) return; // Already migrated

      const stored = localStorage.getItem('smart_energy_daily_logs_v1');
      if (!stored) {
        localStorage.setItem(migratedKey, 'true');
        return;
      }

      setIsMigrating(true);
      try {
        const parsedLogs: DailyLogEntry[] = JSON.parse(stored);
        if (parsedLogs.length > 0) {
          // Use the first meter (Home)
          const meterId = meters[0].id;
          
          // Get existing to prevent overwrite errors
          const existingSnap = await getDocs(collection(db, `users/${user.uid}/meters/${meterId}/daily_usage`));
          const existingIds = new Set();
          existingSnap.forEach(d => existingIds.add(d.id));

          let batch = writeBatch(db);
          let count = 0;
          let added = 0;

          for (const log of parsedLogs) {
            const safeId = (log.id || `migrated_${count}`).replace(/[^a-zA-Z0-9_\\-]/g, '_').substring(0, 128);
            count++;
            if (existingIds.has(safeId)) continue; // skip already migrated

            const docRef = doc(db, `users/${user.uid}/meters/${meterId}/daily_usage`, safeId);
            batch.set(docRef, {
              date: String(log.date || '').substring(0, 10),
              meter_units: Number(log.meter_units || 0),
              created_at: Date.now()
            });
            added++;

            if (added % 400 === 0) {
              await batch.commit();
              batch = writeBatch(db);
            }
          }

          if (added % 400 !== 0) {
            await batch.commit();
          }
        }
        localStorage.setItem(migratedKey, 'true');
        console.log("Migration successful");
      } catch (err) {
        console.error("Migration failed:", err);
      } finally {
        setIsMigrating(false);
      }
    }

    migrate();
  }, [user, meters]);

  return { isMigrating };
}
"""

with open('src/hooks/useMigration.ts', 'w') as f:
    f.write(new_migration)
