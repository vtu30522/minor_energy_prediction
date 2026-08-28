import React from 'react';
import { useAuth } from '../context/AuthContext';
import { Zap } from 'lucide-react';

export function SignInView() {
  const { signIn, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-50 dark:bg-zinc-950">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-zinc-900 dark:border-white"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-zinc-50 dark:bg-zinc-950 p-4">
      <div className="w-full max-w-md bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-8 shadow-sm text-center">
        <div className="w-16 h-16 bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 rounded-2xl flex items-center justify-center mx-auto mb-6">
          <Zap className="w-8 h-8" />
        </div>
        <h1 className="text-2xl font-semibold text-zinc-900 dark:text-white tracking-tight mb-2">Smart Energy</h1>
        <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-8">
          Monitor your consumption, understand your usage and estimate your monthly electricity bill.
        </p>

        <button
          onClick={signIn}
          className="w-full py-3 px-4 bg-zinc-900 hover:bg-zinc-800 dark:bg-white dark:hover:bg-zinc-100 text-white dark:text-zinc-900 rounded-xl font-medium text-sm transition-colors shadow-sm"
        >
          Sign In with Google
        </button>
      </div>
    </div>
  );
}
