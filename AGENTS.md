# Manual do projeto "Só Vim de Carona"

Leia inteiro antes de mexer e abra as imagens de `v3/referencia/`. Serve para qualquer IA ou pessoa que for consertar este filme ou fazer um vídeo novo com o mesmo motor. Tudo aqui saiu de erro cometido, reclamação do dono do projeto ou conferência feita.

**O que é:** curta 3D em cel shading, caricato, com painel de jogo de mundo aberto (estrelas, dinheiro, hora, vida). Three.js desenhado em Chromium sem tela, quadro a quadro, e montado com ffmpeg. A versão atual é **`v3/`**. `src/`, `tools/` e `assets/` são a versão antiga: não use.

## 1. Regras do dono do projeto

- Falar em português do Brasil, simples e direto. Entregar **.mp4 no chat**, nunca link de página ou artefato.
- Não demorar. Mandar recado curto de andamento e deixar render em segundo plano.
- **Não mudar nem cortar a história.** Se algo não puder entrar, avisar **antes** de fazer, dizendo o quê e por quê.
- Palavrão muito pesado leva "piii" no som e `*%#!` na legenda. Os leves ficam.
- Quando ele dá um exemplo de erro, é só exemplo: procurar o mesmo problema **no filme inteiro**.
- Quando ele aprova uma parte, não mexer nela.
- O vídeo tem nome próprio. Não usar "GT do Guidão".
- Limites já combinados: sexo só sugerido, sem nudez, todos adultos; sem insulto racista; estupro não vira piada.
- Vozes, músicas e efeitos novos gastam créditos do ElevenLabs. Para este filme foi autorizado. Em projeto novo, perguntar antes e dizer o custo. Consultar o saldo da conta **antes** de propor.
- Ser honesto na entrega: dizer o que foi conferido e o que não foi. Conferir por imagens paradas não é assistir ao vídeo.

## 1.1 Estilo visual e de animação

**História diferente = personagens diferentes. O estilo é que fica igual.** Regra do dono do projeto:
- **Manter:** cel shading, contorno, luz, tipo de cor, painel, letras, qualidade do movimento, câmera e ritmo.
- **Criar de novo para cada história:** elenco (rosto, corpo, cabelo, roupa, cores, nome, personalidade), vozes escolhidas para ele, cenários, objetos e título. Não reaproveitar Beto, Guidão, Caroline, Fernanda e os outros, nem com outro nome ou só trocando a roupa.
- **Reaproveitar os mesmos personagens** só se for continuação desta história ou se o dono pedir.
- As imagens de referência mostram o **estilo**. Não copiar delas as pessoas nem os lugares.

**Abra as imagens antes de criar qualquer coisa.** Elas são o padrão a seguir: `v3/referencia/estilo.jpg` (visual e enquadramento), `v3/referencia/movimento.jpg` (preparação, contato e reação de um chute; agarrão na gola) e `v3/referencia/shorts.jpg` (partes em pé e capas).

**A ideia:** desenho adulto caricato com cara de jogo de crime em mundo aberto, noite brasileira, humor seco. Precisa parecer produção profissional: a animação sozinha tem de prender quem assiste.

**Estética brasileira, em todos os vídeos daqui para a frente.** Pedido do dono depois do primeiro filme: "teve uma estética mais neon, Miami; eu quero que os vídeos tenham uma estética mais brasileira". Na prática:
- Nada de roxo e rosa neon. Céu azul de dia, laranja no fim de tarde, azul-escuro com luz amarela de poste à noite. Sombra azulada, contra-luz dourada.
- Lugares com cara de Brasil: morro com casas coloridas, laje, fio de poste, bandeirinha, piso vermelho, filtro de barro, calçadão, boteco com azulejo.
- Trilha de violão, surdo, tamborim e pandeiro.
- As paletas prontas estão em `HORA`, em `v3/bem/lugares.js`. Onde este manual falar de céu roxo e contra-luz rosa, vale só para "Só Vim de Carona".

