import re

with open('src/components/DailyEnergyTracking.tsx', 'r') as f:
    code = f.read()

# fix duplicate import
code = code.replace("import { useEnergyLogs } from '../hooks/useEnergyLogs';\nimport { useEnergyLogs } from '../hooks/useEnergyLogs';", "import { useEnergyLogs } from '../hooks/useEnergyLogs';")

# replace handleSaveLog
handle_save_pattern = r'  const handleSaveLog = \(\) => \{[\s\S]*?  \};\n\n  const handleDeleteLog'

new_handle_save = """  const handleSaveLog = () => {
    setFormError(null);
    setSaveSuccessMsg(null);

    const units = parseFloat(unitsInput);
    if (isNaN(units) || units < 0) {
      setFormError('Please enter a valid positive number for units.');
      return;
    }

    if (!selectedDate) {
      setFormError('Please select a valid date.');
      return;
    }

    setIsSaving(true);

    const newEntry: DailyLogEntry = {
      id: `${selectedDate}-${Date.now()}`,
      date: selectedDate,
      meter_units: units,
      state: stateCode,
      subsidy_available: subsidy,
      createdAt: new Date().toISOString()
    };

    addLog(newEntry).then(() => {
      setLastSavedId(newEntry.id);
      setIsSaving(false);
      setSaveSuccessMsg(`Energy usage of ${units} units for ${formatDateDisplay(selectedDate)} recorded successfully.`);
    }).catch((err) => {
      console.error(err);
      setFormError('Failed to save log.');
      setIsSaving(false);
    });
  };

  const handleDeleteLog"""

code = re.sub(handle_save_pattern, new_handle_save, code)

with open('src/components/DailyEnergyTracking.tsx', 'w') as f:
    f.write(code)

