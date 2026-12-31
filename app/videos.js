// Catálogo do app: um item por vídeo final. pronto: false esconde um filme que ainda não foi aprovado. Vídeo novo = novo filme em FILMES, mp4 no ramo "videos" e capa em capas/.
const credito = 'Vozes: ElevenLabs. Corpos e roupas: MakeHuman (CC0). Movimento capturado: CMU Motion Capture Database.';
const FILMES = [
  { id: 'bem', nome: 'Agora Vai Ficar Tudo Bem', partes: 21, pronto: false, hash: ['animacao3d', 'animacaobrasileira', 'historia'],
    tags: 'agora vai ficar tudo bem,animação 3d,animação brasileira,história triste,história de policial,drama brasileiro,greentext,cel shading,desenho adulto,curta animado',
    aviso: 'História de ficção, para maiores de 18. Personagens, situações e diálogos são inventados.', ajuda: 'Precisa conversar? CVV: ligue 188, de graça, 24 horas.',
    completo: { arq: 'bem-completo-deitado.mp4', arqPe: 'bem-completo-em-pe.mp4', capa: 'bem-0.jpg', capaPe: 'bem-0pe.jpg', dur: '23:00',
      titulo: 'R$ 100 MIL pro policial FICAR CALADO. Ele aceitou? | Agora Vai Ficar Tudo Bem (filme completo)', curto: 'R$ 100 mil pro policial ficar calado. Você aceitaria? O filme completo.',
      desc: 'Arthur tinha 21 anos, uma farda nova e uma promessa pra mãe: agora vai ficar tudo bem. Aí o coração dela começou a falhar, e o dinheiro nunca dava.\n\nO filme completo, sem cortar em partes. Prefere em Shorts? A série tem 21 partes no canal.', pergunta: 'E você, teria aceitado o dinheiro?', tags: 'filme completo,curta metragem,animação completa,policial,história narrada' },
    lista: [
      ['Ele PROMETEU pra mãe que ia ficar tudo bem', 'Vinte e um anos, farda nova e uma promessa. Durou um ano.', 'polícia,mãe,formatura,promessa', 'mae'],
      ['Quanto custa um PM HONESTO?', 'Blitz, sete da manhã. Um carro de vidro escuro e duas notas de cem.', 'blitz,suborno,remédio,corrupção', 'policia'],
      ['Um cara armado com uma PEDRA', 'Ele foi buscar coxinha pro sargento e acabou salvando uma desconhecida.', 'viaduto,assalto,coxinha,sargento', 'policia'],
      ['Ela pediu o NÚMERO do PM', 'Uma pesquisa da faculdade. Ou era o que ela dizia.', 'puc,pesquisa,sargento,número', 'humor'],
      ['Uma semana esperando UMA MENSAGEM', 'Sete dias olhando pro celular. E uma coxinha de trinta reais.', 'zap,copacabana,confeitaria,espera', 'romance'],
      ['O PM e a PATRICINHA da PUC', 'Ela só queria uma entrevista. Ele contou tudo.', 'primeiro encontro,entrevista,forte de copacabana,amor', 'amor'],
      ['Ele tirou do REMÉDIO DA MÃE pra comprar isso', 'A pior conta que ele fez na vida.', 'aliança,remédio,pedido,namoro', 'relacionamento'],
      ['Seis meses, uma aliança e UMA RESPOSTA', 'Ele se ajoelhou. Ela tapou a boca. Não era de emoção.', 'pedido de namoro,namorado,traição,aliança', 'relacionamento'],
      ['A PIOR reação que ele podia ter', 'Tem coisa que não dá pra desfazer.', 'término,briga,arrependimento,bruxelas', 'drama'],
      ['Ele torrou o dinheiro DA CIRURGIA', 'Bebida, termas e o fundo do poço. Aí o telefone tocou.', 'fundo do poço,dinheiro,recaída,telefone', 'drama'],
      ['O PIOR batalhão do Rio', 'Pra salvar a mãe, ele pediu transferência pro lugar de onde todo mundo quer sair.', 'batalhão,41,transferência,rio de janeiro', 'policia'],
      ['A primeira noite NO 41', 'Uma barricada, uma sacola e um parceiro que viu tudo.', 'operação,barricada,parceiro,sacola', 'suspense'],
      ['Policial ou BANDIDO?', 'O trato foi num banco de praça. O preço veio depois.', 'trato,dinheiro,parceiro,corrupção', 'policia'],
      ['O coronel entrou na PIOR HORA possível', 'A maior operação da vida deles começou com uma televisão ligada.', 'coronel,quartel,operação,humor', 'humor'],
      ['O BOPE CHEGOU', 'Todo mundo ficou quieto quando eles desceram do caveirão.', 'bope,caveirão,morro,operação', 'suspense'],
      ['O que tem atrás da PORTA TRANCADA?', 'Uma mansão no meio do morro. E uma porta que ninguém devia abrir.', 'morro,mansão,operação policial,suspense', 'suspense'],
      ['CEM MIL pra ficar calado', 'Era tudo que ele precisava. E foi aí que ele chorou.', 'segredo,dinheiro,cirurgia,culpa', 'drama'],
      ['A mãe se salvou. E ELE?', 'A cirurgia deu certo. Só que quem voltou pra casa não era mais o mesmo.', 'cirurgia,mãe,guerra,bope', 'emocionante'],
      ['Ela voltou com uma NOTÍCIA', 'No mesmo lugar, no mesmo horário. Só que ele já não era o mesmo.', 'grávida,reencontro,forte de copacabana,passado', 'emocionante'],
      ['Chamavam ele de SUPER-HOMEM', 'Ele não tinha medo de nada. Até o dia daquela ligação.', 'super-homem,guerra,mãe,saudade', 'emocionante'],
      ['A última SUBIDA (FINAL)', 'O final da história do Arthur. E você, teria aceitado o dinheiro? Comenta aí.', 'final,última parte,despedida,amizade', 'final'] ] },
  { id: 'carona', nome: 'Só Vim de Carona', partes: 8, hash: ['animacao3d', 'animacaobrasileira', 'humor'],
    tags: 'só vim de carona,animação 3d,animação brasileira,história engraçada,história de rave,greentext,animação adulta,humor brasileiro,cel shading,desenho adulto',
    aviso: 'História de ficção, para maiores de 18. Os palavrões mais pesados foram censurados.', ajuda: '',
    completo: { arq: 'carona-completo.mp4', capa: 'carona-0.jpg', dur: '7:17', titulo: 'Dei carona pra um TRAFICANTE e deu MUITO ruim | Só Vim de Carona (filme completo)', curto: 'Dei carona pra um traficante e deu MUITO ruim. O filme completo.',
      desc: 'Ele só queria levar a garota dos sonhos pra uma rave. Acabou com um traficante no volante do carro do pai, um chefe do crime atrás dele e cinco estrelas de procurado.\n\nO filme completo, sem cortar em partes. Prefere em Shorts? A série tem 8 partes no canal.', pergunta: 'Comenta aí: você teria dado carona pro Guidão?', tags: 'filme completo,curta metragem,curta animado,história narrada,rave' },
    lista: [
      ['Fui buscar a garota dos meus sonhos e voltei de VIATURA', 'Ela finalmente aceitou sair comigo. Eu tinha o carro do meu pai, trezentos reais e nenhuma ideia do que ia acontecer.', 'encontro que deu errado,primeiro encontro,msn,viatura', 'encontro'],
      ['Ela me fez parar num BECO. Olha quem saiu de lá', 'Era só passar num lugar rapidinho antes da rave. Aí apareceu o Guidão.', 'guidão,beco,carona,amigas', 'carona'],
      ['Deixei um TRAFICANTE dirigir o carro do meu pai', 'O carro tava lotado, e ele achou um lugar: o meu. No volante.', 'guidão,carro do pai,fuga,carona errada', 'carro'],
      ['Beijei a menina e ela PAROU de se mexer', 'A noite tava finalmente dando certo. Durou uns dez segundos.', 'fernanda,beijo,desmaiou,festa', 'festa'],
      ['Eu tinha que achar o Guidão. E achei do PIOR jeito', 'O chefe quer o Guidão. O Guidão tá com a chave do meu carro. E eu só vim de carona.', 'chefe do crime,guidão,banheiro químico,perseguição', 'suspense'],
      ['Ela voltou. E voltou BATENDO', 'Quando eu achei que era o fim, a menina que eu larguei no chão apareceu.', 'luta,chute,fernanda,briga,resgate', 'luta'],
      ['Ele me salvou e mandou eu virar de COSTAS', 'A gente escapou. Aí ele parou o carro numa rua vazia.', 'fuga de carro,guidão,perseguição,suspense', 'suspense'],
      ['Achei que era o MEU FIM (FINAL)', 'O final da pior noite da minha vida. Você teria dado carona pro Guidão? Comenta aí.', 'final,última parte,desfecho,guidão', 'final'] ] } ];