**Visual**
- 3D com **cel shading**: luz em degraus, corte seco entre luz e sombra. Nada de degradê suave, plástico ou realismo. Usar sempre os materiais `cel` e `traco` de `cel.js`.
- **Contorno** escuro (`#0b0713`), fino e constante, mais leve ao longe.
- **Sombra colorida, nunca preta:** luz principal quente (`#ffe0b8`), ambiente roxo (`#8a74d8`) e contra-luz rosa na silhueta (`#ff6fc8`).
- **Cores chapadas e saturadas.** Céu roxo com horizonte rosa; laranja, verde-azulado e vermelho nos cenários; amarelo `#ffc21f` só para destaque. Cada lugar tem cor própria: quarto azul, tenda do chefe vermelha, rave rosa e roxa, hospital claro.
- **Pessoas** com proporção de gente e corpos bem diferentes entre si (magro, enorme, gorda, velho), rosto expressivo e roupa com textura. O exagero vem do tamanho, da pose e da expressão, não de cabeça de boneco.
- **Cada personagem se reconhece pela cor e pela silhueta,** e não muda no meio do filme. Exemplo em "Só Vim de Carona": Beto de polo verde-azulada, Guidão enorme de boné vermelho e corrente. **Esses personagens são só desta história** (veja a regra abaixo).
- Cenário simples e legível, com detalhe brasileiro (muro de bloco, grade, casa de tijolo, banheiro químico, cartaz). Nenhum fundo vazio.

**Painel e texto**
- Canto de cima à direita, nesta ordem: hora, 5 estrelas, dinheiro em verde, barra de vida. As estrelas sobem com o perigo e descem quando ele passa.
- Títulos em Bowlby One, legenda em Barlow Condensed, sempre com contorno `#120912`. Nome de quem fala colorido; narração em creme, sem nome.
- Não copiar logotipo, letra ou tela de jogo existente: é só o clima.

**Movimento**
- Base em movimento capturado de gente de verdade, com atuação por cima. Peso, antecipação, reação e acomodação em todo gesto. Ninguém congelado: quem escuta respira, olha e reage.
- Braços e mãos são a prioridade do dono do projeto. Poucos gestos e claros, com motivo. Gesticular sem parar parece jogo de VR.
- Ação forte: antecipação curta, contato nítido com `fx` (estrela amarela e branca), tremor de câmera, som no mesmo quadro e o corpo atingido cedendo.
- Câmera lenta só em momento especial (`tempo`).

**Câmera e ritmo**
- 24 quadros por segundo, 1920×1080 ou 1080×1920. Lente normal, perto de 35° de abertura.
- Planos de 2 a 6 segundos, média de 3,7. Cada plano mostra uma ação ou uma fala, e o corte leva a algo novo.
- Variar: aberto para situar, médio para conversa, perto para emoção, de baixo para cima em quem ameaça. Rosto de quem fala sempre visível e longe da legenda e do painel.
- Câmera quase parada, com leve balanço de mão. Movimento só com motivo.

**Som e texto**
- Narração em primeira pessoa, jeito de brasileiro contando história para amigo. Vozes com atuação, não leitura. Piada curta, com pausa antes da virada.

## 2. O que já deu errado e como fazer certo

