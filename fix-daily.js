const fs = require('fs');
let code = fs.readFileSync('src/components/DailyEnergyTracking.tsx', 'utf-8');

code = code.replace("import { StateCode, SubsidyOption, DailyLogEntry, DailyComparisonResult } from '../types';", "import { StateCode, SubsidyOption, DailyLogEntry, DailyComparisonResult } from '../types';\nimport { useEnergyLogs } from '../hooks/useEnergyLogs';");

code = code.replace("  const [dailyLogs, setDailyLogs] = useState<DailyLogEntry[]>([]);\n  const [, setLastSavedId] = useState<string | null>(null);", "  const { logs: dailyLogs, addLog, removeLog, loading: logsLoading } = useEnergyLogs();\n  const [, setLastSavedId] = useState<string | null>(null);");

// Remove useEffect and persistLogs
code = code.replace(/  useEffect\(\(\) => \{\n    try \{\n      const stored = localStorage\.getItem\(STORAGE_KEY\);[\s\S]*?  const persistLogs = \(logs: DailyLogEntry\[\]\) => \{\n    try \{\n      localStorage\.setItem\(STORAGE_KEY, JSON\.stringify\(logs\)\);\n      setDailyLogs\(logs\);\n    \} catch \(e\) \{\n      console\.error\('Failed to save daily logs to localStorage:', e\);\n    \}\n  \};\n/g, "");

// Modify handleSaveLog
code = code.replace(/    const updatedList = \[\.\.\.dailyLogs\];\n    const existingIndex = updatedList\.findIndex\(\(l\) => l\.date === selectedDate\);\n\n    if \(existingIndex >= 0\) \{\n      updatedList\[existingIndex\] = newEntry;\n    \} else \{\n      updatedList\.push\(newEntry\);\n    \}\n\n    updatedList\.sort\(\(a, b\) => new Date\(b\.date\)\.getTime\(\) - new Date\(a\.date\)\.getTime\(\)\);\n\n    setTimeout\(\(\) => \{\n      persistLogs\(updatedList\);\n      setLastSavedId\(newEntry\.id\);\n      setIsSaving\(false\);\n      setSaveSuccessMsg\(`Energy usage of \$\{units\} units for \$\{formatDateDisplay\(selectedDate\)\} recorded successfully.`\);\n    \}, 200\);/g, "    addLog(newEntry).then(() => {\n      setLastSavedId(newEntry.id);\n      setIsSaving(false);\n      setSaveSuccessMsg(`Energy usage of ${units} units for ${formatDateDisplay(selectedDate)} recorded successfully.`);\n    }).catch((err) => {\n      console.error(err);\n      setFormError('Failed to save log.');\n      setIsSaving(false);\n    });");

code = code.replace(/  const handleDeleteLog = \(id: string\) => \{\n    const updated = dailyLogs\.filter\(\(l\) => l\.id !== id\);\n    persistLogs\(updated\);\n  \};/g, "  const handleDeleteLog = (id: string) => {\n    removeLog(id);\n  };");

fs.writeFileSync('src/components/DailyEnergyTracking.tsx', code);
