/** Motor das ilustrações animadas dos exercícios — arte original do BJJ Evolução (MIT).
 * Figura de perfil desenhada por cinemática direta: cada pose é um conjunto de ângulos
 * (graus, 0 = direita, 90 = para baixo) e o comprimento dos segmentos é sempre o mesmo,
 * então braços e pernas não "esticam" entre um quadro e outro. Os quadros-chave são
 * interpolados suavemente, como um GIF leve, e funcionam offline.
 */
export const VIEW_W = 360, VIEW_H = 230, FLOOR = 204;
const L = { torso: 54, neck: 7, head: 11, uarm: 30, farm: 27, hand: 6, thigh: 42, shin: 40, foot: 14 };
const W = { torso: 26, uarm: 11, farm: 9, thigh: 16, shin: 12, foot: 7, neck: 9 };
export const C = {
  near: '#bdf07e', far: '#6f9b4f', torso: '#a6dc6c', line: '#0c1611', belt: '#151515',
  accent: '#f6a55a', good: '#8fe3a6', bad: '#ff7a7a', prop: '#8fae95', propFill: '#3d5a48',
  floor: '#3d5a48', mat: '#1d3428', text: '#eef5ea', glow: '#f6a55a'
};
const rad = a => a * Math.PI / 180;
const dir = a => [Math.cos(rad(a)), Math.sin(rad(a))];
const add = (p, a, l) => { const d = dir(a); return [p[0] + d[0] * l, p[1] + d[1] * l]; };
const r1 = n => Math.round(n * 10) / 10;
const pt = p => `${r1(p[0])} ${r1(p[1])}`;

/** Cinemática inversa de dois segmentos: devolve [ângulo1, ângulo2] para a ponta chegar em `to`.
 * bend = 1 ou -1 escolhe para que lado a articulação do meio dobra. */
