// Marca do canal "Deu Ruim, Mano": foto de perfil e banner feitos com o motor e o elenco dos filmes. Uso: node v3/canal/marca.mjs
import '../bem/filme.js'; import { E, PLANOS_ } from './planos.js'; window.PLANOS.splice(0, window.PLANOS.length, ...PLANOS_); window.FIM = 1e3;
