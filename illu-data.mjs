/** Poses das ilustrações animadas dos exercícios — arte original do BJJ Evolução (MIT).
 * Ângulos em graus: 0 = direita, 90 = para baixo, -90 = para cima, 180 = esquerda.
 * t: tronco (do quadril ao ombro). A/B: braço perto/longe. P/Q: perna perto/longe.
 * Cada membro é [ângulo1, ângulo2, ponta] ou {to:[x,y], bend} (a ponta vai até o ponto).
 * f: 1 = olhando para a direita, 0 = de frente. curve: costas arredondadas (+) ou arqueadas (−).
 * Chão em y = 204. Desenhos feitos a partir dos passos do próprio app, sem usar imagens de terceiros.
 */
const G = 198; // altura de mãos e pés apoiados no chão
const o = (base, extra) => ({ ...base, ...extra });

// Bases reutilizadas
const STAND = { x: 180, y: 116, t: -90, f: 1, A: [93, 88], B: [87, 92], P: { to: [184, G], foot: 0 }, Q: { to: [176, G], foot: 0 } };
const QUAD = { x: 150, y: 155, t: -18, f: 1, A: { to: [205, G], bend: -1 }, B: { to: [200, G], bend: -1 }, P: [90, 180, 180], Q: [88, 180, 180] };
const SUP = { x: 186, y: 193, t: 180, f: 1, A: [10, 4], B: [8, 3], P: { to: [236, G], bend: 1, foot: 0 }, Q: { to: [231, G], bend: 1, foot: 0 } };
const PRONE_HI = { x: 170, t: -27, f: 1, A: [90, 90], B: [88, 92], P: [153, 153, 100], Q: [152, 152, 100], pin: ['handA', 246, 199] };
const PRONE_LO = { x: 168, t: -10, f: 1, A: [160, 92], B: [158, 94], P: [170, 170, 100], Q: [169, 169, 100], pin: ['handA', 246, 199] };

const wall = x => `<rect x="${x}" y="10" width="16" height="194" fill="#2f4a3a" stroke="#6f9078" stroke-width="2"/>`;
const box = (x, w, h) => `<rect x="${x}" y="${204 - h}" width="${w}" height="${h}" rx="4" fill="#3d5a48" stroke="#8fae95" stroke-width="2"/>`;
const chair = x => `<path d="M ${x} 204 L ${x} 150 M ${x + 44} 204 L ${x + 44} 150 M ${x - 2} 150 L ${x + 46} 150" stroke="#8fae95" stroke-width="5" stroke-linecap="round"/><path d="M ${x + 44} 150 L ${x + 44} 96" stroke="#8fae95" stroke-width="5" stroke-linecap="round"/>`;
const bar = (y = -6) => `<path d="M 60 ${y} L 300 ${y}" stroke="#c9d6cc" stroke-width="7" stroke-linecap="round"/><path d="M 60 ${y - 30} L 60 ${y + 4} M 300 ${y - 30} L 300 ${y + 4}" stroke="#6f9078" stroke-width="8"/>`;
const post = x => `<rect x="${x}" y="40" width="12" height="164" rx="3" fill="#2f4a3a" stroke="#6f9078" stroke-width="2"/><circle cx="${x + 6}" cy="96" r="5" fill="#c9d6cc"/>`;