| Reclamação | Causa | Certo |
|---|---|---|
| "Parecem feitos de massinha" | Corpos montados com formas arredondadas | Corpos MakeHuman com roupa de verdade, sombra em degraus e contorno. Nada de esferas e cápsulas |
| "Animação travada, pouco natural" | Poses interpoladas por fórmula | Base em movimento capturado (`trilha` + `clipes.json`), com o gesto por cima |
| "Parece jogo de VR" nos braços | Mão puxada por IK até um ponto solto no ar | Conversa usa `prosa` (braço capturado). Mão parada encosta em algo: outra mão, colo, cintura, objeto. O tronco se antecipa e o braço tem inércia |
| Braços embolados ao trocar de gesto | Cada osso girava por conta própria | `mao` já leva a mão por um caminho com o cotovelo junto. Dê ao menos .2 s de transição com `janela` ou `sv` |
| Mão, chute ou corpo atravessando | Alvo escolhido no olho | Alvo em cima da pele: `pele(A, osso, ângulo, altura, folga)`. Rodar `varre` |
| Personagem ou carro saindo de parede | Cenário sem abertura, caminho não conferido | Construir a abertura real (garagem com fundo, portão, porta com corredor) e passar por ela. Rodar `fura` |
| "Não parece que tá segurando" | Mão perto, roupa imóvel | `pega`/`gola`/`pulso`, dedos fechados e `panos` para a roupa ser puxada |
| "Chute não chega e não tem peso" | Sem contato nem reação | Preparação, contato no quadro certo, reação do corpo atingido, `fx` de impacto, tremor e som juntos |
| Correu parado, bateu de cara | Passo sem relação com o deslocamento | Velocidade da `trilha` igual à do clipe. Olhar os pés em 8 ou mais quadros |
| Correu sem expressão | Rosto esquecido | Todo personagem em quadro tem `rosto` que muda no instante do susto |
| Objeto na mão sem motivo | Objeto visível no plano errado | Objeto só aparece no plano que o usa (`coisas`) |
| Entrou na viatura "do nada" | Faltou a cena de ligação | Mostrar causa e efeito: quem chama, chegada, conversa, entrada |
| Personagem flutuando | Pé ou quadril sem apoio | Pé no chão, quadril no assento (`senta`), corpo no solo depois da queda |
| Poste cobrindo a tela por um quadro | Objeto passando por dentro da câmera | Em rua com `dist`, registrar o que é alto em `L.postes`. Rodar `pisca` |
| Quem chega pelo feed não entende o Short | A parte começava direto na cena | Contexto rápido depois do gancho, com etiquetas (parte 7) |
| Fala por cima de quem está de costas, ou alguém tapando a ação | Câmera em pé é estreita: cabe pouca gente lado a lado | Ver todo plano em dois instantes com `folha.mjs`. Afastar, pôr a câmera de perfil ou aproximar as pessoas |
| Personagem parece sem roupa | Roupa da cor da pele (vestido laranja em pele morena) | Roupa sempre com cor bem longe da pele |
| Mão agarra o vazio quando um segura o outro | A pose de quem vem depois ainda não foi calculada | Em `gente`, a ordem conta: primeiro quem agarra, depois quem segura o braço dele |
| Parado gesticulando "todo torto", ainda "jogo de VR" | Corpo quase imóvel com um braço colado de outra gravação, indo e voltando | Corpo inteiro da mesma captura, sempre para a frente: `elenca.mjs` + `atuacao.py` escolhem o trecho pela fala. Não colar gesto por cima sem motivo |
| Pessoa em pé agachada no meio da conversa | A captura escolhida era de gente sentada | Conferir a altura da bacia do clipe (em pé fica acima de .93) |
| Cabelo comprido duro, espetado para trás | O cabelo seguia a cabeça como bloco | Repouso aponta para o chão e `costas` impede de entrar no corpo (`atua.js`) |
| Mão só encosta no braço, na pedra ou no fuzil | `mao` + dedos no olho, ou contato empurrando a mão para fora | `agarra` com a `FORMA` certa. `quadra.mjs` acusa mão longe do fuzil, rosto tapado e câmera dentro de alguém |
| Mão flutuando acima da cabeça | A cabeça virou (`olha`) depois de a mão ser posta | Primeiro `olha` e `curva`, depois a mão |
| Olho todo branco de perfil | O olhar ia para o lado oposto da câmera | `vira`, em `bem/filme.js`, puxa a íris de volta para dentro do quadro |
| Parado em pé com joelho dobrado | Pés da captura muito afastados do quadril | `junta`, em `atua.js`, põe os pés debaixo do quadril e ergue a bacia |
| Braços abertos demais em fala curta | A captura era escolhida só pela energia da voz | `atuacao.py` limita altura, abertura e velocidade das mãos pelo tamanho e tom da fala |
| Dedo virado, pulso torcido, mão enterrada na cabeça ("erro grotesco") | Conferência em miniatura, onde junta quebrada não aparece | Medir com `torto.mjs` (limites das juntas) e olhar **todos** os planos grandes com `revisa.mjs`, dois instantes cada. Mão encosta com `pousa`, que deita a palma na superfície |
| Pele furando a roupa no joelho, ombro e gola | Pele e pano dobram diferente | `cobre`, em `ator.js`, recua a pele que está sob o pano |
| Olho vira buraco preto ao piscar | A textura da pálpebra é escura | `palpebra`, em `ator.js`, pinta a pálpebra fechada com a cor da pele e risca o cílio |
| Aponta a arma e olha para outro lado | Cabeça e mira eram coisas separadas | Quem mira olha pela mira (`mirou`, em `bem/base.js`). Não pôr `olha` nessa pessoa |
| Palavra leve censurada na legenda | Troca automática pegou "porrada" | Conferir a legenda contra `falas.txt` |
| Mão na cabeça ou continência torta, sem encostar | A cabeça virou (`olha`) depois que a mão já estava posta | `E`, em `bem/base.js`, recoloca a mão na cabeça depois do olhar. `olha` e `curva` vêm antes do gesto |
| Gente parada sempre de joelho meio dobrado | A sola entrava 2,5 cm no chão e a perna dobrava para compensar | `E.sola` e `E.reta`, em `atua.js`. `quadra.mjs` acusa `joelho` acima de 28° |
| Mão no ombro flutuando ou no queixo do outro | Mão do lado de trás, ou quem encosta calculado antes | `noOmbro` com a mão do lado da câmera, e quem encosta por último em `gente` |
| Cabelo comprido na horizontal quando a pessoa se inclina | A correção que tira o cabelo de dentro das costas empurrava a ponta para trás | `costas`, em `atua.js`, só empurra até um limite, e a ponta continua caindo |
| Nuca tapando o rosto de quem fala, no vídeo em pé | `ombro` com duas cabeças que balançam | Usar `rosto`, que desvia das cabeças, ou abrir o `x` do `ombro` |
| Teto preto ou buraco no vídeo em pé | O quadro alto mostra o que o deitado escondia | Olhar todos os planos em pé antes do render |
| "A música fica mais alta que a voz", trilha ruim | Trilha tocada por programa (som artificial), voz só 7 a 12 dB acima da música e volume final que levantava a música nas pausas | Música gravada de verdade (`v3/som/bem_*.mp3`). Voz no mínimo 18 dB acima em **toda** fala: `mixa.py` mede, trava e acusa. Volume final reto, só com limitador. Medir antes de entregar |
| "Tem som de plateia na trilha" | Burburinho de gente (`fx_povo`) em laço no fundo de várias cenas; com a música baixa, apareceu | Sem burburinho de fundo em `bem`. Som de ambiente só se combinar com o que se vê e não parecer parte da música |
| Sapato furando o cobertor | Cobertor com forma fixa, corpo com outra | Cobertor desce em cima do corpo (`cobre`). Olhar todo plano de cama |
| Pessoa cortada na borda da tela | Câmera mirada em um só, figurante caindo na beirada | Rodar `node v3/bem/quadra.mjs`. Ou a pessoa entra inteira, ou sai de vez. Ombro em primeiro plano pode |
| Mão da frente longe do fuzil | Arma em pose que o braço não alcança | Arma atravessada no peito, perto do corpo, com as duas mãos em cima dela |
| Cabeça tombando para trás em conversa | Quem é calculado antes mirava o outro numa pose que ainda não existia | `onde` usa `_cab`, a posição real da cabeça. `NIVEL` impede olhar para o alto sem motivo |
| Ator sai do quadro em plano comprido | Câmera parada e pessoa andando | Câmera `segue`, ou o caminho cabe no enquadramento. Ver o começo e o fim do plano |
| Mão tapando o rosto de quem fala | Gesto automático ou cigarro na hora da fala | `quieto: 1`, ou gesto no peito e na cintura |
| Série ficou com partes de 2 a 3 minutos | Cada parte era um ato inteiro | Mais partes, cada uma com gancho e final próprios |
| "Tirou os palavrões, os lugares e a graça" (segundo filme) | Eu suavizei a história e encurtei sem avisar | Roteiro fiel ao texto original: gíria de batalhão, nomes de bairros, faculdades e instituições, piadas e partes pesadas. O que não puder entrar é dito antes. `v3/bem/falas2.txt` é o roteiro aprovado |
| Objeto grudado no pulso, dedos soltos, mão dentro da pedra | Objeto preso a um ponto fixo e dedos com valor chutado | `v3/bem/pegada.js`: `agarra(A, l, forma, …)` põe a palma no objeto e fecha cada dedo até encostar; `poeNa` cola o objeto na mão. Objeto novo ganha uma linha em `FORMA` |
| Calça aparecendo nas costas da camisa, meia furando a calça, preto na gola | Uma camada de roupa saindo por fora da outra | `porDentro`, em `v3/bem/filme.js`, encolhe a camada de baixo. Olhar todo personagem novo também de costas |
| Braço torto da Juliana na mesa, mão de quem dorme enfiada no corpo | Alvo da mão do lado contrário do corpo; coberta que a pessoa atravessava | `naMesa` leva cada mão para o próprio lado; `cama_` pousa as mãos na barriga ou na coberta, e `L.cama.vulto` cobre as pernas. Lembrar: quem olha para -x tem a esquerda em +z |
| Pessoa parada "tremendo", com jeito de VR | Tremor cru da captura: a cabeça ia e voltava 1 a 3 cm por quadro. Imagem parada não mostra | `alisa` e `passaBaixa` em `atua.js`. Medir com `FILME=bem node v3/treme.mjs`: mediana da cabeça abaixo de 1 mm |
| Num abraço, os dois rostos parecem um só | Câmera de lado, com as cabeças alinhadas | Câmera atrás de um, com o rosto do outro no ombro |
| Etiqueta com o nome da pessoa errada | A cena do contexto mostrava outra pessoa naquela hora | Ver a folha das cenas com as etiquetas; etiqueta só enquanto a pessoa está em quadro |
| Janela com sol às 22:55 e beco de noite com o relógio em 08:10 | Cenário de dentro com janela fixa de dia; `hora` do plano não conferida com o `lugar` | Janela de hospital e batalhão segue o relógio (`denoite`, em `roteiro.js`). Listar todos os planos com lugar e hora e comparar |
| Cinto solto, com vão nas costas | Anel feito pela parte mais larga da camisa e preso só ao quadril | `cinta`/`aperta` em `ator.js`: raio medido na roupa, em cima e embaixo, e peso copiado dela. Olhar todo acessório rígido de perfil e com o corpo curvado |

