import re

with open('src/components/DashboardOverview.tsx', 'r') as f:
    code = f.read()

code = code.replace("mlResult.predicted_units", "mlResult.predictedMonthlyUnits")
code = code.replace("mlResult.predicted_bill", "mlResult.predictedNetBill")
code = code.replace("parseFloat(result.unitsConsumed)", "result.projectedMonthlyUnits")
code = code.replace("result?.netBill", "result?.projectedTariffBreakdown?.netBill")

with open('src/components/DashboardOverview.tsx', 'w') as f:
    f.write(code)
