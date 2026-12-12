import { useState } from 'react'
import type { Person } from '../../data/types'
import { Composer } from '../../screens/nosotros/Composer'
import { doy } from '../../logic/posts'

/** Doce preguntas que rotan por día del año. */
export const PREGS = [
  '¿Cuál fue lo mejor de tu día?', '¿Por qué cosa pequeña estás agradecido/a hoy?', '¿Qué recuerdo nuestro te hace sonreír últimamente?',
  '¿Qué plan te gustaría para este fin de semana?', '¿Cómo puedo orar por ti hoy?', '¿Qué canción te recuerda a nosotros?',
  '¿Qué aprendiste hoy?', '¿Qué sueño te gustaría que cumpliéramos juntos?', '¿Qué fue lo que más te hizo reír esta semana?',
  '¿Qué detalle mío te gusta más y casi nunca te digo?', '¿Qué versículo te está acompañando estos días?', '¿Qué película o serie deberíamos ver juntos?',
]
export const pregHoy = () => PREGS[doy() % PREGS.length]

export function Pregunta({ who }: { who: Person }) {
  const [open, setOpen] = useState(false)
  const q = pregHoy(), other = who === 'j' ? 'Saimar' : 'Juanda'
  return (
    <div className="card al-q">
      <span className="kpi-l">Pregunta del día · para los dos</span>
      <p className="al-q-t">{q}</p>
      <button className="btn filled" onClick={() => setOpen(true)} aria-label={`Responder en el muro: ${q}`}>Responder en el muro</button>
      {open && <Composer who={who} other={other} initial={{ kind: 'mensaje', text: `❓ ${q}\n\n` }} onClose={() => setOpen(false)} />}
    </div>
  )
}
