/** Imagens dos exercícios.
 * 1) Animação própria do BJJ Evolução (illu-engine.mjs + illu-data.mjs), offline, com passo a passo.
 * 2) Ilustrações RepDB Free Tier, guardadas no próprio app (assets/repdb/), uso em aplicativo
 *    permitido com crédito visível: https://github.com/RepDB/exercise-dataset — LICENSE-DATA.md.
 *    Não redistribuir o conjunto como dataset; não usar como referência para IA generativa.
 *    As animações próprias NÃO foram feitas a partir dessas imagens.
 */
import { ILLU } from './illu-data.mjs';
import { playerHtml, thumbSvg } from './illu-engine.mjs';

const RP = './assets/repdb/';
// id do app → [arquivos RepDB (início, fim) ou [um arquivo], legenda]
export const REPDB = {
  'gato-vaca': [['cat-cow-main.webp'], 'Gato-vaca'],
  quadril90: [['90-90-switch-start.webp', '90-90-switch-peak.webp'], 'Troca de quadril 90/90'],
  prancha: [['plank-main.webp'], 'Prancha frontal'],
  deadbug: [['dead-bug-start.webp', 'dead-bug-peak.webp'], 'Dead bug'],
  'bird-dog': [['bird-dog-start.webp', 'bird-dog-peak.webp'], 'Bird dog'],
  'flexao-parede': [['wall-push-ups-start.webp', 'wall-push-ups-peak.webp'], 'Flexão na parede'],
  flexao: [['push-up-start.webp', 'push-up-peak.webp'], 'Flexão de braços'],
  'flexao-tempo': [['push-up-start.webp', 'push-up-peak.webp'], 'Flexão (a imagem não mostra a velocidade)'],
  'agachamento-caixa': [['box-squat-start.webp', 'box-squat-peak.webp'], 'Agachamento até o banco'],
  agachamento: [['bodyweight-squat-start.webp', 'bodyweight-squat-peak.webp'], 'Agachamento livre'],
  afundo: [['isometric-split-squat-main.webp'], 'Base dividida, posição baixa (sem apoio na imagem)'],
  'ponte-gluteo': [['glute-bridge-start.webp', 'glute-bridge-peak.webp'], 'Ponte de glúteos'],
  'ponte-uni': [['single-leg-glute-bridge-start.webp', 'single-leg-glute-bridge-peak.webp'], 'Ponte unilateral'],
  stepup: [['step-ups-start.webp', 'step-ups-peak.webp'], 'Subida no degrau (ajuste a altura ao seu nível)'],
  caminhada: [['walking-main.webp'], 'Caminhada'],
  'intervalo-marcha': [['walking-main.webp'], 'Caminhada (no intervalo, alterne ritmo forte e leve)'],
  barra: [['band-assisted-pull-ups-start.webp', 'band-assisted-pull-ups-peak.webp'], 'Barra com elástico de apoio (outra forma de assistência)'],
  suspensao: [['dead-hang-main.webp'], 'Suspensão na barra'],
  'remada-elastico': [['banded-standing-row-start.webp', 'banded-standing-row-peak.webp'], 'Remada em pé com elástico'],
  pallof: [['banded-pallof-press-start.webp', 'banded-pallof-press-peak.webp'], 'Pallof press com elástico'],
  'remada-maquina': [['seated-cable-row-start.webp', 'seated-cable-row-peak.webp'], 'Remada sentada na polia'],
  puxada: [['lat-pulldown-start.webp', 'lat-pulldown-peak.webp'], 'Puxada alta na polia'],
  supino: [['db-bench-press-start.webp', 'db-bench-press-peak.webp'], 'Supino com halteres'],
  legpress: [['leg-press-start.webp', 'leg-press-peak.webp'], 'Leg press'],
  'terra-romeno': [['dumbbell-romanian-deadlift-start.webp', 'dumbbell-romanian-deadlift-peak.webp'], 'Levantamento romeno com halteres'],
  farmer: [['dumbbell-farmers-walk-main.webp'], 'Caminhada com halteres'],
  bike: [['stationary-bike-main.webp'], 'Bicicleta ergométrica']
};
/** O que o exercício melhora no tatame, para quem não tem animação própria. */
export const MAT_EXTRA = {
  quadril90: 'Quadril solto para girar as pernas na guarda, recompor e trocar de lado sem travar.',
  pallof: 'Tronco que não gira quando o adversário puxa a gola ou empurra de lado: mais base em pé e por cima.',
  'remada-maquina': 'Força de puxar para quebrar a postura do adversário e trazê-lo para a sua guarda.',
  puxada: 'Puxada de cima para baixo: trazer o adversário para perto, segurar as costas e a pegada no pescoço.',
  supino: 'Força de empurrar deitado: enquadrar e afastar o adversário quando ele está por cima.',
  legpress: 'Pernas fortes para levantar em base, sustentar o peso na guarda e fazer quedas.',
  bike: 'Fôlego sem impacto, para aguentar mais rolas e recuperar entre eles.'
};
export const repdbPhotos = id => REPDB[id]?.[0].map(f => RP + f) || null;
export const hasIllustration = ex => !!ILLU[ex.id];
const escH = t => String(t).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));

