import re

with open('src/components/DailyEnergyTracking.tsx', 'r') as f:
    code = f.read()

code = code.replace("import { StateCode, SubsidyOption, DailyLogEntry, DailyComparisonResult } from '../types';", "import { StateCode, SubsidyOption, DailyLogEntry, DailyComparisonResult } from '../types';\nimport { useEnergyLogs } from '../hooks/useEnergyLogs';")

code = code.replace("const [dailyLogs, setDailyLogs] = useState<DailyLogEntry[]>([]);\n  const [, setLastSavedId] = useState<string | null>(null);", "const { logs: dailyLogs, addLog, removeLog, loading: logsLoading } = useEnergyLogs();\n  const [, setLastSavedId] = useState<string | null>(null);")

code = re.sub(r'  useEffect\(\(\) => \{\n    try \{\n      const stored = localStorage\.getItem\(STORAGE_KEY\);[\s\S]*?  const persistLogs = \(logs: DailyLogEntry\[\]\) => \{\n    try \{\n      localStorage\.setItem\(STORAGE_KEY, JSON\.stringify\(logs\)\);\n      setDailyLogs\(logs\);\n    \} catch \(e\) \{\n      console\.error\(\'Failed to save daily logs to localStorage:\', e\);\n    \}\n  \};\n', '', code)

code = re.sub(r'    const updatedList = \[\.\.\.dailyLogs\];\n    const existingIndex = updatedList\.findIndex\(\(l\) => l\.date === selectedDate\);\n\n    if \(existingIndex >= 0\) \{\n      updatedList\[existingIndex\] = newEntry;\n    \} else \{\n      updatedList\.push\(newEntry\);\n    \}\n\n    updatedList\.sort\(\(a, b\) => new Date\(b\.date\)\.getTime\(\) - new Date\(a\.date\)\.getTime\(\)\);\n\n    setTimeout\(\(\) => \{\n      persistLogs\(updatedList\);\n      setLastSavedId\(newEntry\.id\);\n      setIsSaving\(false\);\n      setSaveSuccessMsg\(`Energy usage of \$\{units\} units for \$\{formatDateDisplay\(selectedDate\)\} recorded successfully\.`\);\n    \}, 200\);', """    addLog(newEntry).then(() => {
      setLastSavedId(newEntry.id);
      setIsSaving(false);
      setSaveSuccessMsg(`Energy usage of ${units} units for ${formatDateDisplay(selectedDate)} recorded successfully.`);
    }).catch((err) => {
      console.error(err);
      setFormError('Failed to save log.');
      setIsSaving(false);
    });""", code)

code = re.sub(r'  const handleDeleteLog = \(id: string\) => \{\n    const updated = dailyLogs\.filter\(\(l\) => l\.id !== id\);\n    persistLogs\(updated\);\n  \};', """  const handleDeleteLog = (id: string) => {
    removeLog(id);
  };""", code)

with open('src/components/DailyEnergyTracking.tsx', 'w') as f:
    f.write(code)
