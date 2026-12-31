// Ordem do filme e tempos. O plano dura até a fala acabar, até uma palavra (ate) ou o tempo dado em d. Falas em sequência: diz: ['b02'] começa quando a anterior acaba; [id, t] começa em t.
import ATU from './atuacao.json'; import CTX from './voz/contexto.json'; import { VOZ, voz, instante } from './base.js'; import * as N1 from './ato1.js'; import * as N2 from './ato2.js'; import * as N3 from './ato3.js';
const T = [N1.P1, N1.P2, N1.P3, N2.P4, N2.P5, N2.P6, N3.P7, N3.P8, N3.P9, N3.P10];
// Contexto (dx, x): contexto.py. Shorts: [primeiro plano, frase do gancho, frase do final, lances do gancho [plano, instante]]. Cada parte vai até a seguinte
const SERIE = [
  ['p_marcha', 'Ele prometeu pra mãe que *tudo ia ficar bem*', 'Ele só tinha *um ano* pra salvar ela', [['p_naoficou', 1], ['p_abraco', 1], ['p_baque', .2], ['b_hcpm', 2]]],
  ['p_blitz', 'Quanto custa um PM *honesto?*', 'Foi aí que ele *se corrompeu*', [['p_pega', .6], ['b_fantasia', 1.2], ['b_coroa', 1], ['b_sorrisinho', 1]]],
  ['v_berro', 'Um cara armado com uma *PEDRA*', 'Aí ela fez um *pedido estranho*', [['v_pedra', .5], ['v_porrada', .5], ['v_assalto', .5], ['v_foge', 1]]],
  ['v_pesq', 'Ela pediu o *número do PM*', 'Será que ela *ia ligar?*', [['v_numero', 1], ['v_bronca', 2], ['c_meigo', 1], ['d_zapzap', .5]]],
  ['l_espera', 'Uma semana esperando *uma mensagem*', 'Ele foi. E ela *já tava lá*', [['l_zap', 1], ['l_pula', .8], ['d_salgado', .6], ['d_ryco', 1]]],
  ['l_chega', 'O PM e a *patricinha da PUC*', 'Era bom demais *pra ser verdade*', [['l_toda', 3], ['d_escola', 2], ['d_violencia', 2], ['l_sorri', .3]]],
  ['s_conta', 'Ele tirou do *remédio da mãe* pra comprar isso', 'Hoje ele ia *fazer o pedido*', [['s_alianca', 1], ['s_remedio', 2], ['s_ri', 4.2], ['e_metendo', .8]]],
  ['e_espelho', 'Seis meses. Uma aliança. *Uma resposta*', '*NAMORADO?!*', [['s_pedido', 1.2], ['e_cobriu', 3], ['e_renan', .7], ['s_cai', 1.5]]],
  ['f_bruxelas', 'A *pior* reação que ele podia ter', 'Dali em diante foi *ladeira abaixo*', [['f_grita', 1], ['f_braco', .9], ['f_embora', 4.5], ['f_marca', 1]]],
  ['f_escritorio', 'Ele torrou o dinheiro *da cirurgia*', 'O telefone tocou. *Era a mãe dele*', [['f_bebe', 1.2], ['f_termas', 2], ['f_vazio', 2], ['f_toca', 4.6]]],
  ['f_viva', 'Pra salvar a mãe, ele foi pro *pior batalhão do Rio*', 'Quinta de noite ele ia *descobrir*', [['f_viva', 6], ['g_fal', 1], ['y_chega', .6], ['f_quarentaeum', 1]]],
  ['g_veste', 'A primeira noite no *41*', 'O parceiro pegou ele *roubando*', [['g_barricada', 1.4], ['y_trava', .8], ['g_sacola', 1], ['y_cade', .5]]],
  ['y_conta', 'Policial ou *bandido?*', 'Trinta mil guardados. *Sete mortos*', [['y_trato', 5], ['y_fechado', .5], ['y_conta', 2.5], ['m_caixa', .6]]],
  ['m_filme', 'O coronel entrou na *pior hora possível*', 'A maior operação *da vida deles*', [['m_mural', 2], ['m_desliga', 1.5], ['m_lava', 5], ['m_ferrugem', 2]]],
  ['m_caveirao', 'O BOPE *chegou*', 'Agora é *subir o morro*', [['m_elite', 1.5], ['m_sombra', 2], ['m_caveirao', 2], ['m_guerra', 3]]],
  ['m_sobe', 'O que tem atrás da *porta trancada?*', 'Ele se rendeu. Mas *o BOPE tá chegando*', [['m_porta', .75], ['m_capeta', .8], ['m_tiroteio', .3], ['m_rende', 1]]],
  ['i_zunido', '*Cem mil* pra ficar calado', 'Heróis no jornal. *Mas a que custo?*', [['i_grito', .6], ['i_parede', 1.5], ['i_sacola', 1.0], ['i_chora', 2]]],
  ['i_operou', 'A mãe *se salvou*. E ele?', 'O telefone tocou. *Número oculto*', [['i_lama', 1.4], ['w_farda', 1.2], ['i_operou', 2], ['w_sombra', 1.4]]],
  ['w_liga', 'Ela voltou. E trouxe uma *notícia*', 'Ele *virou as costas* pra ela', [['j_explode', 1.0], ['w_gravida', 1.4], ['j_desculpa', 3], ['w_senta', 1]]],
  ['w_super', 'Chamavam ele de *Super-Homem*', 'Faltava só *uma última operação*', [['w_super', 1.0], ['w_morreu', 4], ['z_porque', 1.6], ['k_chorei', 3]]],
  ['z_dinheiro', 'A última *subida*', 'E você, teria *aceitado o dinheiro?*', [['k_subi', 1.0], ['z_procura', 1.2], ['z_moleque', .8], ['k_correm', 1]]] ];
