// Pruebas de los motores con los valores de la guía. Ejecutar: node --test pruebas/
const { test } = require('node:test');
const assert = require('node:assert/strict');
const AL = require('../js/ecuaciones/algebra.js');
const P1 = require('../js/ecuaciones/proyecto1.js');
const P2 = require('../js/ecuaciones/proyecto2.js');
const validar = require('../js/app/validar.js');

const cerca = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol, `esperado ${b}, obtenido ${a}`);

test('Validación interna completa (todos los ejemplos de la guía)', () => {
  const v = validar();
  const malos = v.detalle.filter(x => !x.ok).map(x => x.nombre);
  assert.deepEqual(malos, []);
  assert.ok(v.total >= 40);
});

test('Álgebra: determinante, inversa, rango y Rouché–Frobenius', () => {
  cerca(AL.det([[2, 1], [5, 3]]), 1);
  assert.deepEqual(AL.inversa([[2, 1], [5, 3]]).map(f => f.map(x => Math.round(x))), [[3, -1], [-5, 2]]);
  assert.equal(AL.rango([[1, 2], [2, 4]]), 1);
  const an = AL.analizar([[1, 1], [2, 2]], [1, 3]);
  assert.equal(an.consistente, false);
  const cof = AL.cofactores([[1, 2, 3], [0, 4, 5], [1, 0, 6]]);
  cerca(cof.reduce((s, c) => s + c.termino, 0), AL.det([[1, 2, 3], [0, 4, 5], [1, 0, 6]]));
  const { valores } = AL.propiosSimetrica([[4, 1], [1, 3]]);
  cerca(valores[0] + valores[1], 7, 1e-12); cerca(valores[0] * valores[1], 11, 1e-12);
});

test('P1: Gauss–Jordan registra pasos y termina en la forma escalonada de la guía', () => {
  const R = P1.red({ esc: 'actual' });
  const { R: E, pivotes, pasos } = AL.rrefPasos(AL.aumentar(R.A, R.b), R.m);
  assert.deepEqual(pivotes.map(c => c + 1), [1, 2, 3, 5, 6, 7, 8]);
  assert.deepEqual(E[0].map(x => Math.round(x)), [1, 0, 0, -1, 0, 0, 0, 0, 0, 305]);
  assert.deepEqual(E[4].map(x => Math.round(x)), [0, 0, 0, 0, 0, 1, 0, 0, 1, 222]);
  assert.deepEqual(E[7].map(x => Math.round(x)), Array(10).fill(0));
  assert.ok(pasos.length > 5);
});

test('P1: la solución de mallas minimiza la energía Φ y cierra la línea piezométrica', () => {
  const R = P1.red({ esc: 'actual' }), an = P1.analizar(R), ms = P1.mallas(R, an);
  const F0 = P1.energia(R, an, ms.t);
  for (const d of [[1, 0], [0, 1], [-1, 0], [0, -1], [3, -2]]) assert.ok(P1.energia(R, an, [ms.t[0] + d[0], ms.t[1] + d[1]]) > F0);
  P1.gradEnergia(R, an, ms.t).forEach(g => cerca(g, 0, 1e-12));
  P1.cargas(R, ms.q).cierres.forEach(c => cerca(c, 0, 1e-12));
  assert.ok(P1.cargas(R, P1.caudales(an, [0, 0])).cierres.some(c => Math.abs(c) > 0.1));
  P1.residuo(R, ms.q).forEach(x => cerca(x, 0, 1e-9));
});

test('P1: con pozos (Ej. 2.3) hay 3 mallas, q5 deja de ser puente y la región es un poliedro en R³', () => {
  const R = P1.red({ esc: 'pozos' }), an = P1.analizar(R);
  assert.equal(an.libres.length, 3); assert.equal(an.puentes.length, 0);
  const V = P1.verticesFactibles3(P1.restricciones(R, an));
  assert.ok(V.length >= 4);
  V.forEach(v => P1.caudales(an, v).forEach(q => assert.ok(q >= -1e-6)));
});

test('P1: Ej. 2.4 — con q1 ≤ 300 la región operable queda vacía y la solución de mallas no cumple', () => {
  const R = P1.red({ esc: 'actual', capQ1: 300 }), an = P1.analizar(R);
  assert.equal(P1.poligonoFactible(P1.restricciones(R, an)).length, 0);
  assert.ok(P1.mallas(R, an).q[0] > 300);
});

test('P1: Ej. 2.2 — invertir q5 cambia el signo de su caudal y conserva el resto', () => {
  const a = P1.mallas(P1.red({}), P1.analizar(P1.red({})));
  const Ri = P1.red({ invertirQ5: true }), b = P1.mallas(Ri, P1.analizar(Ri));
  cerca(b.q[4], -a.q[4], 1e-9);
  a.q.forEach((x, e) => e !== 4 && cerca(b.q[e], x, 1e-9));
});

test('P1: Ej. 2.5 — al duplicar r4, q4 disminuye', () => {
  const R0 = P1.red({}), r = R0.r.slice(); r[3] *= 2;
  const R1 = P1.red({ r });
  assert.ok(P1.mallas(R1, P1.analizar(R1)).q[3] < P1.mallas(R0, P1.analizar(R0)).q[3]);
});

test('P2: forma cerrada del determinante (Ej. 3.2) y det > 0 para r ≥ 0', () => {
  const b = P2.calibrar().beta;
  for (const r of [0, 0.3, 1, 2.5]) for (const a of [0, 0.25, 0.5, 0.9, 1]) {
    const M = P2.matriz(r, a, b);
    cerca(P2.detCerrado(r, a, b), AL.det(M), 1e-9);
    assert.ok(AL.det(M) > 0);
  }
});

test('P2: con r > 0 todas las entradas de M⁻¹ son positivas (Ej. 3.1)', () => {
  assert.ok(P2.modelo({ r: 0.5 }).Minv.flat().every(x => x > 0));
  assert.ok(P2.modelo({ r: 0 }).Minv.flat().some(x => x === 0));
});

test('P2: la serie de Neumann converge a M⁻¹ (Teorema 3.7)', () => {
  const N = P2.neumann(P2.modelo({ r: 1 }).M);
  assert.ok(N.rho < 1 && N.noNegativa);
  assert.ok(N.errores[N.errores.length - 1] < 1e-8);
});

test('P2: la dinámica tiende a la solución del sistema lineal', () => {
  const m = P2.modelo({ r: 0.5 }), d = P2.dinamica(m, [0, 0, 0], 120);
  d.serie[d.serie.length - 1].c.forEach((x, i) => cerca(x, m.c[i], 1e-4));
  d.propios.forEach(l => assert.ok(l.re < 0));
});

test('P2: α óptimo (Ej. 3.3) y caudal máximo (Ej. 3.5)', () => {
  const o = P2.alfaOptimo({});
  assert.ok(o.Ce <= P2.modelo({ alfa: 0.5 }).Ce + 1e-12 && o.alfa > 0 && o.alfa < 1);
  const q = P2.caudalMaximo({}, 30);
  cerca(P2.modelo({ Q: q.Q }).Ce, 30, 1e-6);
});