function ik2(root, to, l1, l2, bend = 1) {
  const dx = to[0] - root[0], dy = to[1] - root[1];
  let d = Math.hypot(dx, dy); const base = Math.atan2(dy, dx) * 180 / Math.PI;
  d = Math.min(Math.max(d, Math.abs(l1 - l2) + .01), l1 + l2 - .01);
  const a = Math.acos((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)) * 180 / Math.PI;
  const a1 = base - a * bend;
  const e = add(root, a1, l1);
  const a2 = Math.atan2(to[1] - e[1], to[0] - e[0]) * 180 / Math.PI;
  return [a1, a2];
}
/** Converte membros descritos por alvo ({to:[x,y], bend, end}) em ângulos. */
export function toFK(pose) {
  const needs = ['A', 'B', 'P', 'Q'].some(k => pose[k] && !Array.isArray(pose[k]));
  if (!needs) return pose;
  const o = { ...pose };
  const H = [pose.x ?? 180, pose.y ?? 120], S0 = add(H, pose.t, L.torso), fr = pose.f === 0;
  for (const k of ['A', 'B']) { const v = pose[k]; const S = fr ? [S0[0] + (k === 'A' ? -12 : 12), S0[1] + 2] : S0; if (v && !Array.isArray(v)) { const [a1, a2] = ik2(S, v.to, L.uarm, L.farm + L.hand * .5, v.bend ?? 1); o[k] = [a1, a2, v.end ?? a2]; } }
  for (const k of ['P', 'Q']) { const v = pose[k]; const Hh = fr ? [H[0] + (k === 'P' ? -8 : 8), H[1]] : H; if (v && !Array.isArray(v)) { const [a1, a2] = ik2(Hh, v.to, L.thigh, L.shin, v.bend ?? 1); o[k] = [a1, a2, v.foot ?? (a2 - 90 * (pose.f || 1))]; } }
  if (pose.y !== undefined && o.floor === undefined) o.floor = false;
  return o;
}
/** Calcula os pontos do corpo de uma pose. */
export function solve(pose0) {
  const pose = toFK(pose0);
  const f = pose.f ?? 1;
  const H = [pose.x ?? 180, pose.y ?? 120];
  const S = add(H, pose.t, L.torso);
  const u = pose.t + (pose.hd || 0);
  const N = add(S, u, L.neck);
  const Hd = add(S, u, L.neck + L.head);
  const front = f === 0;
  const rootA = front ? [S[0] - 12, S[1] + 2] : [...S], rootB = front ? [S[0] + 12, S[1] + 2] : [...S];
  const arm = (a, R) => { const e = add(R, a[0], L.uarm); const w = add(e, a[1], L.farm); const h = add(w, a[2] ?? a[1], L.hand); return { e, w, h }; };
  const hipP = front ? [H[0] - 8, H[1]] : [...H], hipQ = front ? [H[0] + 8, H[1]] : [...H];
  const leg = (q, R) => {
    const k = add(R, q[0], L.thigh); const a = add(k, q[1], L.shin);
    const fa = q[2] ?? (q[1] - 90 * (f || 1)); const t = add(a, fa, front ? 8 : L.foot); return { k, a, t, r: R };
  };
  const A = arm(pose.A, rootA), B = arm(pose.B, rootB); A.r = rootA; B.r = rootB;
  const pts = { H, S, N, Hd, f, u, curve: pose.curve || 0, A, B, P: leg(pose.P, hipP), Q: leg(pose.Q, hipQ) };
  // Ancora: por padrão, o ponto mais baixo do corpo encosta no chão.
  let dx = 0, dy = 0;
  if (pose.pin) {
    const cur = jointOf(pts, pose.pin[0]);
    dx = pose.pin[1] - cur[0]; dy = pose.pin[2] - cur[1];
  } else if (pose.floor !== false) {
    const low = Math.max(
      H[1] + 11, S[1] + 12, Hd[1] + L.head,
      ...['A', 'B'].flatMap(k => [pts[k].e[1] + 5, pts[k].w[1] + 4, pts[k].h[1] + 4]),
      ...['P', 'Q'].flatMap(k => [pts[k].k[1] + 7, pts[k].a[1] + 5, pts[k].t[1] + 4])
    );
    dy = (pose.ground ?? FLOOR) - low;
  }
  if (dx || dy) shift(pts, dx, dy);
  return pts;
}
function shift(o, dx, dy) {
  for (const k of Object.keys(o)) {
    const v = o[k];
    if (Array.isArray(v) && typeof v[0] === 'number') { v[0] += dx; v[1] += dy; }
    else if (v && typeof v === 'object') shift(v, dx, dy);
  }
}
export function jointOf(pts, name) {
  const m = { hip: pts.H, shoulder: pts.S, head: pts.Hd, neck: pts.N,
    elbowA: pts.A.e, wristA: pts.A.w, handA: pts.A.h, elbowB: pts.B.e, wristB: pts.B.w, handB: pts.B.h,
    kneeP: pts.P.k, ankleP: pts.P.a, toeP: pts.P.t, kneeQ: pts.Q.k, ankleQ: pts.Q.a, toeQ: pts.Q.t };
  return m[name] || pts.H;
}