export const PLANOS = [], FALAS = [], PARTES = [], SEM = []; let t = 0, pend = 0; const ids = new Set();
for (const L of T) { for (const p of L) { if (ids.has(p.id)) throw Error('id repetido ' + p.id); ids.add(p.id); p.t0 = t; for (const z of p.diz) { const [id, em, o] = Array.isArray(z) ? z : [z, 0]; if (!VOZ[id]) throw Error(p.id + ' sem voz ' + id); const f = { id, quem: VOZ[id].q[0], t: Math.max(t + (em || .15), pend + (em ? 0 : .22)), ...o }; f.em = [p.id, f.t - t]; FALAS.push(f); pend = f.t + VOZ[id].d; }
    const acha = w => { for (const f of FALAS.filter(f => f.t + VOZ[f.id].d > t - .01).concat(FALAS.slice(-1))) { const k = instante(VOZ[f.id], w); if (k !== null) return f.t + k - t; } throw Error(p.id + ' sem a palavra ' + w); };
    if (p.ate) p.d = Math.max(.7, acha(p.ate) - .06); p.d ??= +(pend - t + (p.sobra ?? .25)).toFixed(3); p.d = Math.round(p.d * 24) / 24; if (!(p.d > .3)) throw Error(p.id + ' curto ' + p.d);
    const q = w => typeof w === 'string' ? Math.max(0, acha(w)) : w; for (const k of ['est', 'din', 'vida']) p[k]?.forEach(e => e[0] = q(e[0])); for (const g of Object.values(p.gente)) g.rosto?.forEach(e => e[0] = q(e[0])); p.cam.cortes?.forEach(e => { if (typeof e[0] === 'string') e[0] = Math.min(.95, Math.max(0, acha(e[0]) - .06) / p.d); }); p.em = Object.fromEntries((p.marca_ || []).map(w => [w, q(w)]));
    t += p.d; PLANOS.push(p); } if (pend > t + .02) throw Error('fala cortada no fim do ato: ' + PLANOS.at(-1).id + ' ' + (pend - t)); }
{ let h = 12; for (const p of PLANOS) { if (p.hora) h = +p.hora.slice(0, 2); p.denoite = h < 5 || h >= 18; } } // janela de hospital e batalhão segue o relógio
SERIE.forEach(([id, gancho, final, flash], i) => { const at = q => { const p = PLANOS.find(p => p.id === q); if (!p) throw Error('parte sem plano ' + q); return p; }, a = at(id).t0, b = SERIE[i + 1] ? at(SERIE[i + 1][0]).t0 : t; for (const [q, u] of flash) if (u > at(q).d - .7) console.log('lance curto', q, u, at(q).d); const f = FALAS.find(f => f.t < b - .02 && f.t + VOZ[f.id].d > b + .02); if (f) throw Error('fala cortada no fim da parte ' + (i + 1) + ': ' + f.id); const x = CTX[i + 1]; for (const [q, u, , dur, pa] of x?.flash || []) if (at(q).t0 >= b || at(q).d < u + (pa ?? dur) + .05) console.log('contexto', i + 1, q, u, dur, at(q).d.toFixed(2), at(q).t0 >= b ? 'DEPOIS DA PARTE' : ''); PARTES.push({ a, b, gancho, final, flash, x, dg: 2.6, dx: x?.d || 0, df: 2.8 }); });
FALAS.sort((a, b) => a.t - b.t); for (const p of PLANOS) for (const [n, g] of Object.entries(p.gente)) { const q = voz(n); g.F?.splice(0); (g.F ||= []).push(...FALAS.filter(f => f.quem === q && !f.tel && !g.calado && f.t < p.t0 + p.d && f.t + VOZ[f.id].d > p.t0).map(f => [f.t - p.t0, f.t - p.t0 + VOZ[f.id].d, f.id])); }
for (const id in VOZ) if (!FALAS.some(f => f.id === id)) SEM.push(id);
// atuação de gente de verdade: em pé, o corpo inteiro; sentado, tronco e braço de quem fala (atuacao.py escolhe o trecho)
for (const p of PLANOS) for (const [n, g] of Object.entries(p.gente)) { const a = ATU[p.id]?.[n], o = g.arg; if (!a || !o || globalThis.SEMATU) continue; if (o[3].senta) g.ges = a; else { g.corpo = 1; g.trilha = [{ c: 'x' + a[0], t: 0, de: a[1], em: [o[0], o[1]], dir: o[2], esp: a[2] }]; } }
