import { expect, it } from 'vitest'
import { ageOptions, atOf, chapters, fromTemplate, guideFor, isOldLayout, relayout, hourLabel, metaOf, secretCard, withSamples, youtubeId } from '../src/logic/regalo'

it('opens at midnight of the city where she is', () => {
  expect(new Date(atOf('2026-12-31', '00:01', -5)).toISOString()).toBe('2026-12-31T05:01:00.000Z')
  expect(new Date(atOf('2026-12-31', '00:01', -4)).toISOString()).toBe('2026-12-31T04:01:00.000Z')
  expect(hourLabel(atOf('2026-12-31', '00:01', -4), -4)).toBe('12:01 a. m.'); expect(hourLabel(atOf('2026-12-31', '13:00', -5), -5)).toBe('1:00 p. m.')
})
it('the index hides empty cards, titles and content', () => {
  const t = fromTemplate(-5); expect(t).toHaveLength(18); expect(chapters(t)).toHaveLength(7)
  t[3].text = 'secreto'
  const m = metaOf(t, -5)
  expect(m.cards).toHaveLength(1); expect(JSON.stringify(m)).not.toContain('secreto'); expect(m.cards[0]).not.toHaveProperty('title')
})
it('reads any YouTube link', () => {
  for (const u of ['https://youtu.be/abcdefghijk?si=1', 'https://www.youtube.com/watch?v=abcdefghijk', 'https://youtube.com/shorts/abcdefghijk?feature=share', 'https://m.youtube.com/watch?app=desktop&v=abcdefghijk']) expect(youtubeId(u)).toBe('abcdefghijk')
  expect(youtubeId('https://example.com/x')).toBe('')
})
it('moves only empty cards to the new layout', () => {
  const t = fromTemplate(-5)
  t[3].title = 'Papá y mamá'; t[4].title = 'Tu recorrido'; t[4].text = 'ya escrito'
  expect(isOldLayout(t)).toBe(true)
  const n = relayout(t, -5)
  expect(n[3].title).toBe('El día que naciste'); expect(n[4]).toEqual(t[4]); expect(isOldLayout(n)).toBe(false); expect(guideFor(n[3].title)).not.toBe('')
})
it('age game always offers the right answer among three', () => {
  for (let a = 0; a <= 18; a++) for (let s = 0; s < 6; s++) { const o = ageOptions(a, s); expect(new Set(o).size).toBe(3); expect(o).toContain(a) }
})
it('marks the secret door in the index and samples never overwrite real content', () => {
  const t = [...fromTemplate(-5), secretCard(-5)]; t[0].text = 'real'
  const w = withSamples(t); expect(w[0]).toEqual(t[0]); expect(metaOf(w, -5).cards.filter(c => c.secret)).toHaveLength(1); expect(t[1].text).toBe('')
})
