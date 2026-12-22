import type { Base, Person } from '../data/types'

/** Versículos (Reina-Valera 1960). Rotan por día del año. */
export const VERSES: { ref: string; text: string }[] = [
  { ref: 'Génesis 28:15', text: 'Yo estoy contigo, y te guardaré por dondequiera que fueres.' },
  { ref: 'Josué 1:9', text: 'Mira que te mando que te esfuerces y seas valiente; no temas ni desmayes, porque Jehová tu Dios estará contigo en dondequiera que vayas.' },
  { ref: 'Salmo 23:1', text: 'Jehová es mi pastor; nada me faltará.' },
  { ref: 'Salmo 46:1', text: 'Dios es nuestro amparo y fortaleza, nuestro pronto auxilio en las tribulaciones.' },
  { ref: 'Salmo 121:1-2', text: 'Alzaré mis ojos a los montes; ¿de dónde vendrá mi socorro? Mi socorro viene de Jehová, que hizo los cielos y la tierra.' },
  { ref: 'Salmo 37:4', text: 'Deléitate asimismo en Jehová, y él te concederá las peticiones de tu corazón.' },
  { ref: 'Salmo 37:5', text: 'Encomienda a Jehová tu camino, y confía en él; y él hará.' },
  { ref: 'Salmo 34:8', text: 'Gustad, y ved que es bueno Jehová; dichoso el hombre que confía en él.' },
  { ref: 'Salmo 55:22', text: 'Echa sobre Jehová tu carga, y él te sustentará; no dejará para siempre caído al justo.' },
  { ref: 'Salmo 91:11', text: 'Pues a sus ángeles mandará acerca de ti, que te guarden en todos tus caminos.' },
  { ref: 'Salmo 118:24', text: 'Este es el día que hizo Jehová; nos gozaremos y alegraremos en él.' },
  { ref: 'Salmo 119:105', text: 'Lámpara es a mis pies tu palabra, y lumbrera a mi camino.' },
  { ref: 'Salmo 139:14', text: 'Te alabaré; porque formidables, maravillosas son tus obras; estoy maravillado, y mi alma lo sabe muy bien.' },
  { ref: 'Salmo 27:1', text: 'Jehová es mi luz y mi salvación; ¿de quién temeré? Jehová es la fortaleza de mi vida; ¿de quién he de atemorizarme?' },
  { ref: 'Salmo 30:5', text: 'Por la noche durará el lloro, y a la mañana vendrá la alegría.' },
  { ref: 'Salmo 90:12', text: 'Enséñanos de tal modo a contar nuestros días, que traigamos al corazón sabiduría.' },
  { ref: 'Salmo 126:5', text: 'Los que sembraron con lágrimas, con regocijo segarán.' },
  { ref: 'Salmo 16:11', text: 'Me mostrarás la senda de la vida; en tu presencia hay plenitud de gozo; delicias a tu diestra para siempre.' },
  { ref: 'Proverbios 3:5-6', text: 'Fíate de Jehová de todo tu corazón, y no te apoyes en tu propia prudencia. Reconócelo en todos tus caminos, y él enderezará tus veredas.' },
  { ref: 'Proverbios 16:3', text: 'Encomienda a Jehová tus obras, y tus pensamientos serán afirmados.' },
  { ref: 'Proverbios 16:9', text: 'El corazón del hombre piensa su camino; mas Jehová endereza sus pasos.' },
  { ref: 'Proverbios 18:10', text: 'Torre fuerte es el nombre de Jehová; a él correrá el justo, y será levantado.' },
  { ref: 'Proverbios 22:6', text: 'Instruye al niño en su camino, y aun cuando fuere viejo no se apartará de él.' },
  { ref: 'Proverbios 17:17', text: 'En todo tiempo ama el amigo, y es como un hermano en tiempo de angustia.' },
  { ref: 'Eclesiastés 3:1', text: 'Todo tiene su tiempo, y todo lo que se quiere debajo del cielo tiene su hora.' },
  { ref: 'Isaías 40:31', text: 'Los que esperan a Jehová tendrán nuevas fuerzas; levantarán alas como las águilas; correrán, y no se cansarán; caminarán, y no se fatigarán.' },
  { ref: 'Isaías 41:10', text: 'No temas, porque yo estoy contigo; no desmayes, porque yo soy tu Dios que te esfuerzo; siempre te ayudaré, siempre te sustentaré con la diestra de mi justicia.' },
  { ref: 'Isaías 43:2', text: 'Cuando pases por las aguas, yo estaré contigo; y si por los ríos, no te anegarán.' },
  { ref: 'Isaías 26:3', text: 'Tú guardarás en completa paz a aquel cuyo pensamiento en ti persevera; porque en ti ha confiado.' },
  { ref: 'Jeremías 29:11', text: 'Porque yo sé los pensamientos que tengo acerca de vosotros, dice Jehová, pensamientos de paz, y no de mal, para daros el fin que esperáis.' },
  { ref: 'Jeremías 33:3', text: 'Clama a mí, y yo te responderé, y te enseñaré cosas grandes y ocultas que tú no conoces.' },
  { ref: 'Lamentaciones 3:22-23', text: 'Por la misericordia de Jehová no hemos sido consumidos, porque nunca decayeron sus misericordias. Nuevas son cada mañana; grande es tu fidelidad.' },
  { ref: 'Sofonías 3:17', text: 'Jehová está en medio de ti, poderoso; él salvará; se gozará sobre ti con alegría, callará de amor, se regocijará sobre ti con cánticos.' },
  { ref: 'Mateo 6:33', text: 'Mas buscad primeramente el reino de Dios y su justicia, y todas estas cosas os serán añadidas.' },
  { ref: 'Mateo 6:34', text: 'Así que, no os afanéis por el día de mañana, porque el día de mañana traerá su afán. Basta a cada día su propio mal.' },
  { ref: 'Mateo 11:28', text: 'Venid a mí todos los que estáis trabajados y cargados, y yo os haré descansar.' },
  { ref: 'Mateo 7:7', text: 'Pedid, y se os dará; buscad, y hallaréis; llamad, y se os abrirá.' },
  { ref: 'Mateo 28:20', text: 'Y he aquí yo estoy con vosotros todos los días, hasta el fin del mundo.' },
  { ref: 'Marcos 11:24', text: 'Por tanto, os digo que todo lo que pidiereis orando, creed que lo recibiréis, y os vendrá.' },
  { ref: 'Lucas 1:37', text: 'Porque nada hay imposible para Dios.' },
  { ref: 'Juan 3:16', text: 'Porque de tal manera amó Dios al mundo, que ha dado a su Hijo unigénito, para que todo aquel que en él cree, no se pierda, mas tenga vida eterna.' },
  { ref: 'Juan 14:27', text: 'La paz os dejo, mi paz os doy; yo no os la doy como el mundo la da. No se turbe vuestro corazón, ni tenga miedo.' },
  { ref: 'Juan 15:5', text: 'Yo soy la vid, vosotros los pámpanos; el que permanece en mí, y yo en él, éste lleva mucho fruto.' },
  { ref: 'Juan 16:33', text: 'En el mundo tendréis aflicción; pero confiad, yo he vencido al mundo.' },
  { ref: 'Romanos 8:28', text: 'Y sabemos que a los que aman a Dios, todas las cosas les ayudan a bien, esto es, a los que conforme a su propósito son llamados.' },
  { ref: 'Romanos 8:38-39', text: 'Ni la muerte, ni la vida, ni lo presente, ni lo por venir, ni ninguna otra cosa creada nos podrá separar del amor de Dios, que es en Cristo Jesús Señor nuestro.' },
  { ref: 'Romanos 12:12', text: 'Gozosos en la esperanza; sufridos en la tribulación; constantes en la oración.' },
  { ref: 'Romanos 15:13', text: 'Y el Dios de esperanza os llene de todo gozo y paz en el creer, para que abundéis en esperanza por el poder del Espíritu Santo.' },
  { ref: '1 Corintios 13:4', text: 'El amor es sufrido, es benigno; el amor no tiene envidia, el amor no es jactancioso, no se envanece.' },
  { ref: '1 Corintios 13:13', text: 'Y ahora permanecen la fe, la esperanza y el amor, estos tres; pero el mayor de ellos es el amor.' },
  { ref: '1 Corintios 16:14', text: 'Todas vuestras cosas sean hechas con amor.' },
  { ref: '2 Corintios 5:7', text: 'Porque por fe andamos, no por vista.' },
  { ref: '2 Corintios 12:9', text: 'Bástate mi gracia; porque mi poder se perfecciona en la debilidad.' },
  { ref: 'Gálatas 6:9', text: 'No nos cansemos, pues, de hacer bien; porque a su tiempo segaremos, si no desmayamos.' },
  { ref: 'Efesios 2:8', text: 'Porque por gracia sois salvos por medio de la fe; y esto no de vosotros, pues es don de Dios.' },
  { ref: 'Filipenses 4:6-7', text: 'Por nada estéis afanosos, sino sean conocidas vuestras peticiones delante de Dios en toda oración y ruego, con acción de gracias. Y la paz de Dios, que sobrepasa todo entendimiento, guardará vuestros corazones y vuestros pensamientos en Cristo Jesús.' },
  { ref: 'Filipenses 4:13', text: 'Todo lo puedo en Cristo que me fortalece.' },
  { ref: 'Filipenses 1:6', text: 'Estando persuadido de esto, que el que comenzó en vosotros la buena obra, la perfeccionará hasta el día de Jesucristo.' },
  { ref: 'Colosenses 3:23', text: 'Y todo lo que hagáis, hacedlo de corazón, como para el Señor y no para los hombres.' },
  { ref: '1 Tesalonicenses 5:16-18', text: 'Estad siempre gozosos. Orad sin cesar. Dad gracias en todo, porque esta es la voluntad de Dios para con vosotros en Cristo Jesús.' },
  { ref: '2 Timoteo 1:7', text: 'Porque no nos ha dado Dios espíritu de cobardía, sino de poder, de amor y de dominio propio.' },
  { ref: 'Hebreos 11:1', text: 'Es, pues, la fe la certeza de lo que se espera, la convicción de lo que no se ve.' },
  { ref: 'Hebreos 13:5', text: 'No te desampararé, ni te dejaré.' },
  { ref: 'Santiago 1:5', text: 'Y si alguno de vosotros tiene falta de sabiduría, pídala a Dios, el cual da a todos abundantemente y sin reproche, y le será dada.' },
  { ref: '1 Pedro 5:7', text: 'Echando toda vuestra ansiedad sobre él, porque él tiene cuidado de vosotros.' },
  { ref: '1 Juan 4:18', text: 'En el amor no hay temor, sino que el perfecto amor echa fuera el temor.' },
  { ref: 'Deuteronomio 31:6', text: 'Esforzaos y cobrad ánimo; no temáis, ni tengáis miedo de ellos, porque Jehová tu Dios es el que va contigo; no te dejará, ni te desamparará.' },
]