const seg = (a, b, w, col) => `<path d="M ${pt(a)} L ${pt(b)}" stroke="${C.line}" stroke-width="${w + 4}"/><path d="M ${pt(a)} L ${pt(b)}" stroke="${col}" stroke-width="${w}"/>`;
function limbArm(S0, a, col) {
  const S = a.r || S0;
  return `<path d="M ${pt(S)} L ${pt(a.e)} L ${pt(a.w)}" stroke="${C.line}" stroke-width="${W.uarm + 4}"/>`
    + seg(S, a.e, W.uarm, col) + seg(a.e, a.w, W.farm, col)
    + `<circle cx="${r1(a.h[0] * .55 + a.w[0] * .45)}" cy="${r1(a.h[1] * .55 + a.w[1] * .45)}" r="5.6" fill="${col}" stroke="${C.line}" stroke-width="2"/>`;
}
function limbLeg(H0, q, col) {
  const H = q.r || H0;
  return `<path d="M ${pt(H)} L ${pt(q.k)} L ${pt(q.a)} L ${pt(q.t)}" stroke="${C.line}" stroke-width="${W.thigh + 4}"/>`
    + seg(H, q.k, W.thigh, col) + seg(q.k, q.a, W.shin, col) + seg(q.a, q.t, W.foot, col);
}
/** SVG da figura. opt.ghost desenha em transparência (pose anterior). opt.who: cor principal. */
export function figureSvg(pts, opt = {}) {
  const { H, S, N, Hd, f, u } = pts;
  const near = opt.near || C.near, far = opt.far || (f === 0 ? C.near : C.far), torso = opt.torso || C.torso;
  const tang = Math.atan2(S[1] - H[1], S[0] - H[0]) * 180 / Math.PI;
  const perp = tang + 90;
  // curvatura do tronco (costas arredondadas ou arqueadas): ponto de controle deslocado
  let nrm = dir(perp); if (Math.abs(nrm[1]) < .25) nrm = [-(f || 1), 0]; else if (nrm[1] > 0) nrm = [-nrm[0], -nrm[1]];
  const cv = pts.curve || 0, mid = [(H[0] + S[0]) / 2 + nrm[0] * cv, (H[1] + S[1]) / 2 + nrm[1] * cv];
  const tpath = cv ? `M ${pt(H)} Q ${pt(mid)} ${pt(S)}` : `M ${pt(H)} L ${pt(S)}`;
  const bA = add(H, tang, 10);
  const bw = f === 0 ? 17 : 13.5;
  const b1 = add(bA, perp, bw), b2 = add(bA, perp, -bw);
  const face = u + 90 * (f || 0);
  const nose = add(Hd, face, L.head + 2.5), eye = add(add(Hd, face, 5), u, 2.5);
  const hair = add(Hd, face + 180, 3);
  const headDetail = f === 0
    ? `<circle cx="${r1(Hd[0] - 4)}" cy="${r1(Hd[1] - 1)}" r="1.8" fill="${C.line}"/><circle cx="${r1(Hd[0] + 4)}" cy="${r1(Hd[1] - 1)}" r="1.8" fill="${C.line}"/>`
    : `<circle cx="${r1(hair[0])}" cy="${r1(hair[1])}" r="${L.head - 2.5}" fill="#2e3b2c" opacity=".55"/><circle cx="${r1(nose[0])}" cy="${r1(nose[1])}" r="3" fill="${near}" stroke="${C.line}" stroke-width="1.6"/><circle cx="${r1(eye[0])}" cy="${r1(eye[1])}" r="1.8" fill="${C.line}"/>`;
  const tw = f === 0 ? W.torso + 8 : W.torso;
  const g = [
    limbArm(S, pts.B, far), limbLeg(H, pts.Q, far),
    `<path d="${tpath}" stroke="${C.line}" stroke-width="${tw + 4}"/><path d="${tpath}" stroke="${torso}" stroke-width="${tw}"/>`,
    `<path d="M ${pt(b1)} L ${pt(b2)}" stroke="${C.belt}" stroke-width="6" stroke-linecap="butt"/>`,
    seg(S, N, W.neck, torso),
    `<circle cx="${r1(Hd[0])}" cy="${r1(Hd[1])}" r="${L.head + 2}" fill="${C.line}"/><circle cx="${r1(Hd[0])}" cy="${r1(Hd[1])}" r="${L.head}" fill="${near}"/>`,
    headDetail,
    limbLeg(H, pts.P, near), limbArm(S, pts.A, near)
  ];
  return `<g fill="none" stroke-linecap="round" stroke-linejoin="round"${opt.ghost ? ' opacity=".22"' : ''}>${g.join('')}</g>`;
}

/* ---------- interpolação ---------- */
const lerp = (a, b, t) => a + (b - a) * t;
const lerpAng = (a, b, t) => { let d = ((b - a + 540) % 360) - 180; return a + d * t; };
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
export function blend(p0, p1, t) {
  p0 = toFK(p0); p1 = toFK(p1);
  const o = { ...p1 };
  for (const k of ['x', 'y', 'ground']) if (p0[k] !== undefined && p1[k] !== undefined) o[k] = lerp(p0[k], p1[k], t);
  o.t = lerpAng(p0.t, p1.t, t); o.hd = lerpAng(p0.hd || 0, p1.hd || 0, t); o.curve = lerp(p0.curve || 0, p1.curve || 0, t);
  for (const k of ['A', 'B', 'P', 'Q']) {
    const a = p0[k], b = p1[k];
    o[k] = b.map((v, i) => a[i] === undefined || v === undefined ? v : lerpAng(a[i], v, t));
  }
  if (p0.pin && p1.pin && p0.pin[0] === p1.pin[0]) o.pin = [p1.pin[0], lerp(p0.pin[1], p1.pin[1], t), lerp(p0.pin[2], p1.pin[2], t)];
  if (p0.props || p1.props) o.props = t < .5 ? p0.props : p1.props;
  return o;
}

