/* ============================================================================
   p2-comun.js — Proyecto 2: estado compartido, panel de mando (escenarios de
   la Tabla 1, laboratorio, calibración y vertimiento), gráficas y enlace.
   ========================================================================== */
(function (raiz) {
  'use strict';
  const { SIM, P2, AL, FMT: F } = raiz;
  const el = SIM.el, UI = SIM.UI;

  const INICIAL = { r: 0, alfa: 0.5, Q: 34.5, fk: 1, C0: 250.7, E: [0.89, 0.59, 0.62], W: 0, Wj: 2, Cstar: 30, detModo: 'cof', senX: 'r', dias: 40, c0: null, vistaInv: 'perspectiva' };
  const E2 = (SIM.p2 = JSON.parse(JSON.stringify(INICIAL)));
  SIM.p2Inicial = () => JSON.parse(JSON.stringify(INICIAL));
  const CLAVES = ['1', '2', '3', '4', '5', '6'];
  const estModelo = () => ({ r: E2.r, alfa: E2.alfa, Q: E2.Q, fk: E2.fk, C0: E2.C0, E: E2.E, W: E2.W, Wj: E2.Wj });

  let cache = null, clave = '';
  SIM.p2calc = () => {
    const k = JSON.stringify(estModelo());
    if (k === clave && cache) return cache;
    const m = P2.modelo(estModelo());
    cache = { m, dom: P2.dominancia(m.M), cof: AL.cofactores(m.M, 0), cra: AL.cramer(m.M, m.w), neu: P2.neumann(m.M), tri: P2.esTriangularInf(m.M), propiosM: AL.propiosGeneral(m.M) };
    clave = k;
    return cache;
  };
  /** ¿El estado coincide con un escenario de la Tabla 1? */
  const esEscenario = Esc => { const d = Object.assign({}, { r: 0, alfa: 0.5, Q: 34.5, fk: 1 }, Esc.est); return ['r', 'alfa', 'Q', 'fk'].every(p => Math.abs(E2[p] - d[p]) < 1e-9) && E2.W === 0 && Math.abs(E2.C0 - 250.7) < 1e-9 && E2.E.every((x, i) => Math.abs(x - P2.DATOS.E[i]) < 1e-9); };

  SIM.p2Cambiar = (cambios, { animar = false } = {}) => {
    const antes = SIM.p2calc().m.c.slice();
    Object.assign(E2, cambios);
    E2.c0 = animar ? antes : null;
    SIM.cambiar(SIM.est.m);
    if (animar && SIM.actual().animarCambio) SIM.actual().animarCambio();
  };
  SIM.p2Escenario = Esc => SIM.p2Cambiar(Object.assign({ r: 0, alfa: 0.5, Q: 34.5, fk: 1, W: 0, C0: 250.7, E: P2.DATOS.E.slice() }, Esc.est), { animar: true });

  SIM.p2Mando = (extras = []) => {
    const m = UI.limpiar(), C = SIM.p2calc();
    m.append(UI.grupo('Escenarios de la Tabla 1', 'Proyecto 2', P2.ESCENARIOS.map((Esc, i) => UI.tarjeta({ clave: CLAVES[i], titulo: Esc.nombre, sub: `Ce = ${F.num(Esc.ref.Ce, 2)} mg/L · E = ${F.num(Esc.ref.E, 2)} %`, pulsado: esEscenario(Esc), accion: () => SIM.p2Escenario(Esc) }))));
    const fijar = p => v => { E2[p] = v; E2.c0 = null; SIM.refrescar(p); };
    m.append(UI.grupo('Laboratorio', 'parámetros del sistema',
      UI.deslizador({ txt: 'Recirculación $r$', min: 0, max: 2, paso: 0.01, valor: E2.r, dec: 2, accion: fijar('r'), alSoltar: () => SIM.cambiar(SIM.est.m) }),
      UI.deslizador({ txt: 'Reparto $\\alpha$ (a la laguna 2)', min: 0, max: 1, paso: 0.01, valor: E2.alfa, dec: 2, accion: fijar('alfa'), alSoltar: () => SIM.cambiar(SIM.est.m) }),
      UI.deslizador({ txt: 'Caudal afluente $Q$ (L/s)', min: 5, max: 120, paso: 0.05, valor: E2.Q, dec: 2, accion: fijar('Q'), alSoltar: () => SIM.cambiar(SIM.est.m) }),
      UI.deslizador({ txt: 'Factor de las constantes $k_i$', min: 0.3, max: 1.5, paso: 0.01, valor: E2.fk, dec: 2, accion: fijar('fk'), alSoltar: () => SIM.cambiar(SIM.est.m) }),
      UI.deslizador({ txt: 'DBO₅ afluente $C_0$ (mg/L)', min: 50, max: 400, paso: 0.1, valor: E2.C0, dec: 1, accion: fijar('C0'), alSoltar: () => SIM.cambiar(SIM.est.m) }),
      UI.botones([{ txt: 'Volver al caso base', accion: () => SIM.p2Escenario(P2.ESCENARIOS[0]) }]),
      UI.nota('Al soltar un deslizador se recalculan las curvas y la animación. Las tarjetas de escenario animan la transición desde el estado anterior.')));
    const efi = el('table', { class: 'mini' }, el('thead', {}, el('tr', {}, el('th', {}, 'Laguna'), el('th', {}, 'Eficiencia'), el('th', {}, 'β'), el('th', {}, 'k (d⁻¹)'))),
      el('tbody', {}, [0, 1, 2].map(i => el('tr', {}, el('td', {}, P2.NOMBRES[i].replace('Laguna ', '')), el('td', {}, el('input', { type: 'number', min: 0.05, max: 0.99, step: 0.01, value: E2.E[i], onchange: ev => { const v = Math.min(0.99, Math.max(0.05, +ev.target.value || E2.E[i])); const E = E2.E.slice(); E[i] = v; SIM.p2Cambiar({ E }); } })), el('td', {}, F.num(C.m.cal.beta[i], 4)), el('td', {}, F.num(C.m.k[i], 3))))));
    m.append(UI.grupo('Calibración', 'Ejemplo 3.9', UI.nota('Con $r = 0$ y $\\alpha = \\tfrac12$: $\\beta_1 = \\dfrac{E_1}{1-E_1}$, $\\beta_{2,3} = \\dfrac{\\alpha E}{1-E}$, $k_i = \\beta_i Q / V_i$.'), efi));
    m.append(UI.grupo('Vertimiento directo', 'Ejemplo 3.12',
      UI.deslizador({ txt: 'Carga $W$ (kg DBO/d)', min: 0, max: 200, paso: 1, valor: E2.W, dec: 0, accion: fijar('W'), alSoltar: () => SIM.cambiar(SIM.est.m) }),
      UI.chips([[1, 'Laguna 1'], [2, 'Laguna 2'], [3, 'Laguna 3']], E2.Wj, v => SIM.p2Cambiar({ Wj: v })),
      UI.botones([{ txt: 'Carrotanque de 50 kg/d en la laguna 2', accion: () => SIM.p2Cambiar({ W: 50, Wj: 2, r: 0, alfa: 0.5, Q: 34.5, fk: 1 }, { animar: true }) }]),
      UI.nota('La carga entra como $W/Q$ en la componente $j$ de $w$; por linealidad $\\Delta c = (W/Q)\\,M^{-1}e_j$.')));
    extras.forEach(x => m.append(x));
    m.append(UI.grupo('Datos y supuestos', 'Correa Restrepo (2008)',
      UI.caja('dato', 'Datos reales (Correa Restrepo, 2008)', 'Anaerobia 110 × 50 m, 2,5 m de profundidad; dos facultativas de 133 × 54 m, 1,5 m. Caudal afluente medido 34,5 L/s (diseño 62,35 L/s). DBO₅ afluente: 296,3; 281,1; 122,0 y 303,3 mg/L. Eficiencias en DBO₅ soluble: 89 %, 59 % y 62 %; sistema 92 %. Tiempos de retención medidos: 6, 13 y 10 días.'),
      UI.caja('supuesto', 'Supuesto didáctico 2.1', 'Mezcla completa en estado estacionario con decaimiento de primer orden; volúmenes prismáticos $V_1 = 13\\,750$ m³, $V_2 = V_3 = 10\\,773$ m³; $Q = 2\\,980{,}8$ m³/d y $C_0 \\approx 250{,}7$ mg/L; $k_i$ calibradas con eficiencias solubles.')));
  };

  // --------------------------------------------------------------- gráficas
  /** Gráfica de líneas sobre un contexto 2D (claro u oscuro). */
  SIM.grafica = (c, W, H, o) => {
    const osc = !!o.oscuro, m = Object.assign({ t: 18, r: 16, b: 38, l: 54 }, o.margen || {});
    const [x0, x1] = o.x, [y0, y1] = o.y, X = x => m.l + ((x - x0) / (x1 - x0)) * (W - m.l - m.r), Y = y => H - m.b - ((y - y0) / (y1 - y0 || 1)) * (H - m.t - m.b);
    const cTxt = osc ? '#9fb6c4' : '#73858f', cRej = osc ? 'rgba(160,200,220,.12)' : '#e1e9ee', cEje = osc ? 'rgba(220,235,240,.6)' : '#475a67';
    c.save(); c.font = '12px Barlow, system-ui, sans-serif';
    const nice = (a, b, n) => { const s = (b - a) / n, p = Math.pow(10, Math.floor(Math.log10(s))), q = s / p; return (q < 1.5 ? 1 : q < 3.5 ? 2 : q < 7.5 ? 5 : 10) * p; };
    const sx = nice(x0, x1, o.nx || 6), sy = nice(y0, y1, o.ny || 5);
    c.strokeStyle = cRej; c.lineWidth = 1; c.fillStyle = cTxt;
    for (let x = Math.ceil(x0 / sx) * sx; x <= x1 + 1e-9; x += sx) { c.beginPath(); c.moveTo(X(x), m.t); c.lineTo(X(x), H - m.b); c.stroke(); c.textAlign = 'center'; c.fillText(F.num(x, sx < 1 ? (sx < 0.1 ? 2 : 1) : 0), X(x), H - m.b + 15); }
    for (let y = Math.ceil(y0 / sy) * sy; y <= y1 + 1e-9; y += sy) { c.beginPath(); c.moveTo(m.l, Y(y)); c.lineTo(W - m.r, Y(y)); c.stroke(); c.textAlign = 'right'; c.fillText(F.num(y, sy < 1 ? (sy < 0.1 ? 2 : 1) : 0), m.l - 6, Y(y) + 4); }
    c.strokeStyle = cEje; c.beginPath(); c.moveTo(m.l, m.t); c.lineTo(m.l, H - m.b); c.lineTo(W - m.r, H - m.b); c.stroke();
    c.fillStyle = osc ? '#e9eff2' : '#13232f'; c.textAlign = 'center'; c.fillText(o.ejeX || '', (m.l + W - m.r) / 2, Math.min(H - 6, H - m.b + 32));
    c.save(); c.translate(13, (m.t + H - m.b) / 2); c.rotate(-Math.PI / 2); c.fillText(o.ejeY || '', 0, 0); c.restore();
    c.beginPath(); c.rect(m.l, m.t - 4, W - m.l - m.r, H - m.t - m.b + 8); c.clip();
    (o.franjas || []).forEach(f => { c.fillStyle = f.color; c.fillRect(X(f.x0), m.t, X(f.x1) - X(f.x0), H - m.t - m.b); });
    (o.hlineas || []).forEach(h => { c.strokeStyle = h.color; c.setLineDash(h.guion || [6, 4]); c.lineWidth = 1.4; c.beginPath(); c.moveTo(m.l, Y(h.y)); c.lineTo(W - m.r, Y(h.y)); c.stroke(); c.setLineDash([]); if (h.txt) { c.fillStyle = h.color; c.textAlign = 'right'; c.fillText(h.txt, W - m.r - 4, Y(h.y) - 5); } });
    (o.series || []).forEach(s => { c.strokeStyle = s.color; c.lineWidth = s.ancho || 2; c.setLineDash(s.guion || []); c.beginPath(); s.pts.forEach(([x, y], i) => (i ? c.lineTo(X(x), Y(y)) : c.moveTo(X(x), Y(y)))); c.stroke(); c.setLineDash([]); });
    (o.vlineas || []).forEach(v => { c.strokeStyle = v.color; c.setLineDash(v.guion || []); c.lineWidth = v.ancho || 1.4; c.beginPath(); c.moveTo(X(v.x), m.t); c.lineTo(X(v.x), H - m.b); c.stroke(); c.setLineDash([]); if (v.txt) { c.fillStyle = v.color; c.textAlign = 'left'; c.fillText(v.txt, X(v.x) + 5, m.t + 12); } });
    (o.marcas || []).forEach(p => {
      c.fillStyle = p.relleno === false ? 'transparent' : p.color; c.strokeStyle = p.color; c.lineWidth = 2;
      c.beginPath(); if (p.forma === 'rombo') { const x = X(p.x), y = Y(p.y), r = (p.r || 5) + 1; c.moveTo(x, y - r); c.lineTo(x + r, y); c.lineTo(x, y + r); c.lineTo(x - r, y); c.closePath(); } else c.arc(X(p.x), Y(p.y), p.r || 5, 0, 6.283);
      if (p.relleno !== false) c.fill(); c.stroke();
      if (p.txt) { c.fillStyle = p.colorTxt || p.color; c.textAlign = p.alin || 'left'; c.fillText(p.txt, X(p.x) + (p.alin === 'right' ? -8 : 8), Y(p.y) + (p.dy || -8)); }
    });
    c.restore();
    // leyenda
    const ley = (o.series || []).filter(s => s.nombre);
    if (ley.length) { let x = m.l + 8; c.save(); c.font = '12px Barlow, system-ui, sans-serif'; ley.forEach(s => { c.strokeStyle = s.color; c.lineWidth = 2.5; c.setLineDash(s.guion || []); c.beginPath(); c.moveTo(x, m.t + 6); c.lineTo(x + 16, m.t + 6); c.stroke(); c.setLineDash([]); c.fillStyle = osc ? '#e9eff2' : '#13232f'; c.textAlign = 'left'; c.fillText(s.nombre, x + 20, m.t + 10); x += 28 + c.measureText(s.nombre).width; }); c.restore(); }
    return { X, Y };
  };
  /** Lienzo para una gráfica dentro de las hojas claras. */
  SIM.lienzoGrafica = (alto = 260) => {
    const cv = el('canvas', { class: 'grafica', style: `height:${alto}px` });
    cv.dibujar = o => {
      const r = raiz.devicePixelRatio || 1, w = cv.clientWidth || 400, h = alto;
      if (cv.width !== Math.round(w * r)) { cv.width = Math.round(w * r); cv.height = Math.round(h * r); }
      const c = cv.getContext('2d'); c.setTransform(r, 0, 0, r, 0, 0); c.clearRect(0, 0, w, h); return SIM.grafica(c, w, h, o);
    };
    return cv;
  };
  SIM.COLORES_LAGUNA = ['#c77d1a', '#257de0', '#7a63e0', '#00a888'];

  // --------------------------------------------- estado en la dirección
  SIM.codificadores.push({
    aHash(p) {
      if (SIM.est.sim !== 2) return;
      const d = INICIAL;
      if (E2.r !== d.r) p.set('r', E2.r);
      if (E2.alfa !== d.alfa) p.set('a', E2.alfa);
      if (E2.Q !== d.Q) p.set('Q', E2.Q);
      if (E2.fk !== d.fk) p.set('fk', E2.fk);
      if (E2.C0 !== d.C0) p.set('C0', E2.C0);
      if (E2.E.some((x, i) => x !== d.E[i])) p.set('E', E2.E.join(','));
      if (E2.W) { p.set('W', E2.W); p.set('Wj', E2.Wj); }
      if (E2.Cstar !== d.Cstar) p.set('Cs', E2.Cstar);
      if (E2.detModo !== d.detModo) p.set('dm', E2.detModo);
      if (E2.senX !== d.senX) p.set('sx', E2.senX);
    },
    deHash(p) {
      const n = (k, a, b) => { const v = +p.get(k); return p.get(k) != null && Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : null; };
      const set = (k, cl, a, b) => { const v = n(k, a, b); if (v != null) E2[cl] = v; };
      set('r', 'r', 0, 5); set('a', 'alfa', 0, 1); set('Q', 'Q', 1, 400); set('fk', 'fk', 0.05, 5); set('C0', 'C0', 1, 2000); set('W', 'W', 0, 2000); set('Cs', 'Cstar', 1, 500);
      const wj = n('Wj', 1, 3); if (wj) E2.Wj = Math.round(wj);
      if (p.get('E')) { const E = p.get('E').split(',').map(Number); if (E.length === 3 && E.every(x => x > 0 && x < 1)) E2.E = E; }
      if (['cof', 'cramer', 'tri', 'dom'].includes(p.get('dm'))) E2.detModo = p.get('dm');
      if (['r', 'alfa', 'Q', 'det'].includes(p.get('sx'))) E2.senX = p.get('sx');
    },
  });
})(window);
