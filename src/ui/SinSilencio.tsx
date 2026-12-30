import { useEffect } from 'react'
import { update, useList } from '../data/store'
import type { Base, Person } from '../data/types'
import { DEFAULT_PREFS, type Prefs } from '../logic/notify'

type Device = Base & { prefs?: Prefs }
/** Las horas de silencio ya no existen: limpia las que quedaron guardadas en los dispositivos propios. */
export function SinSilencio({ who }: { who: Person }) {
  const con = useList<Device>('devices').filter(d => d.by === who && (!d.prefs?.quietFrom || d.prefs.quietFrom !== d.prefs.quietTo))
  const ids = con.map(d => d.id).join()
  useEffect(() => { for (const d of con) update<Device>('devices', d.id, { prefs: { ...DEFAULT_PREFS, ...d.prefs, quietFrom: '00:00', quietTo: '00:00' } }) }, [ids]) // eslint-disable-line react-hooks/exhaustive-deps
  return null
}
