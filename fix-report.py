import re

with open('src/components/ReportView.tsx', 'r') as f:
    code = f.read()

code = code.replace("import { ModelMetricsData, PredictionResult, MLPredictionResult, DailyLogEntry } from '../types';", "import { ModelMetricsData, PredictionResult, MLPredictionResult, DailyLogEntry } from '../types';\nimport { useEnergyLogs } from '../hooks/useEnergyLogs';")

old_daily = r"  const dailyLogs: DailyLogEntry\[\] = useMemo\(\(\) => \{\n    try \{\n      const stored = localStorage\.getItem\(STORAGE_KEY\);\n      if \(stored\) \{\n        const parsed = JSON\.parse\(stored\);\n        if \(Array\.isArray\(parsed\)\) \{\n          return parsed\.sort\(\(a, b\) => new Date\(b\.date\)\.getTime\(\) - new Date\(a\.date\)\.getTime\(\)\);\n        \}\n      \}\n    \} catch \(e\) \{\n      console\.error\(\"Failed to load logs for report\", e\);\n    \}\n    return \[\];\n  \}, \[\]\);"

new_daily = """  // Load logs
  const { logs: dailyLogs } = useEnergyLogs();"""

code = re.sub(old_daily, new_daily, code)

with open('src/components/ReportView.tsx', 'w') as f:
    f.write(code)

