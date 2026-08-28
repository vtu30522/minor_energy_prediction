export type StateCode = 'AP' | 'TN';
export type SubsidyOption = 'Yes' | 'No';

export interface EnergyFormData {
  fromDate: string;
  toDate: string;
  unitsConsumed: string;
  state: StateCode;
  subsidy: SubsidyOption;
}

export interface SlabBreakdown {
  label: string;
  slabRange: string;
  units: number;
  rate: number;
  amount: number;
}

export interface TariffBreakdown {
  energyCharge: number;
  fixedCharge: number;
  customerCharge: number;
  electricityDuty: number;
  fppcaCharge: number;
  otherCharges: number;
  grossBill: number;
  govtSubsidy: number;
  otherAdjustment: number;
  netBill: number;
  slabBreakdown: SlabBreakdown[];
}

export interface PredictionResult {
  billingDays: number;
  unitsConsumed: number;
  averageDailyUnits: number;
  daysInFromMonth: number;
  fromMonthName: string;
  projectedMonthlyUnits: number;
  currentEnergyCharge: number;
  projectedEnergyCharge: number;
  currentSlabs: SlabBreakdown[];
  projectedSlabs: SlabBreakdown[];
  currentTariffBreakdown: TariffBreakdown;
  projectedTariffBreakdown: TariffBreakdown;
  state: StateCode;
  subsidy: SubsidyOption;
  fromDate: string;
  toDate: string;
}

export interface MLPredictionResult {
  predictedMonthlyUnits: number;
  predictedNetBill: number;
  billingDays: number;
  avgUnits: number;
  monthDays: number;
  modelUsed: string;
  features?: {
    meter_units: number;
    billing_days: number;
    avg_units: number;
    month: number;
    month_days: number;
    projected_monthly_units: number;
    state_AP: number;
    subsidy_available: number;
  };
}

export interface ModelMetricsItem {
  mae: number;
  rmse: number;
  r2: number;
  train_time_sec?: number;
}

export interface ModelMetricsData {
  best_model: string;
  feature_names?: string[];
  models: {
    'Linear Regression': ModelMetricsItem;
    'Random Forest Regressor': ModelMetricsItem;
    'Gradient Boosting Regressor': ModelMetricsItem;
    [key: string]: ModelMetricsItem | undefined;
  };
  total_dataset_rows?: number;
  train_rows?: number;
  test_rows?: number;
  random_state?: number;
  updated_at?: string;
}

export interface DailyLogEntry {
  id: string;
  date: string; // YYYY-MM-DD
  meter_units: number;
  state: StateCode;
  subsidy_available: SubsidyOption;
  createdAt: string;
}

export interface DailyComparisonResult {
  hasYesterday: boolean;
  yesterdayUnits?: number;
  todayUnits: number;
  difference?: number;
  percentageChange?: number;
  changeType?: 'increase' | 'decrease' | 'unchanged';
  isHighConsumptionAlert?: boolean;
}


export interface Meter {
  id: string;
  user_id: string;
  meter_name: string;
  meter_type: string;
  state: string;
  created_at: number;
}

export interface DBPrediction {
  id: string;
  from_date: string;
  to_date: string;
  meter_units: number;
  state: string;
  subsidy_available: string;
  projected_monthly_units: number;
  predicted_monthly_bill: number;
  predicted_monthly_net_bill: number;
  created_at: number;
}
