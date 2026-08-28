import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { onAuthStateChanged, User, signInWithPopup, GoogleAuthProvider, signOut as firebaseSignOut } from 'firebase/auth';
import { doc, getDoc, setDoc, collection, getDocs, onSnapshot, query, orderBy, addDoc, serverTimestamp, deleteDoc } from 'firebase/firestore';
import { auth, db } from '../firebase';
import { Meter } from '../types';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  meters: Meter[];
  selectedMeter: Meter | null;
  setSelectedMeter: (meter: Meter | null) => void;
  addMeter: (name: string, type: string, state: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  signIn: async () => {},
  signOut: async () => {},
  meters: [],
  selectedMeter: null,
  setSelectedMeter: () => {},
  addMeter: async () => {}
});

export function useAuth() {
  return useContext(AuthContext);
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [meters, setMeters] = useState<Meter[]>([]);
  const [selectedMeter, setSelectedMeter] = useState<Meter | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      
      if (currentUser) {
        // Check if user document exists, if not create it
        const userRef = doc(db, 'users', currentUser.uid);
        const userDoc = await getDoc(userRef);
        if (!userDoc.exists()) {
          await setDoc(userRef, {
            name: currentUser.displayName || 'User',
            email: currentUser.email || '',
            created_at: Date.now()
          });
        }
      } else {
        setMeters([]);
        setSelectedMeter(null);
      }
      
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // Listen to meters for the current user
  useEffect(() => {
    if (!user) return;

    const metersRef = collection(db, `users/${user.uid}/meters`);
    const q = query(metersRef, orderBy('created_at', 'asc'));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const metersList = snapshot.docs.map(doc => ({
        id: doc.id,
        user_id: user.uid,
        ...doc.data()
      })) as Meter[];
      
      setMeters(metersList);
      
      if (metersList.length > 0 && !selectedMeter) {
        setSelectedMeter(metersList[0]);
      } else if (metersList.length === 0) {
        setSelectedMeter(null);
      } else if (selectedMeter && !metersList.find(m => m.id === selectedMeter.id)) {
        setSelectedMeter(metersList[0] || null);
      }
    });

    return () => unsubscribe();
  }, [user, selectedMeter]);

  const signIn = async () => {
    const provider = new GoogleAuthProvider();
    await signInWithPopup(auth, provider);
  };

  const signOut = async () => {
    await firebaseSignOut(auth);
  };

  const addMeter = async (name: string, type: string, state: string) => {
    if (!user) return;
    const metersRef = collection(db, `users/${user.uid}/meters`);
    const newMeter = await addDoc(metersRef, {
      meter_name: name,
      meter_type: type,
      state: state,
      created_at: Date.now()
    });
    
    // Optimistically select the new meter
    setSelectedMeter({
      id: newMeter.id,
      user_id: user.uid,
      meter_name: name,
      meter_type: type,
      state: state,
      created_at: Date.now()
    } as Meter);
  };

  return (
    <AuthContext.Provider value={{
      user,
      loading,
      signIn,
      signOut,
      meters,
      selectedMeter,
      setSelectedMeter,
      addMeter
    }}>
      {children}
    </AuthContext.Provider>
  );
}
