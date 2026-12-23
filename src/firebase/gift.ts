/** Casillas selladas: las reglas de Firestore no dejan leerlas a quien las recibe antes de `openAt` (hora del servidor). */
import { collection, deleteDoc, doc, getDoc, onSnapshot, setDoc, Timestamp, writeBatch } from 'firebase/firestore'
import { metaOf, atOf, type Card, type Meta } from '../logic/regalo'
import { auth } from './app'
import { cloudDb, UIDS } from './sync'

const need = () => { const d = cloudDb(); if (!d) throw new Error('Sin conexión a la nube'); return d }
export const cloudWho = () => (cloudDb() && auth.currentUser ? UIDS[auth.currentUser.uid] : undefined)

/* ---------- quien recibe ---------- */
export async function readMeta(): Promise<Meta> {
  const s = await getDoc(doc(need(), 'gift', '_meta'))
  if (!s.exists()) throw new Error('vacío')
  return s.data().data as Meta
}
export async function readCard(id: string): Promise<Card> {
  const s = await getDoc(doc(need(), 'gift', id))
  if (!s.exists()) throw new Error('vacío')
  return s.data().data as Card
}
export async function readPic(id: string): Promise<string> {
  return (await getDoc(doc(need(), 'giftpics', id))).data()?.img ?? ''
}

/* ---------- quien prepara ---------- */
export function watchCards(cb: (cards: Card[], off: number) => void, fail: (e: Error) => void) {
  return onSnapshot(collection(need(), 'gift'), s => {
    let off = -5
    const cards: Card[] = []
    s.forEach(d => { if (d.id === '_meta') off = (d.data().data as Meta).off; else cards.push(d.data().data as Card) })
    cb(cards, off)
  }, fail)
}
/** Guarda casillas y rehace el índice en una sola operación. `all` es el estado final completo. */
export async function saveCards(all: Card[], changed: Card[], off: number, removed: Card[] = []) {
  const d = need(), b = writeBatch(d)
  for (const c of changed) {
    b.set(doc(d, 'gift', c.id), { openAt: Timestamp.fromMillis(c.at), data: c })
    for (const p of c.pics) b.update(doc(d, 'giftpics', p.id), { openAt: Timestamp.fromMillis(c.at) })
  }
  for (const c of removed) { b.delete(doc(d, 'gift', c.id)); for (const p of c.pics) b.delete(doc(d, 'giftpics', p.id)) }
  const meta = metaOf(all, off), first = meta.cards[0]?.at ?? atOf('2026-12-31', '00:01', off)
  b.set(doc(d, 'gift', '_meta'), { openAt: Timestamp.fromMillis(first), data: meta })
  await b.commit()
}
export const savePic = (id: string, img: string, at: number) => setDoc(doc(need(), 'giftpics', id), { openAt: Timestamp.fromMillis(at), img })
export const dropPic = (id: string) => deleteDoc(doc(need(), 'giftpics', id))