## 3. Mapa de `v3/`

| Arquivo | Conteúdo |
|---|---|
| `ato1.js`, `ato2.js`, `cenas.js`, `ato3.js` | Os planos |
| `roteiro.js` | Ordem da montagem |
| `gestos.js` | Gestos prontos. **Procure aqui antes de criar um** |
| `atua.js` | Clipes, IK, contato com a pele, inércia, rosto (`ensaia`, `mostra`) |
| `lugares.js`, `lugar.js`, `carro.js`, `coisas.js` | Cenários, rave, carros e objetos |
| `ator.js`, `gente.py`, `elenco/` | Personagens |
| `cel.js`, `fx.js`, `hud.js`, `hud.css` | Traço, poeira e impacto, painel e legenda |
| `filme.js` | Junta tudo; `window.pinta(t)` desenha qualquer instante |
| `mixa.py`, `voz/falas.json` | Som; texto, duração, boca e trechos de "piii" (`pi`) |
| `pe.js`, `serie.js`, `serie.json`, `serie.py`, `contexto.py` | Versão em pé |
| `referencia/` | Imagens do padrão visual, de movimento e de Shorts |
| `thumbs.mjs`, `faz_hq.sh`, `site/` | Capas e página de downloads |

O código é denso, de linhas longas. Mantenha o estilo e edite por trecho exato.

