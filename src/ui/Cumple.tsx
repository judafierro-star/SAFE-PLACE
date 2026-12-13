import type { ReactNode } from 'react'
import { PetSvg } from './alma/art'
import { IceCream, Claqueta, Nota, Tequenos } from './Legal'
import '../styles/cumple.css'

/* Mockups estáticos del "Día de cumpleaños" (31 dic). Solo presentación: sin lógica, sin montar. */

export type ChatMsg = {
  id: string
  /** Quién habla: Juanda o Sai (respuesta). */
  from: 'j' | 's'
  /** Hora a la que se desbloquea, "HH:MM". */
  at: string
  text: string
  /** Si sigue bloqueado: se muestra candado y "se abre a las ...". */
  locked?: boolean
}

const Lock = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden><rect x="4" y="10" width="16" height="11" rx="3" fill="currentColor" /><path d="M8 10V7a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg>
)

export function BirthdayChat({ title = 'Juanda', subtitle = 'Tu día, hora por hora', dayLabel = 'Jueves 31 de diciembre', messages, placeholder = 'Respóndele a Juanda…' }:
  { title?: string; subtitle?: string; dayLabel?: string; messages: ChatMsg[]; placeholder?: string }) {
  return (
    <section className="cu cu-chat" aria-label="Conversación de cumpleaños">
      <header className="cu-head">
        <span className="cu-ava" aria-hidden>J</span>
        <span className="cu-who"><b>{title}</b><small>{subtitle}</small></span>
        <span className="cu-18" aria-hidden>18</span>
      </header>
      <div className="cu-log" role="log">
        <div className="cu-day"><span>{dayLabel}</span></div>
        {messages.map(m => m.locked ? (
          <div key={m.id} className="cu-row j">
            <div className="cu-b cu-lock" aria-label={`Mensaje bloqueado, se abre a las ${m.at}`}>
              <span className="cu-ghost" aria-hidden><i /><i /><i /></span>
              <span className="cu-lk"><Lock /> se abre a las {m.at}</span>
            </div>
          </div>
        ) : (
          <div key={m.id} className={`cu-row ${m.from}`}>
            <div className="cu-b">{m.text}<time>{m.at}</time></div>
          </div>
        ))}
      </div>
      <footer className="cu-input">
        <span className="cu-field">{placeholder}</span>
        <span className="cu-send" aria-hidden><svg width="20" height="20" viewBox="0 0 24 24"><path d="M3 11L21 3L14 21L11 13Z" fill="currentColor" /></svg></span>
      </footer>
    </section>
  )
}

/* ---------- Sorpresas: sobres / cajas moradas con moño ---------- */
export type SurpriseKind = 'carta' | 'playlist' | 'helado' | 'peli' | 'tesoro' | 'plan'
export type Surprise = { id: string; kind: SurpriseKind; title: string; text: string; opens: string; locked?: boolean }

const Bow = () => (
  <svg className="cu-bow" width="46" height="30" viewBox="0 0 46 30" aria-hidden>
    <path d="M23 20Q6 26 3 12Q4 2 15 5Q22 8 23 20Z M23 20Q40 26 43 12Q42 2 31 5Q24 8 23 20Z" fill="#E8384F" stroke="#2A1763" strokeWidth="1.8" strokeLinejoin="round" />
    <circle cx="23" cy="17" r="5" fill="#FF6B7E" stroke="#2A1763" strokeWidth="1.8" />
  </svg>
)
const Icon = ({ kind }: { kind: SurpriseKind }): ReactNode => {
  switch (kind) {
    case 'carta': return <span className="cu-em">💌</span>
    case 'playlist': return <Nota size={34} color="#6B46C9" />
    case 'helado': return <IceCream size={38} />
    case 'peli': return <Claqueta size={38} />
    case 'tesoro': return <Tequenos size={38} />
    case 'plan': return <PetSvg kind="dogCurly" size={38} />
  }
}

