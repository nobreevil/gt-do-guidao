// Plano de postagem: o filme completo sai no primeiro dia, uma hora antes da parte 1; depois, uma parte por dia. Datas e horas são as do iPhone.
// Filme novo = uma linha em PLANOS, com o id do filme em videos.js. O dono muda o dia e a hora no app, e a mudança fica guardada no iPhone.
import { VIDEOS } from './videos.js';
export const PLANOS = [{ id: 'carona', inicio: '2027-01-04', hora: '19:00' }, { id: 'bem', inicio: '2027-01-12', hora: '19:00' }];
const TODAS = ['youtube', 'tiktok', 'instagram'];
export function plano(id, meu = {}) { const p = PLANOS.find(p => p.id === id); if (!p) return null; const inicio = meu.inicio || p.inicio, hora = meu.hora || p.hora, [a, m, d] = inicio.split('-').map(Number), [h, n] = hora.split(':').map(Number), V = VIDEOS.filter(v => v.id.replace(/-\d+$/, '') === id); if (!V.length) return null;
  return { id, filme: V[0].filme, inicio, hora, itens: V.map(v => v.tipo === 'completo' ? { v, quando: new Date(a, m - 1, d, h - 1, n), redes: ['youtube'] } : { v, quando: new Date(a, m - 1, d + v.parte - 1, h, n), redes: TODAS }) }; }
