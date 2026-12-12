import { describe, expect, it } from 'vitest'
import { goodDaysTogether, missingText, treeInfo, treeStage } from '../src/logic/tree'

describe('tree', () => {
  it('maps days to stages', () => {
    expect([0, 1, 6, 7, 29, 30, 90, 180, 270, 364, 365, 900].map(treeStage)).toEqual([0, 1, 1, 2, 2, 3, 4, 5, 6, 6, 7, 7])
  })
  it('progress and missing text', () => {
    const i = treeInfo(3)
    expect(i.name).toBe('Brote'); expect(i.missing).toBe(4); expect(i.pct).toBe(33)
    expect(missingText(i)).toBe('Faltan 4 días buenos para «Plántula»')
    expect(missingText(treeInfo(6))).toBe('Faltan 1 día bueno para «Plántula»')
    expect(treeInfo(400).pct).toBe(100); expect(treeInfo(400).next).toBeNull()
  })
  it('counts good days since planting; today needs a done habit', () => {
    const good = new Set(['2026-12-09', '2026-12-10', '2026-12-12'])
    expect(goodDaysTogether('2026-12-10', '2026-12-12', d => good.has(d), () => false)).toBe(1)
    expect(goodDaysTogether('2026-12-10', '2026-12-12', d => good.has(d), () => true)).toBe(2)
    expect(goodDaysTogether('2026-12-13', '2026-12-12', () => true, () => true)).toBe(0)
  })
})
