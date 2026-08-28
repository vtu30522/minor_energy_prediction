import { useAuth } from '../context/AuthContext';
import { UserCircle, LogOut } from 'lucide-react';

export function AuthStatus() {
  const { user, signOut, signIn } = useAuth();

  if (user) {
    return (
      <div className="flex items-center gap-3">
        <span className="text-sm font-medium hidden sm:inline-block">{user.displayName}</span>
        {user.photoURL ? (
          <img src={user.photoURL} alt={user.displayName || "User"} className="w-8 h-8 rounded-full border border-zinc-200 dark:border-zinc-800" />
        ) : (
          <UserCircle className="w-8 h-8 text-zinc-400" />
        )}
        <button
          onClick={signOut}
          className="p-2 text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors cursor-pointer"
          title="Sign Out"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    );
  }

  return (
    <button
      onClick={signIn}
      className="flex items-center gap-2 px-4 py-2 bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 text-sm font-medium rounded-lg hover:bg-zinc-800 dark:hover:bg-zinc-100 transition-colors cursor-pointer"
    >
      <UserCircle className="w-4 h-4" />
      Sign In
    </button>
  );
}