**Um plano** é um objeto: `id`, `d` (segundos), `lugar` (`quarto`, `bairro`, `quebrada`, `avenida`, `estac`, `tenda`, `hospital`; sem ele, rave), `gente`, `diz: [[fala, quem, início]]`, `cam: t => [[posição], [alvo], fov]`. Opcionais comuns: `hora`, `est: [[t, estrelas]]`, `din: [[t, dinheiro]]`, `vida`, `carros`, `dentro` (câmera no carro), `dist` (rua andando), `coisas`, `fx`, `treme`, `tempo` (câmera lenta), `panos`, `cena` (colisão), `luz`, `sombra`.
Cada pessoa em `gente`: `trilha` (clipe, lugar, direção), `rosto: [[t, expressão]]`, `faz: (t, A, T) => …` (gestos por cima), `solto`, `folego`.
Tudo é função do tempo. Nunca use aleatório nem estado entre quadros: o render é paralelo e fora de ordem.

- Contato medido no milímetro (luta, agarrão) entra em `FIRME`, em `filme.js`, para ficar sem mola.
- Tapa, socos e a mão no volante marcam `A.preso[l] = 1` ou usam gesto que já marca.
- Um plano mudou de duração? Som, `serie.json` e tempos mudam junto: rode `tempos.mjs` e `mixa.py` de novo e refaça o que depende deles.

### 3.1 Segundo filme: `v3/bem/` ("Agora Vai Ficar Tudo Bem")

Versão fiel à história, com uns 23 minutos, feita em pé (1080×1920) e também deitada, em 21 shorts, com elenco, cenários e som próprios. Usa o mesmo motor. É o melhor ponto de partida para um vídeo novo.

A primeira versão (8 minutos, texto suavizado) foi recusada: "tirou tudo que fazia a história ser engraçada". Palavrão, dialeto, nome de lugar e frase pesada **ficam**. Só palavra muito pesada leva "piii".

