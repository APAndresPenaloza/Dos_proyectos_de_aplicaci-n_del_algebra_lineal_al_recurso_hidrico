/* ============================================================================
   referencia.js — Valores publicados en la guía (Chacuto López, 2026).
   El simulador los repite al abrir (validar.js) y las pruebas de Node también.
   Cada caso indica el ejemplo de la guía y la tolerancia: la precisión con la
   que la guía redondea el número.
   ========================================================================== */
(function (raiz) {
  'use strict';
  const REF = {
    p1: {
      ej212: { rA: 7, rAb: 7, libres: [4, 9], xp: [305, 241, 110, 0, 90, 222, 176, 178, 0], suma: 0, puenteQ5: 90, region: { t: [0, 110], u: [0, 178] } },
      ej213: { G: [[0.045, 0], [0, 0.045]], CRqp: [-0.198, -2.24], t: 4.4, u: 448 / 9, q: [309.4, 236.6, 105.6, 4.4, 90, 172.22, 225.78, 128.22, 49.78] },
      ej214: { suma: 624, rA: 7, rAb: 8, lambda: 320 / 944 },
      ej215: { suma: -221, oferta: 1165 },
      ej23: { demandas: [551, 183, 153, 122, 61, 245], mallas: 3 },
      ej26: { lambda: 691 / 944 },
    },
    p2: {
      ej39: { beta: [8.0909, 0.7195, 0.8158], k: [1.754, 0.199, 0.226], V: [13750, 10773, 10773], Qd: 2980.8 },
      ej310: { det: 14.587, c: [27.57, 11.31, 10.48], Ce: 10.89, E: 95.7, Minv: [[0.1100, 0, 0], [0.0451, 0.8200, 0], [0.0418, 0, 0.7600]] },
      ej311: { det: 21.4990, terminos: [22.0682, -0.2936, -0.2755], detM: [576.79, 294.38, 276.28], c: [26.83, 13.69, 12.85], Ce: 13.27 },
      ej312: { carga: 16.77, dC2: 13.75 },
      theta: [4.6, 7.2, 7.2],
    },
  };
  raiz.REF = REF;
  if (typeof module !== 'undefined') module.exports = REF;
})(typeof window !== 'undefined' ? window : globalThis);
