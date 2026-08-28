import re

with open('src/components/SevenDayEnergyAnalysis.tsx', 'r') as f:
    code = f.read()

code = code.replace("import { StateCode, DailyLogEntry } from '../types';", "import { StateCode, DailyLogEntry } from '../types';\nimport { useEnergyLogs } from '../hooks/useEnergyLogs';")

old_daily = r"  // Load actual saved records from localStorage\n  const dailyLogs: DailyLogEntry\[\] = useMemo\(\(\) => \{\n    try \{\n      const raw = localStorage\.getItem\(STORAGE_KEY\);\n      if \(raw\) \{\n        const parsed = JSON\.parse\(raw\);\n        if \(Array\.isArray\(parsed\)\) \{\n          return parsed\.sort\(\(a, b\) => new Date\(b\.date\)\.getTime\(\) - new Date\(a\.date\)\.getTime\(\)\);\n        \}\n      \}\n    \} catch \(e\) \{\n      console\.error\(\'Error reading from localStorage\', e\);\n    \}\n    return \[\];\n  \}, \[\]\);"

new_daily = """  // Load actual saved records from Firestore
  const { logs: dailyLogs } = useEnergyLogs();"""

code = re.sub(old_daily, new_daily, code)

with open('src/components/SevenDayEnergyAnalysis.tsx', 'w') as f:
    f.write(code)

