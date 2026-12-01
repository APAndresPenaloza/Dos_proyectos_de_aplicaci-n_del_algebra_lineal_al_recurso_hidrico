/* ============================================================================
   proyecto1.js — Modelo del Proyecto 1: balance de caudales en la macrorred
   de acueducto de Santa Marta (guía de Chacuto López, 2026, sección 2).
   ----------------------------------------------------------------------------
   Funciones puras, sin DOM. Construye la red (nodos, arcos, matriz de
   incidencia A y vector b = d − s), analiza consistencia y grados de libertad,
   calcula la región operable, los puentes, la solución única por mallas
   (Teorema 2.11), la función de energía Φ(t, u) y la línea piezométrica.
   ========================================================================== */
(function (raiz) {
  'use strict';
  const AL = raiz.AL || require('./algebra.js');

  /** Datos reales: ESSMAR E.S.P. (2022a), Tabla 1 (L/s). */
  const FUENTES = [
    { clave: 'piedras', nombre: 'Río Piedras', planta: 1, concesion: 435, minimo: 120, maximo: 435, actual: 337 },
    { clave: 'gaira', nombre: 'Río Gaira', planta: 2, concesion: 650, minimo: 200, maximo: 400, actual: 398 },
    { clave: 'manzanares', nombre: 'Río Manzanares', planta: 1, concesion: 330, minimo: 0, maximo: 330, actual: 209 },
  ];
  /** Capacidad de las plantas, ESSMAR (2022b); pozos: suma de la Tabla 2 de ESSMAR (2022a). */
  const CAPACIDAD = { 1: 800, 2: 450 };
  const POZOS = 371;
  const V_TOTAL = 21490;

  /** Nodos con la disposición de la Figura 1 de la guía (coordenadas del esquema). */
  const NODOS = [
    { id: 1, nombre: 'PTAP Mamatoco', corto: 'PTAP Mamatoco', tipo: 'planta', x: 607, y: 533, fuentes: 'Ríos Piedras y Manzanares' },
    { id: 2, nombre: 'PTAP El Roble', corto: 'PTAP El Roble', tipo: 'planta', x: 607, y: 838, fuentes: 'Río Gaira' },
    { id: 3, nombre: 'Tres Cruces', corto: 'Tres Cr.', tipo: 'tanque', V: 9000, tanques: '1 y 2 Tres Cruces', zona: 'Centro, Pescadito, Bellavista, Alcázares', x: 448, y: 603 },
    { id: 4, nombre: 'Mamatoco', corto: 'Mamat.', tipo: 'tanque', V: 2990, tanques: '1, 2 y 3 Mamatoco', zona: 'Barrios de la zona norte', x: 448, y: 482 },
    { id: 5, nombre: 'Taganga', corto: 'Taganga', tipo: 'tanque', V: 2500, tanques: 'San Jorge, Taganga 1 y 2', zona: 'Nacho Vives, Taganga, Villa Uribe', x: 260, y: 535 },
    { id: 6, nombre: 'Comuna Cinco', corto: 'Com. 5', tipo: 'tanque', V: 2000, tanques: 'Comuna Cinco y 2', zona: 'Luis R. Calvo, Divino Niño, Fundadores', x: 448, y: 718 },
    { id: 7, nombre: 'Roble', corto: 'Roble', tipo: 'tanque', V: 1000, tanques: 'Roble 1 y Roble 2', zona: 'Barrios de la zona sur', x: 538, y: 770 },
    { id: 8, nombre: 'Rodadero', corto: 'Rodad.', tipo: 'tanque', V: 4000, tanques: 'Gaira Rodadero', zona: 'Rodadero y Gaira', x: 348, y: 830 },
  ];
  const NODO_POZOS = { id: 9, nombre: 'Batería de pozos', corto: 'Pozos', tipo: 'pozos', x: 735, y: 690, fuentes: '47 pozos profundos' };

  /** Arcos (desde, hasta) de la Figura 1, en el orden q1 … q9. */
  const ARCOS = [[1, 3], [1, 4], [4, 5], [3, 5], [6, 3], [2, 7], [2, 8], [7, 6], [8, 6]];
  /** Ejercicio 2.3: dos conducciones desde la batería de pozos. */
  const ARCOS_POZOS = [[9, 3], [9, 7]];
  /** Supuesto didáctico 1.4: resistencias linealizadas (m por L/s). */
  const R = [0.010, 0.008, 0.012, 0.015, 0.020, 0.006, 0.009, 0.014, 0.016];
  /** Supuesto de esta aplicación (la guía no las da): resistencias de q10 y q11. */
  const R_POZOS = [0.012, 0.012];

  /** Supuesto didáctico 1.2: demanda proporcional al almacenamiento, redondeada. */
  const demandas = total => NODOS.filter(n => n.V).map(n => Math.round((total * n.V) / V_TOTAL));

  const ESCENARIOS = {
    actual: {
      nombre: 'Caudal actual', corto: 'Actual', s: { 1: 546, 2: 398 }, demanda: 944, pozos: false, ref: 'Supuesto 1.1 · Ejemplos 2.12 y 2.13',
      texto: 'Oferta superficial con el caudal actual: Mamatoco 337 + 209 = 546 L/s y El Roble 398 L/s. La oferta (944 L/s) es igual a la demanda: el sistema es consistente.',
    },
    seca: {
      nombre: 'Época seca crítica', corto: 'Seca', s: { 1: 120, 2: 200 }, demanda: 944, pozos: false, ref: 'Ejemplo 2.14',
      texto: 'Mínimos de época seca: Mamatoco 120 + 0 = 120 L/s y El Roble 200 L/s. La oferta (320 L/s) no cubre la demanda (944 L/s): 1ᵀb = 624 ≠ 0 y el sistema es inconsistente. Hay que racionar.',
    },
    lluvias: {
      nombre: 'Época de lluvias', corto: 'Lluvias', s: { 1: 765, 2: 400 }, demanda: 944, pozos: false, ref: 'Ejemplo 2.15',
      texto: 'Máximos de época de lluvias: Mamatoco 435 + 330 = 765 ≤ 800 L/s y El Roble 400 ≤ 450 L/s. Sobran 221 L/s: 1ᵀb = −221 ≠ 0. El modelo estacionario tampoco es consistente; la holgura se absorbe reduciendo la producción o llenando tanques.',
    },
    pozos: {
      nombre: 'Caudal actual + pozos', corto: 'Pozos', s: { 1: 546, 2: 398, 9: 371 }, demanda: 1315, pozos: true, ref: 'Ejercicio 2.3',
      texto: 'Se agrega el nodo 9 (batería de pozos, 371 L/s) con las conducciones q10: 9 → 3 y q11: 9 → 7. Las demandas se recalculan con la oferta total de 1 315 L/s (Supuesto 1.2). Ahora hay tres mallas independientes y el espacio de soluciones vive en R³.',
    },
    secaPozos: {
      nombre: 'Época seca + pozos', corto: 'Seca + pozos', s: { 1: 120, 2: 200, 9: 371 }, demanda: 944, pozos: true, ref: 'Ejercicio 2.6',
      texto: 'Época seca con el apoyo de los pozos: la oferta sube a 320 + 371 = 691 L/s frente a 944 L/s de demanda. Con racionamiento uniforme, el mínimo λ compatible es 691/944.',
    },
  };

  /** Arma la red de un escenario con las opciones del usuario. */
  function red(opc = {}) {
    const clave = ESCENARIOS[opc.esc] ? opc.esc : 'actual';
    const E = ESCENARIOS[clave];
    const nodos = E.pozos ? NODOS.concat([NODO_POZOS]) : NODOS.slice();
    const arcos = (E.pozos ? ARCOS.concat(ARCOS_POZOS) : ARCOS).map(a => a.slice());
    if (opc.invertirQ5) arcos[4] = [arcos[4][1], arcos[4][0]];
    const n = nodos.length, m = arcos.length;
    const rBase = E.pozos ? R.concat(R_POZOS) : R.slice();
    const r = rBase.map((x, e) => (opc.r && opc.r[e] != null && opc.r[e] > 0 ? +opc.r[e] : x));
    const dBase = demandas(E.demanda);
    const ofertaBase = Object.values(E.s).reduce((a, b) => a + b, 0);
    const demandaBase = dBase.reduce((a, b) => a + b, 0);
    const lambda = opc.ajuste === 'racionar' ? (opc.lambda != null ? +opc.lambda : ofertaBase / demandaBase) : 1;
    const mu = opc.ajuste === 'producir' ? (opc.mu != null ? +opc.mu : demandaBase / ofertaBase) : 1;
    const s = nodos.map(nd => (E.s[nd.id] || 0) * mu);
    const d = nodos.map(nd => (nd.V ? dBase[nd.id - 3] * lambda : 0));
    const b = d.map((x, k) => x - s[k]);
    const A = AL.incidencia(n, arcos);
    const oferta = s.reduce((a, x) => a + x, 0), demanda = d.reduce((a, x) => a + x, 0);
    return {
      clave, E, nodos, arcos, n, m, r, s, d, b, A, lambda, mu, oferta, demanda,
      dBase, ofertaBase, demandaBase,
      suma: b.reduce((a, x) => a + x, 0),
      lambdaEq: ofertaBase / demandaBase, muEq: demandaBase / ofertaBase,
      capQ1: opc.capQ1 ? +opc.capQ1 : null, invertirQ5: !!opc.invertirQ5,
    };
  }

  /** ¿Es conexo el grafo (sin orientación) si se quita el arco «sin»? */
  function conexo(n, arcos, sin = -1) {
    const ady = Array.from({ length: n }, () => []);
    arcos.forEach(([i, j], e) => { if (e !== sin) { ady[i - 1].push(j - 1); ady[j - 1].push(i - 1); } });
    const visto = new Set([0]), pila = [0];
    while (pila.length) { const k = pila.pop(); ady[k].forEach(v => { if (!visto.has(v)) { visto.add(v); pila.push(v); } }); }
    return { conexo: visto.size === n, componente: [...visto].map(k => k + 1).sort((a, b) => a - b) };
  }

  /** Puentes (Proposición 2.9) con el conjunto S que contiene al nodo 1 y su caudal fijo. */
  function puentes(R0) {
    const out = [];
    R0.arcos.forEach(([i, j], e) => {
      const c = conexo(R0.n, R0.arcos, e);
      if (c.conexo) return;
      const S = c.componente, Sc = R0.nodos.map(nd => nd.id).filter(id => !S.includes(id));
      const sumaS = S.reduce((a, id) => a + R0.b[id - 1], 0);
      const llega = S.includes(j);
      out.push({ e, S, Sc, sumaS, llega, q: llega ? sumaS : -sumaS });
    });
    return out;
  }

  /** Análisis completo: rangos, solución general, base de Ker A, puentes. */
  function analizar(R0) {
    const an = AL.analizar(R0.A, R0.b);
    const L = R0.m - R0.n + 1;
    const conex = conexo(R0.n, R0.arcos);
    return Object.assign(an, { L, conexo: conex.conexo, puentes: puentes(R0), nombres: ['t', 'u', 'w'].slice(0, an.libres.length) });
  }

  /** Caudales q = q_p + Σ p_ℓ v_ℓ. */
  const caudales = (an, p) => an.xp.map((x, e) => x + an.base.reduce((s, v, l) => s + (p[l] || 0) * v[e], 0));

  /** Restricciones lineales a·p + c ≥ 0 de la región operable (q ≥ 0 y, si aplica, q1 ≤ capacidad). */
  function restricciones(R0, an) {
    const out = an.xp.map((x, e) => ({ e, tipo: 'min', a: an.base.map(v => v[e]), c: x, texto: `q${e + 1} ≥ 0` }));
    if (R0.capQ1 != null) out.push({ e: 0, tipo: 'cap', a: an.base.map(v => -v[0]), c: R0.capQ1 - an.xp[0], texto: `q1 ≤ ${R0.capQ1}` });
    return out;
  }

  /** Recorte de Sutherland–Hodgman: polígono factible en el plano (t, u). */
  function poligonoFactible(restr, caja = 2000) {
    let P = [[-caja, -caja], [caja, -caja], [caja, caja], [-caja, caja]];
    for (const { a, c } of restr) {
      if (Math.abs(a[0]) < 1e-12 && Math.abs(a[1]) < 1e-12) { if (c < -1e-9) return []; continue; }
      const f = p => a[0] * p[0] + a[1] * p[1] + c, Q = [];
      for (let i = 0; i < P.length; i++) {
        const A = P[i], B = P[(i + 1) % P.length], fa = f(A), fb = f(B);
        if (fa >= -1e-9) Q.push(A);
        if ((fa >= -1e-9) !== (fb >= -1e-9)) { const s = fa / (fa - fb); Q.push([A[0] + s * (B[0] - A[0]), A[1] + s * (B[1] - A[1])]); }
      }
      P = Q;
      if (!P.length) return [];
    }
    return P;
  }

  /** Vértices del poliedro factible en R³ (enumeración de tríos de planos). */
  function verticesFactibles3(restr, caja = 2000) {
    const planos = restr.map(r => ({ a: r.a, c: r.c }));
    for (let k = 0; k < 3; k++) {
      const a1 = [0, 0, 0], a2 = [0, 0, 0]; a1[k] = 1; a2[k] = -1;
      planos.push({ a: a1, c: caja }, { a: a2, c: caja });
    }
    const V = [];
    for (let i = 0; i < planos.length; i++) for (let j = i + 1; j < planos.length; j++) for (let k = j + 1; k < planos.length; k++) {
      const M = [planos[i].a, planos[j].a, planos[k].a];
      if (Math.abs(AL.det(M)) < 1e-9) continue;
      const p = AL.resolver(M, [-planos[i].c, -planos[j].c, -planos[k].c]);
      if (planos.every(pl => pl.a[0] * p[0] + pl.a[1] * p[1] + pl.a[2] * p[2] + pl.c >= -1e-7) && !V.some(v => Math.hypot(v[0] - p[0], v[1] - p[1], v[2] - p[2]) < 1e-6)) V.push(p);
    }
    return V;
  }

  /** Solución única por mallas (Teorema 2.11) con todo el desarrollo. */
  function mallas(R0, an) {
    if (!an.consistente) return null;
    const C = an.base, Rm = AL.diag(R0.r);
    const CR = AL.multiplicar(C, Rm), G = AL.multiplicar(CR, AL.transpuesta(C));
    const CRqp = AL.aplicar(CR, an.xp);
    const t = AL.resolver(G, CRqp.map(x => -x));
    const q = caudales(an, t);
    const h = q.map((x, e) => R0.r[e] * x);
    const cierres = C.map(c => c.reduce((s, ce, e) => s + ce * h[e], 0));
    const propios = AL.propiosSimetrica(G).valores, menores = AL.menoresPrincipales(G);
    return { C, G, CRqp, t, q, h, cierres, propios, menores, simetrica: G.every((f, i) => f.every((x, j) => Math.abs(x - G[j][i]) < 1e-12)) };
  }

  /** Función de energía Φ(p) = ½ Σ r_e q_e² (su mínimo es la solución de mallas). */
  const energia = (R0, an, p) => 0.5 * caudales(an, p).reduce((s, q, e) => s + R0.r[e] * q * q, 0);
  /** Gradiente de Φ: ∇Φ = C R q. */
  const gradEnergia = (R0, an, p) => { const q = caudales(an, p); return an.base.map(c => c.reduce((s, ce, e) => s + ce * R0.r[e] * q[e], 0)); };

  /**
   * Línea piezométrica: cargas relativas a la PTAP Mamatoco (H₁ = H0) recorriendo un
   * árbol generador; en los arcos que cierran mallas se mide la discrepancia
   * Hᵢ − Hⱼ − r_e q_e, que es cero solo si se cumple la ley de mallas.
   */
  function cargas(R0, q, H0 = 0) {
    const H = Array(R0.n).fill(null); H[0] = H0;
    const arbol = new Set(), cola = [0];
    while (cola.length) {
      const k = cola.shift();
      R0.arcos.forEach(([i, j], e) => {
        if (i - 1 === k && H[j - 1] === null) { H[j - 1] = H[k] - R0.r[e] * q[e]; arbol.add(e); cola.push(j - 1); }
        else if (j - 1 === k && H[i - 1] === null) { H[i - 1] = H[k] + R0.r[e] * q[e]; arbol.add(e); cola.push(i - 1); }
      });
    }
    const cierres = R0.arcos.map(([i, j], e) => (arbol.has(e) ? 0 : H[i - 1] - H[j - 1] - R0.r[e] * q[e]));
    return { H, arbol: [...arbol].sort((a, b) => a - b), cierres };
  }

  /** Residuo nodal A q − b (verificación por sustitución). */
  const residuo = (R0, q) => AL.aplicar(R0.A, q).map((x, k) => x - R0.b[k]);

  /** Nombre de un arco con su sentido de referencia. */
  const nombreArco = (R0, e) => `q${e + 1}: ${R0.arcos[e][0]} → ${R0.arcos[e][1]}`;

  const P1 = { FUENTES, CAPACIDAD, POZOS, V_TOTAL, NODOS, NODO_POZOS, ARCOS, ARCOS_POZOS, R, R_POZOS, ESCENARIOS, demandas, red, conexo, puentes, analizar, caudales, restricciones, poligonoFactible, verticesFactibles3, mallas, energia, gradEnergia, cargas, residuo, nombreArco };
  raiz.P1 = P1;
  if (typeof module !== 'undefined') module.exports = P1;
})(typeof window !== 'undefined' ? window : globalThis);