| Arquivo | Conteúdo |
|---|---|
| `falas2.txt` | Roteiro aprovado: `id|quem|direção|texto`. `falas.txt` e `voz/falas.json` são da versão recusada |
| `ato1.js` (partes 1 a 3), `ato2.js` (4 a 6), `ato3.js` (7 a 10) | Planos |
| `parte1.js` a `parte3.js` | Planos da versão recusada. `usa('id', {…})` aproveita um deles e troca só o que for dado |
| `roteiro.js` | Ordem dos atos, divisão em shorts (`SERIE`: primeiro plano, ganchos, lances) |
| `base.js` | `P` (plano), `E` (pessoa com fala, olhar e escuta automáticos) e câmeras: `rosto`, `corpo`, `dois`, `ombro`, `fixa`, `segue` (anda junto de quem corre) e `monta` (corta entre câmeras numa palavra da fala) |
| `gesto2.js`, `lente.js` | Gestos deste filme; foco, luz de rosto e acabamento da imagem |
| `lugares.js`, `coisas.js` | Cenários por hora do dia; armas, celular, dinheiro, lágrimas, cobertor, cartazes |
| `deitado.js` | Câmera refeita para 16:9; ajuste por plano em `AJ` |
| `gente.py`, `papeis.py`, `extras.py` | Gerador do elenco |
| `provisorio.py` | Voz muda com duração estimada: dá para animar e conferir tudo **antes** de gastar crédito |
| `vozes.py` | `pede` monta os textos para gravar; `corta` separa as falas e marca o "piii" |
| `mixa.py` | Som. Músicas do ElevenLabs em `v3/som/bem_*.mp3`; tiros, mar e passarinho são sintetizados. Confere a voz acima da música, fala por fala |
| `elenca.mjs`, `atuacao.py`, `atuacao.json`, `clipes.json` | Atuação: trecho de captura real de cada pessoa em cada plano. Mudou elenco, fala ou duração? Rode os dois de novo (o segundo pede a pasta com os BVH da CMU) |
| `contexto.py` | Contexto dos shorts 2 a 21 (narração, cenas, etiquetas). Render só dele: `SO=x N=2 node v3/bem/rende_partes.mjs pasta` |
| `folha.mjs`, `quadra.mjs`, `cartoes.mjs` | Folha de planos (`c` = um quadro por corte), gente cortada na borda, ganchos |
| `faz.sh` | Faz tudo: som, quadros, filme em pé e shorts; com `LARGO=1`, o deitado |

- Plano sem `d` dura até a fala acabar (`sobra` acrescenta) ou até uma palavra (`ate: 'palavra'`). Trocou a voz? Os planos se ajustam sozinhos. Rode `tempos.mjs` e confira de novo.
- Rosto de quem está deitado ou de olho fechado vai em `r`, dentro de `E`.
- `quieto: 1` tira o gesto automático de quem fala: use quando a mão tapar o rosto.
- As ferramentas da parte 5 funcionam com `FILME=bem` na frente. `python3 v3/lista.py` lê a saída igual.

## 4. Como fazer um vídeo novo

0. **Ler as partes 1, 1.1 e 2 deste manual.** O vídeo novo segue o mesmo estilo e as mesmas exigências, salvo se o dono pedir outra coisa. Elenco, vozes, cenários e nome são novos em cada história: não usar os personagens deste filme.
1. **Ler a história toda** e listar cada acontecimento. Conferir no fim que nenhum sumiu. Avisar os limites antes.
2. **Decidir nome, formato e duração.** Se for para Shorts, planejar em pé desde o começo.
3. **Vozes primeiro.** A duração da fala manda na duração do plano. Modelo `eleven_v4`, direção entre colchetes, várias falas por geração separadas por `[long pause]`, uma tomada. Cortar com os tempos por palavra que a ferramenta devolve (modelo em `vozes2.py`) e marcar o "piii".
4. **Elenco novo** (`gente.py` e `ator.js`), **cenários e objetos** com portas e passagens reais, no tamanho certo.
5. **Fazer um teste de uns 30 segundos com a cena mais difícil** (luta, corrida, agarrão), renderizar, mandar e esperar aprovação antes do filme todo.
6. **Animar por ato.** Folha de contato depois de cada grupo de planos.
7. **Som:** voz na frente, música que abaixa com a fala, efeito em todo impacto, porta, carro e passo.
8. **Revisar pela lista da parte 5**, consertar, renderizar, conferir o arquivo e entregar.

Vozes dos personagens deste filme (ElevenLabs; em outra história, escolher vozes que combinem com o elenco novo): Beto e narrador `Vo3lgHqRkD6mBfAYzAGm`; Guidão `b9WZGn6U6yGxqFJBqfPP`; Caroline `0cbJtWrvYRsXFL9VQf9b`; Fernanda `oOGHmureaquK8vYEBdgu`; amigas, patroa e mães `2780Xtop6YGtIXFrWSAy`; pai e policial `oCemUwhbtJXjTHUUd6Ky`; chefe `rgSzhFR31zcd5yqNa1Xb`; Montanha `ZgWGwzMsJ3WrDwnUZrDQ`; Magrelo `6TTixGON25Rq6y6JrW7V`.

## 5. Revisão obrigatória antes de renderizar

```bash
mkdir -p build/lab
LIMPO=1 node v3/olha.mjs build/lab/c.jpg 8 plano1 plano2:0.2-0.8:8     # folha de contato (PE=1 = em pé)
node v3/salto.mjs > build/lab/salto.txt                                # trancos de mãos, pés e cabeça
node v3/torto.mjs > build/lab/torto.txt                                # junta além do limite humano
node v3/revisa.mjs build/lab/rev 4 3 todos:2                           # folhas GRANDES do filme todo: abrir uma a uma
node v3/varre.mjs 10 > build/lab/varre.txt; python3 v3/lista.py build/lab/varre.txt   # corpo em corpo
node v3/fura.mjs 3 > build/lab/fura.txt                                # corpo em parede, móvel e carro
```

