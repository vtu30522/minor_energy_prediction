import numpy as np
import pandas as pd
from datetime import datetime, timedelta

def calculate_ap_energy_charge(units):
    """AP LT-1 domestic telescopic slab calculation"""
    if units <= 0:
        return 0.0
    remaining = units
    total = 0.0
    
    # 0 - 30 @ 1.90
    s1 = min(remaining, 30)
    total += s1 * 1.90
    remaining -= s1
    
    # 31 - 75 (next 45) @ 3.00
    if remaining > 0:
        s2 = min(remaining, 45)
        total += s2 * 3.00
        remaining -= s2
        
    # 76 - 125 (next 50) @ 4.50
    if remaining > 0:
        s3 = min(remaining, 50)
        total += s3 * 4.50
        remaining -= s3
        
    # 126 - 225 (next 100) @ 6.00
    if remaining > 0:
        s4 = min(remaining, 100)
        total += s4 * 6.00
        remaining -= s4
        
    # 226 - 400 (next 175) @ 8.75
    if remaining > 0:
        s5 = min(remaining, 175)
        total += s5 * 8.75
        remaining -= s5
        
    # > 400 @ 9.75
    if remaining > 0:
        total += remaining * 9.75
        
    return total

def generate_100k_dataset():
    np.random.seed(42)
    n_samples = 100000
    print(f"Generating realistic AP domestic electricity dataset with {n_samples} records...")
    
    # Random start dates across 2024 - 2026
    start_epoch = datetime(2024, 1, 1)
    random_day_offsets = np.random.randint(0, 365 * 2, size=n_samples)
    from_dates = [start_epoch + timedelta(days=int(d)) for d in random_day_offsets]
    
    # Billing days variation (typically 25 to 35 days, or partial periods 3 to 45 days)
    # Mixture of standard monthly cycles and partial cycles
    cycle_type = np.random.rand(n_samples)
    billing_days = np.where(
        cycle_type < 0.85,
        np.random.randint(28, 34, size=n_samples), # standard monthly billing cycle
        np.random.randint(3, 46, size=n_samples)   # interim / partial cycle
    )
    
    to_dates = [f + timedelta(days=int(bd - 1)) for f, bd in zip(from_dates, billing_days)]
    
    # Monthly base units distribution (log-normal reflecting domestic consumption: 30 kWh to 800+ kWh)
    monthly_consumption = np.random.lognormal(mean=5.1, sigma=0.65, size=n_samples)
    monthly_consumption = np.clip(monthly_consumption, 15, 1200) # realistic bounds
    
    # Days in from_month
    month_days = np.array([
        (datetime(f.year, f.month + 1, 1) - timedelta(days=1)).day if f.month < 12 else 31
        for f in from_dates
    ])
    
    # Daily average
    daily_rate = monthly_consumption / month_days
    
    # Meter units for the specific billing_days period + small meter measurement noise
    meter_units = np.round(daily_rate * billing_days * np.random.uniform(0.96, 1.04, size=n_samples), 2)
    meter_units = np.maximum(meter_units, 1.0)
    
    # kvah (slightly higher than kWh with domestic power factor ~0.92 - 0.98)
    kvah = np.round(meter_units / np.random.uniform(0.92, 0.98, size=n_samples), 2)
    
    # avg_units
    avg_units = np.round(meter_units / billing_days, 4)
    
    # billed units (normalized for tariff assessment)
    billed_units = np.round(avg_units * month_days, 2)
    
    # state
    state = ['AP'] * n_samples
    
    # subsidy_available (65% Yes in AP for domestic consumers)
    subsidy_available = np.where(np.random.rand(n_samples) < 0.65, 'Yes', 'No')
    
    # AP LT-1 Billing components
    energy_charges = np.array([calculate_ap_energy_charge(u) for u in billed_units])
    
    # Fixed charge (AP Domestic: ₹10/kW for low slabs, ₹30-₹75 for higher slabs)
    fixed_charges = np.where(
        billed_units <= 75,
        20.0,
        np.where(billed_units <= 225, 45.0, 80.0)
    )
    
    # Electricity Duty (AP ED: ₹0.06 per unit or 6% of energy charge, minimum ₹5)
    electricity_duty = np.round(np.maximum(billed_units * 0.06, 5.0), 2)
    
    # FPPCA Charge (Fuel and Power Purchase Cost Adjustment ~ ₹0.40/unit)
    fppca_charge = np.round(billed_units * np.random.uniform(0.35, 0.45, size=n_samples), 2)
    
    # Other charges (Customer charges, meter rent, etc. ~ ₹15 to ₹40)
    other_charges = np.round(np.random.uniform(15.0, 35.0, size=n_samples), 2)
    
    # Gross bill amount
    bill_amount = np.round(energy_charges + fixed_charges + electricity_duty + fppca_charge + other_charges, 2)
    
    # Govt Subsidy (AP YSR / Domestic subsidy schemes):
    # E.g. up to 100 units / 200 units for eligible households, zero bill or substantial discount
    govt_subsidy = np.zeros(n_samples)
    for i in range(n_samples):
        if subsidy_available[i] == 'Yes':
            if billed_units[i] <= 100:
                # Substantial / full domestic subsidy for lifeline consumers
                govt_subsidy[i] = min(bill_amount[i], energy_charges[i] * 0.70 + 20)
            elif billed_units[i] <= 200:
                # Partial slab relief
                govt_subsidy[i] = min(bill_amount[i], 120.0 + (energy_charges[i] * 0.25))
            else:
                # Higher tiers get marginal / solar / specific welfare rebate or zero
                govt_subsidy[i] = 50.0 if np.random.rand() < 0.4 else 0.0
    govt_subsidy = np.round(govt_subsidy, 2)
    
    # Net bill
    net_bill = np.round(np.maximum(bill_amount - govt_subsidy, 0.0), 2)
    
    df = pd.DataFrame({
        'from_date': [f.strftime('%Y-%m-%d') for f in from_dates],
        'to_date': [t.strftime('%Y-%m-%d') for t in to_dates],
        'billing_days': billing_days,
        'meter_units': meter_units,
        'state': state,
        'subsidy_available': subsidy_available,
        'kvah': kvah,
        'avg_units': avg_units,
        'billed_units': billed_units,
        'energy_charge': np.round(energy_charges, 2),
        'fixed_charge': fixed_charges,
        'electricity_duty': electricity_duty,
        'fppca_charge': fppca_charge,
        'other_charges': other_charges,
        'bill_amount': bill_amount,
        'govt_subsidy': govt_subsidy,
        'net_bill': net_bill
    })
    
    csv_filename = 'smart_energy_AP_bill_dataset_100000.csv'
    df.to_csv(csv_filename, index=False)
    print(f"Saved {len(df)} rows to {csv_filename}")
    print("Sample:\n", df.head(3))

if __name__ == '__main__':
    generate_100k_dataset()
