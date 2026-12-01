// Exporta los resultados del motor JavaScript a datos/resultados_js.json para la
// validación cruzada con Python. Ejecutar: node pruebas/exportar_resultados.js
const fs = require('fs');
const path = require('path');
const P1 = require('../js/ecuaciones/proyecto1.js');
const P2 = require('../js/ecuaciones/proyecto2.js');

const p1 = {};
for (const esc of ['actual', 'pozos']) {
  const R = P1.red({ esc }), an = P1.analizar(R), ms = P1.mallas(R, an);
  p1[esc] = { qp: an.xp, G: ms.G, q: ms.q, t: ms.t };
}
const p2 = { tabla1: P2.ESCENARIOS.map(E => { const m = P2.modelo(E.est); return { escenario: E.nombre, det: m.D, c: m.c, Ce: m.Ce }; }), inv_r05: P2.modelo({ r: 0.5 }).Minv };
const destino = path.join(__dirname, '..', 'datos', 'resultados_js.json');
fs.writeFileSync(destino, JSON.stringify({ p1, p2 }, null, 2));
console.log('Resultados del motor JavaScript guardados en', destino);
