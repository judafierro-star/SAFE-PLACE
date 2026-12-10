// La lógica de la app importa la capa de datos del navegador: basta con simular lo mínimo.
const mem = new Map()
globalThis.window ??= { addEventListener() {}, removeEventListener() {} }
globalThis.localStorage ??= { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)), removeItem: k => mem.delete(k), key: () => null, length: 0 }