`varre` e `fura` no filme todo levam minutos: segundo plano, ou só os planos mexidos. Uma ferramenta de cada vez, porque cada uma abre até 4 navegadores.
Contato de propósito (volante, assento, mão pousada, abraço, briga) aparece nas listas. Os números só apontam onde olhar: **abra a imagem e julgue**. Lista limpa não prova que o gesto ficou bonito.

Olhar **todos** os planos, não só os alterados:

- [ ] Mãos: encostam em algo ou fazem gesto com sentido? Dedos naturais? Cotovelo dobra para o lado certo?
- [ ] Transições de gesto: ver 8 quadros dentro de meio segundo. É onde o braço embola
- [ ] Pés no chão, sem deslizar nem afundar. Ninguém flutuando
- [ ] Nada atravessa corpo, roupa, parede, porta ou carro. Todos entram e saem por passagem visível
- [ ] Golpe e agarrão: contato, peso e reação
- [ ] Rosto combina com a fala e com a situação, inclusive de quem só escuta
- [ ] Objetos, sangue, tênis, dano do carro e lugar de cada um continuam iguais de um plano para o outro
- [ ] Hora sempre avança; estrelas sobem com o perigo; dinheiro bate com a história
- [ ] Legenda igual à fala, `*%#!` onde há "piii", sem cobrir rosto
- [ ] Dá para entender por que cada coisa aconteceu, sem buraco na história

## 6. Render e conferência do arquivo

```bash
npm install && pip install numpy scipy      # e ffmpeg, Playwright com Chromium
bash v3/faz_filme.sh "Nome"                 # filme deitado, uns 35 min
bash v3/faz_serie.sh                        # partes em pé, uns 35 min (precisa do build/lab/mix.wav)
```

- Referência: 10.493 quadros levaram cerca de 25 min em 4 núcleos com 4 navegadores. Não passar de 4. Eles são reabertos de tempos em tempos para não encher a memória.
- Não editar nem rodar outra ferramenta de `v3/` durante o render: todas reescrevem `filme.out.js`.
- `build/` e `dist/` não vão para o git e somem com a máquina. O que precisa durar fica em `v3/`.

Depois do render:

- [ ] Número de quadros certo e `ffmpeg -v error -i arquivo.mp4 -f null -` sem erro
- [ ] `python3 v3/pisca.py pasta_de_quadros build/lab/tempos.json`, e **abrir os quadros acusados** com o anterior e o seguinte. Corte, flash e tremor são normais; tela coberta por um quadro é defeito
- [ ] Folha com um quadro a cada 6 s do .mp4 final
- [ ] Duração de som e imagem iguais
- [ ] Defeito em poucos quadros: refazer só eles. `node v3/rende.mjs pasta t0 t1` (segundos) ou `FAIXA="3:55-90" node v3/rendes.mjs pasta 3` (parte:quadros)

## 7. Shorts em série

- 1080×1920, de 60 a 80 s por parte. **Não cortar as laterais do vídeo deitado**: `pe.js` refaz a câmera em volta de quem importa. Ajuste fino por plano na tabela `AJ` (quem enquadrar, largura, cortes para quem fala).
- **Gancho (3 a 4,5 s):** imagem forte já no primeiro quadro, lances da própria parte e uma frase que cria pergunta. Prometer só o que a parte ou a série entrega.
- **Contexto (5 a 7 s, da parte 2 em diante):** logo **depois** do gancho, nunca antes. O narrador conta em uma ou duas frases quem é quem e por que ele está ali, para quem chega pelo feed sem ter visto as outras partes. Cenas rápidas das partes anteriores com cor envelhecida, imagem congelada e etiqueta com nome e papel ("GUIDÃO: Traficante. Pegou carona com a gente"). Nada de "no episódio anterior". Textos, cenas e etiquetas ficam em `contexto.py`; a voz, em `voz/serie/contexto.mp3`. A legenda desse trecho fica mais baixa para não cobrir rostos.
- **Corpo:** a história na ordem, legenda de poucas palavras por vez, grande, no meio da tela.
- **Final:** parar no pior momento, nunca depois que ele se resolve. Congela, frase de suspense, "CONTINUA NA PARTE N". A última parte termina com pergunta para comentários.
- Área livre: nada importante nos 8% de cima, nos 20% de baixo nem na coluna direita da metade de baixo, onde ficam os botões.
- Não cortar no meio de fala: conferir início mais duração em `v3/voz/falas.json`.
- `serie.json` guarda, por parte: `flash` (plano, instante, duração), `g`/`f` (trecho em `voz/serie/*.mp3`), `gc`/`fc` (legenda, com `*destaque*`), `seg` (trechos do filme), `x` (contexto, gerado por `contexto.py`), `h`, `corpo`, `r`, `c` e `dur` (durações).
- Som final em −14 LUFS.
- **Página de downloads** (privada, do dono): `node v3/thumbs.mjs dist/capas` (capas), `bash v3/faz_hq.sh` (vídeos em duas passadas), `python3 v3/site/monta.py`. Títulos, descrições e tags ficam em `v3/site/index.html`. Limites: 32 MB por arquivo, 256 MB por versão da página e 1 GB de anexos. Por isso cada parte sobe inteira como anexo e o filme vai em pedaços. Depois de subir partes novas, trocar os endereços em `v3/site/anexos.json`. O dono pediu essa página: a regra do .mp4 no chat continua valendo para vídeo novo.

