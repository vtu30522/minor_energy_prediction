import re

with open('src/components/SevenDayEnergyAnalysis.tsx', 'r') as f:
    code = f.read()

# Replace local storage with hook
code = re.sub(r'  // Load actual saved records.*?return \(\) => window\.removeEventListener\(\'storage\', handleStorageChange\);\n  \}, \[\]\);\n', '', code, flags=re.DOTALL)

with open('src/components/SevenDayEnergyAnalysis.tsx', 'w') as f:
    f.write(code)