export function SurpriseBoard({ title = 'Sorpresas del día', subtitle = 'Se abren por hora o al completar algo', items }: { title?: string; subtitle?: string; items: Surprise[] }) {
  return (
    <section className="cu cu-board" aria-label="Sorpresas del día">
      <header className="cu-bh"><h2>{title}</h2><p>{subtitle}</p></header>
      <ul className="cu-grid">
        {items.map(s => (
          <li key={s.id} className={`cu-gift${s.locked ? ' locked' : ' open'}`}>
            <div className="cu-box" aria-hidden>
              <Bow />
              <span className="cu-ico">{s.locked ? <Lock /> : <Icon kind={s.kind} />}</span>
            </div>
            <b className="cu-gt">{s.title}</b>
            <p className="cu-gx">{s.locked ? 'Sorpresa guardada…' : s.text}</p>
            <span className="cu-go">{s.locked ? `se abre ${s.opens}` : '¡Abierta! Tócala'}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}

/* ---------- Textos del mockup ---------- */
export const CHAT_DEMO: ChatMsg[] = [
  { id: 'm0', from: 'j', at: '00:00', text: '¡FELIZ CUMPLEAÑOS, SAI! 🎉 Primera persona en felicitarte, ya me ganó el reloj. Dieciocho, legal y con todo. Empezó tu día y yo ya estoy sonriendo como bobo 💜' },
  { id: 'r0', from: 's', at: '00:02', text: 'JUANDAAA 🥺 ¿sigues despierto? gracias, de verdad, está bien bonito' },
  { id: 'm1', from: 'j', at: '09:30', text: 'Buenos días, cumpleañera 🌻 Es tu hora de despertar, así que: desayuno de reina. Pide lo que se te antoje, hoy no hay reglas. Y mientras tanto, ponte “Primeras veces” 🎶' },
  { id: 'r1', from: 's', at: '09:41', text: 'Good, voy a desayunar enorme jaja' },
  { id: 'm2', from: 'j', at: '12:30', text: 'Hora de almuerzo 🍝 Hoy toca pasticho, tu favorito. Con todo: carne, queso y cero dieta. Si no hay pasticho, pasta con carne y listo, pero con ganas.' },
  { id: 'm3', from: 'j', at: '16:00', text: 'Merienda 🍦 Helado de vainilla, el tuyo de siempre. Uno, dos, los que quieras: hoy es ilimitado.', locked: true },
  { id: 'm4', from: 'j', at: '19:00', text: 'Ya llegó el plan especial ✨ Arréglate cómoda y deja el celular cargado, que algo bonito pasa entre los dos.', locked: true },
  { id: 'm5', from: 'j', at: '23:00', text: 'Se acaba tu día, pero no lo nuestro. “Yo estoy contigo. Te protegeré por dondequiera que vayas.” Génesis 28:15 🙏 Gracias por existir, Sai, y por estar. Feliz cumpleaños otra vez 💜', locked: true },
]

export const SURPRISES_DEMO: Surprise[] = [
  { id: 'g1', kind: 'carta', title: 'Carta de Juanda', text: 'Algo que escribí para ti, con calma y sin filtro.', opens: 'a las 00:00' },
  { id: 'g2', kind: 'playlist', title: 'Tu playlist', text: 'Primeras veces · Lugar seguro · Canela. Dale play.', opens: 'a las 09:30' },
  { id: 'g3', kind: 'helado', title: 'Helado de vainilla ilimitado', text: 'Cupón válido hoy. Sin límite de bolas. Cobro: una sonrisa.', opens: 'a las 16:00', locked: true },
  { id: 'g4', kind: 'peli', title: 'Maratón: A todos los chicos…', text: 'Las 3 pelis, manta y cero interrupciones.', opens: 'al abrir la playlist', locked: true },
  { id: 'g5', kind: 'tesoro', title: 'Búsqueda de tequeños', text: 'Pistas hasta llegar a los tequeños. Ya sé que yo sé buscarlos 😏', opens: 'a las 14:00' },
  { id: 'g6', kind: 'plan', title: 'Something especial, los dos', text: 'Plan sorpresa para cerrar el año juntos.', opens: 'a las 19:00', locked: true },
]
