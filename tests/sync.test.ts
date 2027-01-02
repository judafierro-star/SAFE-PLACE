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

/* ---------- importar una copia ---------- */
const copy = (data: Record<string, unknown>) => JSON.stringify({ app: 'safe-place', version: 1, data })
const online = (...items: any[]) => {
  fire('shared', items.map(i => ch('added', i)), false); fire('mine', items.filter(i => i.by === 'j').map(i => ch('added', i)), false)
  h.sets = []; h.dels = []
}
it('importing an old copy keeps what is newer and never deletes in the cloud', () => {
  online(item('local'), item('nuevo', 'j', { ts: 5 }), item('editado', 'j', { updated: 9, name: 'actual' }), item('viejo', 'j', { name: 'antes' }))
  const n = store.importAll(copy({ 'c:habits': [item('editado', 'j', { updated: 2, name: 'copia' }), item('viejo', 'j', { updated: 3, name: 'copia' }), item('perdido', 'j', { ts: 3 })] }), 'j')
  expect(n).toBe(2)
  expect(ids()).toEqual(['editado', 'local', 'nuevo', 'perdido', 'viejo'])
  const name = (id: string) => (store.list('habits').find(i => i.id === id) as any).name
  expect([name('editado'), name('viejo')]).toEqual(['actual', 'copia'])
  expect(h.dels).toEqual([])
  expect(h.sets.map(s => s[0]).sort()).toEqual(['items/habits~perdido', 'items/habits~viejo'])
  expect(JSON.parse(localStorage.getItem('sp:c:habits')!)).toHaveLength(5)
})
it('importing never sends what the cloud would refuse about the other person', () => {
  online(item('suyo', 's', { vis: 'juntos', name: 'actual' }))
  store.importAll(copy({ 'c:habits': [item('suyo', 's', { updated: 7, name: 'copia' }), item('borradoPorSuAutor', 's')] }), 'j')
  expect(h.sets).toEqual([]); expect(h.dels).toEqual([])
  expect(ids()).toEqual(['local', 'suyo'])
})

/* ---------- la clave creada antes de conectar la cuenta ---------- */
const JUANDA = 'ifIxg50o4aMvbx2t22sFUEW0cVT2', SAIMAR = '9qMWj6I6iIU2mjA23A9OsdzqiYd2'
const pins = () => Object.fromEntries(Object.entries(store.getDoc<any>('profiles', {})).map(([w, p]: any) => [w, p.pinHash]))
const sentPins = () => h.sets.filter(x => x[0] === 'docs/profiles').flatMap(x => Object.entries(x[1].v).filter(([, p]: any) => 'pinHash' in p).map(([w, p]: any) => [w, p.pinHash]))
const cloud = (v: any, fromCache = false) => h.subs.filter(x => x.ref === 'docs/profiles').at(-1)!.cb({ data: () => v && { v }, metadata: { fromCache } })
const connect = (uid: string, local: any) => {
  h.auth(null); store.setDoc('profiles', local); h.subs = []; h.sets = []; h.auth({ uid })
}
const P = (w: string, pinHash?: string) => ({ who: w, name: w, ...(pinHash ? { pinHash } : {}) })

it('PIN: the cloud has none, so the one made here stays and goes up once', () => {
  connect(JUANDA, { j: P('j', 'L') })
  cloud({ j: P('j') }); expect(pins()).toEqual({ j: 'L' }); expect(sentPins()).toEqual([['j', 'L']])
  cloud({ j: P('j', 'L') }); expect(sentPins()).toHaveLength(1)
})
it('PIN: the cloud already has one, so that one wins', () => {
  connect(JUANDA, { j: P('j', 'L') })
  cloud({ j: P('j', 'C') }); expect(pins()).toEqual({ j: 'C' }); expect(sentPins()).toEqual([])
})
it('PIN: only for the owner of the account, and Maestro with the admin one', () => {
  const all = { j: P('j', 'J'), s: P('s', 'S'), m: P('m', 'M') }
  connect(JUANDA, all); cloud({ j: P('j'), s: P('s'), m: P('m') })
  expect(pins()).toEqual({ j: 'J', s: undefined, m: 'M' }); expect(sentPins()).toEqual([['j', 'J'], ['m', 'M']])
  connect(SAIMAR, all); cloud(undefined) // ni siquiera hay perfiles en la nube
  expect(pins()).toEqual({ j: undefined, s: 'S', m: undefined }); expect(sentPins()).toEqual([['s', 'S']])
})
it('PIN: with only the saved copy nothing goes up until the server confirms', () => {
  connect(JUANDA, { j: P('j', 'L') })
  cloud({ j: P('j') }, true); expect(pins()).toEqual({ j: 'L' })
  store.setDoc('profiles', { j: { ...P('j', 'L'), name: 'nuevo' } }); expect(sentPins()).toEqual([])
  cloud({ j: P('j', 'C') }); expect(pins()).toEqual({ j: 'C' }); expect(sentPins()).toEqual([])
})
it('PIN: once settled, one removed in the cloud is removed here', () => {
  connect(JUANDA, { j: P('j', 'L') }); cloud({ j: P('j', 'L') }); cloud({ j: P('j') })
  expect(pins()).toEqual({ j: undefined }); expect(sentPins()).toEqual([])
})
