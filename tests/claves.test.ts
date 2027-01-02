import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

// Cuenta de Google simulada: la del teléfono y la que se elige en la ventana de confirmación.
const g = vi.hoisted(() => ({ phone: null as any, popup: null as any, watch: (_: any) => {} }))
vi.mock('../src/firebase/cuenta', () => ({
  phoneAccount: async () => g.phone, prepareConfirm: () => {},
  watchAccount: (cb: any) => { g.watch = cb; cb(g.phone); return () => {} },
  confirmGoogle: async () => { if (g.popup instanceof Error) throw g.popup; return g.popup },
}))
// La app de verdad, con las pantallas de adentro simuladas: aquí solo importa la puerta.
vi.mock('../src/screens/Hoy', () => ({ Hoy: ({ who }: any) => `DENTRO-${who}` }))
for (const m of ['Caja', 'SinSilencio', 'QuickAdd']) vi.doMock(`../src/ui/${m}`, () => ({ [m]: () => null }))
vi.doMock('../src/ui/Legal', () => ({ LegalBanner: () => null }))
vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }))
vi.stubGlobal('scrollTo', () => {})
vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)

let s: typeof import('../src/auth/session'), store: typeof import('../src/data/store'), root: Root | null = null
beforeEach(async () => {
  vi.resetModules(); localStorage.clear(); g.phone = null; g.popup = null
  store = await import('../src/data/store'); s = await import('../src/auth/session')
})
afterEach(() => { act(() => root?.unmount()); root = null; document.body.innerHTML = '' })

const session = () => store.getDoc('session', null)
const pinOf = (w: string) => (store.getDoc<any>('profiles', {})[w] ?? {}).pinHash
const give = async (w: 'j' | 's' | 'm', pin: string) =>
  store.patchDoc<any>('profiles', s.DEFAULT_PROFILES, { [w]: { ...s.DEFAULT_PROFILES[w], pinHash: await s.hashPin(w, pin) } })
const text = () => document.body.textContent ?? ''
const settle = () => act(async () => { for (let i = 0; i < 8; i++) await new Promise(r => setTimeout(r, 2)) })
async function app() {
  const { default: App } = await import('../src/App')
  const el = document.body.appendChild(document.createElement('div'))
  root = createRoot(el); act(() => root!.render(createElement(App))); await settle()
}
async function tap(label: string) {
  const b = [...document.querySelectorAll('button')].find(x => x.textContent!.includes(label))
  if (!b) throw new Error(`no hay botón ${label}: ${text()}`)
  act(() => b.click()); await settle()
}
const type = async (pin: string) => { for (const d of pin) await tap(d) }
async function fill(...vals: string[]) {
  const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!
  const ins = [...document.querySelectorAll('input[type=password]')]
  for (const [i, v] of vals.entries()) act(() => { set.call(ins[i], v); ins[i].dispatchEvent(new Event('input', { bubbles: true })) })
}

/* ---------- reglas ---------- */
it('a profile without a PIN never opens, whatever is typed', async () => {
  expect(await s.enter('j', '')).toBe(false); expect(await s.enter('j', '1234')).toBe(false)
  expect(session()).toBe(null)
})
it('opens only with the right PIN', async () => {
  await give('s', '1357')
  expect(await s.enter('s', '1358')).toBe(false); expect(session()).toBe(null)
  expect(await s.enter('s', '1357')).toBe(true); expect(session()).toBe('s')
})
it('Maestro needs the right PIN and the admin account on the phone', async () => {
  await give('m', '2468')
  for (const acc of [null, 's', 'otra']) { g.phone = acc; expect(await s.enter('m', '2468')).toBe(false) }
  g.phone = 'j'
  expect(await s.enter('m', '1111')).toBe(false); expect(await s.enter('m', '2468')).toBe(true)
  expect(session()).toBe(null) // no queda guardado en el teléfono
})
it('Maestro cannot get a PIN without the admin account plus a Google confirmation', async () => {
  g.popup = 'j'; await s.confirmOwner('m')
  await expect(s.newPin('m', '2468')).rejects.toThrow('cuenta que administra')
  g.phone = 'j'; g.popup = 's'
  expect(await s.confirmOwner('m')).toBe(false)
  await expect(s.newPin('m', '2468')).rejects.toThrow('Confirma')
  g.popup = 'j'; expect(await s.confirmOwner('m')).toBe(true)
  await s.newPin('m', '2468'); expect(pinOf('m')).toBe(await s.hashPin('m', '2468'))
})
it('the first PIN is created by its owner, or on a phone without an account', async () => {
  g.phone = 'j'
  await expect(s.newPin('s', '1357')).rejects.toThrow('Confirma'); expect(pinOf('s')).toBeUndefined()
  await s.newPin('j', '1357'); expect(session()).toBe('j')
  g.phone = null
  await s.newPin('s', '1357'); expect(session()).toBe('s')
})
it('a forgotten PIN is replaced only after confirming with its own account, once', async () => {
  await give('s', '1357'); const old = pinOf('s')
  g.phone = 's'
  await expect(s.newPin('s', '9999')).rejects.toThrow('Confirma')
  g.popup = 'j'; expect(await s.confirmOwner('s')).toBe(false)
  await expect(s.newPin('s', '9999')).rejects.toThrow('Confirma'); expect(pinOf('s')).toBe(old)
  g.popup = 's'; expect(await s.confirmOwner('s')).toBe(true)
  await expect(s.newPin('m', '9999')).rejects.toThrow() // el permiso no sirve para otra clave
  await s.newPin('s', '9999'); expect(await s.checkPin('s', '9999')).toBe(true)
  await expect(s.newPin('s', '1111')).rejects.toThrow('Confirma') // ni se usa dos veces
})
it('a PIN can be changed knowing the current one, never removed', async () => {
  await give('j', '1357')
  expect(await s.changePin('j', '0000', '2468')).toBe(false)
  for (const bad of ['', '12', 'abcd', '1234567']) await expect(s.changePin('j', '1357', bad)).rejects.toThrow('4 a 6')
  await expect(s.newPin('j', '')).rejects.toThrow('4 a 6')
  expect(await s.checkPin('j', '1357')).toBe(true)
  expect(await s.changePin('j', '1357', '2468')).toBe(true); expect(await s.checkPin('j', '2468')).toBe(true)
})
it('the exported copy has no PIN fingerprints and keeps the rest', async () => {
  for (const w of ['j', 's', 'm'] as const) await give(w, '1357')
  const json = store.exportAll()
  expect(json).not.toContain('pinHash'); expect(json).not.toContain(pinOf('j'))
  expect(JSON.parse(json).data.profiles.s.theme).toBe('girasol'); expect(pinOf('j')).toBeTruthy()
})

