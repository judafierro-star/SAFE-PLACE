import { createContext, useContext } from 'react'
export type Page = 'carrera' | 'trofeos' | 'habitos'
export const NavCtx = createContext<{ push: (p: Page) => void; pop: () => void }>({ push: () => {}, pop: () => {} })
export const useNav = () => useContext(NavCtx)