/** Frases tiernas para Saimar. */
export const PHRASES: string[] = [
  'Hoy también eres suficiente, tal cual eres.',
  'Vas más lejos de lo que crees.',
  'Respira. Un paso a la vez es un paso.',
  'Tu ternura es una fuerza enorme.',
  'Eres la razón de muchas sonrisas.',
  'Lo estás haciendo mejor de lo que piensas.',
  'Mereces descansar sin culpa.',
  'Qué bueno que existes.',
  'Un día difícil no borra todo lo que has logrado.',
  'Tu luz se nota, incluso cuando no la ves.',
  'Cree en ti como yo creo en ti.',
  'Hoy te toca ser amable contigo misma.',
  'Lo bueno viene, y viene contigo.',
  'Eres valiente, aunque tiemble el corazón.',
  'No tienes que poder con todo hoy.',
  'Tu sonrisa le cambia el día a cualquiera.',
  'Cada pequeño avance cuenta.',
  'Eres un girasol: sigue buscando la luz.',
  'Te cuidas, te quieres, te mereces.',
  'Todo lo que sueñas tiene espacio para florecer.',
  'Hoy es un buen día para empezar de nuevo.',
  'Estoy orgulloso de ti, siempre.',
  'No estás sola; aquí hay alguien que te quiere.',
  'Tu esfuerzo no pasa desapercibido.',
  'Eres hogar para quienes te quieren.',
  'Está bien ir despacio, lo importante es seguir.',
  'Brillas más de lo que imaginas.',
  'Hoy mereces algo bonito.',
  'Tus sueños son importantes. Cuídalos.',
  'Eres capaz de cosas hermosas.',
  'Que hoy te encuentre la paz.',
  'Gracias por ser tú.',
  'Tu corazón bonito vale oro.',
  'Lo que ayer pesaba, hoy pesa menos.',
  'Eres amada, hoy y siempre.',
  'Cada día contigo es un regalo.',
  'Confía: lo mejor aún está por llegar.',
  'Eres fuerte y suave a la vez.',
  'Hazte un tiempito para lo que te hace feliz.',
  'Te pienso, te cuido, te celebro.',
]

