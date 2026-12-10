import { googleSignIn, googleSignOut, useFbUser } from '../firebase/app'
import { Section, toast } from '../ui/kit'

export function CuentaSection() {
  const u = useFbUser()
  const copy = () => { navigator.clipboard?.writeText(u!.uid); toast('UID copiado') }
  return (
    <Section title="Cuenta en la nube" footer={u ? 'Pásale este UID a Claude para cerrar las reglas de privacidad.' : 'Entra una vez con Google para sincronizar los dos teléfonos.'}>
      {u === undefined ? <div className="row"><span className="grow det">Cargando…</span></div>
      : u ? <>
          <div className="row"><span className="grow">{u.displayName ?? 'Cuenta de Google'}<span className="sub">{u.email}</span></span></div>
          <button className="row" onClick={copy}><span className="grow">UID<span className="sub" style={{ wordBreak: 'break-all' }}>{u.uid}</span></span><span className="det">Copiar</span></button>
          <button className="row" onClick={() => googleSignOut()}><span className="grow" style={{ color: 'var(--red)' }}>Cerrar sesión de Google</span></button>
        </>
      : <button className="row" onClick={() => googleSignIn().catch(e => toast('No se pudo: ' + (e.code ?? e.message)))}><span className="grow" style={{ color: 'var(--accent)' }}>Continuar con Google</span></button>}
    </Section>
  )
}
