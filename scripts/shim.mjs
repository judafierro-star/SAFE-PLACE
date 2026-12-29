// La lógica de la app importa la capa de datos del navegador: basta con simular lo mínimo.
const mem = new Map()
// `fetch` hace falta: si existe `window`, las librerías de Google (gaxios) usan window.fetch para pedir el token.
globalThis.window ??= { addEventListener() {}, removeEventListener() {}, fetch: (...a) => globalThis.fetch(...a) }
globalThis.localStorage ??= { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)), removeItem: k => mem.delete(k), key: () => null, length: 0 }