/* ---------- acessórios (props) ---------- */
function arrowSvg(a, col = C.accent) {
  // a: [x1,y1,x2,y2, curva opcional]
  const [x1, y1, x2, y2, c = 0] = a;
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, ang = Math.atan2(y2 - y1, x2 - x1);
  const cx = mx - Math.sin(ang) * c, cy = my + Math.cos(ang) * c;
  const end = Math.atan2(y2 - cy, x2 - cx), l = 10;
  const h1 = [x2 - l * Math.cos(end - .5), y2 - l * Math.sin(end - .5)], h2 = [x2 - l * Math.cos(end + .5), y2 - l * Math.sin(end + .5)];
  return `<g stroke="${C.line}" stroke-width="8" fill="none" stroke-linecap="round" stroke-linejoin="round" opacity=".7"><path d="M ${x1} ${y1} Q ${r1(cx)} ${r1(cy)} ${x2} ${y2}"/><path d="M ${pt(h1)} L ${x2} ${y2} L ${pt(h2)}"/></g>`
    + `<g stroke="${col}" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M ${x1} ${y1} Q ${r1(cx)} ${r1(cy)} ${x2} ${y2}"/><path d="M ${pt(h1)} L ${x2} ${y2} L ${pt(h2)}"/></g>`;
}
export { arrowSvg };
const glow = p => `<circle cx="${r1(p[0])}" cy="${r1(p[1])}" r="15" fill="${C.glow}" opacity=".28"/><circle cx="${r1(p[0])}" cy="${r1(p[1])}" r="9" fill="none" stroke="${C.glow}" stroke-width="2" opacity=".75"/>`;
/** Acessórios que acompanham o corpo (elástico, toalha, halteres). */
function dynProps(list, pts) {
  return (list || []).map(p => {
    const J = n => typeof n === 'string' ? jointOf(pts, n) : (n && n.j) ? (q => [q[0] + (n.dx || 0), q[1] + (n.dy || 0)])(jointOf(pts, n.j)) : n;
    if (p.k === 'band') { const a = J(p.from), b = J(p.to); return `<path d="M ${pt(a)} L ${pt(b)}" stroke="${p.col || '#e5735f'}" stroke-width="4" stroke-linecap="round"/>`; }
    if (p.k === 'rope') { const ps = p.pts.map(J); return `<path d="M ${ps.map(pt).join(' L ')}" stroke="${p.col || '#e8e1cf'}" stroke-width="${p.w || 6}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`; }
    if (p.k === 'db') { const c = J(p.at); const a = p.ang || 0; const e1 = add(c, a, 11), e2 = add(c, a + 180, 11);
      return `<path d="M ${pt(e1)} L ${pt(e2)}" stroke="#9fb4a3" stroke-width="4"/><path d="M ${pt(add(e1, a, 0))} L ${pt(add(e1, a, -6))}" stroke="#55665a" stroke-width="12" stroke-linecap="round"/><path d="M ${pt(e2)} L ${pt(add(e2, a, 6))}" stroke="#55665a" stroke-width="12" stroke-linecap="round"/>`; }
    if (p.k === 'glow') return J(p.at) ? glow(J(p.at)) : '';
    if (p.k === 'belly') { const c = J(p.at); return `<ellipse cx="${r1(c[0])}" cy="${r1(c[1])}" rx="${p.rx}" ry="${p.ry}" fill="none" stroke="${C.accent}" stroke-width="3" stroke-dasharray="5 4"/>`; }
    return '';
  }).join('');
}

/** Monta o SVG de um quadro (pose interpolada). */
export function frameSvg(il, pose, opts = {}) {
  const pts = solve(pose);
  const front = dynProps(pose.front ?? il.front, pts), back = dynProps(pose.back ?? il.back, pts);
  const ghost = opts.ghost ? figureSvg(solve(opts.ghost), { ghost: true }) : '';
  const arrows = (opts.arrows || []).map(a => arrowSvg(a)).join('');
  return ghost + back + figureSvg(pts, opts.bad ? { near: '#f1b0a6', far: '#a5665e', torso: '#e1998d' } : {}) + front + arrows;
}
/** Fundo + abertura do grupo com zoom (il.zoom = [cx, cy, escala]). Feche com '</g>'. */
export function sceneSvg(il) {
  const floor = il.noFloor ? '' : `<rect x="-200" y="${FLOOR}" width="${VIEW_W + 400}" height="40" fill="${C.mat}"/><path d="M -200 ${FLOOR} L ${VIEW_W + 200} ${FLOOR}" stroke="${C.floor}" stroke-width="3" stroke-linecap="round"/>`;
  const z = il.zoom; const tf = z ? ` transform="translate(${VIEW_W / 2} ${VIEW_H / 2}) scale(${z[2]}) translate(${-z[0]} ${-z[1]})"` : '';
  return `<rect x="0" y="0" width="${VIEW_W}" height="${VIEW_H}" fill="#14231c"/><g><g${tf}>` + floor + (il.scene || '');
}
export const SCENE_END = '</g></g>';

