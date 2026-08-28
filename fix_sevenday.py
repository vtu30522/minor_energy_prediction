import re

with open('src/components/SevenDayEnergyAnalysis.tsx', 'r') as f:
    code = f.read()

# Replace local storage with hook
code = code.replace("import { calculateEnergyPrediction } from '../utils/calculator';", "import { calculateEnergyPrediction } from '../utils/calculator';\nimport { useEnergyLogs } from '../hooks/useEnergyLogs';")
code = code.replace("const [savedRecords, setSavedRecords] = useState<DailyLogEntry[]>([]);", "const { logs: savedRecords } = useEnergyLogs();")

# Remove the useEffect for loading and listening to local storage
block_to_remove = r"""  const loadSavedRecords = \(\) => \{
    try \{
      const raw = localStorage\.getItem\(STORAGE_KEY\);
      if \(raw\) \{
        const parsed: DailyLogEntry\[\] = JSON\.parse\(raw\);
        if \(Array\.isArray\(parsed\)\) \{
          const sorted = parsed\.sort\(
            \(a, b\) => new Date\(a\.date\)\.getTime\(\) - new Date\(b\.date\)\.getTime\(\)
          \);
          setSavedRecords\(sorted\);
        \}
      \}
    \} catch \(e\) \{
      console\.error\('Failed to load saved daily records:', e\);
    \}
  \};

  useEffect\(\(\) => \{
    loadSavedRecords\(\);
    const handleStorageChange = \(e: StorageEvent\) => \{
      if \(e\.key === STORAGE_KEY\) \{
        loadSavedRecords\(\);
      \}
    \};
    window\.addEventListener\('storage', handleStorageChange\);
    return \(\) => window\.removeEventListener\('storage', handleStorageChange\);
  \}, \[\]\);"""

code = re.sub(block_to_remove, '', code)

with open('src/components/SevenDayEnergyAnalysis.tsx', 'w') as f:
    f.write(code)
