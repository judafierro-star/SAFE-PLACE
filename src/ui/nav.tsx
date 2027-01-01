import { createContext, useContext } from 'react'
export type Page = 'carrera' | 'trofeos' | 'habitos' | 'regalo' | 'ruta' | `j:${string}` | `v:${string}`
export const NavCtx = createContext<{ push: (p: Page) => void; pop: () => void }>({ push: () => {}, pop: () => {} })
export const useNav = () => useContext(NavCtx)
