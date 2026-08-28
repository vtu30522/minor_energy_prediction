import re

with open('src/components/DashboardOverview.tsx', 'r') as f:
    code = f.read()

# Add useAuth import
code = re.sub(r"(import \{ useEnergyLogs \} from '\.\./hooks/useEnergyLogs';)", r"\1\nimport { useAuth } from '../context/AuthContext';", code)

# Extract user inside component
code = re.sub(r"(const \{ logs: dailyLogs \} = useEnergyLogs\(\);)", r"\1\n  const { user } = useAuth();", code)

# Change Title to Welcome
code = re.sub(
    r"(<h1 className=\"text-3xl font-light tracking-tight text-zinc-900 dark:text-white\">Smart Energy</h1>)", 
    r"<h1 className=\"text-3xl font-light tracking-tight text-zinc-900 dark:text-white\">Welcome, {user?.displayName?.split(' ')[0] || 'User'} \uD83D\uDC4B</h1>", 
    code
)

# Change subtitle
code = re.sub(
    r"(<p className=\"text-zinc-500 dark:text-zinc-400 mt-1\">)Monitor your electricity consumption and estimate your monthly bill\.(</p>)",
    r"\1Monitor your consumption, understand your usage and estimate your monthly electricity bill.\2",
    code
)

with open('src/components/DashboardOverview.tsx', 'w') as f:
    f.write(code)