/* ---------- player ---------- */
const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const REGISTRY = new Map();
const TIMING = { move: 1100, hold: 900 };
function staticFrame(il, k, extra = {}) {
  const key = il.keys[k];
  return `<svg viewBox="0 0 ${VIEW_W} ${VIEW_H}" aria-hidden="true" focusable="false">${sceneSvg(il)}${frameSvg(il, key.pose, { arrows: key.arrows, ...extra })}${SCENE_END}</svg>`;
}
/** Miniatura estática (um quadro) para listas e treino. */
export function thumbSvg(il, k) {
  const i = k ?? (il.thumb ?? Math.min(1, il.keys.length - 1));
  return `<svg class="draw-svg" viewBox="0 0 ${VIEW_W} ${VIEW_H}" role="img" aria-label="${esc(il.title)}">${sceneSvg(il)}${frameSvg(il, il.keys[i].pose)}${SCENE_END}</svg>`;
}
/** HTML completo: animação principal + passos numerados com quadros + erro comum. */
export function playerHtml(id, il, opts = {}) {
  REGISTRY.set(id, il);
  const n = il.keys.length;
  const steps = il.keys.map((k, i) => `<li class="illu-step${i === 0 ? ' on' : ''}" data-illu-k="${i}"><button type="button" class="illu-step-btn" data-illu-act="go" data-illu-k="${i}" aria-label="Ver passo ${i + 1}: ${esc(k.label)}">${staticFrame(il, i)}<span class="illu-num">${i + 1}</span></button><span class="illu-step-txt">${esc(k.label)}</span></li>`).join('');
  const mistake = il.mistake ? `<div class="illu-mistake"><div class="illu-mistake-fig"><span class="illu-x" aria-hidden="true">✗</span>${staticFrame({ ...il, keys: [{ pose: il.mistake.pose }] }, 0, { bad: true })}</div><div><strong>Erro comum (figura vermelha)</strong><p>${esc(il.mistake.text)}</p>${il.mistake.fix ? `<p class="illu-fix"><strong>Corrija:</strong> ${esc(il.mistake.fix)}</p>` : ''}</div></div>` : '';
  const mat = il.mat ? `<div class="illu-mat"><span aria-hidden="true">🥋</span><div><strong>No jiu-jitsu</strong><p>${esc(il.mat)}</p></div></div>` : '';
  const tips = il.tips?.length ? `<ul class="illu-tips">${il.tips.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : '';
  return `<figure class="illu" data-illu-id="${esc(id)}" data-illu-k="0" data-illu-playing="1">`
    + `<div class="illu-stage"><svg class="illu-svg" viewBox="0 0 ${VIEW_W} ${VIEW_H}" role="img" aria-label="Animação: ${esc(il.title)}. ${n} passos: ${esc(il.keys.map((k, i) => (i + 1) + ', ' + k.label).join('; '))}">${sceneSvg(il)}<g class="illu-dyn">${frameSvg(il, il.keys[0].pose, { arrows: il.keys[0].arrows })}</g>${SCENE_END}</svg>`
    + `<span class="illu-badge" aria-hidden="true">1/${n}</span>${il.view ? `<span class="illu-view">${esc(il.view)}</span>` : ''}</div>`
    + `<figcaption class="illu-cap" aria-live="off"><span class="illu-cap-num">1</span><span class="illu-cap-txt">${esc(il.keys[0].label)}</span></figcaption>`
    + `<div class="illu-ctrl"><button type="button" class="btn secondary small-btn" data-illu-act="prev" aria-label="Passo anterior">‹ Anterior</button><button type="button" class="btn small-btn" data-illu-act="toggle" aria-label="Pausar animação">⏸ Pausar</button><button type="button" class="btn secondary small-btn" data-illu-act="next" aria-label="Próximo passo">Próximo ›</button></div>`
    + `<ol class="illu-steps" aria-label="Passo a passo">${steps}</ol>${tips}${mistake}${mat}`
    + `<p class="tiny muted">Ilustração original do BJJ Evolução, de perfil e fora de escala. ${il.note ? esc(il.note) + ' ' : ''}Funciona sem internet.</p></figure>`;
}

/* Animação: um laço só para todas as figuras na tela. */
const state = new WeakMap();
function reduceMotion() { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } }
function setStep(fig, il, k) {
  fig.dataset.illuK = String(k);
  fig.querySelector('.illu-badge') && (fig.querySelector('.illu-badge').textContent = `${k + 1}/${il.keys.length}`);
  const cap = fig.querySelector('.illu-cap'); if (cap) { cap.querySelector('.illu-cap-num').textContent = String(k + 1); cap.querySelector('.illu-cap-txt').textContent = il.keys[k].label; }
  fig.querySelectorAll('.illu-step').forEach(li => li.classList.toggle('on', li.dataset.illuK === String(k)));
}
function draw(fig, il, pose, arrows, ghost) {
  const g = fig.querySelector('.illu-dyn'); if (g) g.innerHTML = frameSvg(il, pose, { arrows, ghost });
}
function tick(now) {
  const figs = typeof document !== 'undefined' ? document.querySelectorAll('figure.illu[data-illu-id]') : [];
  for (const fig of figs) {
    const il = REGISTRY.get(fig.dataset.illuId); if (!il) continue;
    let s = state.get(fig);
    if (!s) { s = { k: 0, t0: now, playing: !reduceMotion() }; state.set(fig, s); syncBtn(fig, s); if (!s.playing) { draw(fig, il, il.keys[0].pose, il.keys[0].arrows); continue; } }
    if (!s.playing) continue;
    const key = il.keys[s.k], hold = key.hold ?? TIMING.hold, move = key.move ?? TIMING.move;
    const el = now - s.t0;
    const nextK = (s.k + 1) % il.keys.length;
    if (el < hold) { if (!s.held) { draw(fig, il, key.pose, key.arrows, il.ghost ? il.keys[0].pose : null); s.held = true; } continue; }
    const tt = il.keys[nextK].cut ? 1 : Math.min(1, (el - hold) / move);
    draw(fig, il, blend(key.pose, il.keys[nextK].pose, ease(tt)), null, il.ghost ? il.keys[0].pose : null);
    if (tt >= 1) { s.k = nextK; s.t0 = now; s.held = false; setStep(fig, il, s.k); }
  }
  schedule(figs.length);
}
let pending = false;
function schedule(active) {
  if (pending || typeof requestAnimationFrame === 'undefined') return; pending = true;
  if (active) requestAnimationFrame(t => { pending = false; tick(t); });
  else setTimeout(() => requestAnimationFrame(t => { pending = false; tick(t); }), 400);
}
function syncBtn(fig, s) {
  const b = fig.querySelector('[data-illu-act="toggle"]'); if (!b) return;
  b.textContent = s.playing ? '⏸ Pausar' : '▶ Animar'; b.setAttribute('aria-label', s.playing ? 'Pausar animação' : 'Iniciar animação');
  fig.dataset.illuPlaying = s.playing ? '1' : '0';
}
function onClick(ev) {
  const btn = ev.target.closest?.('[data-illu-act]'); if (!btn) return;
  const fig = btn.closest('figure.illu'); const il = fig && REGISTRY.get(fig.dataset.illuId); if (!il) return;
  ev.preventDefault();
  let s = state.get(fig) || { k: 0, t0: performance.now(), playing: false }; state.set(fig, s);
  const n = il.keys.length, act = btn.dataset.illuAct;
  if (act === 'toggle') { s.playing = !s.playing; s.t0 = performance.now(); s.held = false; syncBtn(fig, s); if (!s.playing) draw(fig, il, il.keys[s.k].pose, il.keys[s.k].arrows); return; }
  const k = act === 'go' ? Number(btn.dataset.illuK) : act === 'next' ? (s.k + 1) % n : (s.k - 1 + n) % n;
  s.k = Number.isFinite(k) ? k : 0; s.playing = false; s.held = false; syncBtn(fig, s);
  setStep(fig, il, s.k); draw(fig, il, il.keys[s.k].pose, il.keys[s.k].arrows);
}
if (typeof document !== 'undefined' && !globalThis.__illuBound) {
  globalThis.__illuBound = true;
  document.addEventListener('click', onClick);
  schedule(0);
}
