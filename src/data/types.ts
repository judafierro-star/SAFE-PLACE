export type Who = 'j' | 's' | 'm'
export type Person = 'j' | 's'
/** privado: solo el autor · compartido: el otro lo ve · juntos: los dos editan */
export type Visibility = 'privado' | 'compartido' | 'juntos'

export interface Base {
  id: string
  by: Person
  vis: Visibility
  ts: number
  updated: number
}

export interface Profile {
  who: Who
  name: string
  short: string
  theme: 'pitwall' | 'girasol' | 'maestro'
  pinHash?: string
  avatar?: string
  about?: string
}

export interface Settings {
  appTitle: string
  since: string
  appearance: Record<Person, 'auto' | 'claro' | 'oscuro'>
  hide: Record<Person, string[]>
}
