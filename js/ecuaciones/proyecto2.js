/* ============================================================================
   proyecto2.js — Modelo del Proyecto 2: remoción de DBO₅ en el sistema de
   lagunas de estabilización de Santa Fe de Antioquia (guía, sección 3).
   ----------------------------------------------------------------------------
   Funciones puras, sin DOM. Calibra βᵢ y kᵢ con las eficiencias reales, arma
   M c = w, y calcula determinante (cofactores y Lema 3.3), regla de Cramer,
   inversa, dominancia por columnas, serie de Neumann, escenarios de la
   Tabla 1, sensibilidad y la respuesta dinámica hacia el estado estacionario.
   ========================================================================== */
(function (raiz) {
  'use strict';
  const AL = raiz.AL || require('./algebra.js');

  /** Datos reales: Correa Restrepo (2008). */
  const DATOS = {
    anaerobia: { largo: 110, ancho: 50, prof: 2.5 },
    facultativa: { largo: 133, ancho: 54, prof: 1.5 },
    Qdiseno: 62.35, Qafluente: 34.5, Qefluente: 47.7, Qfacultativas: [13.8, 13.7],
    DBO: [296.3, 281.1, 122.0, 303.3],
    E: [0.89, 0.59, 0.62], Etotal: 0.92,
    TRH: [6, 13, 10], T: 27,
  };
  /** Supuesto 2.1 (b): volúmenes prismáticos (m³). */
  const V = [DATOS.anaerobia.largo * DATOS.anaerobia.ancho * DATOS.anaerobia.prof, DATOS.facultativa.largo * DATOS.facultativa.ancho * DATOS.facultativa.prof, DATOS.facultativa.largo * DATOS.facultativa.ancho * DATOS.facultativa.prof];
  /** Supuesto 2.1 (c): promedio exacto 250,675 mg/L; la guía usa 250,7. */
  const C0_EXACTO = DATOS.DBO.reduce((a, b) => a + b, 0) / DATOS.DBO.length;
  const C0 = 250.7;
  const Q_CAL = 34.5;                          // L/s con que se calibra
  const LS_A_M3D = 86.4;                       // 1 L/s = 86,4 m³/d
  const NOMBRES = ['Laguna 1 (anaerobia)', 'Laguna 2 (facultativa)', 'Laguna 3 (facultativa)'];

  /** Ejemplo 3.9: βᵢ a partir de las eficiencias con r = 0 y reparto α. */
  function calibrar(E = DATOS.E, alfa = 0.5, Qls = Q_CAL, vol = V) {
    const beta = [E[0] / (1 - E[0]), (alfa * E[1]) / (1 - E[1]), ((1 - alfa) * E[2]) / (1 - E[2])];
    const Qd = Qls * LS_A_M3D;
    const k = beta.map((b, i) => (b * Qd) / vol[i]);
    return { beta, k, Qd };
  }
  /** Ejercicio 3.6: volúmenes efectivos con los tiempos de retención medidos. */
  function volumenesTRH(Qls = Q_CAL) {
    const Qd = Qls * LS_A_M3D;
    return [DATOS.TRH[0] * Qd, DATOS.TRH[1] * Qd / 2, DATOS.TRH[2] * Qd / 2];
  }

  /** Matriz del modelo (sección 3.2). */
  const matriz = (r, a, b) => [
    [1 + r + b[0], -r * a, -r * (1 - a)],
    [-a * (1 + r), a * (1 + r) + b[1], 0],
    [-(1 - a) * (1 + r), 0, (1 - a) * (1 + r) + b[2]],
  ];

  /** Determinante en forma cerrada (Ejercicio 3.2). */
  function detCerrado(r, a, b) {
    const a2 = a * (1 + r) + b[1], a3 = (1 - a) * (1 + r) + b[2];
    return (1 + r + b[0]) * a2 * a3 - r * a * a * (1 + r) * a3 - r * (1 - a) * (1 - a) * (1 + r) * a2;
  }

  const PREDETERMINADO = { r: 0, alfa: 0.5, Q: Q_CAL, fk: 1, C0, E: DATOS.E.slice(), W: 0, Wj: 2 };

  /** Resuelve el sistema para un estado {r, alfa, Q (L/s), fk, C0, E, W (kg/d), Wj}. */
  function modelo(est = {}) {
    const e = Object.assign({}, PREDETERMINADO, est);
    const cal = calibrar(e.E, 0.5);
    const Qd = e.Q * LS_A_M3D;
    const k = cal.k.map(x => x * e.fk);
    const beta = k.map((x, i) => (x * V[i]) / Qd);
    const M = matriz(e.r, e.alfa, beta);
    const carga = (e.W * 1000) / Qd;                       // g/d ÷ m³/d = mg/L
    const w = [e.C0, 0, 0]; if (e.W) w[e.Wj - 1] += carga;
    const D = AL.det(M), Minv = AL.inversa(M), c = AL.aplicar(Minv, w);
    const Ce = e.alfa * c[1] + (1 - e.alfa) * c[2];
    const caudal = [(1 + e.r) * Qd, e.alfa * (1 + e.r) * Qd, (1 - e.alfa) * (1 + e.r) * Qd];
    const theta = caudal.map((q, i) => (q > 0 ? V[i] / q : Infinity));
    return { est: e, cal, Qd, k, beta, M, w, carga, D, Minv, c, Ce, E: 1 - Ce / e.C0, theta, caudal };
  }

  /** Lema 3.3: si M es triangular, det M = producto de la diagonal. */
  const esTriangularInf = M => M.every((f, i) => f.every((x, j) => j <= i || Math.abs(x) < 1e-12));

  /** Proposición 3.5: dominancia por columnas con la holgura de cada columna. */
  const dominancia = M => M.map((_, j) => {
    const fuera = M.reduce((s, f, i) => s + (i === j ? 0 : Math.abs(f[j])), 0);
    return { j, diag: Math.abs(M[j][j]), fuera, holgura: Math.abs(M[j][j]) - fuera, ok: Math.abs(M[j][j]) > fuera };
  });

  /** Teorema 3.7: serie de Neumann M⁻¹ = D⁻¹ Σ Bᵏ, B = N D⁻¹. */
  function neumann(M, tol = 1e-8, kMax = 400) {
    const n = M.length;
    const D = AL.diag(M.map((f, i) => f[i])), Dinv = AL.diag(M.map((f, i) => 1 / f[i]));
    const N = M.map((f, i) => f.map((x, j) => (i === j ? 0 : -x)));
    const B = AL.multiplicar(N, Dinv), rho = AL.normaUno(B);
    let S = AL.identidad(n), P = AL.identidad(n), K = 0;
    const Minv = AL.inversa(M), errores = [];
    for (K = 1; K <= kMax; K++) {
      P = AL.multiplicar(P, B); S = S.map((f, i) => f.map((x, j) => x + P[i][j]));
      const err = AL.normaUno(AL.multiplicar(Dinv, S).map((f, i) => f.map((x, j) => x - Minv[i][j])));
      errores.push(err);
      if (err < tol) break;
    }
    return { D, N, B, rho, K, aprox: AL.multiplicar(Dinv, S), errores, noNegativa: N.every(f => f.every(x => x >= -1e-15)) };
  }

  /**
   * Respuesta dinámica (Vᵢ dCᵢ/dt = Q[(w − M c)ᵢ]): la solución del sistema lineal es
   * el estado al que tiende la laguna. RK4 con paso dt (días).
   */
  function dinamica(mod, c0 = [0, 0, 0], dias = 60, dt = 0.05) {
    const f = c => { const Mc = AL.aplicar(mod.M, c); return c.map((_, i) => (mod.Qd / V[i]) * (mod.w[i] - Mc[i])); };
    const serie = [{ t: 0, c: c0.slice() }];
    let c = c0.slice();
    const pasos = Math.round(dias / dt);
    for (let s = 1; s <= pasos; s++) {
      const k1 = f(c), k2 = f(c.map((x, i) => x + (dt / 2) * k1[i])), k3 = f(c.map((x, i) => x + (dt / 2) * k2[i])), k4 = f(c.map((x, i) => x + dt * k3[i]));
      c = c.map((x, i) => x + (dt / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
      if (s % 4 === 0 || s === pasos) serie.push({ t: s * dt, c: c.slice() });
    }
    const Ce = p => mod.est.alfa * p.c[1] + (1 - mod.est.alfa) * p.c[2];
    serie.forEach(p => (p.Ce = Ce(p)));
    // Tiempo en que Cₑ entra en ±1 % de su valor estacionario
    const t99 = (serie.find((p, i) => serie.slice(i).every(q => Math.abs(q.Ce - mod.Ce) <= 0.01 * Math.max(1e-9, mod.Ce))) || serie[serie.length - 1]).t;
    // Valores propios de −Q V⁻¹ M (rapidez de convergencia)
    const J = mod.M.map((f, i) => f.map(x => -(mod.Qd / V[i]) * x));
    return { serie, t99, propios: AL.propiosGeneral(J) };
  }

  /** Tabla 1 de la guía. */
  const ESCENARIOS = [
    { clave: 'base', nombre: 'Base (r = 0, α = 0,5)', est: {}, ref: { det: 14.59, c: [27.57, 11.31, 10.48], Ce: 10.89, E: 95.66 } },
    { clave: 'r05', nombre: 'Recirculación r = 0,5', est: { r: 0.5 }, ref: { det: 21.50, c: [26.83, 13.69, 12.85], Ce: 13.27, E: 94.71 } },
    { clave: 'r1', nombre: 'Recirculación r = 1', est: { r: 1 }, ref: { det: 29.74, c: [26.32, 15.31, 14.49], Ce: 14.90, E: 94.06 } },
    { clave: 'a07', nombre: 'Reparto desigual α = 0,7', est: { alfa: 0.7 }, ref: { det: 14.40, c: [27.57, 13.60, 7.41], Ce: 11.74, E: 95.32 } },
    { clave: 'qdis', nombre: 'Caudal de diseño 62,35 L/s', est: { Q: 62.35 }, ref: { det: 4.68, c: [45.77, 25.48, 24.05], Ce: 24.77, E: 90.12 } },
    { clave: 'k70', nombre: 'kᵢ reducidas 30 %', est: { fk: 0.7 }, ref: { det: 7.16, c: [37.62, 18.74, 17.56], Ce: 18.15, E: 92.76 } },
  ];

  /** Curva Cₑ(x) variando un parámetro (r, alfa o Q). */
  function curva(est, param, x0, x1, n = 120) {
    const out = [];
    for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n; const m = modelo(Object.assign({}, est, { [param]: x })); out.push({ x, Ce: m.Ce, c: m.c, det: m.D }); }
    return out;
  }
  /** Ejercicio 3.3: α que minimiza Cₑ (búsqueda de sección áurea). */
  function alfaOptimo(est) {
    let a = 0, b = 1; const g = (Math.sqrt(5) - 1) / 2, F = x => modelo(Object.assign({}, est, { alfa: x })).Ce;
    let x1 = b - g * (b - a), x2 = a + g * (b - a);
    for (let i = 0; i < 80; i++) { if (F(x1) < F(x2)) { b = x2; x2 = x1; x1 = b - g * (b - a); } else { a = x1; x1 = x2; x2 = a + g * (b - a); } }
    const x = (a + b) / 2; return { alfa: x, Ce: F(x) };
  }
  /** Ejercicio 3.5: caudal máximo con Cₑ ≤ C* (bisección; Cₑ crece con Q). */
  function caudalMaximo(est, Cstar, Qmin = 1, Qmax = 400) {
    const F = Q => modelo(Object.assign({}, est, { Q })).Ce - Cstar;
    if (F(Qmin) > 0) return { Q: null, motivo: 'Ni con 1 L/s se cumple C*.' };
    if (F(Qmax) < 0) return { Q: null, motivo: `Se cumple incluso con ${Qmax} L/s.` };
    let a = Qmin, b = Qmax;
    for (let i = 0; i < 80; i++) { const m = (a + b) / 2; if (F(m) > 0) b = m; else a = m; }
    return { Q: (a + b) / 2 };
  }

  const P2 = { DATOS, V, C0, C0_EXACTO, Q_CAL, LS_A_M3D, NOMBRES, PREDETERMINADO, calibrar, volumenesTRH, matriz, detCerrado, modelo, esTriangularInf, dominancia, neumann, dinamica, ESCENARIOS, curva, alfaOptimo, caudalMaximo };
  raiz.P2 = P2;
  if (typeof module !== 'undefined') module.exports = P2;
})(typeof window !== 'undefined' ? window : globalThis);