export const ILLU = {
  marcha: {
    title: 'Marcha ativa no lugar', zoom: [180, 118, 1.05],
    keys: [
      { label: 'Suba um joelho até perto da altura do quadril; braço contrário à frente', pose: o(STAND, { A: [120, 70], B: [55, -20], P: { to: [184, G], foot: 0 }, Q: [-5, 92, 5] }), hold: 300, move: 450 },
      { label: 'Desça o pé com controle', pose: STAND, hold: 80, move: 450 },
      { label: 'Agora o outro joelho e o outro braço', pose: o(STAND, { A: [55, -20], B: [120, 70], Q: { to: [176, G], foot: 0 }, P: [-5, 92, 5] }), hold: 300, move: 450 },
      { label: 'Desça e continue alternando', pose: STAND, hold: 80, move: 450 }
    ],
    tips: ['Entre as séries, faça círculos com ombros, punhos e tornozelos.'],
    mat: 'Esquenta quadril, joelhos e ombros antes do treino, quando o corpo ainda está frio para as fugas e quedas.'
  },
  'gato-vaca': {
    title: 'Mobilidade gato-vaca', zoom: [175, 150, 1.3],
    keys: [
      { label: 'Quatro apoios: mãos sob os ombros, joelhos sob o quadril', pose: QUAD },
      { label: 'Gato: arredonde as costas para cima e leve o queixo ao peito; solte o ar', pose: o(QUAD, { curve: 18, hd: 45 }), arrows: [[175, 112, 175, 92]] },
      { label: 'Vaca: deixe a barriga descer e olhe para a frente; puxe o ar', pose: o(QUAD, { curve: -14, hd: -35 }), arrows: [[175, 130, 175, 150]] }
    ],
    mat: 'Coluna solta para arredondar as costas na guarda e na fuga, e para estender na postura dentro da guarda fechada.'
  },
  toracica: {
    title: 'Rotação torácica em quatro apoios', zoom: [175, 140, 1.25],
    keys: [
      { label: 'Quatro apoios, uma mão atrás da cabeça, cotovelo apontando para o chão', pose: o(QUAD, { A: [100, -63, -63], hd: 20 }) },
      { label: 'Gire o tronco e aponte o cotovelo para o teto, olhando junto', pose: o(QUAD, { A: [-95, 41, 41], hd: -55 }), arrows: [[230, 120, 214, 70, -14]] },
      { label: 'Volte devagar e repita; depois troque o lado', pose: o(QUAD, { A: [100, -63, -63], hd: 20 }) }
    ],
    mat: 'Rotação das costas para virar de lado na fuga, repor a guarda e girar para pegar as costas.'
  },
  respirar: {
    title: 'Respiração diafragmática', zoom: [185, 160, 1.4],
    keys: [
      { label: 'Deitado, joelhos dobrados, mão na barriga', pose: o(SUP, { A: [-30, 60, 60], front: [{ k: 'belly', at: [176, 180], rx: 18, ry: 6 }] }), hold: 600, move: 3000 },
      { label: 'Puxe o ar pelo nariz por 4 s: a barriga sobe, o peito quase não mexe', pose: o(SUP, { A: [-38, 52, 52], front: [{ k: 'belly', at: [176, 175], rx: 22, ry: 12 }] }), arrows: [[176, 150, 176, 130]], hold: 600, move: 4000 },
      { label: 'Solte o ar devagar pela boca por 6 s: a barriga desce', pose: o(SUP, { A: [-30, 60, 60], front: [{ k: 'belly', at: [176, 180], rx: 18, ry: 6 }] }), arrows: [[176, 130, 176, 150]], hold: 600, move: 100 }
    ],
    mat: 'Recuperar o fôlego entre os rolas e ficar calmo por baixo da montada ou do cem-quilos.'
  },
  prancha: {
    title: 'Prancha frontal', zoom: [180, 160, 1.4],
    keys: [
      { label: 'De bruços, antebraços no chão, cotovelos sob os ombros', pose: { x: 170, t: -27, f: 1, A: [92, 0], B: [90, 0], P: [177, 179, 100], Q: [176, 178, 100], pin: ['elbowA', 214, 197] } },
      { label: 'Tire o quadril do chão: corpo reto, abdômen e glúteos firmes, respire', pose: { x: 170, t: -14, f: 1, A: [92, 0], B: [90, 0], P: [166, 166, 100], Q: [165, 165, 100], pin: ['elbowA', 214, 197] }, arrows: [[160, 150, 160, 125]], hold: 2400 }
    ],
    tips: ['Pode começar com os joelhos no chão.'],
    mistake: { pose: { x: 170, t: -40, f: 1, A: [92, 0], B: [90, 0], P: [150, 175, 100], Q: [149, 174, 100], pin: ['elbowA', 214, 197] }, text: 'Quadril alto (ou caído) tira o trabalho do abdômen e força a lombar.', fix: 'ombro, quadril e calcanhar na mesma linha.' },
    mat: 'Tronco firme para passar a guarda com pressão e não ser raspado quando o adversário puxa ou empurra.'
  },
  lateral: {
    title: 'Prancha lateral ajoelhada', zoom: [180, 160, 1.4], view: 'Vista de frente',
    keys: [
      { label: 'Deite de lado: antebraço no chão sob o ombro, joelhos dobrados', pose: { x: 170, t: -29, f: 0, A: [92, 0], B: [130, 40], P: [178, 196, 196], Q: [176, 194, 194], pin: ['elbowA', 226, 197] } },
      { label: 'Empurre o chão e suba o quadril até alinhar ombro, quadril e joelho; segure', pose: { x: 170, t: -5, f: 0, A: [92, 0], B: [130, 40], P: [146, 190, 190], Q: [144, 188, 188], pin: ['elbowA', 226, 197] }, arrows: [[172, 200, 172, 170]], hold: 2200 }
    ],
    tips: ['De frente: você está de lado no chão, olhando para quem vê o desenho.'],
    mat: 'Força lateral do tronco para a ponte e a fuga de quadril, e para não ser empurrado de lado na meia-guarda.'
  },
  deadbug: {
    title: 'Dead bug', zoom: [180, 150, 1.3],
    keys: [
      { label: 'De costas: braços para o teto, joelhos e quadril a 90°, lombar colada no chão', pose: o(SUP, { A: [-90, -90], B: [-88, -88], P: [-90, 0, -90], Q: [-88, 2, -88] }) },
      { label: 'Estique um braço para trás e a perna oposta para a frente, devagar', pose: o(SUP, { A: [190, 185], B: [-88, -88], P: [-90, 0, -90], Q: [-12, -8, -70] }), arrows: [[118, 120, 88, 160, 10], [228, 120, 268, 160, -10]] },
      { label: 'Volte ao centro e troque os lados', pose: o(SUP, { A: [-90, -90], B: [-88, -88], P: [-90, 0, -90], Q: [-88, 2, -88] }) }
    ],
    tips: ['No desenho, o braço claro e a perna escura são os lados opostos.'],
    mat: 'Controlar braços e pernas com o tronco firme é a base da guarda: empurrar, puxar e enquadrar sem desmontar.'
  },
  'bird-dog': {
    title: 'Bird dog', zoom: [180, 140, 1.25],
    keys: [
      { label: 'Quatro apoios, costas retas', pose: QUAD },
      { label: 'Estique um braço à frente e a perna oposta para trás; segure 2 s', pose: o(QUAD, { A: [-14, -12], Q: [182, 178, 100] }), arrows: [[262, 120, 296, 120], [76, 140, 46, 140]], hold: 1600 },
      { label: 'Volte sem girar o quadril e troque os lados', pose: QUAD }
    ],
    tips: ['No desenho, o braço claro e a perna escura são os lados opostos.'],
    mistake: { pose: o(QUAD, { A: [-14, -12], Q: [170, 150, 100], curve: -16, hd: -30 }), text: 'Levantar a perna alto demais arqueia a lombar.', fix: 'perna só até a linha do quadril.' },
    mat: 'Equilíbrio em quatro apoios: base para não cair quando raspam, e para a postura de quem passa a guarda.'
  },
  'flexao-parede': {
    title: 'Flexão inclinada na parede', scene: wall(268), zoom: [190, 116, 1.05],
    keys: [
      { label: 'De frente para a parede, mãos na altura do peito, corpo reto', pose: { x: 186, y: 120, t: -72, f: 1, A: { to: [266, 72], bend: 1 }, B: { to: [264, 76], bend: 1 }, P: { to: [160, G], foot: 0 }, Q: { to: [154, G], foot: 0 } } },
      { label: 'Dobre os cotovelos e aproxime o peito da parede', pose: { x: 196, y: 124, t: -60, f: 1, A: { to: [266, 72], bend: -1 }, B: { to: [264, 76], bend: -1 }, P: { to: [160, G], foot: 0 }, Q: { to: [154, G], foot: 0 } }, arrows: [[230, 150, 252, 140]] },
      { label: 'Empurre e volte com o corpo reto', pose: { x: 186, y: 120, t: -72, f: 1, A: { to: [266, 72], bend: 1 }, B: { to: [264, 76], bend: 1 }, P: { to: [160, G], foot: 0 }, Q: { to: [154, G], foot: 0 } } }
    ],
    mat: 'Primeiro passo da força de empurrar: afastar o adversário no enquadramento e na fuga da montada.'
  },
  flexao: {
    title: 'Flexão de braços', zoom: [190, 150, 1.25],
    keys: [
      { label: 'Mãos sob os ombros, corpo reto da cabeça ao calcanhar', pose: PRONE_HI, arrows: [[300, 70, 300, 110]] },
      { label: 'Desça o peito perto do chão, cotovelos a uns 45° do corpo', pose: PRONE_LO, arrows: [[300, 120, 300, 80]] },
      { label: 'Empurre o chão e volte reto, sem deixar o quadril cair', pose: PRONE_HI }
    ],
    mistake: { pose: { x: 170, t: -40, f: 1, A: [90, 90], B: [88, 92], P: [165, 165, 100], Q: [164, 164, 100], pin: ['handA', 246, 199], curve: -10 }, text: 'Quadril caído: a lombar afunda e o peito quase não trabalha.', fix: 'aperte glúteos e abdômen, ou apoie os joelhos.' },
    mat: 'Força de empurrar para enquadrar, afastar o quadril do adversário e sair por baixo da montada e do cem-quilos.'
  },
  'flexao-tempo': {
    title: 'Flexão com descida lenta', zoom: [190, 150, 1.25],
    keys: [
      { label: 'Posição alta, corpo reto', pose: PRONE_HI, move: 3000 },
      { label: 'Desça contando 1, 2, 3 até perto do chão', pose: PRONE_LO, arrows: [[300, 120, 300, 80]], move: 900 },
      { label: 'Suba firme, sem perder o alinhamento', pose: PRONE_HI }
    ],
    mat: 'A descida lenta treina segurar o peso do adversário em cima de você, sem o braço ceder.'
  },
  'agachamento-caixa': {
    title: 'Sentar e levantar de um banco', scene: box(96, 62, 48), zoom: [180, 118, 1.05],
    keys: [
      { label: 'Em pé, de costas para um banco firme, pés na largura dos ombros', pose: o(STAND, { A: [80, 80], B: [80, 80] }) },
      { label: 'Quadril para trás e sente devagar, braços à frente', pose: { x: 140, y: 148, t: -62, f: 1, A: [8, 2], B: [10, 4], P: { to: [184, G], foot: 0 }, Q: { to: [176, G], foot: 0 } }, arrows: [[146, 120, 130, 150, -8]] },
      { label: 'Empurre o chão e levante sem dar impulso com o tronco', pose: o(STAND, { A: [80, 80], B: [80, 80] }), arrows: [[180, 150, 180, 110]] }
    ],
    mat: 'Pernas fortes para levantar em base, sustentar a guarda do adversário e fazer quedas.'
  },
  agachamento: {
    title: 'Agachamento livre', zoom: [180, 118, 1.05],
    keys: [
      { label: 'Em pé, pés na largura dos ombros, pontas um pouco para fora', pose: o(STAND, { A: [80, 80], B: [80, 80] }) },
      { label: 'Quadril para trás e para baixo, peito aberto, braços à frente', pose: { x: 150, y: 154, t: -58, f: 1, A: [6, 2], B: [8, 4], P: { to: [184, G], foot: 0 }, Q: { to: [176, G], foot: 0 } }, arrows: [[146, 124, 138, 154, -6]] },
      { label: 'Empurre o chão com o pé inteiro e suba', pose: o(STAND, { A: [80, 80], B: [80, 80] }), arrows: [[150, 160, 150, 120]] }
    ],
    mistake: { pose: { x: 150, y: 152, t: -36, f: 1, curve: 12, hd: 25, A: [95, 95], B: [93, 97], P: { to: [184, G], foot: 0 }, Q: { to: [176, G], foot: 0 } }, text: 'Tronco caindo e costas arredondadas passam a carga para a lombar.', fix: 'peito aberto e desça só até onde as costas ficam retas.' },
    mat: 'Base forte para levantar com o adversário pendurado, passar a guarda em pé e entrar nas quedas.'
  },
  afundo: {
    title: 'Afundo com apoio', scene: chair(240), zoom: [190, 118, 1.05],
    keys: [
      { label: 'Base dividida: um pé à frente, outro atrás; mão no apoio', pose: { x: 180, y: 118, t: -90, f: 1, A: { to: [284, 98], bend: 1 }, B: [100, 85], P: { to: [216, G], foot: 0 }, Q: { to: [140, G], foot: 45 } } },
      { label: 'Desça reto: os dois joelhos dobram, o de trás vai em direção ao chão', pose: { x: 178, y: 150, t: -90, f: 1, A: { to: [284, 104], bend: 1 }, B: [100, 85], P: { to: [216, G], foot: 0 }, Q: { to: [140, G], foot: 45, bend: 1 } }, arrows: [[160, 104, 160, 136]] },
      { label: 'Empurre com o pé da frente e suba', pose: { x: 180, y: 118, t: -90, f: 1, A: { to: [284, 98], bend: 1 }, B: [100, 85], P: { to: [216, G], foot: 0 }, Q: { to: [140, G], foot: 45 } } }
    ],
    mat: 'Força numa perna só, igual à base das quedas (single leg) e da levantada técnica.'
  },
  'ponte-gluteo': {
    title: 'Ponte de glúteos', zoom: [175, 160, 1.4],
    keys: [
      { label: 'Deitado, joelhos dobrados, pés firmes, braços ao lado', pose: SUP },
      { label: 'Aperte os glúteos e suba o quadril até alinhar ombro, quadril e joelho', pose: o(SUP, { y: 160, t: 152 }), arrows: [[186, 196, 186, 162]], hold: 1000 },
      { label: 'Desça devagar', pose: SUP }
    ],
    mistake: { pose: o(SUP, { y: 150, t: 145, curve: -16 }), text: 'Subir demais arqueia a lombar em vez de usar o glúteo.', fix: 'pare quando ombro, quadril e joelho ficarem em linha.' },
    mat: 'É a ponte (upa) da fuga da montada: quadril explosivo para tirar o adversário de cima.'
  },
  'ponte-uni': {
    title: 'Ponte de glúteos unilateral', zoom: [175, 160, 1.4],
    keys: [
      { label: 'Deitado, um pé no chão e a outra perna esticada no ar', pose: o(SUP, { P: [-28, -28, -70] }) },
      { label: 'Suba o quadril com uma perna só, sem deixar o quadril cair de lado', pose: o(SUP, { y: 160, t: 152, P: [-8, -8, -60] }), arrows: [[186, 196, 186, 162]], hold: 1000 },
      { label: 'Desça devagar; depois troque a perna', pose: o(SUP, { P: [-28, -28, -70] }) }
    ],
    mat: 'Ponte com uma perna, como na upa quando o adversário prende um lado; força de quadril para raspar.'
  },
  toalha: {
    title: 'Aperto de toalha', zoom: [200, 92, 1.65],
    front: [{ k: 'rope', pts: [{ j: 'handA', dy: -22 }, { j: 'handB', dy: 22 }], w: 12 }],
    keys: [
      { label: 'Segure a toalha enrolada, uma mão em cima da outra, à frente do peito', pose: o(STAND, { A: [62, -40, -90], B: [70, -10, 90] }) },
      { label: 'Aperte forte e torça como quem torce roupa; segure', pose: o(STAND, { A: [60, -44, -90], B: [72, -6, 90], front: [{ k: 'rope', pts: [{ j: 'handA', dy: -22 }, { j: 'handB', dy: 22 }], w: 12 }, { k: 'glow', at: 'handA' }, { k: 'glow', at: 'handB' }] }), arrows: [[250, 54, 270, 66, -6], [252, 134, 232, 122, -6]], hold: 2200 },
      { label: 'Solte e relaxe as mãos antes da próxima série', pose: o(STAND, { A: [62, -40, -90], B: [70, -10, 90] }) }
    ],
    tips: ['Torça para um lado numa série e para o outro na seguinte.'],
    mat: 'Pegada na gola e na manga: dedos e antebraço aguentam segurar o kimono o treino todo.'
  },
  'remada-isom': {
    title: 'Remada isométrica com toalha sob os pés', zoom: [180, 150, 1.35],
    front: [{ k: 'rope', pts: ['handA', 'toeP'], w: 6 }],
    keys: [
      { label: 'Sentado, joelhos levemente dobrados, toalha passando sob os pés', pose: { x: 150, y: 190, t: -82, f: 1, A: { to: [236, 176], bend: 1 }, B: { to: [234, 178], bend: 1 }, P: { to: [238, 196], bend: 1, foot: -70 }, Q: { to: [236, 196], bend: 1, foot: -70 } } },
      { label: 'Puxe os cotovelos para trás e aperte as escápulas; segure', pose: { x: 150, y: 190, t: -96, f: 1, A: { to: [176, 150], bend: -1 }, B: { to: [174, 152], bend: -1 }, P: { to: [238, 196], bend: 1, foot: -70 }, Q: { to: [236, 196], bend: 1, foot: -70 }, front: [{ k: 'rope', pts: ['handA', 'toeP'], w: 6 }, { k: 'glow', at: 'shoulder' }] }, arrows: [[150, 108, 118, 108]], hold: 2400 }
    ],
    mat: 'Puxar o adversário para a guarda e quebrar a postura dele: a mesma força de remar.'
  },
  escapula: {
    title: 'Retração escapular em pé', zoom: [180, 92, 1.6],
    keys: [
      { label: 'Em pé, braços ao lado do corpo, ombros relaxados', pose: STAND },
      { label: 'Junte as escápulas para trás e para baixo, peito aberto; segure 2 s', pose: o(STAND, { t: -92, curve: -4, A: [102, 84], B: [98, 88], front: [{ k: 'glow', at: [172, 78] }] }), arrows: [[150, 76, 128, 82]], hold: 1600 },
      { label: 'Solte devagar sem subir os ombros para as orelhas', pose: STAND }
    ],
    mat: 'Ombros firmes e protegidos para puxar a manga e a gola sem machucar.'
  },
  shrimp: {
    title: 'Fuga de quadril (shrimp)', zoom: [180, 158, 1.45], ghost: true,
    keys: [
      { label: 'De costas, joelhos dobrados, pés no chão, mãos na frente do peito', pose: { x: 205, t: 180, f: 1, A: [-72, -15], B: [-66, -10], P: [-52, 62, 0], Q: [-47, 66, 0] } },
      { label: 'Vire de lado e empurre o chão com o pé de cima', pose: { x: 196, t: 186, f: 1, hd: -10, A: [-40, -10], B: [-35, -5], P: [-30, 72, 0], Q: [-20, 60, 10] } },
      { label: 'Jogue o quadril para trás e estique as pernas; mãos empurram para longe', pose: { x: 160, t: 188, f: 1, hd: -18, A: [-12, -5], B: [-8, -2], P: [6, 6, -70], Q: [-6, 30, -40] }, arrows: [[195, 168, 150, 168]] },
      { label: 'Volte de costas e recolha os joelhos para repetir', pose: { x: 160, t: 180, f: 1, A: [-72, -15], B: [-66, -10], P: [-52, 62, 0], Q: [-47, 66, 0] } },
      { label: 'Recomece; depois faça para o outro lado', cut: true, hold: 400, pose: { x: 205, t: 180, f: 1, A: [-72, -15], B: [-66, -10], P: [-52, 62, 0], Q: [-47, 66, 0] } }
    ],
    note: 'A figura apagada mostra onde o quadril começou.',
    mat: 'Criar espaço para repor a guarda e sair do cem-quilos e da montada: o movimento mais usado por baixo.'
  },
  'technical-stand': {
    title: 'Levantada técnica', zoom: [176, 128, 1.08],
    keys: [
      { label: 'Sentado: mão de trás no chão, pé da frente plantado, outra mão protege o rosto', pose: { x: 172, y: 192, t: -118, f: 1, A: [35, -78], B: { to: [124, 198], bend: -1 }, P: { to: [226, 198], bend: 1, foot: 0 }, Q: [8, 12, -50] } },
      { label: 'Apoie na mão e no pé e tire o quadril do chão', pose: { x: 174, y: 164, t: -150, f: 1, A: [30, -82], B: { to: [124, 198], bend: -1 }, P: { to: [226, 198], bend: 1, foot: 0 }, Q: [130, 185, 180] }, arrows: [[150, 176, 150, 150]] },
      { label: 'Passe a perna livre por baixo e coloque o pé bem atrás', pose: { x: 170, y: 150, t: -112, f: 1, A: [30, -82], B: { to: [130, 190], bend: -1 }, P: { to: [222, 198], bend: 1, foot: 0 }, Q: { to: [104, 198], bend: 1, foot: 10 } }, arrows: [[150, 186, 112, 194, 12]] },
      { label: 'Levante em base: cabeça acima do quadril, mãos na guarda', pose: { x: 176, y: 118, t: -84, f: 1, A: [45, -78], B: [35, -72], P: { to: [206, 198], bend: 1, foot: 0 }, Q: { to: [132, 198], bend: 1, foot: 15 } } }
    ],
    mat: 'Levantar do chão protegido, sem dar as costas e sem baixar a cabeça para uma guilhotina ou um chute.'
  },
  'base-shift': {
    title: 'Troca de base no solo', zoom: [175, 148, 1.25], ghost: true,
    keys: [
      { label: 'Quatro apoios, peso dividido entre mãos e joelhos', pose: QUAD },
      { label: 'Leve o peso à frente: ombros passam das mãos', pose: o(QUAD, { x: 166, y: 152, t: -14, P: [70, 180, 180], Q: [68, 180, 180] }), arrows: [[150, 118, 186, 118]] },
      { label: 'Leve o peso para trás, quadril perto dos calcanhares', pose: o(QUAD, { x: 126, y: 172, t: -24, P: [32, 180, 180], Q: [30, 180, 180] }), arrows: [[186, 118, 140, 130]] },
      { label: 'Volte ao centro sem perder o equilíbrio', pose: QUAD }
    ],
    mat: 'Ajustar o peso sem cair: é o que você faz por cima para não ser raspado e para pressionar na passagem.'
  },
  sprawl: {
    title: 'Sprawl controlado', zoom: [180, 124, 1.0],
    keys: [
      { label: 'Em base: joelhos dobrados, mãos à frente', pose: { x: 168, y: 126, t: -70, f: 1, A: [40, -30], B: [35, -25], P: { to: [196, G], foot: 0 }, Q: { to: [150, G], foot: 0 } } },
      { label: 'Mãos no chão e pernas lançadas para trás', pose: { x: 150, y: 176, t: -22, f: 1, hd: -20, A: { to: [210, G], bend: -1 }, B: { to: [206, G], bend: -1 }, P: [176, 178, 100], Q: [174, 176, 100] }, arrows: [[150, 120, 96, 160, 10]], hold: 700 },
      { label: 'Quadril pesado perto do chão, peito alto, cabeça para cima', pose: { x: 146, y: 186, t: -32, f: 1, hd: -30, A: { to: [210, G], bend: -1 }, B: { to: [206, G], bend: -1 }, P: [178, 178, 100], Q: [176, 176, 100] }, hold: 900 },
      { label: 'Recolha as pernas e volte à base', pose: { x: 168, y: 126, t: -70, f: 1, A: [40, -30], B: [35, -25], P: { to: [196, G], foot: 0 }, Q: { to: [150, G], foot: 0 } } }
    ],
    mat: 'Defesa de queda: tirar as pernas do alcance do adversário e cair com o peso em cima dele.'
  },
  stepup: {
    title: 'Subida em degrau baixo', scene: box(194, 92, 34),
    keys: [
      { label: 'Um pé inteiro em cima do degrau', pose: { x: 172, y: 112, t: -86, f: 1, A: [96, 84], B: [84, 96], P: { to: [222, 164], bend: 1, foot: 0 }, Q: { to: [166, G], foot: 0 } } },
      { label: 'Empurre com o pé de cima e suba até ficar em pé no degrau', pose: { x: 228, y: 82, t: -90, f: 1, A: [93, 88], B: [87, 92], P: { to: [232, 164], foot: 0 }, Q: { to: [224, 164], foot: 0 } }, arrows: [[180, 130, 216, 100, -10]] },
      { label: 'Desça devagar, primeiro o pé de trás', pose: { x: 172, y: 112, t: -86, f: 1, A: [96, 84], B: [84, 96], P: { to: [222, 164], bend: 1, foot: 0 }, Q: { to: [166, G], foot: 0 } } }
    ],
    mat: 'Força e controle numa perna, como ao subir de joelhos para em pé e ao entrar na queda.'
  },
  caminhada: {
    title: 'Caminhada em ritmo confortável', zoom: [180, 118, 1.05],
    keys: [
      { label: 'Passo: calcanhar à frente, braço contrário acompanha', pose: o(STAND, { y: 120, A: [118, 75], B: [62, 50], P: { to: [212, G], foot: -15 }, Q: { to: [152, G], foot: 30 } }), hold: 100, move: 700 },
      { label: 'Troque o passo num ritmo em que dá para conversar', pose: o(STAND, { y: 120, A: [62, 50], B: [118, 75], Q: { to: [212, G], foot: -15 }, P: { to: [152, G], foot: 30 } }), hold: 100, move: 700 }
    ],
    mat: 'Base aeróbica para aguentar vários rolas seguidos e se recuperar mais rápido entre eles.'
  },
  'intervalo-marcha': {
    title: 'Marcha intervalada', zoom: [180, 118, 1.05],
    keys: [
      { label: 'Forte, 40 s: joelho alto e braço contrário ativo', pose: o(STAND, { A: [130, 60], B: [40, -40], P: { to: [184, G], foot: 0 }, Q: [-15, 90, 0] }), hold: 120, move: 260 },
      { label: 'Pé no chão rápido', pose: STAND, hold: 40, move: 260 },
      { label: 'Troque a perna depressa', pose: o(STAND, { A: [40, -40], B: [130, 60], Q: { to: [176, G], foot: 0 }, P: [-15, 90, 0] }), hold: 120, move: 260 },
      { label: 'Leve, 40 s: marcha mais lenta para recuperar o fôlego', pose: o(STAND, { A: [100, 82], B: [80, 70], P: { to: [184, G], foot: 0 }, Q: [40, 120, 20] }), hold: 900, move: 900 }
    ],
    mat: 'Imita o rola: momentos de explosão e momentos de respirar. Treina recuperar no meio da luta.'
  },
  saltitos: {
    title: 'Polichinelo sem salto', zoom: [180, 112, 1.0], view: 'Vista de frente',
    keys: [
      { label: 'De frente, pés juntos, braços ao lado', pose: { x: 180, y: 116, t: -90, f: 0, A: [100, 92], B: [80, 88], P: { to: [174, G], foot: 180 }, Q: { to: [186, G], foot: 0 } }, hold: 150, move: 450 },
      { label: 'Abra uma perna para o lado e suba os braços', pose: { x: 186, y: 116, t: -90, f: 0, A: [-150, -110], B: [-30, -70], P: { to: [174, G], foot: 180 }, Q: { to: [222, G], foot: 0 } }, hold: 150, move: 450 },
      { label: 'Feche e repita para o outro lado, sem saltar', pose: { x: 180, y: 116, t: -90, f: 0, A: [100, 92], B: [80, 88], P: { to: [174, G], foot: 180 }, Q: { to: [186, G], foot: 0 } }, hold: 150, move: 450 },
      { label: 'Outro lado', pose: { x: 174, y: 116, t: -90, f: 0, A: [-150, -110], B: [-30, -70], P: { to: [138, G], foot: 180 }, Q: { to: [186, G], foot: 0 } }, hold: 150, move: 450 }
    ],
    mat: 'Aquecimento leve que acelera o coração sem impacto nos joelhos.'
  },
  barra: {
    title: 'Barra fixa assistida', scene: bar(-6) + chair(212), zoom: [180, 100, 0.86],
    keys: [
      { label: 'Segure a barra com os pés apoiados numa cadeira firme, braços esticados', pose: { x: 170, y: 112, t: -84, f: 1, A: { to: [186, -4], bend: 1 }, B: { to: [182, -4], bend: 1 }, P: { to: [228, 144], bend: 1, foot: 0 }, Q: { to: [224, 144], bend: 1, foot: 0 } } },
      { label: 'Puxe os cotovelos para baixo até o queixo passar da barra; as pernas só ajudam', pose: { x: 168, y: 80, t: -86, f: 1, hd: -10, A: { to: [186, -4], bend: -1 }, B: { to: [182, -4], bend: -1 }, P: { to: [228, 144], bend: 1, foot: 0 }, Q: { to: [224, 144], bend: 1, foot: 0 } }, arrows: [[120, 70, 120, 30]], hold: 600 },
      { label: 'Desça devagar até esticar os braços', pose: { x: 170, y: 112, t: -84, f: 1, A: { to: [186, -4], bend: 1 }, B: { to: [182, -4], bend: 1 }, P: { to: [228, 144], bend: 1, foot: 0 }, Q: { to: [224, 144], bend: 1, foot: 0 } }, move: 1800 }
    ],
    tips: ['O apoio dos pés tira parte do peso. Use só o necessário para fazer com controle.'],
    mat: 'Força de puxar com pegada: trazer o adversário para perto, subir nas costas, segurar a pegada do kimono.'
  },
  suspensao: {
    title: 'Suspensão na barra', scene: bar(-6), zoom: [180, 100, 0.86],
    keys: [
      { label: 'Segure a barra com as mãos na largura dos ombros, braços esticados', pose: { x: 180, t: -90, f: 1, pin: ['handA', 184, -6], A: [-90, -90], B: [-90, -90], P: [92, 88, 60], Q: [88, 92, 60] } },
      { label: 'Puxe os ombros para baixo, longe das orelhas, sem dobrar os cotovelos; segure', pose: { x: 180, t: -90, f: 1, pin: ['handA', 184, -6], A: [-94, -90], B: [-94, -90], P: [92, 88, 60], Q: [88, 92, 60], front: [{ k: 'glow', at: 'handA' }] }, arrows: [[226, 30, 226, 52]], hold: 2600 }
    ],
    tips: ['Para começar, deixe a ponta dos pés num banco e tire só parte do peso.'],
    mat: 'Resistência de pegada: segurar a gola e a manga por mais tempo sem o antebraço "estourar".'
  },
  'remada-elastico': {
    title: 'Remada com elástico', scene: post(292), zoom: [196, 116, 1.05],
    back: [{ k: 'band', from: [298, 96], to: 'handA' }],
    keys: [
      { label: 'Elástico preso na altura do peito; braços esticados, base firme', pose: o(STAND, { A: { to: [262, 98], bend: 1 }, B: { to: [258, 100], bend: 1 } }) },
      { label: 'Traga os cotovelos para trás e aperte as escápulas', pose: o(STAND, { A: { to: [210, 100], bend: -1 }, B: { to: [206, 102], bend: -1 } }), arrows: [[140, 70, 112, 70]], hold: 900 },
      { label: 'Volte devagar sem deixar o elástico puxar os ombros', pose: o(STAND, { A: { to: [262, 98], bend: 1 }, B: { to: [258, 100], bend: 1 } }), move: 1600 }
    ],
    mat: 'Puxar a manga e a gola para quebrar a postura do adversário na guarda.'
  },
  'terra-romeno': {
    title: 'Levantamento romeno leve', zoom: [180, 118, 1.05],
    front: [{ k: 'db', at: 'handA', ang: 0 }],
    keys: [
      { label: 'Em pé, halteres à frente das coxas, joelhos levemente dobrados', pose: o(STAND, { y: 118, A: [92, 90], B: [90, 92], P: { to: [184, G], bend: 1, foot: 0 }, Q: { to: [176, G], bend: 1, foot: 0 } }) },
      { label: 'Leve o quadril para trás com as costas retas; halteres descem rente às pernas', pose: { x: 150, y: 120, t: -20, f: 1, A: [92, 90], B: [90, 92], P: { to: [184, G], bend: 1, foot: 0 }, Q: { to: [176, G], bend: 1, foot: 0 } }, arrows: [[150, 100, 124, 108]] },
      { label: 'Empurre o quadril para a frente e volte em pé', pose: o(STAND, { y: 118, A: [92, 90], B: [90, 92], P: { to: [184, G], bend: 1, foot: 0 }, Q: { to: [176, G], bend: 1, foot: 0 } }) }
    ],
    mistake: { pose: { x: 166, y: 130, t: -10, f: 1, curve: 18, hd: 30, A: [92, 90], B: [90, 92], P: { to: [184, G], bend: 1, foot: 0 }, Q: { to: [176, G], bend: 1, foot: 0 } }, text: 'Costas arredondadas: a carga vai para a lombar.', fix: 'desça só até onde as costas ficam retas.' },
    mat: 'Posterior de coxa e glúteo fortes para levantar o adversário e para a postura dentro da guarda.'
  },
  farmer: {
    title: 'Caminhada com halteres', zoom: [180, 118, 1.05],
    front: [{ k: 'db', at: 'handA', ang: 0 }],
    keys: [
      { label: 'Halteres ao lado do corpo, ombros para baixo, peito aberto', pose: o(STAND, { y: 120, A: [92, 90], B: [90, 92], P: { to: [204, G], foot: -10 }, Q: { to: [160, G], foot: 25 } }), hold: 100, move: 800 },
      { label: 'Passos curtos e firmes, sem deixar o corpo pender para os lados', pose: o(STAND, { y: 120, A: [92, 90], B: [90, 92], Q: { to: [204, G], foot: -10 }, P: { to: [160, G], foot: 25 } }), hold: 100, move: 800 }
    ],
    mat: 'Pegada e tronco firmes sob carga: segurar pegadas fortes enquanto o adversário se debate.'
  }
};
