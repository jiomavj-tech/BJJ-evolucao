// Auditoria visual das animações e ilustrações dos 39 exercícios na tela de celular (390 px).
// Gera capturas em visual-audit/ (artefato do CI) e confere: animação anda sozinha, botões de
// passo param no quadro certo, "reduzir movimento" deixa a figura parada, nada vaza da largura
// e nenhuma imagem vem de fora do app.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
const root = 'http://127.0.0.1:8765/';
const browser = await chromium.launch({ headless: true });
try {
  await mkdir('visual-audit', { recursive: true });
  const c = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, serviceWorkers: 'block' });
  const external = [], errors = [];
  const p = await c.newPage();
  p.on('request', r => { if (/^https?:/.test(r.url()) && !r.url().startsWith(root)) external.push(r.url()); });
  p.on('pageerror', e => errors.push(e.message));
  await p.goto(root); await p.waitForFunction(() => document.querySelector('#content')?.innerText.includes('Sua faixa'));
  const ids = await p.evaluate(async () => (await import('/core.mjs')).EXERCISES.map(e => e.id));
  assert.equal(ids.length, 39);
  const open = async id => {
    await p.evaluate(id => { const b = document.createElement('button'); b.dataset.action = 'exercise'; b.dataset.id = id; b.hidden = true; document.querySelector('#content').append(b); b.click(); }, id);
    await p.waitForFunction(id => document.querySelector(`figure.illu[data-illu-id="${id}"], .rep-pair`), id);
  };
  let animated = 0, photos = 0;
  for (const id of ids) {
    await open(id);
    const fig = p.locator('figure.illu').first();
    if (await fig.count()) {
      animated++;
      const before = await fig.locator('.illu-dyn').innerHTML();
      await p.waitForTimeout(2600);
      const after = await fig.locator('.illu-dyn').innerHTML();
      assert.notEqual(before, after, 'a animação anda sozinha: ' + id);
      const steps = await fig.locator('.illu-step-btn').count();
      assert.ok(steps >= 2, id);
      await fig.locator('.illu-step-btn').nth(1).click();
      assert.equal(await fig.getAttribute('data-illu-k'), '1', 'passo 2 selecionado: ' + id);
      assert.equal(await fig.getAttribute('data-illu-playing'), '0');
      assert.match(await fig.locator('.illu-cap-num').innerText(), /^2$/);
      const parado = await fig.locator('.illu-dyn').innerHTML(); await p.waitForTimeout(600);
      assert.equal(await fig.locator('.illu-dyn').innerHTML(), parado, 'pausado fica parado: ' + id);
      await fig.scrollIntoViewIfNeeded();
      await fig.screenshot({ path: `visual-audit/${id}.png` });
    } else {
      photos++;
      const imgs = p.locator('.rep-pair img');
      await imgs.first().scrollIntoViewIfNeeded();
      await p.waitForFunction(() => Array.from(document.querySelectorAll('.rep-pair img')).every(i => i.complete && i.naturalWidth > 0));
      await p.locator('.real-demo').first().screenshot({ path: `visual-audit/${id}.png` });
    }
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'sem rolagem lateral: ' + id);
  }
  assert.ok(animated >= 30, 'animações: ' + animated);
  assert.deepEqual(external, []); assert.deepEqual(errors, []);
  await c.close();
  // Reduzir movimento: figura parada até o usuário pedir.
  const r = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', serviceWorkers: 'block' });
  const q = await r.newPage(); await q.goto(root); await q.waitForFunction(() => document.querySelector('#content')?.innerText.includes('Sua faixa'));
  await q.evaluate(() => { const b = document.createElement('button'); b.dataset.action = 'exercise'; b.dataset.id = 'shrimp'; b.hidden = true; document.querySelector('#content').append(b); b.click(); });
  const f = q.locator('figure.illu').first(); await f.waitFor();
  await q.waitForTimeout(400); const a = await f.locator('.illu-dyn').innerHTML(); await q.waitForTimeout(2600);
  assert.equal(await f.locator('.illu-dyn').innerHTML(), a, 'com movimento reduzido a figura não anda sozinha');
  assert.equal(await f.getAttribute('data-illu-playing'), '0');
  await f.locator('[data-illu-act="next"]').click(); assert.equal(await f.getAttribute('data-illu-k'), '1');
  await r.close();
  console.log(`Visual: ${animated} animações próprias e ${photos} ilustrações RepDB locais em 390 px; passos, pausa, movimento reduzido e zero rede externa conferidos.`);
} finally { await browser.close(); }
