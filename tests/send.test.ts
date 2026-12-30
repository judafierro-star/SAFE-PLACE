import { beforeEach, expect, it, vi } from 'vitest'
vi.mock('firebase-admin/firestore', () => ({ FieldValue: { serverTimestamp: () => 'ts' } }))
import { sendDue, sendNow } from '../functions/src/send'

const D = (s: string) => new Date(s + ':00')
let docs: Record<string, any>, reads: number
const snap = (l: [string, any][]) => { reads += l.length; return { docs: l.map(([id, x]) => ({ id: id.slice(6), data: () => x })) } }
const db: any = {
  doc: (p: string) => ({ get: async () => ({ data: () => docs[p] }), set: async (v: any, o?: any) => { docs[p] = o?.merge ? { ...docs[p], marks: { ...docs[p]?.marks, ...v.marks } } : v }, delete: async () => { delete docs[p] } }),
  collection: () => ({ where: (f: string, _: string, v: any) => ({ get: async () => snap(Object.entries(docs).filter(([k, x]) => k.startsWith('items/') && (f === 'col' ? v.includes(x.col) : x.data.updated > v))) }) }),
}
const put = (col: string, id: string, by: string, data: any) => { docs[`items/${col}~${id}`] = { col, by, vis: 'compartido', data: { id, by, vis: 'compartido', ts: 0, updated: 0, ...data } } }
const send = vi.fn(async (_: any) => 'ok'), titles = () => send.mock.calls.map(c => c[0].webpush.data.title)
const run = (now: string, opt = {}) => sendDue(db, { send } as any, D(now), opt)
const post = (id: string, at: string, x = {}) => put('posts', id, 's', { kind: 'mensaje', text: 'Hola', rx: {}, replies: [], seen: {}, ts: D(at).getTime(), updated: D(at).getTime(), ...x })

beforeEach(() => {
  docs = { 'meta/notify': { lastRun: D('2026-12-10T10:00').toISOString() } }; reads = 0; send.mockReset(); send.mockResolvedValue('ok')
  put('devices', 'd1', 'j', { token: 't1' })
})
it('sends a new message once and reads only recent posts', async () => {
  for (let i = 0; i < 50; i++) post('old' + i, '2026-11-01T10:00')
  post('new', '2026-12-10T10:03')
  await run('2026-12-10T10:05'); await run('2026-12-10T10:10')
  expect(titles()).toEqual(['💌 Saimar te dejó un mensaje']); expect(reads).toBeLessThan(6)
})
it('keeps night messages for the morning, including surprises for today', async () => {
  docs['meta/notify'].lastRun = D('2026-12-10T21:55').toISOString()
  post('n', '2026-12-10T23:00'); post('gift', '2026-12-01T10:00', { until: '2026-12-11' })
  expect(await run('2026-12-10T23:05')).toContain('quiet'); expect(send).not.toHaveBeenCalled()
  await run('2026-12-11T06:30'); expect(titles()).toEqual(['💌 Saimar te dejó un mensaje'])
  await run('2026-12-11T07:00'); expect(titles()).toContain('🎁 Tienes una sorpresa')
})
it('backup run steps aside when the function already checked', async () => {
  post('new', '2026-12-10T10:03')
  expect(await run('2026-12-10T10:05', { skipIfWithin: 12 })).toContain('recently'); expect(send).not.toHaveBeenCalled()
})
it('removes a device whose token expired', async () => {
  post('new', '2026-12-10T10:03'); send.mockRejectedValue({ code: 'messaging/registration-token-not-registered' })
  await run('2026-12-10T10:05'); expect(docs['items/devices~d1']).toBeUndefined()
})

const now = (id: string, at: string, before?: any) => sendNow(db, { send } as any, before, docs[`items/posts~${id}`], D(at))
it('notifies a message at once and the scheduled run does not repeat it', async () => {
  post('a', '2026-12-10T10:03'); await now('a', '2026-12-10T10:03'); await now('a', '2026-12-10T10:03'); await run('2026-12-10T10:06')
  expect(titles()).toEqual(['💌 Saimar te dejó un mensaje'])
})
it('notifies a new reply, but not a reaction, an edit or an old import', async () => {
  put('posts', 'b', 'j', { text: 'x', seen: {}, replies: [] }); const before = docs['items/posts~b'], t = D('2026-12-10T10:04').getTime()
  await now('b', '2026-12-10T10:04', before)
  docs['items/posts~b'] = { ...before, data: { ...before.data, replies: [{ by: 's', text: 'Hola', ts: t }] } }
  await now('b', '2026-12-10T10:04', before); expect(titles()).toEqual(['💬 Saimar te respondió'])
  post('old', '2026-12-01T10:00'); await now('old', '2026-12-10T10:05'); expect(send).toHaveBeenCalledTimes(1)
})
it('at night the instant notice waits for the morning', async () => {
  docs['meta/notify'].lastRun = D('2026-12-10T21:59').toISOString()
  post('n', '2026-12-10T23:00'); await now('n', '2026-12-10T23:00'); expect(send).not.toHaveBeenCalled()
  await run('2026-12-11T06:31'); expect(titles()).toEqual(['💌 Saimar te dejó un mensaje'])
})
it('tells only s about each countdown hint, once, even late in quiet hours', async () => {
  const U = (s: string) => new Date(`2026-12-30T${s}:00-05:00`), go = (s: string) => sendDue(db, { send } as any, U(s))
  put('devices', 'd2', 's', { token: 't2', prefs: { quietFrom: '20:00' } })
  docs['meta/notify'].lastRun = new Date('2026-12-29T23:51:00-05:00').toISOString()
  await sendDue(db, { send } as any, new Date('2026-12-29T23:56:00-05:00')); expect(send).not.toHaveBeenCalled()
  for (const t of ['00:01', '00:06', '08:01', '09:26', '09:31', '09:36', '21:46', '21:51', '23:58']) await go(t)
  const l = send.mock.calls.map(c => c[0]).filter(m => m.webpush.data.tag.startsWith('pista-'))
  expect(l[0].webpush.data.title).toBe('🎁 Te llegó una caja'); expect(l.map(m => m.token)).toEqual(['t2', 't2', 't2']); expect(new Set(l.map(m => m.webpush.data.body)).size).toBe(3)
})
