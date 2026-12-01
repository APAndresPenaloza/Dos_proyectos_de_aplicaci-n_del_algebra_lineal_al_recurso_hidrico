/* ============================================================================
   p2-sen.js — Proyecto 2 · Módulo «Escenarios y sensibilidad»
   ----------------------------------------------------------------------------
   Curvas Cₑ(r), Cₑ(α), Cₑ(Q) y det M(r) con los puntos de la Tabla 1,
   el α óptimo (Ejercicio 3.3), el caudal máximo para un límite C*
   (Ejercicio 3.5) y la comparación de kᵢ con volúmenes geométricos y con
   tiempos de retención medidos (Ejercicio 3.6). La línea de tiempo recorre la
   curva con un cursor.
   ========================================================================== */
(function (raiz) {
  'use strict';
  const { SIM, P2, AL, FMT: F } = raiz;
  const E2 = SIM.p2, UI = SIM.UI;
  const COL = SIM.COLORES_LAGUNA;
  let curvas = null, clave = '', cursorX = null;

  const MODOS = {
    r: { txt: 'Cₑ frente a r', param: 'r', x: [0, 2], ejeX: 'recirculación r', ejeY: 'DBO₅ (mg/L)' },
    alfa: { txt: 'Cₑ frente a α', param: 'alfa', x: [0, 1], ejeX: 'reparto α hacia la laguna 2', ejeY: 'DBO₅ (mg/L)' },
    Q: { txt: 'Cₑ frente a Q', param: 'Q', x: [5, 120], ejeX: 'caudal afluente Q (L/s)', ejeY: 'DBO₅ (mg/L)' },
    det: { txt: 'det M frente a r', param: 'r', x: [0, 2], ejeX: 'recirculación r', ejeY: 'det M' },
  };
  const estM = () => ({ r: E2.r, alfa: E2.alfa, Q: E2.Q, fk: E2.fk, C0: E2.C0, E: E2.E, W: E2.W, Wj: E2.Wj });

  function calcular() {
    const k = JSON.stringify([estM(), E2.senX, E2.Cstar]);
    if (k === clave && curvas) return curvas;
    const M = MODOS[E2.senX], est = estM();
    const pts = P2.curva(est, M.param, M.x[0], M.x[1], 160);
    const opt = P2.alfaOptimo(est), qmax = P2.caudalMaximo(est, E2.Cstar);
    curvas = { M, pts, opt, qmax };
    clave = k;
    return curvas;
  }

  function dibujar() {
    const v = SIM.vista2d(), c = v.iniciar(), K = calcular(), M = K.M, actual = SIM.p2calc().m;
    const det = E2.senX === 'det';
    const ys = det ? K.pts.map(p => p.det) : K.pts.flatMap(p => [p.Ce, ...p.c]);
    const ymax = Math.max(...ys, det ? 0 : E2.senX === 'Q' ? E2.Cstar : 0) * 1.1;
    const series = det ? [{ pts: K.pts.map(p => [p.x, p.det]), color: '#ffd2b8', nombre: 'det M', ancho: 2.6 }]
      : [0, 1, 2].map(i => ({ pts: K.pts.map(p => [p.x, p.c[i]]), color: ['#f0a43c', '#5aa9ff', '#b9a6ff'][i], nombre: `C${F.sub(i + 1)}` })).concat([{ pts: K.pts.map(p => [p.x, p.Ce]), color: '#5fe0c8', nombre: 'Cₑ', ancho: 3 }]);
    const marcas = [], hlineas = [], vlineas = [];
    const xAct = E2[M.param];
    marcas.push({ x: xAct, y: det ? actual.D : actual.Ce, color: '#ff8f52', r: 7, txt: `actual: ${F.num(det ? actual.D : actual.Ce, 2)}`, colorTxt: '#ffd2b8' });
    P2.ESCENARIOS.forEach(Esc => {
      const e = Object.assign({ r: 0, alfa: 0.5, Q: 34.5, fk: 1 }, Esc.est);
      const otros = ['r', 'alfa', 'Q', 'fk'].filter(p => p !== M.param);
      if (otros.every(p => Math.abs(e[p] - ({ r: E2.r, alfa: E2.alfa, Q: E2.Q, fk: E2.fk })[p]) < 1e-9) && E2.W === 0 && Math.abs(E2.C0 - 250.7) < 1e-9)
        marcas.push({ x: e[M.param], y: det ? Esc.ref.det : Esc.ref.Ce, color: '#ffffff', relleno: false, r: 6, txt: `Tabla 1: ${F.num(det ? Esc.ref.det : Esc.ref.Ce, 2)}`, colorTxt: '#e9eff2', dy: 18 });
    });
    if (E2.senX === 'alfa') { marcas.push({ x: K.opt.alfa, y: K.opt.Ce, color: '#b9a6ff', forma: 'rombo', r: 6, txt: `α* = ${F.num(K.opt.alfa, 3)} (Ej. 3.3)`, colorTxt: '#d9cfff', dy: 22, alin: 'right' }); }
    if (E2.senX === 'Q') { hlineas.push({ y: E2.Cstar, color: '#ff8f52', txt: `C* = ${F.num(E2.Cstar, 1)} mg/L (valor de ejemplo)` }); if (K.qmax.Q) vlineas.push({ x: K.qmax.Q, color: '#ff8f52', guion: [5, 4], txt: `Q máx = ${F.num(K.qmax.Q, 2)} L/s` }); vlineas.push({ x: 62.35, color: 'rgba(233,239,242,.5)', guion: [2, 4], txt: 'diseño' }); }
    if (cursorX != null) {
      const m = P2.modelo(Object.assign(estM(), { [M.param]: cursorX }));
      vlineas.push({ x: cursorX, color: '#ffffff', ancho: 1.2 });
      if (det) marcas.push({ x: cursorX, y: m.D, color: '#ffffff', r: 4 }); else [0, 1, 2].forEach(i => marcas.push({ x: cursorX, y: m.c[i], color: ['#f0a43c', '#5aa9ff', '#b9a6ff'][i], r: 3.5 })), marcas.push({ x: cursorX, y: m.Ce, color: '#5fe0c8', r: 5 });
    }
    SIM.grafica(c, v.w, v.h, { oscuro: true, margen: { t: 178, r: 34, b: 118, l: 70 }, x: M.x, y: [0, ymax || 1], ejeX: M.ejeX, ejeY: M.ejeY, series, marcas, hlineas, vlineas });
  }

  const mod = {
    id: 'sen', sim: 2, nombre: 'Escenarios y sensibilidad', esp: 'Tabla 1', visor: '2d',
    herramientas: () => Object.entries(MODOS).map(([k, m]) => ({ txt: m.txt, pulsado: E2.senX === k, accion: () => { E2.senX = k; SIM.cambiar('sen'); } })),
    montar() {
      SIM.p2Mando([UI.grupo('Curva', 'qué parámetro varía',
        UI.chips(Object.entries(MODOS).map(([k, m]) => [k, m.txt]), E2.senX, v => { E2.senX = v; SIM.cambiar('sen'); }),
        UI.deslizador({ txt: 'Límite de efluente $C^*$ (mg/L) · Ej. 3.5', min: 5, max: 100, paso: 0.5, valor: E2.Cstar, dec: 1, accion: v => { E2.Cstar = v; SIM.refrescar('Cstar'); } }),
        UI.nota('La guía no fija $C^*$: consulte la norma vigente y cítela. El valor de este deslizador es solo un ejemplo para explorar.'))]);
      const v = SIM.vista2d(); v.fijarCaja([0, 0, 1, 1], [0, 0, 0, 0]); v.alTocar = null; v.alArrastrarPunto = null;
      const M = MODOS[E2.senX];
      SIM.tiempo(f => { cursorX = M.x[0] + (M.x[1] - M.x[0]) * f.x; }, { tramos: 1, t: 0, lineal: true, etiqueta: t => `${M.param === 'alfa' ? 'α' : M.param} = ${F.num(M.x[0] + (M.x[1] - M.x[0]) * t, 2)}` });
      cursorX = null;
      SIM.leyenda([{ color: '#5fe0c8', txt: 'Cₑ', lin: true }, { color: '#ff8f52', txt: 'Estado actual' }, { color: 'transparent', borde: '#fff', txt: 'Valor de la Tabla 1' }]);
      SIM.estadoMotor('Motor JavaScript · 160 sistemas 3 × 3 por curva');
      SIM.ayudaVisor('');
    },
    animarCambio() {},
    cuadro() { dibujar(); },
    refrescar() {
      const K = calcular(), m = SIM.p2calc().m, b0 = P2.modelo({});
      const filas = P2.ESCENARIOS.map(Esc => { const mm = P2.modelo(Esc.est); return [Esc.nombre, `${F.num(mm.D, 2)} <small>(${F.num(Esc.ref.det, 2)})</small>`, F.num(mm.c[0], 2), F.num(mm.c[1], 2), F.num(mm.c[2], 2), `<b>${F.num(mm.Ce, 2)}</b> <small>(${F.num(Esc.ref.Ce, 2)})</small>`, `${F.num(100 * mm.E, 2)} <small>(${F.num(Esc.ref.E, 2)})</small>`]; });
      filas.push(['<b>Estado actual</b>', F.num(m.D, 2), F.num(m.c[0], 2), F.num(m.c[1], 2), F.num(m.c[2], 2), `<b>${F.num(m.Ce, 2)}</b>`, F.num(100 * m.E, 2)]);
      const b = m.beta, C1 = m.c[0];
      SIM.cajetin({ titulo: MODOS[E2.senX].txt, sub: 'Curvas calculadas con el modelo calibrado', datos: `Cₑ actual = <b>${F.num(m.Ce, 2)}</b> mg/L · E = <b>${F.num(100 * m.E, 2)}</b> %<br>α óptimo = <b>${F.num(K.opt.alfa, 3)}</b> (Cₑ = ${F.num(K.opt.Ce, 2)})<br>Q máx. para C* = ${F.num(E2.Cstar, 1)}: <b>${K.qmax.Q ? F.num(K.qmax.Q, 2) + ' L/s' : K.qmax.motivo}</b>` });
      SIM.hoja({
        titulo: 'Escenarios de la Tabla 1 y sensibilidad', sub: 'Valores calculados; entre paréntesis, los de la guía.',
        queVes: 'Cada curva resuelve el sistema $Mc = w$ para 160 valores del parámetro del eje horizontal, con los demás fijos en el estado actual. Los círculos blancos son los valores publicados en la Tabla 1 y el naranja, el estado actual. Pulse ▶ para recorrer la curva con un cursor. Llama la atención que recircular empeora el efluente: con mezcla completa, la recirculación diluye la entrada a la anaerobia pero aumenta el caudal por las facultativas y les quita tiempo de retención.',
        secciones: [
          { h: 'Tabla 1 reproducida', clase: '', html: SIM.tabla(['Escenario', 'det M', 'C₁', 'C₂', 'C₃', 'Cₑ', 'E (%)'], filas) },
          { h: 'Ejercicio 3.3: reparto óptimo con r = 0', html: `$$C_e(\\alpha) = C_1\\left[\\frac{\\alpha^2}{\\alpha+\\beta_2} + \\frac{(1-\\alpha)^2}{1-\\alpha+\\beta_3}\\right],\\qquad C_1 = \\frac{C_0}{1+\\beta_1} = ${F.tnum(C1, 2)}$$<p>Derivando e igualando a cero (o con la curva), $\\alpha^* \\approx ${F.tnum(K.opt.alfa, 3)}$ y $C_e(\\alpha^*) = ${F.tnum(K.opt.Ce, 3)}$ mg/L, frente a $${F.tnum(b0.Ce, 3)}$ con $\\alpha = 0{,}5$. Como $\\beta_3 > \\beta_2$, conviene enviar un poco más de agua a la laguna 3.</p>` },
          { h: 'Ejercicio 3.5: caudal máximo', html: `<p>$C_e$ crece con $Q$ porque $\\beta_i = k_iV_i/Q$ disminuye. ${K.qmax.Q ? `Con $C^* = ${F.tnum(E2.Cstar, 1)}$ mg/L (valor de ejemplo), el caudal máximo es $Q \\approx ${F.tnum(K.qmax.Q, 2)}$ L/s.` : K.qmax.motivo} La norma vigente define el límite real.</p>` },
          { h: 'Discusión crítica', html: `<p>El modelo calibrado predice $E = ${F.tnum(100 * b0.E, 1)}\\,\\%$ y la eficiencia medida fue 92 %. Los tiempos de retención del modelo, $\\theta_1 = V_1/Q \\approx ${F.tnum(b0.theta[0], 1)}$ d y $\\theta_{2,3} \\approx ${F.tnum(b0.theta[1], 1)}$ d, difieren de los medidos (6, 13 y 10 d). Causas posibles: geometría real con taludes, zonas muertas, variabilidad entre muestreos, diferencia entre caudal afluente y efluente (34,5 frente a 47,7 L/s) y aporte de algas a la DBO total.</p>` },
        ],
      });
      const Vt = P2.volumenesTRH(), cal = P2.calibrar(), kT = cal.beta.map((x, i) => (x * cal.Qd) / Vt[i]);
      const h = 1e-4, d = p => (P2.modelo(Object.assign(estM(), { [p]: E2[p] + h })).Ce - P2.modelo(Object.assign(estM(), { [p]: E2[p] - h })).Ce) / (2 * h);
      SIM.prop({
        titulo: 'Sensibilidad y calibración', sub: 'Derivadas en el estado actual (diferencias centradas).',
        chips: [{ txt: `Cₑ = ${F.num(m.Ce, 2)} mg/L` }, { txt: d('r') > 0 ? 'Recircular empeora Cₑ' : 'Recircular mejora Cₑ', tipo: 'aviso' }],
        props: [
          { sim: '$\\partial C_e/\\partial r$', val: `${F.num(d('r'), 3)} mg/L`, lee: `Por cada 0,1 de recirculación adicional, Cₑ cambia unos ${F.num(0.1 * d('r'), 2)} mg/L.` },
          { sim: '$\\partial C_e/\\partial \\alpha$', val: `${F.num(d('alfa'), 3)} mg/L`, lee: `Por cada 0,1 que cambia α, Cₑ cambia unos ${F.num(0.1 * d('alfa'), 2)} mg/L: ${Math.abs(0.1 * d('alfa')) < 0.3 ? 'el reparto está cerca del óptimo y es poco sensible' : 'el reparto importa'}.` },
          { sim: '$\\partial C_e/\\partial Q$', val: `${F.num(d('Q'), 3)} mg/L por L/s`, lee: `Cada L/s adicional sube Cₑ en ${F.num(d('Q'), 2)} mg/L: más caudal, menos tiempo de retención y menos remoción.` },
        ],
        despues: ['<h3>Ejercicio 3.6 <small>kᵢ con volúmenes geométricos y con los TRH medidos</small></h3>' + SIM.tabla(['Laguna', 'V geométrico (m³)', 'k (d⁻¹)', 'V por TRH (m³)', 'k (d⁻¹)'], [0, 1, 2].map(i => [P2.NOMBRES[i], F.num(P2.V[i], 0), F.num(cal.k[i], 3), F.num(Vt[i], 0), F.num(kT[i], 3)])) + '<p style="font-size:13.5px;color:#475a67">Los $\\beta_i$ son los mismos (se calibran con las eficiencias), así que el efluente predicho no cambia; cambian las constantes cinéticas, que ahora se pueden comparar con la literatura para climas cálidos.</p>'],
      });
    },
  };
  SIM.registrar(mod);
})(window);