/* ---------- la app ---------- */
it('app: an open session without a PIN must create one before showing anything', async () => {
  localStorage.setItem('sp:session', '"j"')
  await app()
  expect(text()).not.toContain('DENTRO'); expect(text()).toContain('Crea tu clave')
  await fill('1357', '1357'); await tap('Guardar y entrar')
  expect(text()).toContain('DENTRO-j')
})
it('app: an open session with a PIN stays open', async () => {
  localStorage.setItem('sp:session', '"j"'); await give('j', '1357')
  await app(); expect(text()).toContain('DENTRO-j')
})
it('app: wrong PIN stays out, right PIN gets in', async () => {
  await give('s', '1357'); await app()
  await tap('Girasol'); await type('999999')
  expect(text()).toContain('Clave incorrecta'); expect(text()).not.toContain('DENTRO')
  await type('1357'); expect(text()).toContain('DENTRO-s')
})
it('app: the other person\'s phone cannot create the missing PIN without their Google account', async () => {
  g.phone = 'j'; g.popup = 'j'; await app()
  await tap('Girasol'); await tap('Confirmar con Google')
  expect(text()).toContain('Esa no es la cuenta'); expect(document.querySelector('input')).toBe(null)
  g.popup = 's'; await tap('Confirmar con Google')
  await fill('1357', '1357'); await tap('Guardar y entrar'); expect(text()).toContain('DENTRO-s')
})
it('app: recovery without internet explains it and keeps the old PIN', async () => {
  await give('j', '1357'); g.phone = 'j'; g.popup = Object.assign(new Error('x'), { code: 'auth/network-request-failed' })
  await app(); await tap('Pit Wall'); await tap('Olvidé mi clave'); await tap('Confirmar con Google')
  expect(text()).toContain('Necesitas internet'); await tap('Volver'); await type('1357')
  expect(text()).toContain('DENTRO-j')
})
it('app: Maestro is closed without the admin account, even if an old session was left open', async () => {
  await give('m', '2468'); localStorage.setItem('sp:session', '"m"')
  for (const acc of [null, 's', 'otra']) {
    g.phone = acc; await app(); expect(text()).toContain('¿Quién eres?')
    await tap('Maestro'); expect(text()).toContain('solo abre con la cuenta de Google')
    expect(text()).not.toContain('Administrar'); act(() => root!.unmount()); document.body.innerHTML = ''
  }
})
it('app: Maestro opens with account and PIN, and closes when leaving the app or the account', async () => {
  await give('m', '2468'); g.phone = 'j'; await app()
  const opens = async () => { await tap('Maestro'); await type('2468'); await vi.waitFor(async () => { await settle(); expect(text()).toContain('Administrar') }) }
  await opens()
  expect(text()).not.toContain('Quitar clave')
  const vis = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden')
  act(() => { document.dispatchEvent(new Event('visibilitychange')) }); vis.mockRestore()
  expect(text()).toContain('¿Quién eres?')
  await opens()
  act(() => g.watch('s')); await settle()
  expect(text()).toContain('¿Quién eres?')
})