## 7.1 App "Meus Vídeos" (`app/`)

App de iPhone (página instalável pela opção "Adicionar à Tela de Início") com o resultado final de cada vídeo: capa, título, hashtags, descrição e tags por rede, postagem e agendamento.

- **Vídeo novo ou refeito sempre entra no app, sem precisar perguntar** (pedido do dono). A entrega só termina quando o app está com a versão nova. Vídeo refeito: trocar o .mp4 e a linha dele em `soma.txt` no ramo `videos`, rodar o workflow e conferir o `sha256sum` do arquivo no ar.
- **Vídeo novo sempre entra no app:** textos em `app/videos.js`, capas em `app/capas/` (`v3/bem/capas.mjs` serve de modelo) e o .mp4 no ramo `videos` do repositório (só vídeos; acima de 95 MB vai em pedaços com `split -b 95M arquivo.mp4 arquivo.mp4.`, e `soma.txt` guarda o `sha256sum` de todos), com o nome que está em `videos.js`. Depois, rodar o workflow "Publica o app". O site inteiro tem limite de 1 GB.
- **Capa e título do filme completo têm de fazer a pessoa clicar** (reclamação do dono: "do jeito atual ninguém vai ver e querer clicar"). Nada de só o nome do filme. Capa: um ou dois rostos grandes com emoção forte, uma situação que se entende em um segundo, no máximo quatro palavras enormes, legível com 168 px de largura, canto de baixo à direita livre (o YouTube põe a duração ali). Título: a situação primeiro, nome do filme depois da barra, sem prometer o que não acontece. As capas saem de `node v3/canal/capas.mjs app/capas`.
- **Sem palavra de crime ou droga em título, descrição, hashtag, tag e capa** ("traficante", "droga"): pode limitar anúncio e alcance. Dizer de outro jeito: "o cara errado". Dentro da história não muda nada.
- **Calendário de postagem** (aba Agenda): fica em `app/calendario.js`. Filme aprovado ganha uma linha em `PLANOS`, começando depois que a série anterior acabar. Padrão: filme completo no YouTube no primeiro dia, uma hora antes da parte 1, e uma parte por dia nas três redes.
- YouTube leva tudo; TikTok e Instagram só título e hashtags.
- Postar e agendar passa pelo Buffer (`app/buffer.js`). Projeto próprio na API do YouTube deixa o vídeo preso no privado até a auditoria do Google, por isso não foi usado. O Buffer não aceita chamada direta de página: ela passa pela ponte `app/ponte` (Cloudflare Worker do dono).
- O Buffer não envia capa nem tags. O envio de vídeo por endereço (`url`) sai da API dele em **14/04/2027**: antes disso, trocar por envio com `id`.
- Nunca pôr a chave do Buffer no repositório, que é público.

## 7.2 Canal "Deu Ruim, Mano"

Nome escolhido pelo dono para o canal onde os vídeos são postados. Foto e banner: `v3/canal/foto.png` e `v3/canal/banner.png`, refeitos com `node v3/canal/marca.mjs v3/canal`. Pessoas e poses em `v3/canal/planos.js`. No banner, o celular só mostra os 1546×423 do centro: nome e rostos principais ficam ali. Aqui os personagens dos filmes podem aparecer, porque é a vitrine do canal; em história nova continua valendo elenco novo.

## 8. Licenças

Corpos e roupas: MakeHuman (CC0). Movimento: CMU Motion Capture Database. Vozes, música e efeitos: ElevenLabs. Manter o crédito no fim do vídeo ou na descrição. Conferir a licença antes de trazer qualquer material novo.

## 9. Manter este manual vivo

Recebeu uma reclamação ou achou um defeito novo? Conserte, procure o mesmo caso no resto do filme e acrescente uma linha na tabela da parte 2.
