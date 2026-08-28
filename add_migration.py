import re

with open('src/App.tsx', 'r') as f:
    code = f.read()

code = code.replace("import { useAuth } from './context/AuthContext';", "import { useAuth } from './context/AuthContext';\nimport { useMigration } from './hooks/useMigration';")

code = code.replace("const { user, loading, meters, selectedMeter } = useAuth();", "const { user, loading, meters, selectedMeter } = useAuth();\n  useMigration();")

with open('src/App.tsx', 'w') as f:
    f.write(code)
