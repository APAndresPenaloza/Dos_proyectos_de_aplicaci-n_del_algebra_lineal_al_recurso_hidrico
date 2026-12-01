/* ============================================================================
   validar.js — Validación interna. Repite en el navegador (y en Node) todos los
   ejemplos numéricos de la guía y compara con referencia.js. El resultado se
   muestra en la franja verde y en el pie de página.
   ========================================================================== */
(function (raiz) {
  'use strict';
  const AL = raiz.AL || require('../ecuaciones/algebra.js');
  const P1 = raiz.P1 || require('../ecuaciones/proyecto1.js');
  const P2 = raiz.P2 || require('../ecuaciones/proyecto2.js');
  const REF = raiz.REF || require('../ecuaciones/referencia.js');

  function validar() {
    const out = [];
    const caso = (proy, nombre, valor, esperado, tol) => {
      const v = [].concat(valor).flat(), e = [].concat(esperado).flat();
      const dif = v.length === e.length ? Math.max(...v.map((x, i) => Math.abs(x - e[i]))) : Infinity;
      out.push({ proy, nombre, dif, tol, ok: dif <= tol });
    };
    const si = (proy, nombre, cond) => out.push({ proy, nombre, dif: cond ? 0 : 1, tol: 0, ok: !!cond });

    // ---------------- Proyecto 1 ----------------
    const R = P1.red({ esc: 'actual' }), an = P1.analizar(R), r1 = REF.p1;
    caso('P1', 'Ej. 2.12 · 1ᵀb = 0', R.suma, r1.ej212.suma, 1e-9);
    caso('P1', 'Ej. 2.12 · rang A = rang [A|b] = 7', [an.rA, an.rAb], [r1.ej212.rA, r1.ej212.rAb], 0);
    caso('P1', 'Ej. 2.12 · variables libres q4 y q9', an.libres.map(x => x + 1), r1.ej212.libres, 0);
    caso('P1', 'Ej. 2.12 · solución particular q_p', an.xp, r1.ej212.xp, 1e-9);
    si('P1', 'Prop. 2.8 · c₁ y c₂ son vectores de malla (A c = 0)', an.base.every(c => AL.aplicar(R.A, c).every(x => Math.abs(x) < 1e-12)));
    caso('P1', 'Prop. 2.9 · puente q5 = 90 L/s', an.puentes.length === 1 && an.puentes[0].e === 4 ? an.puentes[0].q : NaN, r1.ej212.puenteQ5, 1e-9);
    const pol = P1.poligonoFactible(P1.restricciones(R, an));
    caso('P1', 'Región operable 0 ≤ t ≤ 110, 0 ≤ u ≤ 178', [Math.min(...pol.map(p => p[0])), Math.max(...pol.map(p => p[0])), Math.min(...pol.map(p => p[1])), Math.max(...pol.map(p => p[1]))], [0, 110, 0, 178], 1e-6);
    caso('P1', 'Teorema 2.4 · rang A = n − 1', an.rA, R.n - 1, 0);
    const ms = P1.mallas(R, an);
    caso('P1', 'Ej. 2.13 · G_R = C R Cᵀ', ms.G, r1.ej213.G, 1e-12);
    caso('P1', 'Ej. 2.13 · C R q_p', ms.CRqp, r1.ej213.CRqp, 1e-9);
    caso('P1', 'Ej. 2.13 · t = 4,4 y u = 448/9', ms.t, [r1.ej213.t, r1.ej213.u], 1e-9);
    caso('P1', 'Ej. 2.13 · caudales q', ms.q, r1.ej213.q, 0.006);
    caso('P1', 'Ej. 2.13 · las mallas suman cero', ms.cierres, [0, 0], 1e-12);
    si('P1', 'Teorema 2.11 · G_R simétrica y definida positiva', ms.simetrica && ms.propios.every(x => x > 0));
    const Rs = P1.red({ esc: 'seca' }), ans = P1.analizar(Rs);
    caso('P1', 'Ej. 2.14 · época seca: 1ᵀb = 624, rangos 7 y 8', [Rs.suma, ans.rA, ans.rAb], [r1.ej214.suma, r1.ej214.rA, r1.ej214.rAb], 1e-9);
    caso('P1', 'Ej. 2.14 · racionamiento λ = 320/944', Rs.lambdaEq, r1.ej214.lambda, 1e-12);
    const Rl = P1.red({ esc: 'lluvias' });
    caso('P1', 'Ej. 2.15 · lluvias: 1ᵀb = −221', [Rl.suma, Rl.oferta], [r1.ej215.suma, r1.ej215.oferta], 1e-9);
    const Rp = P1.red({ esc: 'pozos' }), anp = P1.analizar(Rp);
    caso('P1', 'Ej. 2.3 · demandas con 1 315 L/s y 3 mallas', [Rp.dBase, anp.L], [r1.ej23.demandas, r1.ej23.mallas], 0);
    caso('P1', 'Ej. 2.6 · λ con pozos = 691/944', P1.red({ esc: 'secaPozos' }).lambdaEq, r1.ej26.lambda, 1e-12);

    // ---------------- Proyecto 2 ----------------
    const r2 = REF.p2, cal = P2.calibrar();
    caso('P2', 'Ej. 3.9 · β₁, β₂, β₃', cal.beta, r2.ej39.beta, 5e-5);
    caso('P2', 'Ej. 3.9 · k₁, k₂, k₃ (d⁻¹)', cal.k, r2.ej39.k, 5e-4);
    caso('P2', 'Supuesto 2.1 · volúmenes y Q', [P2.V, cal.Qd], [r2.ej39.V, r2.ej39.Qd], 1e-9);
    const b0 = P2.modelo();
    caso('P2', 'Ej. 3.10 · det M (Lema 3.3)', b0.D, r2.ej310.det, 1e-3);
    caso('P2', 'Ej. 3.10 · C₁, C₂, C₃', b0.c, r2.ej310.c, 0.01);
    caso('P2', 'Ej. 3.10 · Cₑ y eficiencia', [b0.Ce, 100 * b0.E], [r2.ej310.Ce, r2.ej310.E], 0.05);
    caso('P2', 'Ej. 3.10 · M⁻¹', b0.Minv, r2.ej310.Minv, 5e-5);
    si('P2', 'Teorema 3.7 · M⁻¹ ≥ 0', b0.Minv.flat().every(x => x >= -1e-12));
    const m5 = P2.modelo({ r: 0.5 }), cof = AL.cofactores(m5.M, 0), cr = AL.cramer(m5.M, m5.w);
    caso('P2', 'Ej. 3.11 · det M = 21,4990', m5.D, r2.ej311.det, 1e-4);
    caso('P2', 'Ej. 3.11 · términos del desarrollo', [cof[0].termino, cof[1].termino + cof[2].termino], [r2.ej311.terminos[0], r2.ej311.terminos[1] + r2.ej311.terminos[2]], 1e-3);
    caso('P2', 'Ej. 3.11 · det Mᵢ (Cramer; la guía redondea los factores)', cr.dets, r2.ej311.detM, 0.1);
    caso('P2', 'Ej. 3.11 · C₁, C₂, C₃ y Cₑ', [cr.x, m5.Ce], [r2.ej311.c, r2.ej311.Ce], 0.01);
    si('P2', 'Prop. 3.5 · dominancia por columnas', P2.dominancia(m5.M).every(d => d.ok));
    const mv = P2.modelo({ W: 50, Wj: 2 });
    caso('P2', 'Ej. 3.12 · W/Q y ΔC₂', [mv.carga, mv.c[1] - b0.c[1]], [r2.ej312.carga, r2.ej312.dC2], 0.01);
    caso('P2', 'Ej. 3.12 · ΔC₁ = ΔC₃ = 0', [mv.c[0] - b0.c[0], mv.c[2] - b0.c[2]], [0, 0], 1e-12);
    P2.ESCENARIOS.forEach(E => {
      const m = P2.modelo(E.est);
      caso('P2', `Tabla 1 · ${E.nombre}`, [m.D, m.c, m.Ce, 100 * m.E], [E.ref.det, E.ref.c, E.ref.Ce, E.ref.E], 0.0101);
    });
    caso('P2', 'Discusión · θ₁ ≈ 4,6 d y θ₂,₃ ≈ 7,2 d', b0.theta, r2.theta, 0.05);

    const correctas = out.filter(x => x.ok).length;
    return { total: out.length, correctas, detalle: out };
  }

  raiz.VALIDAR = validar;
  if (typeof module !== 'undefined') module.exports = validar;
})(typeof window !== 'undefined' ? window : globalThis);
