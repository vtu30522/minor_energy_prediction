import re

with open('src/App.tsx', 'r') as f:
    content = f.read()

# Replace setMlResult call with one that also saves to Firestore
search = """      const mlData = await response.json();
      setMlResult({
        predictedMonthlyUnits: mlData.predicted_monthly_units,
        predictedNetBill: mlData.predicted_net_bill,
        billingDays: mlData.billing_days,
        avgUnits: mlData.avg_units,
        monthDays: mlData.month_days,
        modelUsed: mlData.model_used || 'Gradient Boosting Regressor',
        features: mlData.features
      });
    } catch (err: any) {"""

replace = """      const mlData = await response.json();
      const mlRes = {
        predictedMonthlyUnits: mlData.predicted_monthly_units,
        predictedNetBill: mlData.predicted_net_bill,
        billingDays: mlData.billing_days,
        avgUnits: mlData.avg_units,
        monthDays: mlData.month_days,
        modelUsed: mlData.model_used || 'Gradient Boosting Regressor',
        features: mlData.features
      };
      setMlResult(mlRes);

      // Save to Firestore history
      if (user && selectedMeter) {
        try {
          await addDoc(collection(db, `users/${user.uid}/meters/${selectedMeter.id}/predictions`), {
            from_date: formData.fromDate,
            to_date: formData.toDate,
            meter_units: Number(formData.unitsConsumed),
            state: formData.state,
            subsidy_available: formData.subsidy,
            projected_monthly_units: mlData.predicted_monthly_units,
            predicted_monthly_bill: mlData.predicted_bill || mlData.predicted_net_bill, // Note: rules check for predicted_monthly_bill and predicted_monthly_net_bill
            predicted_monthly_net_bill: mlData.predicted_net_bill,
            created_at: Date.now()
          });
        } catch (fbErr) {
          console.error("Failed to save prediction history:", fbErr);
        }
      }
    } catch (err: any) {"""

content = content.replace(search, replace)

with open('src/App.tsx', 'w') as f:
    f.write(content)
