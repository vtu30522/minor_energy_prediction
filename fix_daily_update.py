import re

with open('src/components/DailyEnergyTracking.tsx', 'r') as f:
    code = f.read()

# Replace local storage references with Firestore ones
code = code.replace("stored in local storage", "stored securely in the cloud")

with open('src/components/DailyEnergyTracking.tsx', 'w') as f:
    f.write(code)