export function dayOfYear(date: string): number {
  const [y, m, d] = date.split('-').map(Number)
  return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 0)) / 864e5)
}
const pick = <T,>(list: T[], date: string) => list[(dayOfYear(date) - 1 + list.length * 400) % list.length]
export const verseOfDay = (date: string) => pick(VERSES, date)
export const phraseOfDay = (date: string) => pick(PHRASES, date)

/* ---------- "Oré por ti" ---------- */
export interface Prayed extends Base { date: string; to: Person }
export const other = (p: Person): Person => (p === 'j' ? 's' : 'j')
/** ¿`by` ya oró hoy por `to`? Solo se permite uno por día por persona. */
export const hasPrayed = (items: Prayed[], by: Person, to: Person, date: string) => items.some(i => i.by === by && i.to === to && i.date === date)
/** ¿Oró alguien por `me` en `date`? Devuelve quién (el otro). */
export const prayedForMe = (items: Prayed[], me: Person, date: string): Person | null => items.find(i => i.to === me && i.by !== me && i.date === date)?.by ?? null

/* ---------- Mensajitos ---------- */
export interface LoveNote extends Base { text: string; showOn?: string }
/** Notas disponibles hoy (sin fecha, o con fecha ya llegada). */
export const availableNotes = (notes: LoveNote[], date: string) => notes.filter(n => !n.showOn || n.showOn <= date)
/**
 * Nota a mostrar: la de showOn == hoy; si no, la más reciente no leída.
 * Si todas están leídas, null.
 */
export function pickNote(notes: LoveNote[], date: string, read: string[]): LoveNote | null {
  const av = availableNotes(notes, date)
  const todays = av.filter(n => n.showOn === date).sort((a, b) => b.ts - a.ts)
  if (todays.length) return todays[0]
  const key = (n: LoveNote) => n.showOn ?? ''
  return av.filter(n => !read.includes(n.id)).sort((a, b) => key(b).localeCompare(key(a)) || b.ts - a.ts)[0] ?? null
}
