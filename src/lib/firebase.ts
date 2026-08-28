import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';

const firebaseConfig = {
  projectId: "tribal-maker-klcf1",
  appId: "1:437227042002:web:e20dc345d4abdc24a6e90b",
  apiKey: "AIzaSyBmiMkZ-mSWqocrt78DSLvLOzqzJqKw8XE",
  authDomain: "tribal-maker-klcf1.firebaseapp.com",
  firestoreDatabaseId: "ai-studio-smartenergypredi-038d956d-5134-43bb-ae54-1ea3cdd32a36",
  storageBucket: "tribal-maker-klcf1.firebasestorage.app",
  messagingSenderId: "437227042002"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);
