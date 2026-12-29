/* ============================================================================
   p1-comun.js — Proyecto 1: estado compartido, cálculo en caché, panel de
   mando común (escenarios y laboratorio) y codificación en la dirección.
   ========================================================================== */
(function (raiz) {
  'use strict';
  const { SIM, P1, AL, FMT: F } = raiz;
  const el = SIM.el, UI = SIM.UI;

  const INICIAL = { esc: 'actual', p: [0, 0, 0], ajuste: 'ninguno', lambda: null, mu: null, r: null, invertirQ5: false, capQ1: null, mallas: true, etiquetas: true, pivoteo: 'primero', vistaEne: 'sup' };
  const E1 = (SIM.p1 = JSON.parse(JSON.stringify(INICIAL)));
  SIM.p1Inicial = () => JSON.parse(JSON.stringify(INICIAL));
  /** Estado visible (lo que dibuja la animación) y transición actual. */
  const vis = (SIM.p1vis = { p: [0, 0, 0], desde: [0, 0, 0], hasta: [0, 0, 0] });

  const CLAVES_ESC = { actual: '2.12', seca: '2.14', lluvias: '2.15', pozos: 'E 2.3', secaPozos: 'E 2.6' };
  const NOMBRE_MALLA = (L, l) => (L === 2 ? ['malla norte', 'malla sur'][l] : `malla ${l + 1}`);

  let cache = null, clave = '';
  /** Red, análisis, región, mallas y rangos (se recalcula solo si cambian los datos). */
  function calc() {
    const k = JSON.stringify([E1.esc, E1.ajuste, E1.lambda, E1.mu, E1.r, E1.invertirQ5, E1.capQ1]);
    if (k === clave && cache) return cache;
    const R = P1.red({ esc: E1.esc, ajuste: E1.ajuste, lambda: E1.lambda, mu: E1.mu, r: E1.r, invertirQ5: E1.invertirQ5, capQ1: E1.capQ1 });
    const an = P1.analizar(R);
    const L = an.libres.length;
    const restr = an.consistente ? P1.restricciones(R, an) : [];
    const pol = an.consistente && L === 2 ? P1.poligonoFactible(restr) : null;
    const vert = an.consistente && L === 3 ? P1.verticesFactibles3(restr) : null;
    const ms = P1.mallas(R, an);
    const pts = (pol && pol.length ? pol : vert && vert.length ? vert : []).concat(ms ? [ms.t] : []).concat([Array(L).fill(0)]);
    const rangos = Array.from({ length: L }, (_, l) => {
      const v = pts.map(p => p[l]);
      let mn = Math.min(...v), mx = Math.max(...v);
      if (!Number.isFinite(mn)) { mn = -100; mx = 100; }
      const s = mx - mn || 100;
      return [Math.floor((mn - 0.3 * s - 10) / 10) * 10, Math.ceil((mx + 0.3 * s + 10) / 10) * 10];
    });
    const mallasNodos = an.consistente ? an.base.map(c => ciclo(R, c)) : [];
    const mallasCentro = mallasNodos.map(ns => centroLibre(R, ns));
    cache = { R, an, L, restr, pol, vert, ms, rangos, mallasNodos, mallasCentro, nombresMalla: an.base ? an.base.map((_, l) => NOMBRE_MALLA(L, l)) : [] };
    clave = k;
    return cache;
  }
  SIM.p1calc = calc;

  /** Punto interior de la malla más alejado de nodos y conducciones (para su rótulo). */
  function centroLibre(R, ns) {
    const P = ns.map(id => R.nodos[id - 1]), xs = P.map(p => p.x), ys = P.map(p => p.y);
    const dentro = (x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a.y > y) !== (b.y > y) && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) c = !c; } return c; };
    const dSeg = (x, y, a, b) => { const dx = b.x - a.x, dy = b.y - a.y, L = dx * dx + dy * dy || 1, s = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / L)); return Math.hypot(x - a.x - s * dx, y - a.y - s * dy); };
    let mejor = [xs.reduce((a, b) => a + b) / xs.length, ys.reduce((a, b) => a + b) / ys.length], dm = -1;
    for (let x = Math.min(...xs); x <= Math.max(...xs); x += 4) for (let y = Math.min(...ys); y <= Math.max(...ys); y += 4) {
      if (!dentro(x, y)) continue;
      let d = Math.min(...R.nodos.map(nd => Math.hypot(x - nd.x, y - nd.y) - 34));
      R.arcos.forEach(([i, j]) => { d = Math.min(d, dSeg(x, y, R.nodos[i - 1], R.nodos[j - 1]) - 10); });
      if (d > dm) { dm = d; mejor = [x, y]; }
    }
    return { x: mejor[0], y: mejor[1], r: Math.max(12, Math.min(26, dm - 4)) };
  }

  /** Orden de recorrido de los nodos de una malla (vector c con entradas ±1). */
  function ciclo(R, c) {
    const arcos = c.map((v, e) => (Math.abs(v) > 1e-9 ? { e, de: v > 0 ? R.arcos[e][0] : R.arcos[e][1], a: v > 0 ? R.arcos[e][1] : R.arcos[e][0] } : null)).filter(Boolean);
    if (!arcos.length) return [];
    const orden = [arcos[0].de], usados = new Set([arcos[0].e]); let act = arcos[0].a;
    while (act !== orden[0] && usados.size <= arcos.length) {
      const s = arcos.find(x => !usados.has(x.e) && x.de === act);
      orden.push(act); if (!s) break; usados.add(s.e); act = s.a;
    }
    const k = orden.indexOf(Math.min(...orden));
    return orden.slice(k).concat(orden.slice(0, k));
  }

  /** Caudales para unos parámetros (o null si el sistema es inconsistente). */
  SIM.p1q = p => { const C = calc(); return C.an.consistente ? P1.caudales(C.an, p) : null; };
  const pN = (p, L) => p.slice(0, L);

  /** Prepara la línea de tiempo: q(τ) = q(desde) + τ (q(hasta) − q(desde)). */
  SIM.p1Tiempo = (desde, hasta, reproducir = false, alCuadro = null) => {
    const C = calc(), L = C.L;
    vis.desde = pN(desde, L).concat([0, 0, 0]).slice(0, 3); vis.hasta = pN(hasta, L).concat([0, 0, 0]).slice(0, 3);
    const nom = C.an.nombres || [];
    const txt = p => '(' + nom.map((n, l) => F.num(p[l], 2)).join('; ') + ')';
    SIM.tiempo(f => {
      vis.p = vis.desde.map((x, l) => x + (vis.hasta[l] - x) * f.f);
      if (alCuadro) alCuadro(f);
    }, { tramos: 1, t: reproducir ? 0 : 1, etiqueta: t => (L ? `(${nom.join(', ')}): ${txt(vis.desde)} → ${txt(vis.hasta)} · τ = ${F.num(t, 2)}` : `τ = ${F.num(t, 2)}`) });
    if (reproducir) SIM.anim.reproducir(0);
  };

  /** Cambia los parámetros libres (desde un deslizador o un arrastre). */
  SIM.p1FijarP = (p, origen = 'arrastre') => {
    E1.p = p.concat([0, 0, 0]).slice(0, 3);
    SIM.p1Tiempo([0, 0, 0], E1.p, false);
    SIM.refrescar(origen);
  };
  /** Lleva los parámetros a un destino con animación. */
  SIM.p1Ir = destino => {
    const desde = vis.p.slice();
    E1.p = destino.concat([0, 0, 0]).slice(0, 3);
    SIM.p1Tiempo(desde, E1.p, true);
    SIM.refrescar('ir');
    if (SIM.actual() && SIM.actual().montar && SIM.p1Sliders) SIM.p1Sliders.forEach((s, l) => s.fijar(E1.p[l]));
  };
  /** Cambia de escenario: se reinicia en la solución particular. */
  SIM.p1Escenario = k => {
    E1.esc = k; E1.p = [0, 0, 0]; E1.ajuste = 'ninguno'; E1.lambda = null; E1.mu = null; E1.r = null;
    vis.p = [0, 0, 0];
    SIM.cambiar(SIM.est.m);
  };
  /** Vuelve a montar el módulo actual (cuando cambian rangos o la topología). */
  SIM.p1Rehacer = () => SIM.cambiar(SIM.est.m);

  /** Panel de mando común del Proyecto 1. */
  SIM.p1Mando = (extras = []) => {
    const m = UI.limpiar(), C = calc(), R = C.R, an = C.an;
    m.append(UI.grupo('Escenarios de la guía', 'Proyecto 1', Object.entries(P1.ESCENARIOS).map(([k, E]) => UI.tarjeta({ clave: CLAVES_ESC[k], titulo: E.nombre, sub: E.ref, pulsado: E1.esc === k, accion: () => SIM.p1Escenario(k) }))));
    const lab = [];
    if (an.consistente) {
      SIM.p1Sliders = an.nombres.map((n, l) => UI.deslizador({
        txt: `$${n}$ · ${C.nombresMalla[l]} (libre $q_{${an.libres[l] + 1}}$)`, min: C.rangos[l][0], max: C.rangos[l][1], paso: 0.1, valor: E1.p[l], dec: 2,
        accion: v => { const p = E1.p.slice(); p[l] = v; SIM.p1FijarP(p); },
      }));
      lab.push(...SIM.p1Sliders);
      lab.push(UI.botones([
        { txt: 'Solución particular', titulo: 'Parámetros libres en cero: q = q_p', accion: () => SIM.p1Ir([0, 0, 0]) },
        { txt: 'Resolver por mallas', clase: 'primario', titulo: 'Teorema 2.11: solución única con la ley de mallas', accion: () => SIM.p1Ir(C.ms.t) },
      ]));
      lab.push(UI.nota(`Cada parámetro suma un vector de malla: $q = q_p + ${an.nombres.map((n, l) => `${n}\\,c_${l + 1}`).join(' + ')}$. Los balances en los nodos se cumplen para cualquier valor.`));
    } else {
      lab.push(UI.caja('supuesto', 'Sistema inconsistente', `La oferta (${F.num(R.oferta, 0)} L/s) y la demanda (${F.num(R.demanda, 0)} L/s) no coinciden: $\\mathbf 1^{\\mathsf T} b = ${F.tnum(R.suma, 1, { recortar: true })} \\neq 0$. No existe ninguna distribución de caudales. Ajuste el balance:`));
    }
    const def = R.ofertaBase < R.demandaBase - 1e-9, sob = R.ofertaBase > R.demandaBase + 1e-9;
    if (def || sob || E1.ajuste !== 'ninguno') {
      lab.push(UI.chips([['ninguno', 'Sin ajuste'], ['racionar', 'Racionar demanda λ'], ['producir', 'Reducir producción μ']], E1.ajuste, v => { E1.ajuste = v; E1.p = [0, 0, 0]; SIM.p1Rehacer(); }));
      if (E1.ajuste === 'racionar') {
        lab.push(UI.deslizador({ txt: 'Factor de demanda $\\lambda$', min: 0.2, max: 1.5, paso: 0.001, valor: R.lambda, dec: 3, accion: v => { E1.lambda = v; SIM.refrescar('lambda'); }, alSoltar: () => SIM.p1Rehacer() }));
        lab.push(UI.botones([{ txt: `λ que equilibra = ${F.num(R.lambdaEq, 3)}`, clase: 'agua', accion: () => { E1.lambda = R.lambdaEq; SIM.p1Rehacer(); } }]));
      }
      if (E1.ajuste === 'producir') {
        lab.push(UI.deslizador({ txt: 'Factor de producción $\\mu$', min: 0.3, max: 1.5, paso: 0.001, valor: R.mu, dec: 3, accion: v => { E1.mu = v; SIM.refrescar('mu'); }, alSoltar: () => SIM.p1Rehacer() }));
        lab.push(UI.botones([{ txt: `μ que equilibra = ${F.num(R.muEq, 3)}`, clase: 'agua', accion: () => { E1.mu = R.muEq; SIM.p1Rehacer(); } }]));
      }
    }
    m.append(UI.grupo('Laboratorio', 'parámetros libres y balance', ...lab));

    // Ejercicios de la guía
    const rTabla = el('table', { class: 'mini' }, el('thead', {}, el('tr', {}, el('th', {}, 'Conducción'), el('th', {}, 'r (m·s/L)'))),
      el('tbody', {}, R.arcos.map((a, e) => el('tr', {}, el('td', {}, P1.nombreArco(R, e)), el('td', {}, el('input', { type: 'number', step: 0.001, min: 0.001, value: R.r[e], onchange: ev => { const r = R.r.slice(); r[e] = +ev.target.value || R.r[e]; E1.r = r; SIM.p1Rehacer(); } }))))));
    m.append(UI.grupo('Ejercicios de la guía', '2.2, 2.4 y 2.5',
      UI.check('Invertir el sentido de referencia de $q_5$ (Ej. 2.2)', E1.invertirQ5, v => { E1.invertirQ5 = v; E1.p = [0, 0, 0]; SIM.p1Rehacer(); }),
      UI.check('Capacidad máxima $q_1 \\le 300$ L/s (Ej. 2.4)', E1.capQ1 != null, v => { E1.capQ1 = v ? 300 : null; SIM.p1Rehacer(); }),
      UI.botones([{ txt: 'Duplicar r₄ (Ej. 2.5)', accion: () => { const r = R.r.slice(); r[3] = 2 * P1.R[3]; E1.r = r; SIM.p1Rehacer(); } }, { txt: 'Restaurar resistencias', accion: () => { E1.r = null; SIM.p1Rehacer(); } }]),
      UI.nota('Resistencias linealizadas del Supuesto 1.4' + (R.E.pozos ? '; $r_{10}$ y $r_{11}$ son supuestos de esta aplicación.' : '.')),
      rTabla));
    extras.forEach(x => m.append(x));
    m.append(UI.grupo('Datos del escenario', R.E.ref,
      UI.caja('dato', 'Dato real (ESSMAR E.S.P., 2022a, Tabla 1)', 'Caudal actual: Piedras 337, Manzanares 209 y Gaira 398 L/s. Mínimos de época seca: 120, 0 y 200 L/s. Máximos de época de lluvias: 435, 330 y 400 L/s. Capacidades: PTAP Mamatoco 800 L/s, PTAP El Roble 450 L/s; 47 pozos que suman 371 L/s.'),
      UI.caja('supuesto', 'Supuestos didácticos 1.1 a 1.4', 'Solo agua superficial (1.1); demanda proporcional al almacenamiento de los tanques (1.2); topología simplificada de la Figura 1 (1.3); resistencias linealizadas ilustrativas (1.4).'),
      UI.nota(R.E.texto)));
  };

  /** Texto de la ecuación de un nodo con sustitución numérica. */
  SIM.p1EcNodo = (R, k, q) => {
    const fila = R.A[k], terms = [], nums = [];
    fila.forEach((a, e) => {
      if (!a) return;
      const s = a > 0 ? (terms.length ? '+' : '') : '-', v = F.tnum(q[e], 2, { recortar: true });
      terms.push(`${s}q_{${e + 1}}`); nums.push(`${s}${q[e] < 0 ? '(' + v + ')' : v}`);
    });
    const sum = fila.reduce((s, a, e) => s + a * q[e], 0);
    return { tex: terms.join(''), num: nums.join(''), suma: sum };
  };

  // --------------------------------------------- estado en la dirección
  SIM.codificadores.push({
    aHash(p) {
      if (SIM.est.sim !== 1) return;
      const C = calc();
      if (E1.esc !== 'actual') p.set('esc', E1.esc);
      C.an.nombres.forEach((n, l) => { if (Math.abs(E1.p[l]) > 1e-9) p.set(n, +E1.p[l].toFixed(4)); });
      // El factor que equilibra no se escribe: redondeado dejaría de equilibrar. Al abrir el enlace se vuelve a calcular.
      const factor = (k, v, eq) => { if (Math.abs(v - eq) > 1e-5) p.set(k, +v.toFixed(5)); };
      if (E1.ajuste !== 'ninguno') { p.set('aj', E1.ajuste); if (E1.ajuste === 'racionar') factor('lam', C.R.lambda, C.R.lambdaEq); else factor('mu', C.R.mu, C.R.muEq); }
      if (E1.invertirQ5) p.set('iq5', 1);
      if (E1.capQ1 != null) p.set('cap', E1.capQ1);
      if (E1.r) p.set('r', E1.r.join(','));
      if (E1.pivoteo !== 'primero') p.set('piv', E1.pivoteo);
      if (E1.vistaEne !== 'sup') p.set('ve', E1.vistaEne);
    },
    deHash(p) {
      if (p.get('esc') && P1.ESCENARIOS[p.get('esc')]) E1.esc = p.get('esc');
      // Un número dañado o fuera de escala se ignora y queda el valor de la guía.
      const num = (k, a, b) => { const v = p.get(k) ? +p.get(k) : NaN; return v >= a && v <= b ? v : null; };
      ['t', 'u', 'w'].forEach((n, l) => { const v = num(n, -1e4, 1e4); if (v != null) E1.p[l] = v; });
      if (['racionar', 'producir'].includes(p.get('aj'))) E1.ajuste = p.get('aj');
      const R0 = P1.red({ esc: E1.esc }), factor = (k, eq) => { const v = num(k, 0, 100); return v != null && Math.abs(v - eq) > 1e-5 ? v : null; };
      E1.lambda = factor('lam', R0.lambdaEq);
      E1.mu = factor('mu', R0.muEq);
      E1.invertirQ5 = p.get('iq5') === '1';
      E1.capQ1 = num('cap', 0, 1e4);
      if (p.get('r')) { const r = p.get('r').split(',').map(Number); if (r.every(x => x > 0)) E1.r = r; }
      if (p.get('piv') === 'parcial') E1.pivoteo = 'parcial';
      if (p.get('ve') === 'pie') E1.vistaEne = 'pie';
      vis.p = E1.p.slice();
    },
  });
})(window);
