/* ============================================================================
   p2-lag.js — Proyecto 2 · Módulo «Lagunas en planta» (R², a escala)
   ----------------------------------------------------------------------------
   Planta a escala real del sistema de Santa Fe de Antioquia (Figura 2): una
   anaerobia de 110 × 50 m y dos facultativas de 133 × 54 m. El color de cada
   laguna es su DBO₅; las partículas viajan por las tuberías con velocidad ∝
   caudal. La línea de tiempo es la respuesta dinámica Vᵢ dCᵢ/dt = Q (w − M c)ᵢ:
   el sistema lineal M c = w es el estado al que tiende la planta.
   ========================================================================== */
(function (raiz) {
  'use strict';
  const { SIM, P2, AL, FMT: F, ANIM } = raiz;
  const E2 = SIM.p2, UI = SIM.UI;
  const COL = SIM.COLORES_LAGUNA;
  let dyn = null, cVista = [0, 0, 0], dia = 0, flujos = null, mezcla = null, graf = null;

  // Geometría en metros (y hacia abajo)
  const L1 = { x: 0, y: 42, w: 110, h: 50 }, L2 = { x: 165, y: 0, w: 133, h: 54 }, L3 = { x: 165, y: 80, w: 133, h: 54 };
  const LAG = [L1, L2, L3];
  const TUBOS = {
    entrada: [[-75, 67], [-40, 67]], mezcla: [[-40, 67], [0, 67]], s1: [[110, 67], [140, 67]],
    a2: [[140, 67], [140, 27], [165, 27]], a3: [[140, 67], [140, 107], [165, 107]],
    s2: [[298, 27], [325, 27], [325, 67]], s3: [[298, 107], [325, 107], [325, 67]],
    e: [[325, 67], [360, 67]], salida: [[360, 67], [410, 67]], rec: [[360, 67], [360, 168], [-40, 168], [-40, 67]],
  };
  const colorC = (C, C0) => ANIM.colorDBO(Math.sqrt(Math.max(0, C) / Math.max(1, C0 || 250)));

  function simular(desde) {
    const C = SIM.p2calc();
    dyn = P2.dinamica(C.m, desde || [0, 0, 0], E2.dias, 0.05);
    dyn.desde = desde || [0, 0, 0];
  }
  function enDia(d) {
    const s = dyn.serie; if (d <= 0) return s[0].c; if (d >= s[s.length - 1].t) return s[s.length - 1].c;
    let i = 1; while (s[i].t < d) i++;
    const a = s[i - 1], b = s[i], f = (d - a.t) / (b.t - a.t);
    return a.c.map((x, k) => x + (b.c[k] - x) * f);
  }

  function cargarTiempo(t = 1, play = false) {
    SIM.tiempo(fa => { dia = fa.x * E2.dias; cVista = enDia(dia); actualizarCajetin(); if (graf) dibujarGraf(); }, {
      tramos: 1, t, lineal: true,
      etiqueta: t => `Día ${F.num(t * E2.dias, 1)} de ${E2.dias}`,
    });
    if (play) SIM.anim.reproducir(0);
  }

  function actualizarCajetin() {
    const C = SIM.p2calc(), m = C.m;
    const Ce = E2.alfa * cVista[1] + (1 - E2.alfa) * cVista[2];
    SIM.cajetin({
      titulo: 'Balance de masa · M c = w', sub: `r = ${F.num(E2.r, 2)} · α = ${F.num(E2.alfa, 2)} · Q = ${F.num(E2.Q, 2)} L/s${E2.W ? ` · vertimiento ${F.num(E2.W, 0)} kg/d en L${E2.Wj}` : ''}`,
      matriz: `M=${F.tmat(m.M, 4)}`,
      lado: `det M = <b>${F.num(m.D, 3)}</b><br>Día ${F.num(dia, 1)}: C = (${cVista.map(x => F.num(x, 2)).join('; ')})<br>Cₑ = <b>${F.num(Ce, 2)}</b> mg/L · estacionario <b>${F.num(m.Ce, 2)}</b>`,
    });
  }

  function dibujarGraf() {
    if (!graf || !dyn) return;
    const C = SIM.p2calc(), m = C.m, s = dyn.serie;
    const ymax = Math.max(...s.map(p => Math.max(...p.c, p.Ce)), ...m.c) * 1.12 || 1;
    graf.dibujar({
      x: [0, E2.dias], y: [0, ymax], ejeX: 'días', ejeY: 'DBO₅ (mg/L)',
      series: [0, 1, 2].map(i => ({ pts: s.map(p => [p.t, p.c[i]]), color: COL[i], nombre: `C${F.sub(i + 1)}` })).concat([{ pts: s.map(p => [p.t, p.Ce]), color: COL[3], nombre: 'Cₑ', ancho: 2.6 }]),
      hlineas: m.c.map((x, i) => ({ y: x, color: COL[i], guion: [3, 4] })),
      vlineas: [{ x: dia, color: '#13232f', txt: `día ${F.num(dia, 1)}` }, { x: dyn.t99, color: '#1f7a46', guion: [5, 4], txt: '' }],
    });
  }

  function dibujarLaguna(v, c, R, i, C, info) {
    const [x, y] = v.P(R.x, R.y), w = R.w * v.esc, h = R.h * v.esc;
    c.save(); c.fillStyle = colorC(C, E2.C0); c.strokeStyle = '#e9eff2'; c.lineWidth = 2;
    raiz.redondo(c, x, y, w, h, 5 * v.esc); c.fill();
    // talud (borde interior)
    c.strokeStyle = 'rgba(13,33,50,.35)'; c.lineWidth = 5 * v.esc; raiz.redondo(c, x + 3 * v.esc, y + 3 * v.esc, w - 6 * v.esc, h - 6 * v.esc, 4 * v.esc); c.stroke();
    c.strokeStyle = '#e9eff2'; c.lineWidth = 2; raiz.redondo(c, x, y, w, h, 5 * v.esc); c.stroke();
    c.restore();
    // partículas de mezcla completa
    const p = mezcla[i]; c.save(); c.fillStyle = 'rgba(13,33,50,.28)';
    for (let k = 0; k < p.length; k++) { const q = p[k]; c.beginPath(); c.arc(x + q.x * w, y + q.y * h, 1.6, 0, 6.283); c.fill(); }
    c.restore();
    const oscuro = Math.sqrt(C / E2.C0) > 0.55, comp = v.w < 640;
    if (!comp) v.texto(x + w / 2, y + h / 2 - 6, info.nombre, { alin: 'center', color: oscuro ? '#fff' : '#0d2132', tam: 13, peso: 600 });
    v.texto(x + w / 2, y + h / 2 + (comp ? 4 : 12), comp ? `C${F.sub(i + 1)} = ${F.num(C, 1)}` : `C${F.sub(i + 1)} = ${F.num(C, 2)} mg/L`, { alin: 'center', color: oscuro ? '#fff' : '#0d2132', tam: comp ? 11 : 14, peso: 600 });
    if (!comp) v.etiqueta(x + w / 2, y + h + 13, info.sub, { tam: 10.5, borde: COL[i] });
    v.registrar({ x: x + w / 2, y: y + h / 2, r: Math.max(w, h) / 2, info: () => info.tip });
  }

  const mod = {
    id: 'lag', sim: 2, nombre: 'Lagunas en planta', esp: 'R², a escala', visor: '2d',
    herramientas: () => [
      { txt: 'Desde agua limpia', titulo: 'Simular el arranque con las lagunas sin DBO', accion: () => { simular([0, 0, 0]); cargarTiempo(0, true); } },
      { txt: 'Encuadrar', accion: () => SIM.vista2d().encuadrar() },
    ],
    montar() {
      SIM.p2Mando([UI.grupo('Respuesta dinámica', 'línea de tiempo',
        UI.selector('Duración simulada', [[20, '20 días'], [40, '40 días'], [60, '60 días'], [120, '120 días']], E2.dias, v => { E2.dias = +v; SIM.cambiar('lag'); }),
        UI.nota('$V_i\\,\\dfrac{dC_i}{dt} = Q\\,(w - M c)_i$. Cuando la DBO deja de cambiar, $M c = w$: la solución del sistema lineal es el estado estacionario. Use «Desde agua limpia» para ver el arranque.'))]);
      const v = SIM.vista2d();
      v.fijarCaja([-80, -14, 412, 182], [150, 34, 112, 34]);
      v.alTocar = (t, pos) => SIM.tooltip(t ? t.info() : null, pos);
      v.alArrastrarPunto = null;
      const az = ANIM.azar(5);
      mezcla = [0, 1, 2].map(() => Array.from({ length: 70 }, () => ({ x: 0.05 + 0.9 * az(), y: 0.08 + 0.84 * az(), a: az() * 6.28 })));
      flujos = {};
      Object.entries(TUBOS).forEach(([k, p]) => { const L = p.reduce((s, q, i) => (i ? s + Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0), 0); flujos[k] = new ANIM.Flujo(p, Math.max(8, Math.round(L / 5)), k.length * 13 + 1); });
      simular(E2.c0);
      cargarTiempo(1, false);
      SIM.leyenda([{ color: ANIM.colorDBO(0.15), txt: 'DBO baja' }, { color: ANIM.colorDBO(0.6), txt: 'DBO media' }, { color: ANIM.colorDBO(1), txt: 'DBO alta (afluente)' }, { color: '#c9fff4', txt: 'Partículas: caudal' }]);
      SIM.estadoMotor('Motor JavaScript · RK4 para la dinámica, Gauss–Jordan para M c = w');
      SIM.ayudaVisor('Pase el cursor por las lagunas · rueda: acercar · doble clic: encuadrar');
    },
    animarCambio() { cargarTiempo(0, true); },
    refrescar(origen) {
      const C = SIM.p2calc(), m = C.m;
      if (!['montar'].includes(origen)) { simular(null); SIM.anim.pausar(); SIM.anim.ir(1); }
      const r = E2.r, a = E2.alfa, b = m.beta, Qd = m.Qd;
      const ecs = [
        `\\text{Laguna 1: } Q C_0 + rQ\\,[\\alpha C_2+(1-\\alpha)C_3] = (1+r)Q C_1 + k_1 V_1 C_1`,
        `\\text{Laguna 2: } \\alpha(1+r)Q C_1 = \\alpha(1+r)Q C_2 + k_2V_2C_2`,
        `\\text{Laguna 3: } (1-\\alpha)(1+r)QC_1 = (1-\\alpha)(1+r)QC_3 + k_3V_3C_3`,
      ];
      const pasos = C.tri
        ? `$$C_1 = \\frac{w_1}{m_{11}} = \\frac{${F.tnum(m.w[0], 2)}}{${F.tnum(m.M[0][0], 4)}} = ${F.tnum(m.c[0], 2)},\\quad C_2 = \\frac{w_2 - m_{21}C_1}{m_{22}} = \\frac{${F.tnum(m.w[1], 2)} + ${F.tnum(-m.M[1][0], 4)}\\cdot ${F.tnum(m.c[0], 2)}}{${F.tnum(m.M[1][1], 4)}} = ${F.tnum(m.c[1], 2)},\\quad C_3 = \\frac{w_3 - m_{31}C_1}{m_{33}} = ${F.tnum(m.c[2], 2)}$$<p>Con $r = 0$ la matriz es triangular inferior: se resuelve por sustitución hacia adelante (Ejemplo 3.10).</p>`
        : `$$c = M^{-1}w = ${F.tmat(m.Minv, 4)}${F.tvec(m.w, 2)} = ${F.tvec(m.c, 2)}$$<p>Con recirculación la matriz deja de ser triangular: la laguna 1 recibe agua de las facultativas. Se resuelve por eliminación, por Cramer (módulo «Determinante y Cramer») o con la inversa (módulo «Inversa en R³»).</p>`;
      SIM.hoja({
        titulo: 'Remoción de DBO₅ en lagunas interconectadas',
        sub: `Balance de masa en estado estacionario (Definición 3.1) con decaimiento de primer orden.`,
        queVes: `Planta a escala real: la anaerobia mide 110 × 50 m y cada facultativa 133 × 54 m. El color de cada laguna es su DBO₅ (más clara = agua más limpia) y las partículas viajan por las tuberías a una velocidad proporcional al caudal. ${r > 0 ? `La línea punteada de abajo es la recirculación $rQ = ${F.tnum(r * E2.Q, 2)}$ L/s, que devuelve efluente a la anaerobia. ` : ''}La línea de tiempo resuelve la dinámica $V_i\\,dC_i/dt = Q(w - Mc)_i$: ${E2.c0 ? 'parte del estado estacionario anterior y llega al nuevo' : 'con «Desde agua limpia» se ve cómo la planta se carga hasta estabilizarse'}. El valor final es exactamente la solución de $Mc = w$.`,
        secciones: [
          { h: 'Calibración (Ejemplo 3.9)', html: `$$\\beta_1=\\tfrac{${F.tnum(E2.E[0], 2)}}{${F.tnum(1 - E2.E[0], 2)}}=${F.tnum(m.cal.beta[0], 4)},\\ \\beta_2=\\tfrac{0{,}5(${F.tnum(E2.E[1], 2)})}{${F.tnum(1 - E2.E[1], 2)}}=${F.tnum(m.cal.beta[1], 4)},\\ \\beta_3=${F.tnum(m.cal.beta[2], 4)}$$$$k_i=\\frac{\\beta_i Q}{V_i}:\\quad k=(${m.k.map(x => F.tnum(x, 3)).join(';\\,')})\\ \\text{d}^{-1}${E2.fk !== 1 ? `\\ (\\times ${F.tnum(E2.fk, 2)})` : ''}$$` },
          { h: 'Balances de masa', html: `$$\\begin{aligned}${ecs.join('\\\\')}\\end{aligned}$$<p>Al dividir entre $Q = ${F.tnum(Qd, 1)}$ m³/d y definir $\\beta_i = k_iV_i/Q = (${b.map(x => F.tnum(x, 4)).join(';\\,')})$:</p>` },
          { h: 'Sistema M c = w', html: `$$${F.tmat(m.M, 4)}${F.tvec(['C_1', 'C_2', 'C_3'], 0)} = ${F.tvec(m.w, 2)}$$${E2.W ? `<p>El vertimiento suma $W/Q = ${F.tnum(E2.W * 1000, 0)}/${F.tnum(Qd, 1)} = ${F.tnum(m.carga, 2)}$ mg/L en la componente ${E2.Wj} de $w$.</p>` : ''}` },
          { h: 'Solución', html: pasos },
          { h: 'Efluente y eficiencia', html: `$$C_e = \\alpha C_2 + (1-\\alpha)C_3 = ${F.tnum(a, 2)}(${F.tnum(m.c[1], 2)}) + ${F.tnum(1 - a, 2)}(${F.tnum(m.c[2], 2)}) = ${F.tnum(m.Ce, 2)}\\ \\text{mg/L}$$$$E = 1 - \\frac{C_e}{C_0} = 1 - \\frac{${F.tnum(m.Ce, 2)}}{${F.tnum(E2.C0, 1)}} = ${F.tnum(100 * m.E, 2)}\\,\\%$$` },
        ],
      });
      graf = SIM.lienzoGrafica(230);
      const efPar = [1 - m.c[0] / ((m.w[0] + r * m.Ce) / (1 + r)), 1 - m.c[1] / m.c[0], 1 - m.c[2] / m.c[0]];
      const ld = (z, i) => (Math.abs(z.im) < 1e-9 ? F.num(z.re, 3) : `${F.num(z.re, 3)} ${z.im < 0 ? '−' : '+'} ${F.num(Math.abs(z.im), 3)}i`);
      SIM.prop({
        titulo: 'Propiedades del sistema', sub: 'Cada valor con su lectura en ingeniería sanitaria.',
        chips: [{ txt: C.tri ? 'Triangular (r = 0)' : 'Acoplado por la recirculación', tipo: C.tri ? '' : 'aviso' }, { txt: C.dom.every(d => d.ok) ? 'Dominante por columnas' : 'No dominante', tipo: C.dom.every(d => d.ok) ? '' : 'no' }, { txt: 'det M > 0' }, { txt: m.Minv.flat().every(x => x >= -1e-12) ? 'M⁻¹ ≥ 0' : 'M⁻¹ con negativos', tipo: m.Minv.flat().every(x => x >= -1e-12) ? '' : 'no' }, { txt: m.c.every(x => x >= 0) ? 'Concentraciones ≥ 0' : 'Concentración negativa', tipo: m.c.every(x => x >= 0) ? '' : 'no' }],
        props: [
          { sim: '$\\det M$', val: F.num(m.D, 4), lee: 'Distinto de cero (Teorema 3.4): la planta tiene un único estado estacionario.' },
          { sim: '$E$', val: `${F.num(100 * m.E, 2)} %`, lee: `Eficiencia del sistema predicha. La medida fue 92 %: ${m.E > 0.92 ? 'el modelo es optimista' : 'el modelo predice menos que lo medido'} (ver la discusión crítica en «Escenarios y sensibilidad»).` },
          { sim: '$\\theta_i$', val: m.theta.map(x => (Number.isFinite(x) ? F.num(x, 1) : '∞')).join(' · ') + ' d', lee: 'Tiempos de retención del modelo, $V_i$/caudal. Los medidos fueron 6, 13 y 10 días.' },
          { sim: '$\\lambda(-QV^{-1}M)$', val: dyn.propios.map(z => ld(z)).join(' · ') + ' d⁻¹', lee: `Todos con parte real negativa: la dinámica converge. Cₑ entra en ±1 % del estado estacionario hacia el día ${F.num(dyn.t99, 1)}.` },
        ],
        despues: ['<h3>Lagunas <small>estado estacionario</small></h3>' + SIM.tabla(['Laguna', 'Cᵢ (mg/L)', 'Remoción', 'θ (d)', 'k (d⁻¹)'], [0, 1, 2].map(i => [`<span class="punto" style="background:${COL[i]}"></span>${P2.NOMBRES[i]}`, `<b>${F.num(m.c[i], 2)}</b>`, `${F.num(100 * efPar[i], 1)} %`, Number.isFinite(m.theta[i]) ? F.num(m.theta[i], 2) : '∞', F.num(m.k[i], 3)])),
          '<h3>Respuesta dinámica <small>líneas punteadas: solución de M c = w</small></h3>', graf],
      });
      requestAnimationFrame(() => { dibujarGraf(); });
      actualizarCajetin();
    },
    cuadro(dt) {
      const C = SIM.p2calc(), m = C.m, v = SIM.vista2d(), c = v.iniciar();
      v.rejilla(20);
      const r = E2.r, a = E2.alfa, Q = E2.Q;
      const Ce = a * cVista[1] + (1 - a) * cVista[2], Cmix = (E2.C0 + r * Ce) / (1 + r);
      const tub = { entrada: [Q, E2.C0], mezcla: [(1 + r) * Q, Cmix], s1: [(1 + r) * Q, cVista[0]], a2: [a * (1 + r) * Q, cVista[0]], a3: [(1 - a) * (1 + r) * Q, cVista[0]], s2: [a * (1 + r) * Q, cVista[1]], s3: [(1 - a) * (1 + r) * Q, cVista[2]], e: [(1 + r) * Q, Ce], salida: [Q, Ce], rec: [r * Q, Ce] };
      const qmax = Math.max(...Object.values(tub).map(x => x[0]), 1);
      Object.entries(TUBOS).forEach(([k, pts]) => {
        const [q, conc] = tub[k], f = q / qmax, ancho = (2 + 7 * f) * Math.min(2, v.esc);
        c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
        if (k === 'rec' && q < 1e-9) { c.setLineDash([4, 6]); c.strokeStyle = 'rgba(160,200,220,.25)'; c.lineWidth = 2; }
        else { c.strokeStyle = 'rgba(160,200,220,.28)'; c.lineWidth = ancho + 4; }
        c.beginPath(); pts.forEach((p, i) => { const [x, y] = v.P(...p); i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.stroke();
        if (q > 1e-9) { c.strokeStyle = colorC(conc, E2.C0); c.globalAlpha = 0.85; c.lineWidth = ancho; if (k === 'rec') c.setLineDash([8, 5]); c.stroke(); }
        c.restore();
        const fl = flujos[k]; fl.q = q; fl.paso(dt, 1.6);
        if (q > 1e-9) { c.save(); c.fillStyle = '#e9fffb'; const n = Math.round(fl.n * Math.min(1, 0.25 + f)); for (let s = 0; s < n; s++) { const [x, y] = fl.punto(fl.u[s]); const [px, py] = v.P(x, y); c.beginPath(); c.arc(px, py, 1.9, 0, 6.283); c.fill(); } c.restore(); }
      });
      // mezcla interna
      mezcla.forEach(arr => arr.forEach(p => { p.a += (Math.random() - 0.5) * 0.6; p.x += Math.cos(p.a) * 0.012 * dt * 4; p.y += Math.sin(p.a) * 0.02 * dt * 4; if (p.x < 0.04 || p.x > 0.96) { p.a = Math.PI - p.a; p.x = Math.min(0.96, Math.max(0.04, p.x)); } if (p.y < 0.07 || p.y > 0.93) { p.a = -p.a; p.y = Math.min(0.93, Math.max(0.07, p.y)); } }));
      const info = i => ({
        nombre: P2.NOMBRES[i],
        sub: `β${F.sub(i + 1)} = ${F.num(m.beta[i], 3)} · k = ${F.num(m.k[i], 3)} d⁻¹ · θ = ${Number.isFinite(m.theta[i]) ? F.num(m.theta[i], 1) : '∞'} d`,
        tip: `<b>${P2.NOMBRES[i]}</b><br>${i ? '133 × 54 m, 1,5 m · V = 10 773 m³' : '110 × 50 m, 2,5 m · V = 13 750 m³'}<br>Caudal: ${F.num([(1 + r) * Q, a * (1 + r) * Q, (1 - a) * (1 + r) * Q][i], 2)} L/s<br>DBO₅ en el día ${F.num(dia, 1)}: <b>${F.num(cVista[i], 2)} mg/L</b><br>Estado estacionario: ${F.num(m.c[i], 2)} mg/L`,
      });
      LAG.forEach((R, i) => dibujarLaguna(v, c, R, i, cVista[i], info(i)));
      // cámara de reparto y nodo de mezcla
      [[140, 67, 'reparto'], [325, 67, 'mezcla']].forEach(([x, y, t]) => { const [px, py] = v.P(x, y); c.save(); c.fillStyle = '#183a50'; c.strokeStyle = '#e9eff2'; c.lineWidth = 1.5; c.fillRect(px - 6 * v.esc, py - 6 * v.esc, 12 * v.esc, 12 * v.esc); c.strokeRect(px - 6 * v.esc, py - 6 * v.esc, 12 * v.esc, 12 * v.esc); c.restore(); });
      // rótulos de caudal
      const comp = v.w < 640;
      const et = (pt, txt, sub, borde, alin = 'center', siempre = false) => { if (comp && !siempre) return; const [x, y] = v.P(...pt); v.etiqueta(x, y, txt, { tam: comp ? 10 : 11, sub: comp ? null : sub, borde, alin }); };
      et([-58, 56], `Q = ${F.num(Q, 2)} L/s`, `C₀ = ${F.num(E2.C0, 1)}`, '#ffd2b8');
      et([140, 150], `α = ${F.num(a, 2)}`, `reparto`, '#9fb6c4');
      et([152, 16], `${F.num(a * (1 + r) * Q, 2)} L/s`, null, COL[1]);
      et([152, 120], `${F.num((1 - a) * (1 + r) * Q, 2)} L/s`, null, COL[2]);
      et([392, 54], `Cₑ = ${F.num(Ce, 2)} mg/L`, `E = ${F.num(100 * (1 - Ce / E2.C0), 1)} %`, COL[3], comp ? 'right' : 'center', true);
      if (r > 0) et([160, 168], `recirculación rQ = ${F.num(r * Q, 2)} L/s`, `Cₑ = ${F.num(Ce, 2)}`, '#ffd2b8');
      else et([160, 168], 'recirculación r = 0 (cerrada)', null, 'rgba(255,255,255,.25)');
      // vertimiento directo
      if (E2.W > 0) {
        const R = LAG[E2.Wj - 1], [x, y] = v.P(R.x + R.w * 0.78, R.y - 2);
        c.save(); c.fillStyle = '#ff8f52'; c.fillRect(x - 22, y - 30, 30, 14); c.fillRect(x + 8, y - 26, 10, 10); c.fillStyle = '#0d2132'; [x - 14, x + 2, x + 13].forEach(cx => { c.beginPath(); c.arc(cx, y - 14, 3, 0, 6.283); c.fill(); }); c.restore();
        v.flecha([x - 4, y - 10], [x - 4, y + 10], { color: '#ff8f52', ancho: 2.4, punta: 9 });
        v.etiqueta(x + 28, y - 22, `W = ${F.num(E2.W, 0)} kg/d`, { tam: 11, borde: '#ff8f52', alin: 'left', sub: `+${F.num(m.carga, 2)} mg/L` });
      }
      // escala gráfica
      const [ex, ey] = v.P(330, 140); c.save(); c.strokeStyle = '#e9eff2'; c.lineWidth = 2; c.beginPath(); c.moveTo(ex, ey); c.lineTo(ex + 50 * v.esc, ey); c.moveTo(ex, ey - 4); c.lineTo(ex, ey + 4); c.moveTo(ex + 50 * v.esc, ey - 4); c.lineTo(ex + 50 * v.esc, ey + 4); c.stroke(); c.restore();
      v.texto(ex + 25 * v.esc, ey - 8, '50 m', { alin: 'center', color: '#e9eff2', tam: 12 });
    },
  };
  SIM.registrar(mod);
})(window);
