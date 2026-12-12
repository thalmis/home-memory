import { createRoot } from 'react-dom/client'
import { FloorPlanEditor } from '@/lib/floor-plan/components/FloorPlanEditor'
import { readLayout } from '@/lib/floor-plan/utils/layout'
import { applyTheme, readThemePreference } from '@/lib/theme/utils/theme'
import './style.css'

applyTheme(readThemePreference())
const root = createRoot(document.getElementById('root')!)
try {
  root.render(<FloorPlanEditor initial={readLayout()} />)
} catch {
  root.render(<main className="p-6"><h1 className="text-[1.35rem] font-bold text-primary">Home Memory</h1><p>The saved plan could not be opened.</p></main>)
}
