/* algebra.js — Motor de ecuaciones (funciones puras, sin DOM). Funciona en navegador y en Node. */
(function (raiz) {
  'use strict';
  const TOL = 1e-10;
  const copia = A => A.map(f => f.slice());
  const identidad = n => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => +(i === j)));
  const transpuesta = A => A[0].map((_, j) => A.map(f => f[j]));
  const multiplicar = (A, B) => A.map(f => B[0].map((_, j) => f.reduce((s, a, k) => s + a * B[k][j], 0)));
  const aplicar = (A, x) => A.map(f => f.reduce((s, a, k) => s + a * x[k], 0));
  const aumentar = (A, b) => A.map((f, i) => f.concat(Array.isArray(b[i]) ? b[i] : [b[i]]));
  const diag = v => v.map((x, i) => v.map((_, j) => (i === j ? x : 0)));

  /** Gauss–Jordan registrando cada operación elemental (para animarla paso a paso). */
  function rrefPasos(M, ncoef = M[0].length, { pivoteo = 'parcial' } = {}) {
    const R = copia(M), pasos = [], pivotes = [];
    const n = R.length; let fila = 0;
    for (let c = 0; c < ncoef && fila < n; c++) {
      let p = fila;
      if (pivoteo === 'parcial') { for (let i = fila + 1; i < n; i++) if (Math.abs(R[i][c]) > Math.abs(R[p][c])) p = i; }
      else { while (p < n - 1 && Math.abs(R[p][c]) < TOL) p++; }
      if (Math.abs(R[p][c]) < TOL) continue;
      if (p !== fila) { [R[p], R[fila]] = [R[fila], R[p]]; pasos.push({ tipo: 'intercambio', i: fila, j: p, col: c, piv: fila, M: copia(R) }); }
      const piv = R[fila][c];
      if (Math.abs(piv - 1) > TOL) { R[fila] = R[fila].map(x => x / piv); pasos.push({ tipo: 'escalar', i: fila, k: 1 / piv, col: c, piv: fila, M: copia(R) }); }
      for (let i = 0; i < n; i++) {
        if (i === fila || Math.abs(R[i][c]) < TOL) continue;
        const k = R[i][c];
        R[i] = R[i].map((x, j) => x - k * R[fila][j]);
        pasos.push({ tipo: 'eliminar', i, j: fila, k: -k, col: c, piv: fila, M: copia(R) });
      }
      pivotes.push(c); fila++;
    }
    R.forEach(f => f.forEach((x, j) => { if (Math.abs(x) < TOL) f[j] = 0; }));
    return { R, pivotes, pasos };
  }
  const rango = A => rrefPasos(A).pivotes.length;

  /** Determinante por eliminación con pivoteo parcial. */
  function det(A) {
    const R = copia(A), n = R.length; let d = 1;
    for (let c = 0; c < n; c++) {
      let p = c;
      for (let i = c + 1; i < n; i++) if (Math.abs(R[i][c]) > Math.abs(R[p][c])) p = i;
      if (Math.abs(R[p][c]) < TOL) return 0;
      if (p !== c) { [R[p], R[c]] = [R[c], R[p]]; d = -d; }
      d *= R[c][c];
      for (let i = c + 1; i < n; i++) { const k = R[i][c] / R[c][c]; for (let j = c; j < n; j++) R[i][j] -= k * R[c][j]; }
    }
    return d;
  }
  function inversa(A) {
    const n = A.length, { R, pivotes } = rrefPasos(aumentar(A, identidad(n)), n);
    if (pivotes.length < n) throw new Error('Matriz singular');
    return R.map(f => f.slice(n));
  }
  const resolver = (A, b) => aplicar(inversa(A), b);

  /** Rouché–Frobenius + solución general x = xp + N·t. */
  function analizar(A, b) {
    const m = A[0].length, rA = rango(A), { R, pivotes } = rrefPasos(aumentar(A, b), m);
    const rAb = rrefPasos(aumentar(A, b)).pivotes.length;
    const libres = [...Array(m).keys()].filter(j => !pivotes.includes(j));
    const out = { rA, rAb, libres, pivotes, R, consistente: rA === rAb };
    if (!out.consistente) return Object.assign(out, { tipo: 'inconsistente' });
    const xp = Array(m).fill(0); pivotes.forEach((c, i) => (xp[c] = R[i][m]));
    const base = libres.map(l => { const v = Array(m).fill(0); v[l] = 1; pivotes.forEach((c, i) => (v[c] = -R[i][l])); return v; });
    return Object.assign(out, { tipo: libres.length ? 'infinitas' : 'única', xp, base });
  }

  /** Regla de Cramer con los determinantes intermedios (para mostrarlos). */
  function cramer(A, b) {
    const D = det(A); if (Math.abs(D) < TOL) throw new Error('det = 0');
    const dets = A.map((_, i) => det(A.map((f, r) => f.map((x, c) => (c === i ? b[r] : x)))));
    return { D, dets, x: dets.map(d => d / D) };
  }
  const dominanciaColumnas = M => M.map((_, j) => Math.abs(M[j][j]) > M.reduce((s, f, i) => s + (i === j ? 0 : Math.abs(f[j])), 0));

  /** Matriz de incidencia nodo–arco: +1 si el arco llega, −1 si sale. Arcos [desde, hasta], base 1. */
  const incidencia = (n, arcos) => Array.from({ length: n }, (_, k) => arcos.map(([i, j]) => (j === k + 1 ? 1 : i === k + 1 ? -1 : 0)));

  /** Red linealizada: Aq = b, C R q = 0  →  q = qp + Cᵀt, (C R Cᵀ) t = −C R qp. */
  function redLinealizada(A, b, r, C) {
    const an = analizar(A, b); if (!an.consistente) return { an };
    C = C || an.base;
    const CR = multiplicar(C, diag(r)), G = multiplicar(CR, transpuesta(C));
    const t = resolver(G, aplicar(CR, an.xp).map(x => -x));
    const q = an.xp.map((x, e) => x + C.reduce((s, c, l) => s + t[l] * c[e], 0));
    return { an, C, G, t, q };
  }


  /** Norma 1 inducida (máxima suma de columna en valor absoluto). */
  const normaUno = A => Math.max(...A[0].map((_, j) => A.reduce((s, f) => s + Math.abs(f[j]), 0)));
  /** Menores principales dominantes (criterio de Sylvester). */
  const menoresPrincipales = A => A.map((_, k) => det(A.slice(0, k + 1).map(f => f.slice(0, k + 1))));
  /** Valores propios de una matriz simétrica (método de Jacobi). */
  function propiosSimetrica(S) {
    const n = S.length, A = copia(S), V = identidad(n);
    for (let it = 0; it < 100; it++) {
      let p = 0, q = 1, mx = 0;
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (Math.abs(A[i][j]) > mx) { mx = Math.abs(A[i][j]); p = i; q = j; }
      if (mx < 1e-15) break;
      const th = 0.5 * Math.atan2(2 * A[p][q], A[q][q] - A[p][p]), c = Math.cos(th), s = Math.sin(th);
      for (let k = 0; k < n; k++) { const a = A[k][p], b = A[k][q]; A[k][p] = c * a - s * b; A[k][q] = s * a + c * b; }
      for (let k = 0; k < n; k++) { const a = A[p][k], b = A[q][k]; A[p][k] = c * a - s * b; A[q][k] = s * a + c * b; }
      for (let k = 0; k < n; k++) { const a = V[k][p], b = V[k][q]; V[k][p] = c * a - s * b; V[k][q] = s * a + c * b; }
    }
    const orden = A.map((f, i) => i).sort((a, b) => A[a][a] - A[b][b]);
    return { valores: orden.map(i => A[i][i]), vectores: orden.map(i => V.map(f => f[i])) };
  }
  /** Desarrollo por cofactores a lo largo de la fila i (devuelve los términos). */
  function cofactores(A, i = 0) {
    const n = A.length;
    return A[i].map((a, j) => {
      const menor = A.filter((_, r) => r !== i).map(f => f.filter((_, c) => c !== j));
      const signo = (i + j) % 2 ? -1 : 1, Mij = n === 1 ? 1 : det(menor);
      return { j, a, signo, menor, Mij, termino: signo * a * Mij };
    });
  }
  /** Valores propios de una matriz general 3×3 o 2×2 (reales y complejos). */
  function propiosGeneral(A) {
    const n = A.length;
    if (n === 2) {
      const tr = A[0][0] + A[1][1], d = det(A), disc = tr * tr / 4 - d;
      return disc >= 0 ? [{ re: tr / 2 - Math.sqrt(disc), im: 0 }, { re: tr / 2 + Math.sqrt(disc), im: 0 }] : [{ re: tr / 2, im: -Math.sqrt(-disc) }, { re: tr / 2, im: Math.sqrt(-disc) }];
    }
    // 3×3: polinomio característico λ³ − aλ² + bλ − c
    const a = A[0][0] + A[1][1] + A[2][2];
    const b = A[0][0] * A[1][1] - A[0][1] * A[1][0] + A[0][0] * A[2][2] - A[0][2] * A[2][0] + A[1][1] * A[2][2] - A[1][2] * A[2][1];
    const c = det(A);
    // Cardano para λ³ + pλ² + qλ + r
    const p = -a, q = b, r = -c, Q = (3 * q - p * p) / 9, R = (9 * p * q - 27 * r - 2 * p * p * p) / 54, D = Q * Q * Q + R * R;
    if (D <= 0) {
      const th = Math.acos(R / Math.sqrt(-Q * Q * Q || 1e-300)), m = 2 * Math.sqrt(-Q);
      return [0, 1, 2].map(k => ({ re: m * Math.cos((th + 2 * Math.PI * k) / 3) - p / 3, im: 0 })).sort((x, y) => x.re - y.re);
    }
    const S = Math.cbrt(R + Math.sqrt(D)), T = Math.cbrt(R - Math.sqrt(D)), re = -(S + T) / 2 - p / 3, im = (Math.sqrt(3) / 2) * (S - T);
    return [{ re: S + T - p / 3, im: 0 }, { re, im: -Math.abs(im) }, { re, im: Math.abs(im) }];
  }

  raiz.AL = { TOL, copia, identidad, transpuesta, multiplicar, aplicar, aumentar, diag, rrefPasos, rango, det, inversa, resolver, analizar, cramer, dominanciaColumnas, incidencia, redLinealizada, normaUno, menoresPrincipales, propiosSimetrica, cofactores, propiosGeneral };
  if (typeof module !== 'undefined') module.exports = raiz.AL;
})(typeof window !== 'undefined' ? window : globalThis);
