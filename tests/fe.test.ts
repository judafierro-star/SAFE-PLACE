import { describe, expect, it } from 'vitest'
import { PHRASES, VERSES, dayOfYear, hasPrayed, phraseOfDay, pickNote, prayedForMe, verseOfDay, type LoveNote, type Prayed } from '../src/logic/fe'

const b = { by: 'j' as const, vis: 'compartido' as const, updated: 0 }
const note = (id: string, ts: number, showOn?: string): LoveNote => ({ ...b, id, ts, text: id, showOn })

describe('fe', () => {
  it('lista incluye Génesis 28:15 y tamaños', () => {
    expect(VERSES.some(v => v.ref === 'Génesis 28:15')).toBe(true)
    expect(VERSES.length).toBeGreaterThanOrEqual(60)
    expect(PHRASES.length).toBeGreaterThanOrEqual(40)
  })
  it('rota por día del año', () => {
    expect(dayOfYear('2026-01-01')).toBe(1)
    expect(verseOfDay('2026-01-01')).toBe(VERSES[0])
    expect(verseOfDay('2026-01-02')).toBe(VERSES[1])
    expect(phraseOfDay('2026-01-02')).toBe(PHRASES[1])
    expect(verseOfDay('2026-03-01')).toBeDefined()
  })
  it('oré por ti: uno por día', () => {
    const p: Prayed[] = [{ ...b, id: '1', ts: 0, date: '2026-12-14', to: 's' }]
    expect(hasPrayed(p, 'j', 's', '2026-12-14')).toBe(true)
    expect(hasPrayed(p, 'j', 's', '2026-12-15')).toBe(false)
    expect(hasPrayed(p, 's', 'j', '2026-12-14')).toBe(false)
    expect(prayedForMe(p, 's', '2026-12-14')).toBe('j')
    expect(prayedForMe(p, 'j', '2026-12-14')).toBeNull()
  })
  it('pickNote', () => {
    const d = '2026-12-14'
    expect(pickNote([], d, [])).toBeNull()
    expect(pickNote([note('a', 1), note('t', 2, d)], d, [])?.id).toBe('t')
    expect(pickNote([note('f', 1, '2026-12-20')], d, [])).toBeNull()
    expect(pickNote([note('a', 1), note('b', 2)], d, ['b'])?.id).toBe('a')
    expect(pickNote([note('a', 1), note('b', 2)], d, ['a', 'b'])).toBeNull()
    expect(pickNote([note('a', 1, '2026-12-01'), note('b', 2, '2026-12-10')], d, [])?.id).toBe('b')
  })
})
