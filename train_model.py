import json
import os
import time
import joblib
import numpy as np
import pandas as pd
from datetime import datetime
from sklearn.model_selection import train_test_split
from sklearn.linear_model import LinearRegression
from sklearn.ensemble import RandomForestRegressor, GradientBoostingRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score

DATASET_FILE = 'smart_energy_AP_bill_dataset_100000.csv'
MODEL_FILE = 'model.pkl'
METRICS_FILE = 'model_metrics.json'

def compute_month_days(year, month):
    if month == 12:
        return 31
    next_month = datetime(year, month + 1, 1)
    current_month = datetime(year, month, 1)
    return (next_month - current_month).days

def engineer_features(df):
    """
    Creates derived features strictly conforming to user-accessible inputs:
    - from_date
    - to_date
    - meter_units
    - state
    - subsidy_available
    
    Derived features:
    - billing_days
    - avg_units
    - month
    - month_days
    - projected_monthly_units
    - state_encoded (AP: 1, TN: 0)
    - subsidy_encoded (Yes: 1, No: 0)
    """
    # Parse dates safely
    from_dates = pd.to_datetime(df['from_date'])
    to_dates = pd.to_datetime(df['to_date'])
    
    billing_days = (to_dates - from_dates).dt.days + 1
    billing_days = np.maximum(billing_days, 1)
    
    meter_units = pd.to_numeric(df['meter_units'], errors='coerce').fillna(0)
    avg_units = meter_units / billing_days
    
    months = from_dates.dt.month
    years = from_dates.dt.year
    
    month_days = [compute_month_days(y, m) for y, m in zip(years, months)]
    month_days = np.array(month_days)
    
    projected_monthly_units = avg_units * month_days
    
    # State encoding: AP -> 1, TN -> 0 (or one-hot)
    state_encoded = (df['state'] == 'AP').astype(int)
    
    # Subsidy encoding: Yes -> 1, No -> 0
    subsidy_encoded = (df['subsidy_available'].str.strip().str.lower() == 'yes').astype(int)
    
    feature_df = pd.DataFrame({
        'meter_units': meter_units,
        'billing_days': billing_days,
        'avg_units': avg_units,
        'month': months,
        'month_days': month_days,
        'projected_monthly_units': projected_monthly_units,
        'state_AP': state_encoded,
        'subsidy_available': subsidy_encoded
    })
    
    return feature_df

def train_and_evaluate():
    print(f"[{datetime.now().strftime('%H:%M:%S')}] Checking dataset...")
    if not os.path.exists(DATASET_FILE):
        print(f"Dataset {DATASET_FILE} not found. Generating...")
        from generate_dataset import generate_100k_dataset
        generate_100k_dataset()
        
    print(f"[{datetime.now().strftime('%H:%M:%S')}] Loading {DATASET_FILE}...")
    df = pd.read_csv(DATASET_FILE)
    print(f"Dataset shape: {df.shape}")
    
    # Clean dataset (drop NaN/invalids)
    df = df.dropna(subset=['from_date', 'to_date', 'meter_units', 'state', 'subsidy_available', 'net_bill'])
    
    # Engineer features without data leakage
    X = engineer_features(df)
    y = df['net_bill'].astype(float)
    
    feature_names = list(X.columns)
    print(f"Engineered Features (No Data Leakage): {feature_names}")
    
    # 80/20 Train/Test Split with random_state=42
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.20, random_state=42
    )
    print(f"Training samples: {len(X_train):,}, Testing samples: {len(X_test):,}")
    
    models = {
        'Linear Regression': LinearRegression(),
        'Random Forest Regressor': RandomForestRegressor(
            n_estimators=100, max_depth=16, random_state=42, n_jobs=-1
        ),
        'Gradient Boosting Regressor': GradientBoostingRegressor(
            n_estimators=150, learning_rate=0.08, max_depth=5, random_state=42
        )
    }
    
    results = {}
    trained_model_instances = {}
    
    print("\n--- Training and Evaluating Models ---")
    for name, model in models.items():
        start_time = time.time()
        print(f"Training {name}...")
        model.fit(X_train, y_train)
        train_time = round(time.time() - start_time, 2)
        
        y_pred = model.predict(X_test)
        
        mae = float(mean_absolute_error(y_test, y_pred))
        rmse = float(np.sqrt(mean_squared_error(y_test, y_pred)))
        r2 = float(r2_score(y_test, y_pred))
        
        results[name] = {
            'mae': round(mae, 2),
            'rmse': round(rmse, 2),
            'r2': round(r2, 4),
            'train_time_sec': train_time
        }
        trained_model_instances[name] = model
        
        print(f"-> {name} | MAE: ₹{mae:.2f} | RMSE: ₹{rmse:.2f} | R²: {r2:.4f} (trained in {train_time}s)")
    
    # Select best model (lowest RMSE and lowest MAE)
    best_model_name = min(results.keys(), key=lambda k: (results[k]['rmse'], results[k]['mae']))
    best_model = trained_model_instances[best_model_name]
    
    print(f"\nBest Performing Model: {best_model_name} (R² = {results[best_model_name]['r2']})")
    
    # Save the selected model
    joblib.dump({
        'model': best_model,
        'model_name': best_model_name,
        'feature_names': feature_names,
        'created_at': datetime.now().isoformat()
    }, MODEL_FILE)
    print(f"Saved best model to {MODEL_FILE}")
    
    # Save metrics JSON
    metrics_payload = {
        'best_model': best_model_name,
        'feature_names': feature_names,
        'models': results,
        'total_dataset_rows': len(df),
        'train_rows': len(X_train),
        'test_rows': len(X_test),
        'random_state': 42,
        'updated_at': datetime.now().isoformat()
    }
    with open(METRICS_FILE, 'w') as f:
        json.dump(metrics_payload, f, indent=2)
    print(f"Saved evaluation metrics to {METRICS_FILE}")
    
    return metrics_payload

if __name__ == '__main__':
    train_and_evaluate()
