import re

with open('src/App.tsx', 'r') as f:
    code = f.read()

imports = "import { collection, addDoc } from 'firebase/firestore';\nimport { db } from './firebase';\n"
code = code.replace("import { calculateEnergyPrediction } from './utils/calculator';", imports + "import { calculateEnergyPrediction } from './utils/calculator';")

save_prediction = """
      if (data && data.predicted_net_bill !== undefined && user && selectedMeter) {
        setMlResult(mlData);
        // Save to Firestore
        try {
          await addDoc(collection(db, `users/${user.uid}/meters/${selectedMeter.id}/predictions`), {
            from_date: formData.fromDate,
            to_date: formData.toDate,
            meter_units: Number(formData.unitsConsumed),
            state: formData.state,
            subsidy_available: formData.subsidy,
            projected_monthly_units: calculatedResult?.projectedMonthlyUnits || 0,
            predicted_monthly_bill: mlData.predicted_bill,
            predicted_monthly_net_bill: mlData.predicted_net_bill,
            created_at: Date.now()
          });
        } catch(e) {
          console.error("Error saving prediction:", e);
        }
      } else {
        setMlResult(null);
      }
"""

code = code.replace("""
      if (data && data.predicted_net_bill !== undefined) {
        setMlResult(mlData);
      } else {
        setMlResult(null);
      }
""", save_prediction)

# Also fix selectedMeter usage in App.tsx! Wait, I didn't import selectedMeter in App.tsx!
# I imported `user, loading, meters` from useAuth, let's add `selectedMeter`.
code = code.replace("const { user, loading, meters } = useAuth();", "const { user, loading, meters, selectedMeter } = useAuth();")

with open('src/App.tsx', 'w') as f:
    f.write(code)
