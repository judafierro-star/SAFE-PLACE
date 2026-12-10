import { useDoc } from './store'
import type { Settings } from './types'
export const DEFAULT_SETTINGS: Settings = {
  appTitle: 'Safe Place',
  since: '',
  appearance: { j: 'oscuro', s: 'auto' },
  hide: { j: [], s: [] },
}
export const useSettings = () => useDoc<Settings>('settings', DEFAULT_SETTINGS)