const h = L => L.map(x => '#' + x).join(' '), junta = (...p) => p.filter(Boolean).join('\n\n');
export const REDES = { youtube: 'YouTube', tiktok: 'TikTok', instagram: 'Instagram' };
export const VIDEOS = FILMES.filter(f => f.pronto !== false).flatMap(f => { const c = f.completo, pe = c.arqPe || c.arq, capaPe = c.capaPe || c.capa, base = { filme: f.nome };
  const redes = (n, titulo, curto, desc, tags, hashs) => ({
    youtube: { titulo, descricao: desc, hashtags: h(n ? ['shorts', ...hashs] : hashs), tags },
    tiktok: { titulo: curto, hashtags: h([...hashs, 'historia', 'fyp'].filter((x, i, L) => L.indexOf(x) === i)) },
    instagram: { titulo: curto, hashtags: h([...hashs, 'reels', 'curtametragem']) } });
  return [
    { ...base, id: f.id + '-0', tipo: 'completo', nome: 'Filme completo', dur: c.dur, deitado: true, arquivo: { youtube: c.arq, tiktok: pe, instagram: pe }, capa: { youtube: c.capa, tiktok: capaPe, instagram: capaPe }, redes: redes(0, c.titulo, `${c.curto} ${c.pergunta}`, junta(c.desc, c.pergunta, f.aviso, f.ajuda, credito), `${f.tags},${c.tags}`, f.hash) },
    ...f.lista.map(([t, d, g, hx], i) => { const n = i + 1, u = n === f.partes, a = `${f.id}-parte-${String(n).padStart(2, 0)}.mp4`, k = `${f.id}-${n}.jpg`;
      return { ...base, id: `${f.id}-${n}`, tipo: 'short', nome: `Parte ${n}`, parte: n, arquivo: { youtube: a, tiktok: a, instagram: a }, capa: { youtube: k, tiktok: k, instagram: k },
        redes: redes(n, `${t} | Parte ${n}/${f.partes}`, `${t}. Parte ${n} de ${f.partes}${u ? '' : `, a ${n + 1} já vem aí`}`, junta(d, u ? 'Essa foi a última parte. Não viu do começo? Começa pela parte 1 no canal.' : `A parte ${n + 1} já vem aí: segue o canal pra não perder.`, `${f.nome}, parte ${n} de ${f.partes}. ${f.aviso}`, u || n > 15 ? f.ajuda : '', credito), `${f.tags},${g},parte ${n},shorts`, [...f.hash, hx]) }; }) ]; });
