import type { ThemePreference } from '../types/theme'

const storageKey = 'home-memory:theme'
const systemDark = window.matchMedia('(prefers-color-scheme: dark)')

export function readThemePreference(): ThemePreference {
  try {
    const saved = localStorage.getItem(storageKey)
    if (saved === 'light' || saved === 'dark') return saved
  } catch {
    // Theme selection still works when storage is unavailable.
  }
  return 'system'
}

export function applyTheme(preference: ThemePreference) {
  const mode = preference === 'system' ? (systemDark.matches ? 'dark' : 'light') : preference
  document.documentElement.dataset.theme = mode
}

export function saveThemePreference(preference: ThemePreference) {
  try {
    localStorage.setItem(storageKey, preference)
  } catch {
    // Keep the current selection for the session.
  }
}

export function watchSystemTheme(update: () => void) {
  systemDark.addEventListener('change', update)
  return () => systemDark.removeEventListener('change', update)
}
