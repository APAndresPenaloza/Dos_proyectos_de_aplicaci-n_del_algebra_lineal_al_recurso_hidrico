// node --test pruebas/navegador.test.js   ·   Lo que solo se ve en un navegador. Usa Playwright si está instalado; si no, estas pruebas se saltan.
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), http = require('node:http'), path = require('node:path'), { execSync } = require('node:child_process');
const RAIZ = path.join(__dirname, '..'), TIPO = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2', '.woff': 'font/woff', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.wasm': 'application/wasm', '.webmanifest': 'application/manifest+json' };
const chromium = (() => { for (const f of [() => require('playwright'), () => require(path.join(execSync('npm root -g', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(), 'playwright'))]) try { return f().chromium; } catch (e) { /* no está */ } return null; })();
const op = { skip: chromium ? false : 'no está Playwright', timeout: 240000 };
let nav, srv, base;
test.before(async () => {
  if (!chromium) return;
  srv = http.createServer((q, s) => { const f = path.join(RAIZ, decodeURIComponent(q.url.replace(/[?#].*$/, '')).replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => { s.writeHead(e ? 404 : 200, { 'Content-Type': TIPO[path.extname(f)] || 'application/octet-stream' }); s.end(d); }); });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r)); base = `http://127.0.0.1:${srv.address().port}/`;
  nav = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
});
test.after(async () => { if (nav) await nav.close(); if (srv) srv.close(); });
// Sin tarjeta gráfica, dibujar cada cuadro en 3D es lento. Solo pintan las pruebas que lo piden; en las demás la página corre completa, pero sin dibujar.
const SIN_PINTAR = ';{ const R = THREE.WebGLRenderer; THREE.WebGLRenderer = function (o) { const r = new R(o); r.render = () => {}; return r; }; }';
/** Abre una dirección del sitio en un navegador limpio. Anota en p.errores todo lo que falle. */
const abrir = async (ruta = '', { ancho = 1280, alto = 850, antes, pintar = false } = {}) => {
  const c = await nav.newContext({ viewport: { width: ancho, height: alto } }), p = await c.newPage(); p.errores = [];
  if (!pintar) await c.route(/three\.min\.js/, (r) => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(path.join(RAIZ, decodeURIComponent(new URL(r.request().url()).pathname)), 'utf8') + SIN_PINTAR }));
  p.on('pageerror', (e) => p.errores.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') p.errores.push(m.text()); }); p.on('response', (r) => { if (r.status() >= 400) p.errores.push(`${r.status()} ${r.url()}`); });
  if (antes) await antes(p); await p.goto(base + ruta); return p;
};
const cerrar = (p) => p.context().close();

const lista = (p) => p.waitForFunction(() => globalThis.SIM && SIM.validacion && SIM.actual(), null, { timeout: 60000 });
const MODULOS = ['red', 'gj', 'sol', 'ene', 'lag', 'det', 'inv', 'sen', 'datos', 'rep'];
/** Lo que se lee en la pantalla, sin las fórmulas ya dibujadas. */
const texto = (p) => p.evaluate(() => { const c = document.querySelector('#contenido').cloneNode(true); c.querySelectorAll('.katex, script, style').forEach((x) => x.remove()); return c.textContent; });

test('FR-001: al abrir muestra cuántos resultados de la guía reproduce', op, async () => { const p = await abrir('', { pintar: true }); await lista(p); assert.match(await p.textContent('#franja-val'), /41 de 41 comprobaciones correctas/); assert.deepEqual(p.errores, []); await cerrar(p); });
test('FR-004: en época seca la página explica por qué no hay solución y ofrece los dos ajustes', op, async () => { const p = await abrir('#sim=1&m=red&esc=seca'); await lista(p); assert.match(await p.textContent('#mando'), /Sistema inconsistente/); await p.click('text=Racionar demanda λ'); assert.equal(await p.evaluate(() => SIM.p1calc().an.consistente), true); await cerrar(p); });
test('FR-011: cada dato dice si es real o supuesto, con su fuente', op, async () => {
  const p = await abrir('#sim=1&m=datos'); await lista(p); const filas = await p.evaluate(() => [...document.querySelectorAll('#ancho .etq')].map((e) => { const f = e.closest('tr'); return f ? [...f.cells].map((c) => c.textContent.trim()) : null; }).filter(Boolean)); assert.ok(filas.length >= 14); for (const f of filas) { assert.equal(f.length, 3); assert.match(f[1], /^(Dato real|Supuesto \d|Supuesto de la aplicación|Suma calculada|Cálculo|Calibración|Hipotéticos|Extensión de la aplicación|Valor de ejemplo)/); assert.ok(f[2].length > 8, f[0]); } assert.match(await texto(p), /Referencias/); await cerrar(p);
});
test('FR-012: un enlace reabre la misma simulación, también en la misma pestaña', op, async () => {
  const estado = (p) => p.evaluate(() => JSON.stringify([SIM.est, SIM.p1, SIM.p2])), casos = ['sim=1&m=sol&esc=pozos&t=60&u=20&w=10', 'sim=1&m=gj&iq5=1&piv=parcial', 'sim=1&m=ene&cap=300&r=0.01,0.008,0.012,0.03,0.02,0.006,0.009,0.011,0.007&ve=pie', 'sim=2&m=sen&r=0.5&a=0.3&Q=50&fk=0.7&sx=alfa', 'sim=2&m=det&r=1&W=50&Wj=3&dm=cramer'];
  for (const h of casos) { const p = await abrir(`#${h}`); await lista(p); const e1 = await estado(p), h1 = await p.evaluate(() => location.hash); const q = await abrir(h1); await lista(q); assert.equal(await estado(q), e1, h); assert.deepEqual([...new URLSearchParams(h1.slice(1)).keys()], [...new URLSearchParams(h).keys()], h); await cerrar(p); await cerrar(q); }
  const p = await abrir(); await lista(p); await p.evaluate(() => { location.hash = '#sim=2&m=det&r=0.5&dm=cramer'; }); await p.waitForFunction(() => globalThis.SIM && SIM.actual() && SIM.actual().id === 'det' && SIM.p2.r === 0.5); await cerrar(p);
});
test('FR-012: un racionamiento que equilibra sigue equilibrado al abrir el enlace', op, async () => { for (const h of ['esc=seca&aj=racionar', 'esc=seca&aj=racionar&lam=0.33898', 'esc=lluvias&aj=producir', 'esc=secaPozos&aj=racionar']) { const p = await abrir(`#sim=1&m=red&${h}`); await lista(p); const q = await abrir(await p.evaluate(() => location.hash)); await lista(q); assert.equal(await q.evaluate(() => SIM.p1calc().an.consistente), true, h); await cerrar(p); await cerrar(q); } });
test('FR-012: lo que no se entiende de un enlace se ignora', op, async () => { for (const h of ['sim=1&m=red&cap=abc', 'sim=1&m=red&t=1e99', 'sim=1&m=red&t=%E0%A4%A', 'sim=1&m=noexiste', 'sim=2&m=lag&E=1,2,3', 'sim=2&m=det&dm=zz&r=-4']) { const p = await abrir(`#${h}`); await lista(p); assert.deepEqual([...new URLSearchParams(await p.evaluate(() => location.hash.slice(1))).keys()], ['sim', 'm'], h); assert.doesNotMatch(await texto(p), /NaN|undefined/); assert.deepEqual(p.errores, [], h); await cerrar(p); } });
test('FR-013: el informe trae lo elegido y un QR por proyecto, sin nombres en el enlace', op, async () => {
  const p = await abrir('#sim=2&m=rep&r=0.5'); await lista(p); await p.getByLabel('Autores').fill('Nombre Reservado'); await p.evaluate(() => document.querySelectorAll('#ancho input[type=checkbox]:checked').forEach((c) => c.click())); await p.getByLabel('P2 · Determinante y Cramer').check(); await p.click('text=Crear informe con QR'); await p.waitForFunction(() => document.querySelector('#informe-imp').textContent.includes('Nombre Reservado'), null, { timeout: 60000 });
  const t = await p.textContent('#informe-imp'); assert.match(t, /P2 · Determinante y Cramer/); assert.doesNotMatch(t, /P1 · Gauss/); assert.equal(await p.locator('#informe-imp .qr svg').count(), 2); const l = await p.evaluate(() => [...document.querySelector('#informe-imp > p:last-child').childNodes].map((n) => n.textContent).filter((x) => x.startsWith('http'))); assert.equal(l.length, 2); for (const u of l) assert.doesNotMatch(decodeURIComponent(u), /Reservado/); assert.match(l[1], /sim=2&m=lag&r=0\.5/); assert.deepEqual(p.errores, []); await cerrar(p);
});
test('FR-014: el recorrido guiado tiene dieciséis pasos y se puede pausar, avanzar y dejar', op, async () => {
  const p = await abrir(); await lista(p); assert.equal(await p.evaluate(() => SIM.recorrido.PASOS.length), 16); await p.click('#btn-recorrido'); assert.equal(await p.textContent('#sub-n'), '1 / 16'); await p.click('#sub-pausa'); assert.equal(await p.textContent('#sub-pausa'), 'Seguir'); for (let i = 2; i <= 16; i++) { await p.evaluate(() => document.querySelector('#sub-sig').click()); assert.equal(await p.textContent('#sub-n'), `${i} / 16`); } await p.keyboard.press('Escape'); assert.ok(await p.locator('#subtitulo').isHidden()); assert.deepEqual(p.errores, []); await cerrar(p);
});
test('FR-015: funciona con doble clic en la copia descargada', op, async () => { const c = await nav.newContext({ offline: true }), p = await c.newPage(), mal = []; p.on('pageerror', (e) => mal.push(String(e))); await p.goto(require('node:url').pathToFileURL(path.join(RAIZ, 'index.html')).href); await lista(p); assert.match(await p.textContent('#franja-val'), /41 de 41/); assert.deepEqual(mal, []); await c.close(); });
test('FR-017: en un celular nada se sale de la pantalla', op, async () => {
  const p = await abrir('', { ancho: 390, alto: 800 }), ancho = () => p.evaluate(() => document.documentElement.scrollWidth); await lista(p); for (const m of MODULOS) { await p.evaluate((x) => SIM.cambiar(x), m); assert.ok(await ancho() <= 391, `${m}: ${await ancho()}`); assert.doesNotMatch(await texto(p), /NaN|undefined|\\[a-z]+\{/, m); } await p.goto(`${base}manual.html`); assert.ok(await ancho() <= 391, 'manual'); assert.deepEqual(p.errores, []); await cerrar(p);
});
