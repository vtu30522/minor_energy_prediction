import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { ChevronDown, Plus, MapPin, Building2, Home, Zap } from 'lucide-react';
import { AddMeterModal } from './AddMeterModal';

export function MeterSelector() {
  const { meters, selectedMeter, setSelectedMeter } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);

  const getIcon = (type: string) => {
    switch(type) {
      case 'Home': return <Home className="w-4 h-4" />;
      case 'Office': return <Building2 className="w-4 h-4" />;
      default: return <Zap className="w-4 h-4" />;
    }
  };

  if (meters.length === 0) {
    return null; // Will show first-time experience in main dashboard
  }

  return (
    <>
      <div className="relative inline-block text-left mr-2">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="flex items-center gap-2 px-3 py-1.5 bg-zinc-100 dark:bg-zinc-800 rounded-lg text-sm font-medium hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors cursor-pointer"
        >
          {selectedMeter ? (
            <>
              {getIcon(selectedMeter.meter_type)}
              <span>{selectedMeter.meter_name}</span>
            </>
          ) : (
            <span>Select Meter</span>
          )}
          <ChevronDown className="w-4 h-4 text-zinc-500" />
        </button>

        {isOpen && (
          <>
            <div 
              className="fixed inset-0 z-40"
              onClick={() => setIsOpen(false)}
            />
            <div className="absolute right-0 mt-2 w-56 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl shadow-lg z-50 overflow-hidden">
              <div className="px-3 py-2 border-b border-zinc-100 dark:border-zinc-800">
                <span className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">My Meters</span>
              </div>
              <div className="max-h-60 overflow-y-auto">
                {meters.map(meter => (
                  <button
                    key={meter.id}
                    onClick={() => {
                      setSelectedMeter(meter);
                      setIsOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-4 py-3 text-sm text-left hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors cursor-pointer ${selectedMeter?.id === meter.id ? 'bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-white font-medium' : 'text-zinc-600 dark:text-zinc-400'}`}
                  >
                    <div className="w-8 h-8 rounded-full bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center">
                      {getIcon(meter.meter_type)}
                    </div>
                    <div className="flex-1">
                      <div className="block">{meter.meter_name}</div>
                      <div className="text-[10px] text-zinc-400 uppercase">{meter.state}</div>
                    </div>
                  </button>
                ))}
              </div>
              <div className="border-t border-zinc-100 dark:border-zinc-800 p-2">
                <button
                  onClick={() => {
                    setIsOpen(false);
                    setShowAddModal(true);
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 text-sm font-medium text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-500/10 rounded-lg transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Meter</span>
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {showAddModal && (
        <AddMeterModal onClose={() => setShowAddModal(false)} />
      )}
    </>
  );
}
