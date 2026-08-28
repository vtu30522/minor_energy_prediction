import re

with open('src/components/SevenDayEnergyAnalysis.tsx', 'r') as f:
    code = f.read()

# Replace the button with empty string
block = r"""        <div className="flex items-center gap-2 self-start sm:self-center shrink-0">
          <button
            onClick=\{loadSavedRecords\}
            title="Refresh analytics from daily storage"
            className="flex items-center gap-1\.5 px-3 py-2 text-xs font-semibold text-zinc-700 dark:text-zinc-300 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded-xl transition-colors cursor-pointer"
          >
            <RefreshCw className="w-3\.5 h-3\.5" />
            <span>Sync Logs</span>
          </button>
        </div>"""

code = re.sub(block, r'        <div className="flex items-center gap-2 self-start sm:self-center shrink-0">\n        </div>', code)

with open('src/components/SevenDayEnergyAnalysis.tsx', 'w') as f:
    f.write(code)
