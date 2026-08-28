import re

with open('src/components/DashboardOverview.tsx', 'r') as f:
    code = f.read()

# Add useAuth import
code = code.replace("import { useEnergyLogs } from '../hooks/useEnergyLogs';", "import { useEnergyLogs } from '../hooks/useEnergyLogs';\nimport { useAuth } from '../context/AuthContext';")

# Extract user inside component
code = code.replace("const { logs: dailyLogs } = useEnergyLogs();", "const { logs: dailyLogs } = useEnergyLogs();\n  const { user } = useAuth();")

# Change Title to Welcome
code = code.replace(
    "<h1 className=\"text-3xl font-light tracking-tight text-zinc-900 dark:text-white\">Smart Energy</h1>", 
    "<h1 className=\"text-3xl font-light tracking-tight text-zinc-900 dark:text-white\">Welcome, {user?.displayName?.split(' ')[0] || 'User'} 👋</h1>"
)

# Change subtitle
code = code.replace(
    "<p className=\"text-zinc-500 dark:text-zinc-400 mt-1\">Monitor your electricity consumption and estimate your monthly bill.</p>",
    "<p className=\"text-zinc-500 dark:text-zinc-400 mt-1\">Monitor your consumption, understand your usage and estimate your monthly electricity bill.</p>"
)

with open('src/components/DashboardOverview.tsx', 'w') as f:
    f.write(code)
