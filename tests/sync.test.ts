import { beforeEach, expect, it, vi } from 'vitest'

// Firestore simulado: guarda los listeners para disparar snapshots a mano.
const h = vi.hoisted(() => ({ subs: [] as { ref: any; cb: any }[], sets: [] as any[], dels: [] as string[], auth: null as any }))
vi.mock('../src/firebase/app', () => ({ fbApp: {}, auth: {} }))
vi.mock('firebase/auth', () => ({ onAuthStateChanged: (_: unknown, cb: any) => { h.auth = cb } }))
vi.mock('firebase/firestore', () => ({
  initializeFirestore: () => ({}), persistentLocalCache: () => ({}), memoryLocalCache: () => ({}),
  collection: () => 'items', query: (_: unknown, w: string) => w, where: (f: string) => f === 'by' ? 'mine' : 'shared',
  doc: (_: unknown, c: string, id: string) => `${c}/${id}`, deleteField: () => '__DEL__',
  setDoc: (ref: string, v: any) => { h.sets.push([ref, v]); return Promise.resolve() },
  deleteDoc: (ref: string) => { h.dels.push(ref); return Promise.resolve() },
  onSnapshot: (ref: any, ...a: any[]) => { h.subs.push({ ref, cb: a.find(x => typeof x === 'function') }); return () => {} },
}))

const item = (id: string, by = 'j', x = {}) => ({ id, by, vis: 'compartido', ts: 1, updated: 1, ...x })
const ch = (type: string, i: any) => ({ type, doc: { id: `habits~${i.id}`, data: () => ({ col: 'habits', by: i.by, vis: i.vis, data: i }) } })
const fire = (ref: string, changes: any[], fromCache: boolean) => h.subs.find(s => s.ref === ref)!.cb({ docChanges: () => changes, size: changes.length, metadata: { fromCache } })

let store: typeof import('../src/data/store'), sync: typeof import('../src/firebase/sync')
beforeEach(async () => {
  vi.resetModules(); localStorage.clear(); h.subs = []; h.sets = []; h.dels = []
  localStorage.setItem('sp:c:habits', JSON.stringify([item('local')]))
  store = await import('../src/data/store'); sync = await import('../src/firebase/sync')
  sync.initSync(); h.auth({ uid: 'ifIxg50o4aMvbx2t22sFUEW0cVT2' })
})
const ids = () => store.list('habits').map(i => i.id).sort()

it('keeps local data offline and uploads it only after the server answers', () => {
  fire('shared', [], true); fire('mine', [], true)
  expect(ids()).toEqual(['local']); expect(h.sets).toEqual([]); expect(sync.syncStatus()).toBe('off')
  fire('shared', [ch('added', item('cloud', 's'))], false); fire('mine', [], false)
  expect(ids()).toEqual(['cloud', 'local'])
  expect(h.sets.map(s => s[0])).toEqual(['items/habits~local']); expect(sync.syncStatus()).toBe('on')
})
it('does not resurrect something deleted from the other phone', () => {
  fire('shared', [ch('added', item('local'))], true); fire('mine', [ch('added', item('local'))], true)
  expect(ids()).toEqual(['local'])
  fire('shared', [ch('removed', item('local'))], false); fire('mine', [ch('removed', item('local'))], false)
  expect(ids()).toEqual([]); expect(h.sets).toEqual([])
})
it('removing a field (PIN) deletes it in the cloud', () => {
  store.setDoc('profiles', { j: { name: 'J', pinHash: 'x' } }); h.sets = []
  store.setDoc('profiles', { j: { name: 'J', pinHash: undefined } })
  expect(h.sets).toEqual([['docs/profiles', { v: { j: { name: 'J', pinHash: '__DEL__' } } }]])
})
