import type { ThemePreference } from '../types/theme'

export function ThemeSelect({ value, onChange }: {
  value: ThemePreference
  onChange: (value: ThemePreference) => void
}) {
  return (
    <label className="flex items-center gap-2 text-sm text-muted-foreground">
      Appearance
      <select className="plan-field text-foreground" value={value}
        onChange={event => onChange(event.currentTarget.value as ThemePreference)}>
        <option value="system">System</option>
        <option value="light">Light</option>
        <option value="dark">Dark</option>
      </select>
    </label>
  )
}
