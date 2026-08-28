import re

with open('src/App.tsx', 'r') as f:
    code = f.read()

imports = "import { PredictionHistory } from './components/PredictionHistory';\n"
code = code.replace("import { ReportView } from './components/ReportView';", imports + "import { ReportView } from './components/ReportView';")

history_tab = """        ) : activeTab === 'history' ? (
          <PredictionHistory />"""

code = code.replace("        ) : activeTab === 'report' ? (", history_tab + "\n        ) : activeTab === 'report' ? (")

with open('src/App.tsx', 'w') as f:
    f.write(code)

with open('src/components/Header.tsx', 'r') as f:
    header = f.read()

header = header.replace("| 'report'", "| 'report'\n  | 'history'")
header = header.replace("{ id: 'report' as NavigationTab, label: 'Reports', icon: FileText },", "{ id: 'history' as NavigationTab, label: 'History', icon: FileText },\n    { id: 'report' as NavigationTab, label: 'Reports', icon: FileText },")

with open('src/components/Header.tsx', 'w') as f:
    f.write(header)