export function matchCount() { return new Set([...Object.keys(ILLU), ...Object.keys(REPDB)]).size; }
/** Cartão local neutro: não simula movimento sem esquema tecnicamente claro. */
function neutralMedia(ex) {
  const name = escH(ex.name);
  return { svg: `<svg viewBox="0 0 320 160" role="img" aria-label="Cartão de estudo: ${name}; não mostra execução"><rect x="1" y="1" width="318" height="158" rx="14" fill="#14231c"/><g stroke="#b2ec74" stroke-width="4" fill="none" stroke-linejoin="round"><path d="M 88 40 Q 124 33 160 51 Q 196 33 232 40 L 232 98 Q 196 91 160 111 Q 124 91 88 98 Z"/><path d="M160 51 V111"/></g><text x="160" y="139" fill="#e7f0e3" text-anchor="middle" font-size="13">Cartão de estudo · sem demonstração</text></svg>`, caption: 'Cartão de estudo: consulte instruções e orientação do professor', source: 'Cartão original BJJ Evolução', offline: true, drawn: true, neutral: true, static: true };
}
/** Imagem principal (miniaturas em listas e no treino). */
export function remoteImages(ex) {
  const il = ILLU[ex.id];
  if (il) return { svg: thumbSvg(il), caption: il.title, source: 'Desenho do BJJ Evolução', offline: true, drawn: true, static: true };
  const ph = repdbPhotos(ex.id);
  if (ph) return { photos: ph, caption: REPDB[ex.id][1], source: 'RepDB', offline: true, licensed: true };
  return neutralMedia(ex);
}
/** Animação de 2 quadros (início ↔ fim), como um gif leve. */
export function animatedPhoto(ref, cls = '') {
  if (!ref) return '';
  if (ref.svg) return `<div class="anim drawn ${cls}">${ref.svg}</div>`;
  const rp = ref.offline ? '' : ' referrerpolicy="no-referrer"';
  if (ref.photos.length < 2) return `<div class="anim ${cls}"><img src="${ref.photos[0]}" alt="${escH(ref.caption)}" loading="lazy" decoding="async"${rp}></div>`;
  return `<div class="anim two ${cls}" role="img" aria-label="${escH(ref.caption)}: início e fim do movimento"><img src="${ref.photos[0]}" alt="" loading="lazy" decoding="async"${rp}><img src="${ref.photos[1]}" alt="" loading="lazy" decoding="async"${rp}></div>`;
}
const CREDIT = '<a href="https://repdb.co" target="_blank" rel="noopener noreferrer">Exercise data by RepDB (repdb.co)</a>';
function repdbPair(id, second) {
  const ph = repdbPhotos(id); if (!ph) return '';
  const cap = REPDB[id][1], labels = ph.length > 1 ? ['Início', 'Fim'] : ['Posição'];
  const imgs = ph.map((src, i) => `<figure class="rep-frame"><img src="${src}" alt="${escH(cap)}: ${labels[i].toLowerCase()}" loading="lazy" decoding="async" width="512" height="512"><figcaption><span class="illu-num">${i + 1}</span> ${labels[i]}</figcaption></figure>`).join('');
  const body = `<div class="rep-pair${ph.length > 1 ? '' : ' one'}">${imgs}</div><p class="tiny muted">${escH(cap)}. Ilustração ${CREDIT}, guardada no app e disponível sem internet.</p>`;
  return second
    ? `<details class="more rep-more"><summary>Ver outra ilustração (RepDB)</summary>${body}</details>`
    : `<div class="real-demo"><div class="eyebrow">Como fazer · início e fim</div>${body}</div>`;
}
export function imagesHtml(ex) {
  const il = ILLU[ex.id];
  if (il) return playerHtml(ex.id, il) + repdbPair(ex.id, true);
  const rep = repdbPair(ex.id, false);
  const mat = MAT_EXTRA[ex.id] ? `<div class="illu-mat"><span aria-hidden="true">🥋</span><div><strong>No jiu-jitsu</strong><p>${escH(MAT_EXTRA[ex.id])}</p></div></div>` : '';
  if (rep) return rep + mat;
  const n = neutralMedia(ex);
  return `<div class="real-demo"><div class="eyebrow">Estudo do movimento</div>${animatedPhoto(n, 'big')}<p class="tiny muted">Cartão original do BJJ Evolução. Não representa a execução.</p></div>` + mat;
}
/** Diagramas antigos de 3 quadros foram substituídos pelas animações. Mantido por compatibilidade. */
export function bjjDiagram() { return ''; }
/** O que o exercício melhora no jiu-jitsu (texto curto), para listas e plano. */
export function matText(ex) { return ILLU[ex.id]?.mat || MAT_EXTRA[ex.id] || ''; }
