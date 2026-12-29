// node --test pruebas/especificacion.test.js   ·   Que el simulador cumpla su especificación (specs/) y que los documentos digan lo mismo que el código.
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path');
const RAIZ = path.join(__dirname, '..'), leer = (f) => fs.readFileSync(path.join(RAIZ, f), 'utf8'), hay = (f) => fs.existsSync(path.join(RAIZ, f));
const SPECS = fs.readdirSync(path.join(RAIZ, 'specs')).sort(), DOCS = SPECS.flatMap((d) => ['spec', 'plan', 'tasks'].map((x) => `specs/${d}/${x}.md`));
const PRUEBAS = fs.readdirSync(__dirname).filter((f) => f.includes('.test.')).map((f) => path.relative(RAIZ, path.join(__dirname, f)));

test('cada requisito tiene una prueba que lo nombra', () => {
  const ids = SPECS.flatMap((d) => [...leer(`specs/${d}/spec.md`).matchAll(/^- \*\*(FR-\d{3})\*\*/gm)].map((m) => m[1]));
  const citados = new Set(PRUEBAS.flatMap((f) => [...leer(f).matchAll(/\btest\(\s*(['"`])(.*?)\1/g)]).flatMap((m) => m[2].match(/FR-\d{3}/g) || []));
  assert.ok(ids.length, 'no hay requisitos'); assert.equal(new Set(ids).size, ids.length, 'hay números repetidos');
  assert.deepEqual(ids.filter((id) => !citados.has(id)), [], 'requisitos sin prueba'); assert.deepEqual([...citados].filter((id) => !ids.includes(id)), [], 'pruebas de requisitos que no existen');
});
test('la constitución, las especificaciones, los planes y las tareas están completos', () => {
  for (const f of ['.specify/memory/constitution.md', ...DOCS]) assert.doesNotMatch(leer(f), /\[[A-Z][A-Z0-9_ #]{3,}\]|NEEDS CLARIFICATION|ACTION REQUIRED/, f);
});
test('los archivos que nombran los documentos existen', () => {
  for (const f of ['CLAUDE.md', '.specify/memory/constitution.md', ...DOCS]) for (const [, x] of leer(f).matchAll(/`((?:\.?[A-Za-z_][\w-]*\/)+[\w.-]*|[\w-]+\.(?:js|mjs|html|json|md|css|py))`/g)) assert.ok(hay(x), `${f} nombra ${x}, que no existe`);
});
const AL = require('../js/ecuaciones/algebra.js'), P1 = require('../js/ecuaciones/proyecto1.js'), P2 = require('../js/ecuaciones/proyecto2.js'), validar = require('../js/app/validar.js');
const paginas = fs.readdirSync(RAIZ).filter((f) => f.endsWith('.html')).sort(), archivos = (d, ext) => fs.readdirSync(path.join(RAIZ, d), { recursive: true }).map((f) => path.posix.join(d, String(f).replace(/\\/g, '/'))).filter((f) => f.endsWith(ext)).sort();
let semilla = 11; const azar = (a, b) => { semilla = (semilla * 1103515245 + 12345) % 2147483648; return a + (b - a) * (semilla / 2147483648); };
const cerca = (a, b, tol, que) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b)), `${que}: ${a} frente a ${b}`);
const REDES = [{ esc: 'actual' }, { esc: 'pozos' }, { esc: 'seca', ajuste: 'racionar' }, { esc: 'seca', ajuste: 'producir' }, { esc: 'lluvias', ajuste: 'racionar' }, { esc: 'lluvias', ajuste: 'producir' }, { esc: 'secaPozos', ajuste: 'racionar' }].map((o) => { const R = P1.red(o); return { o: JSON.stringify(o), R, an: P1.analizar(R) }; });
const LAGUNAS = Array.from({ length: 60 }, () => P2.modelo({ r: azar(0, 3), alfa: azar(0.05, 0.95), Q: azar(5, 120), fk: azar(0.4, 1.6), W: azar(0, 100), Wj: 1 + Math.floor(azar(0, 3)) }));

test('FR-001: reproduce todos los ejemplos numéricos de la guía y su Tabla 1', () => { const v = validar(); assert.deepEqual(v.detalle.filter((x) => !x.ok).map((x) => x.nombre), []); assert.equal(v.total, 41); for (const e of ['2.12', '2.13', '2.14', '2.15', '3.9', '3.10', '3.11', '3.12']) assert.ok(v.detalle.some((x) => x.nombre.includes(`Ej. ${e} `)), e); assert.equal(v.detalle.filter((x) => x.nombre.startsWith('Tabla 1')).length, 6); });
test('FR-002: JavaScript y Python dan lo mismo, y los resultados guardados son los de hoy', () => {
  const { casos } = JSON.parse(leer('datos/validacion_cruzada.json')); assert.equal(casos.length, 13); for (const c of casos) assert.ok(c.ok && c.diferencia < 1e-12, c.caso);
  const g = JSON.parse(leer('datos/resultados_js.json')); for (const esc of ['actual', 'pozos']) { const R = P1.red({ esc }), an = P1.analizar(R); assert.deepEqual(g.p1[esc].q, P1.mallas(R, an).q, esc); } assert.deepEqual(g.p2.tabla1.map((x) => x.Ce), P2.ESCENARIOS.map((x) => P2.modelo(x.est).Ce));
});
test('FR-003: cualquier reparto que muestra cumple el balance en todos los nodos', () => { for (const { o, R, an } of REDES) for (let k = 0; k < 50; k++) for (const x of P1.residuo(R, P1.caudales(an, [azar(-400, 400), azar(-400, 400), azar(-400, 400)]))) cerca(x, 0, 1e-8, o); });
test('FR-004: si la oferta y la demanda no cierran dice que no hay solución, y racionar o producir lo arregla', () => {
  for (const esc of ['seca', 'lluvias', 'secaPozos']) { assert.equal(P1.analizar(P1.red({ esc })).consistente, false, esc); for (const ajuste of ['racionar', 'producir']) assert.equal(P1.analizar(P1.red({ esc, ajuste })).consistente, true, `${esc} ${ajuste}`); } for (const esc of ['actual', 'pozos']) assert.equal(P1.analizar(P1.red({ esc })).consistente, true, esc);
});
test('FR-005: cada paso de Gauss–Jordan sale del anterior y el último es la forma reducida', () => {
  for (const { o, R } of REDES) for (const pivoteo of ['primero', 'parcial']) {
    let M = AL.aumentar(R.A, R.b); const { R: fin, pasos, pivotes } = AL.rrefPasos(M, R.m, { pivoteo }); assert.ok(pasos.length > 5);
    for (const p of pasos) { M = M.map((f, i) => (p.tipo === 'intercambio' ? (i === p.i ? M[p.j] : i === p.j ? M[p.i] : f) : i !== p.i ? f : p.tipo === 'escalar' ? f.map((x) => x * p.k) : f.map((x, j) => x + p.k * M[p.j][j]))); M.forEach((f, i) => f.forEach((x, j) => cerca(x, p.M[i][j], 1e-9, `${o} ${p.tipo}`))); }
    M.forEach((f, i) => f.forEach((x, j) => cerca(x, fin[i][j], 1e-8, `${o}: final`))); pivotes.forEach((c, i) => fin.forEach((f, k) => assert.equal(Math.round(f[c] * 1e9) / 1e9, k === i ? 1 : 0)));
  }
});
test('FR-006: la región operable solo tiene repartos sin caudales negativos', () => {
  for (const { o, R, an } of REDES) { const r = P1.restricciones(R, an), V = an.libres.length === 3 ? P1.verticesFactibles3(r) : P1.poligonoFactible(r); assert.ok(V.length >= 3, o); const c = V[0].map((_, l) => V.reduce((s, v) => s + v[l], 0) / V.length); for (const v of [...V, c]) for (const q of P1.caudales(an, v)) assert.ok(q >= -1e-6, `${o}: ${q}`); for (const v of V) { const fuera = v.map((x, l) => x + 0.05 * (x - c[l])); assert.ok(P1.caudales(an, fuera).some((q) => q < 0), `${o}: la región debería terminar ahí`); } }
  const R = P1.red({ esc: 'actual', capQ1: 300 }); assert.deepEqual(P1.poligonoFactible(P1.restricciones(R, P1.analizar(R))), []);
});
test('FR-007: la solución por mallas es la de menor energía y cierra la línea piezométrica', () => { for (const { o, R, an } of REDES) { const m = P1.mallas(R, an), F = P1.energia(R, an, m.t); for (let k = 0; k < 20; k++) assert.ok(P1.energia(R, an, m.t.map((x) => x + azar(-60, 60))) >= F, o); for (const c of P1.cargas(R, m.q).cierres) cerca(c, 0, 1e-9, o); } });
test('FR-008: cofactores, Cramer e inversa coinciden y la solución cumple el balance de las tres lagunas', () => {
  for (const m of LAGUNAS) { cerca(AL.cofactores(m.M, 0).reduce((s, c) => s + c.termino, 0), m.D, 1e-9, 'cofactores'); cerca(P2.detCerrado(m.est.r, m.est.alfa, m.beta), m.D, 1e-9, 'forma cerrada'); AL.cramer(m.M, m.w).x.forEach((x, i) => cerca(x, m.c[i], 1e-9, 'Cramer')); AL.aplicar(m.M, m.c).forEach((x, i) => cerca(x, m.w[i], 1e-9, 'Mc = w')); assert.ok(m.D > 0 && m.Minv.flat().every((x) => x >= -1e-12)); }
});
test('FR-009: la animación de las lagunas termina en la solución del sistema', () => { for (const m of LAGUNAS.slice(0, 15)) { const s = P2.dinamica(m, [azar(0, 300), azar(0, 300), azar(0, 300)], 200).serie; s[s.length - 1].c.forEach((x, i) => cerca(x, m.c[i], 1e-3, 'estado final')); } });
test('FR-010: el reparto óptimo y el caudal máximo son los que salen de probar todos', () => {
  for (const est of [{}, { r: 0.5 }, { r: 1, Q: 60 }]) { const o = P2.alfaOptimo(est), malla = Array.from({ length: 401 }, (_, i) => P2.modelo({ ...est, alfa: i / 400 }).Ce); assert.ok(o.Ce <= Math.min(...malla) + 1e-6); const q = P2.caudalMaximo(est, 30).Q; assert.ok(P2.modelo({ ...est, Q: q * 0.99 }).Ce < 30 && P2.modelo({ ...est, Q: q * 1.01 }).Ce > 30); }
});
test('FR-015: ninguna página pide nada a otros sitios y no falta ningún archivo', () => {
  assert.deepEqual(paginas, ['index.html', 'manual.html']);
  for (const pag of paginas) for (const [, u] of leer(pag).matchAll(/<(?:script|link|img|iframe|video|source)\b[^>]*?\b(?:src|href)="([^"]+)"/g)) { if (u.startsWith('data:')) continue; assert.doesNotMatch(u, /^(?:[a-z]+:)?\/\//i, `${pag}: ${u}`); assert.ok(hay(decodeURIComponent(u.replace(/[?#].*/, ''))), `${pag}: falta ${u}`); }
  // Las letras vienen en woff2, que entienden todos los navegadores actuales; el .css nombra también formatos viejos.
  for (const f of [...archivos('css', '.css'), 'lib/fuentes/fuentes.css', 'lib/katex/katex.min.css']) for (const [, u] of leer(f).matchAll(/url\(\s*['"]?([^'")]+)/g)) if (!/^(data:|#)/.test(u)) { assert.doesNotMatch(u, /^(?:[a-z]+:)?\/\//i, `${f}: ${u}`); const x = path.posix.join(path.posix.dirname(f), u.replace(/[?#].*/, '')); assert.ok(hay(x) || hay(x.replace(/\.(woff|ttf)$/, '.woff2')), `${f}: falta ${u}`); }
});
test('FR-016: lo que se escribe no sale del navegador', () => { for (const f of archivos('js', '.js')) assert.doesNotMatch(leer(f), /\bfetch\s*\(|XMLHttpRequest|sendBeacon|new WebSocket|EventSource|document\.cookie/, f); });
test('FR-018: el README y el manual dicen lo mismo que el código', () => {
  const t = leer('README.md'), m = leer('manual.html').replace(/<[^>]+>/g, ''); assert.match(t, /al abrir el simulador \| 41 \(/); assert.match(m, /los 41 resultados numéricos/); const casos = JSON.parse(leer('datos/validacion_cruzada.json')).casos; assert.match(t, new RegExp(`\\| ${casos.length} casos \\| diferencia máxima 5,7·10⁻¹⁴`)); assert.equal(Math.max(...casos.map((c) => c.diferencia)).toExponential(1), '5.7e-14');
  assert.equal((leer('js/app/recorrido.js').match(/titulo: '/g) || []).length, 16); assert.match(t, /recorrido guiado de 16 pasos/); assert.equal((leer('pruebas/modelos.test.js').match(/^test\(/gm) || []).length, Number(t.match(/\| (\d+) grupos \|/)[1])); for (const [, n] of t.matchAll(/^\| [12] \| ([^|]+) \|/gm)) assert.ok(archivos('js/app', '.js').some((f) => leer(f).includes(`nombre: '${n.trim()}'`)), n);
});
