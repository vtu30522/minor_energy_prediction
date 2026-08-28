import { AuthStatus } from "./AuthStatus";
import { MeterSelector } from "./MeterSelector";
import React, { useState } from 'react';
import {
  MessageSquare,
  Zap,
  BarChart3,
  Calculator,
  CalendarClock,
  FileText,
  Activity,
  LayoutDashboard,
  ShieldCheck,
  TrendingUp,
  Moon,
  Sun,
  Menu,
  X
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export type NavigationTab =
  | 'dashboard'
  | 'predictor'
  | 'daily'
  | 'seven-day'
  | 'forecast'
  | 'analysis'
  | 'validation'
  | 'report'
  | 'history'
  | 'chat';

interface HeaderProps {
  activeTab: NavigationTab;
  onTabChange: (tab: NavigationTab) => void;
  isDark?: boolean;
  onToggleTheme?: () => void;
}

export function Header({ activeTab, onTabChange, isDark = false, onToggleTheme }: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { user } = useAuth();

  const navItems = [
    { id: 'dashboard' as NavigationTab, label: 'Overview', icon: LayoutDashboard },
    { id: 'predictor' as NavigationTab, label: 'Predictor', icon: Calculator },
    { id: 'daily' as NavigationTab, label: 'Daily Log', icon: CalendarClock },
    { id: 'seven-day' as NavigationTab, label: '7-Day Trend', icon: Activity },
    { id: 'forecast' as NavigationTab, label: 'Forecast', icon: TrendingUp },
    { id: 'analysis' as NavigationTab, label: 'ML Analysis', icon: BarChart3, badge: '100K' },
    { id: 'validation' as NavigationTab, label: 'Validation', icon: ShieldCheck },
    { id: 'history' as NavigationTab, label: 'History', icon: FileText },
    { id: 'report' as NavigationTab, label: 'Reports', icon: FileText },
    { id: 'chat' as NavigationTab, label: 'Assistant', icon: MessageSquare },
  ];

  const handleItemClick = (tab: NavigationTab) => {
    onTabChange(tab);
    setMobileMenuOpen(false);
  };

  return (
    <header id="main-header" className="bg-white dark:bg-zinc-950 border-b border-zinc-200 dark:border-zinc-800 sticky top-0 z-30 transition-colors duration-200">
      {/* Top Status Bar */}
      <div className="bg-zinc-900 text-zinc-300 py-1.5 px-6 text-[11px] font-medium flex items-center justify-between border-b border-zinc-800/80">
        <div className="flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-zinc-400 animate-pulse"></span>
          <span className="tracking-wide">SYSTEM OPERATIONAL</span>
        </div>
        <div className="tracking-wide">
          {new Date().toLocaleDateString('en-US', { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' }).toUpperCase()}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6">
        <div className="flex items-center justify-between h-16">
          {/* Brand Logo & Title */}
          <div
            onClick={() => handleItemClick('dashboard')}
            className="flex items-center gap-3 cursor-pointer select-none group h-full"
          >
            <div className="w-8 h-8 rounded-lg bg-zinc-900 dark:bg-white flex items-center justify-center text-white dark:text-zinc-900 shadow-sm shrink-0 transition-transform group-hover:scale-105">
              <Zap className="w-4 h-4 fill-current" />
            </div>
            <div className="flex flex-col justify-center">
              <h1 className="text-sm font-bold text-zinc-900 dark:text-white tracking-tight uppercase group-hover:text-zinc-600 dark:group-hover:text-zinc-300 transition-colors">
                Smart Energy Intelligence
              </h1>
              <p className="text-[10px] text-zinc-500 dark:text-zinc-400 font-medium tracking-wider uppercase">
                Predictive Analytics Engine
              </p>
            </div>
          </div>

          {/* Right Actions: Theme Toggle & Mobile Hamburger */}
          <div className="flex items-center gap-3">
            {user && <MeterSelector />}
            <AuthStatus />
            {onToggleTheme && (
              <button
                id="theme-toggle-btn"
                onClick={onToggleTheme}
                className="w-8 h-8 flex items-center justify-center rounded-md text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors cursor-pointer"
                title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                aria-label="Toggle theme"
              >
                {isDark ? (
                  <Sun className="w-4 h-4" />
                ) : (
                  <Moon className="w-4 h-4" />
                )}
              </button>
            )}
            
            {/* Mobile Hamburger Button */}
            <button
              id="mobile-menu-toggle-btn"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="lg:hidden w-8 h-8 flex items-center justify-center rounded-md text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors cursor-pointer"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Desktop Navigation Tabs */}
        <nav className="hidden lg:flex items-center gap-6 h-12">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                id={`tab-${item.id}-btn`}
                onClick={() => handleItemClick(item.id)}
                className={`relative flex items-center gap-2 h-full text-[13px] font-medium transition-all cursor-pointer ${
                  isActive
                    ? 'text-zinc-900 dark:text-white'
                    : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                }`}
              >
                <span>{item.label}</span>
                {item.badge && (
                  <span className={`inline-flex items-center px-1.5 py-0.5 rounded-sm text-[9px] font-bold uppercase tracking-wider ${isActive ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-900' : 'bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400'}`}>
                    {item.badge}
                  </span>
                )}
                {/* Active Indicator Bottom Border */}
                {isActive && (
                  <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-zinc-900 dark:bg-white rounded-t-full"></span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-white dark:bg-zinc-950 border-t border-zinc-200 dark:border-zinc-800 px-4 py-3 shadow-sm">
          <div className="flex flex-col gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleItemClick(item.id)}
                  className={`flex items-center gap-3 p-3 rounded-lg text-sm font-medium transition-all text-left cursor-pointer ${
                    isActive
                      ? 'bg-zinc-100 dark:bg-zinc-900 text-zinc-900 dark:text-white'
                      : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-900/50'
                  }`}
                >
                  <Icon className="w-4 h-4 opacity-70" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </header>
  );
}
