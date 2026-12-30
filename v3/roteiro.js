// Montagem do filme: junta os atos, tira as durações das falas e organiza a lista de legendas.
import { ATO1 } from './ato1.js'; import { ATO2 } from './ato2.js'; import { ATO3 } from './ato3.js'; import { PLANOS as TESTE, FALAS as FT } from './cenas.js';
const meio = []; for (const p of TESTE) { meio.push(p); for (const q of ATO2.entre?.[p.id] || []) meio.push(q); }
export const PLANOS = [...ATO1, ...ATO2, ...meio, ...ATO3], FALAS = [...FT]; for (const p of PLANOS) for (const [id, quem, em, f] of p.diz || []) FALAS.push({ id, quem, em: [p.id, em], f });
