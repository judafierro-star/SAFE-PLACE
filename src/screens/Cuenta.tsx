import { googleSignIn, googleSignOut, useFbUser } from '../firebase/app'
import { useSyncExternalStore } from 'react'
import { onSyncStatus, restartSync, syncError, syncStatus, UIDS } from '../firebase/sync'
import { Section, toast } from '../ui/kit'

const LABEL = { on: 'Sincronizado ✓', off: 'Sin conexión a la nube', error: 'Error al sincronizar' }

export function CuentaSection() {
  const u = useFbUser()
  const st = useSyncExternalStore(onSyncStatus, syncStatus)
  const copy = () => { navigator.clipboard?.writeText(u!.uid); toast('UID copiado') }
  return (
    <Section title="Cuenta en la nube" footer={u ? 'Tus datos se sincronizan con el otro teléfono. Lo privado solo lo ves tú.' : 'Entra una vez con Google para sincronizar los dos teléfonos.'}>
      <div className="group">
      {u === undefined ? <div className="row"><span className="grow det">Cargando…</span></div>
      : u ? <>
          <div className="row"><span className="grow">{u.displayName ?? 'Cuenta de Google'}<span className="sub">{u.email}</span></span></div>
          <div className="row"><span className="grow">Estado</span><span className="det">{UIDS[u.uid] ? LABEL[st] : 'Esta cuenta no tiene acceso'}</span></div>
          {UIDS[u.uid] && st !== 'on' && <button className="row" onClick={() => { restartSync(); toast('Reconectando…') }}>
            <span className="grow" style={{ color: 'var(--accent)' }}>Reintentar{syncError() && <span className="sub" style={{ wordBreak: 'break-all' }}>{syncError()}</span>}</span></button>}
          <button className="row" onClick={copy}><span className="grow">UID<span className="sub" style={{ wordBreak: 'break-all' }}>{u.uid}</span></span><span className="det">Copiar</span></button>
          <button className="row" onClick={() => googleSignOut()}><span className="grow" style={{ color: 'var(--red)' }}>Cerrar sesión de Google</span></button>
        </>
      : <button className="row" onClick={() => googleSignIn().catch(e => toast('No se pudo: ' + (e.code ?? e.message)))}><span className="grow" style={{ color: 'var(--accent)' }}>Continuar con Google</span></button>}
      </div>
    </Section>
  )
}
