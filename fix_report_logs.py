import re

with open('src/components/ReportView.tsx', 'r') as f:
    code = f.read()

# Replace the entire useEffect block
block_to_remove = r"""  useEffect\(\(\) => \{
    try \{
      const stored = localStorage\.getItem\(STORAGE_KEY\);
      if \(stored\) \{
        const parsed: DailyLogEntry\[\] = JSON\.parse\(stored\);
        if \(Array\.isArray\(parsed\) && parsed\.length > 0\) \{
          const sorted = parsed\.sort\(\(a, b\) => new Date\(a\.date\)\.getTime\(\) - new Date\(b\.date\)\.getTime\(\)\);
          setDailyLogs\(sorted\);
        \}
      \}
    \} catch \(e\) \{
      console\.error\('Error loading daily logs for report:', e\);
    \}
  \}, \[\]\);"""

code = re.sub(block_to_remove, '', code)

with open('src/components/ReportView.tsx', 'w') as f:
    f.write(code)
