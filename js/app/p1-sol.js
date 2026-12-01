/* ============================================================================
   p1-sol.js — Proyecto 1 · Módulo «Espacio de soluciones»
   ----------------------------------------------------------------------------
   Las soluciones son q = q_p + Σ p_ℓ c_ℓ. Con dos mallas, los parámetros
   (t, u) viven en R² y la región operable (todos los q ≥ 0) es un polígono;
   con los pozos hay tres mallas y la región es un poliedro en R³.
   ========================================================================== */
(function (raiz) {
  'use strict';
  const { SIM, P1, AL, FMT: F } = raiz;
  const E1 = SIM.p1, vis = SIM.p1vis;
  let esc3 = null, dinamicos = null, claveEsc = '';

  const areaPol = P => { let a = 0; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; a += p[0] * q[1] - q[0] * p[1]; } return Math.abs(a) / 2; };
  const factible = (C, p) => C.restr.every(r => r.a.reduce((s, a, l) => s + a * p[l], 0) + r.c >= -1e-7);

  // ---------------------------------------------------------------- 2D
  function dibujar2D(dt) {
    const C = SIM.p1calc(), v = SIM.vista2d(), c = v.iniciar(), an = C.an;
    if (!an.consistente) { v.etiqueta(v.w / 2, v.h / 2, 'Sistema inconsistente: no hay espacio de soluciones', { tam: 16, borde: '#e2725f', fondo: 'rgba(60,20,20,.85)' }); return; }
    const paso = v.rejilla(10);
    const [x0, y1] = v.M(0, 0), [x1, y0] = v.M(v.w, v.h);
    // ejes
    const [ox, oy] = v.P(0, 0);
    c.save(); c.strokeStyle = 'rgba(200,220,230,.55)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(0, oy); c.lineTo(v.w, oy); c.moveTo(ox, 0); c.lineTo(ox, v.h); c.stroke(); c.restore();
    let pm = paso; while (pm * v.esc < 55) pm *= 2;
    for (let t = Math.ceil(x0 / pm) * pm; t <= x1; t += pm) { if (Math.abs(t) < 1e-9) continue; const [sx] = v.P(t, 0); v.texto(sx, oy + 15, F.num(t, 0), { alin: 'center', tam: 11 }); }
    for (let u = Math.ceil(y0 / pm) * pm; u <= y1; u += pm) { if (Math.abs(u) < 1e-9) continue; const [, sy] = v.P(0, u); v.texto(ox - 6, sy + 4, F.num(u, 0), { alin: 'right', tam: 11 }); }
    v.texto(v.w - 24, oy - 8, `${an.nombres[0]}  (malla ${1})`, { alin: 'right', tam: 13, color: '#e9eff2', peso: 600 });
    v.texto(ox + 8, 128, `${an.nombres[1]}  (malla 2)`, { tam: 13, color: '#e9eff2', peso: 600 });
    // curvas de nivel de la energía Φ (elipses alrededor de la solución de mallas)
    if (C.ms) {
      const G = C.ms.G, { valores, vectores } = AL.propiosSimetrica(G), pc = C.ms.t;
      c.save(); c.strokeStyle = 'rgba(122,99,224,.45)'; c.lineWidth = 1;
      [5, 20, 45, 80, 125, 180, 245, 320].forEach(d => {
        c.beginPath();
        for (let k = 0; k <= 72; k++) { const th = (k / 72) * 2 * Math.PI, a = Math.sqrt((2 * d) / valores[0]) * Math.cos(th), b = Math.sqrt((2 * d) / valores[1]) * Math.sin(th); const p = [pc[0] + a * vectores[0][0] + b * vectores[1][0], pc[1] + a * vectores[0][1] + b * vectores[1][1]]; const [sx, sy] = v.P(p[0], p[1]); k ? c.lineTo(sx, sy) : c.moveTo(sx, sy); }
        c.stroke();
      });
      c.restore();
    }
    // restricciones q_e = 0
    C.restr.forEach(r => {
      const [a1, a2] = r.a; if (Math.abs(a1) < 1e-12 && Math.abs(a2) < 1e-12) return;
      let P1s, P2s;
      if (Math.abs(a2) > Math.abs(a1)) { P1s = [x0, -(r.c + a1 * x0) / a2]; P2s = [x1, -(r.c + a1 * x1) / a2]; } else { P1s = [-(r.c + a2 * y0) / a1, y0]; P2s = [-(r.c + a2 * y1) / a1, y1]; }
      const A = v.P(...P1s), B = v.P(...P2s);
      const col = r.tipo === 'cap' ? '#ff8f52' : 'rgba(233,239,242,.75)';
      c.save(); c.strokeStyle = col; c.lineWidth = 1.4; c.beginPath(); c.moveTo(A[0], A[1]); c.lineTo(B[0], B[1]); c.stroke();
      // tachado hacia el lado no factible
      const n = Math.hypot(a1, a2), dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy) || 1;
      const [px, py] = v.P(-a1 / n, -a2 / n), [qx, qy] = v.P(0, 0), nx = (px - qx) / (Math.hypot(px - qx, py - qy) || 1), ny = (py - qy) / (Math.hypot(px - qx, py - qy) || 1);
      c.globalAlpha = 0.5; c.beginPath();
      for (let s = 0; s < L; s += 9) { const x = A[0] + (dx * s) / L, y = A[1] + (dy * s) / L; c.moveTo(x, y); c.lineTo(x + nx * 7 + (dx / L) * 4, y + ny * 7 + (dy / L) * 4); }
      c.stroke(); c.restore();
      // rótulo dentro de la vista
      const s = Math.max(0.06, Math.min(0.94, 0.5)), ex = A[0] + dx * s, ey = A[1] + dy * s;
      const pos = [[A[0], A[1]], [B[0], B[1]], [ex, ey]].find(([x, y]) => x > 40 && x < v.w - 40 && y > 130 && y < v.h - 110) || [ex, ey];
      if (pos[0] > 0 && pos[0] < v.w && pos[1] > 0 && pos[1] < v.h) {
        const mid = [Math.max(60, Math.min(v.w - 60, (A[0] + B[0]) / 2)), Math.max(140, Math.min(v.h - 120, (A[1] + B[1]) / 2))];
        const enLinea = Math.abs((mid[0] - A[0]) * dy - (mid[1] - A[1]) * dx) / L < 2 ? mid : pos;
        v.etiqueta(enLinea[0] - nx * 14, enLinea[1] - ny * 14, r.tipo === 'cap' ? `q₁ = ${F.num(E1.capQ1, 0)}` : `q${F.sub(r.e + 1)} = 0`, { tam: 11, borde: col });
      }
    });
    // región factible
    if (C.pol && C.pol.length) {
      c.save(); c.fillStyle = 'rgba(0,168,136,.24)'; c.strokeStyle = '#5fe0c8'; c.lineWidth = 2; c.beginPath();
      C.pol.forEach((p, i) => { const [x, y] = v.P(p[0], p[1]); i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.closePath(); c.fill(); c.stroke(); c.restore();
      const cx = C.pol.reduce((s, p) => s + p[0], 0) / C.pol.length, cy = C.pol.reduce((s, p) => s + p[1], 0) / C.pol.length;
      const [sx, sy] = v.P(cx, cy); v.texto(sx, sy - 30, 'Región operable', { alin: 'center', color: '#c9fff4', tam: 14, peso: 600 }); v.texto(sx, sy - 14, 'todos los q ≥ 0', { alin: 'center', color: '#9fd9cc', tam: 12 });
      C.pol.forEach(p => { const [x, y] = v.P(p[0], p[1]); c.fillStyle = '#5fe0c8'; c.beginPath(); c.arc(x, y, 3.5, 0, 6.283); c.fill(); v.texto(x + 6, y - 6, `(${F.num(p[0], 0)}; ${F.num(p[1], 0)})`, { tam: 10.5, color: '#9fd9cc' }); });
    } else {
      v.etiqueta(v.w / 2, 150, 'Región operable vacía: ninguna distribución cumple todas las restricciones', { tam: 13, borde: '#ff8f52', fondo: 'rgba(60,30,10,.85)' });
    }
    // vectores de la base (direcciones de los parámetros)
    const bx = v.P(0, 0); v.flecha(bx, v.P(30, 0), { color: '#3d8ff0', ancho: 2.6, punta: 11 }); v.flecha(bx, v.P(0, 30), { color: '#3d8ff0', ancho: 2.6, punta: 11 });
    // trayectoria de la animación
    const A = v.P(vis.desde[0], vis.desde[1]), B = v.P(vis.hasta[0], vis.hasta[1]);
    c.save(); c.strokeStyle = 'rgba(255,255,255,.5)'; c.setLineDash([5, 5]); c.beginPath(); c.moveTo(A[0], A[1]); c.lineTo(B[0], B[1]); c.stroke(); c.restore();
    // puntos notables
    v.etiqueta(bx[0] - 8, bx[1] + 22, 'q_p (t = u = 0)', { tam: 11, alin: 'right', borde: '#3d8ff0' });
    if (C.ms) {
      const [mx, my] = v.P(C.ms.t[0], C.ms.t[1]); estrella(c, mx, my, 9, '#ffffff');
      v.etiqueta(mx + 12, my - 14, `mallas (${F.num(C.ms.t[0], 2)}; ${F.num(C.ms.t[1], 2)})`, { tam: 11, alin: 'left', borde: '#b9a6ff' });
    }
    const [px, py] = v.P(vis.p[0], vis.p[1]), ok = factible(C, vis.p);
    c.save(); c.fillStyle = ok ? '#2fd6c0' : '#ff8f52'; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.arc(px, py, 8, 0, 6.283); c.fill(); c.stroke(); c.restore();
    v.etiqueta(px + 12, py - 18, `(${F.num(vis.p[0], 2)}; ${F.num(vis.p[1], 2)})`, { tam: 11.5, alin: 'left', borde: ok ? '#2fd6c0' : '#ff8f52', sub: ok ? 'factible' : 'no factible' });
    v.registrar({ x: px, y: py, r: 14, arrastrable: true, info: () => '<b>Punto (t, u)</b><br>Arrástrelo para escoger otra distribución de caudales.' });
  }
  function estrella(c, x, y, r, col) { c.save(); c.fillStyle = col; c.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + (k * Math.PI) / 5, rr = k % 2 ? r * 0.45 : r; c.lineTo(x + rr * Math.cos(a), y + rr * Math.sin(a)); } c.closePath(); c.fill(); c.restore(); }

  // ---------------------------------------------------------------- 3D
  function construir3D() {
    const C = SIM.p1calc(), e = SIM.escena3d(); if (!e.ok) return;
    e.limpiar(); const g = e.grupo();
    const R3 = C.rangos, S = 2.2 / Math.max(...R3.map(r => r[1] - r[0])), m = R3.map(r => r[0]);
    const T = p => p.map((x, l) => (x - m[l]) * S);
    esc3 = { S, m, T };
    const tam = R3.map(r => (r[1] - r[0]) * S);
    e.rejilla(g, [0, tam[0]], [0, tam[1]], 0.2);
    const o = T([0, 0, 0]);
    const ej = e.ejes(g, [[0, tam[0]], [0, tam[1]], [0, tam[2]]], C.an.nombres.map((n, l) => `${n} (malla ${l + 1})`), [0, 0, 0], { origen: [0, 0, 0] });
    let paso = 10; while (paso * S < 0.25) paso *= 2;
    R3.forEach((r, l) => { for (let v = Math.ceil(r[0] / paso) * paso; v <= r[1]; v += paso) { const p = [0, 0, 0]; p[l] = (v - m[l]) * S; if (l === 0) p[1] = -0.08; else if (l === 1) p[0] = -0.08; else { p[0] = -0.06; p[1] = -0.06; } e.etiqueta(ej, F.num(v, 0), p, 'eje'); } });
    if (C.vert && C.vert.length >= 4) e.poliedro(g, C.vert.map(T), 0x2fd6c0, 0.22);
    C.vert && C.vert.forEach(vv => { if (C.vert.length <= 12) e.etiqueta(g, `(${vv.map(x => F.num(x, 0)).join('; ')})`, T(vv).map((x, i) => x + (i === 2 ? 0.06 : 0)), 'agu vert'); });
    if (C.ms) { e.esfera(g, T(C.ms.t), 0xffffff, 0.045); e.etiqueta(g, `mallas (${C.ms.t.map(x => F.num(x, 1)).join('; ')})`, T(C.ms.t).map((x, i) => x + (i === 2 ? 0.12 : 0)), 'vio'); }
    e.esfera(g, o, 0x3d8ff0, 0.035); e.etiqueta(g, 'q_p', o.map((x, i) => x + (i === 2 ? 0.1 : 0)), 'azu');
    dinamicos = { g: e.grupo(), lab: null };
    e.vista('perspectiva', { min: [0, 0, 0], max: tam });
  }
  function mover3D() {
    const C = SIM.p1calc(), e = SIM.escena3d(); if (!e.ok || !esc3 || !dinamicos) return;
    e.mundo.remove(dinamicos.g); dinamicos.g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.element) o.element.remove(); });
    dinamicos.g = e.grupo();
    const P = esc3.T(vis.p), ok = factible(C, vis.p);
    e.esfera(dinamicos.g, P, ok ? 0x2fd6c0 : 0xff8f52, 0.05);
    e.linea(dinamicos.g, [P, [P[0], P[1], 0]], 0xffffff, { opacidad: 0.6, guion: [0.04, 0.03] });
    e.linea(dinamicos.g, [esc3.T(vis.desde), esc3.T(vis.hasta)], 0xffffff, { opacidad: 0.5, guion: [0.05, 0.04] });
    e.etiqueta(dinamicos.g, `(${vis.p.map(x => F.num(x, 1)).join('; ')}) ${ok ? 'factible' : 'no factible'}`, [P[0], P[1], P[2] + 0.12], ok ? 'agu' : 'nar');
  }

  const mod = {
    id: 'sol', sim: 1, nombre: 'Espacio de soluciones', esp: 'R² / R³',
    get visor() { return SIM.p1calc().L === 3 ? '3d' : '2d'; },
    herramientas: () => (SIM.p1calc().L === 3
      ? [['perspectiva', 'Perspectiva'], ['planta', 'Planta'], ['frente', 'Frente'], ['lateral', 'Lateral']].map(([k, t]) => ({ txt: t, pulsado: SIM.escena3d().nombreVista === k, accion: () => SIM.escena3d().vista(k) }))
      : [{ txt: 'Encuadrar', accion: () => SIM.vista2d().encuadrar() }]),
    montar() {
      const C = SIM.p1calc();
      SIM.p1Mando();
      vis.p = E1.p.slice();
      SIM.p1Tiempo([0, 0, 0], E1.p, false, () => { if (C.L === 3) mover3D(); });
      if (C.L === 3) { construir3D(); mover3D(); claveEsc = ''; SIM.ayudaVisor('Arrastrar: girar · rueda: acercar · clic derecho: desplazar'); }
      else {
        const v = SIM.vista2d(), pts = (C.pol || []).concat([[0, 0]]).concat(C.ms ? [C.ms.t] : []).concat([E1.p.slice(0, 2)]);
        const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
        const sx = Math.max(...xs) - Math.min(...xs) || 100, sy = Math.max(...ys) - Math.min(...ys) || 100;
        v.fijarCaja([Math.min(...xs) - 0.22 * sx - 15, Math.min(...ys) - 0.22 * sy - 15, Math.max(...xs) + 0.22 * sx + 15, Math.max(...ys) + 0.22 * sy + 15], [150, 40, 100, 50], true);
        v.alTocar = (t, pos) => SIM.tooltip(t ? t.info() : null, pos);
        v.alArrastrarPunto = (t, [x, y]) => { SIM.p1FijarP([x, y, 0]); if (SIM.p1Sliders) SIM.p1Sliders.forEach((s, l) => s.fijar(E1.p[l])); };
        SIM.ayudaVisor('Arrastre el punto para escoger (t, u) · rueda: acercar · doble clic: encuadrar');
      }
      SIM.leyenda([{ color: 'rgba(0,168,136,.6)', txt: 'Región operable (q ≥ 0)' }, { color: '#2fd6c0', txt: 'Punto factible' }, { color: '#ff8f52', txt: 'No factible' }, { color: '#fff', txt: 'Solución de mallas' }, { color: '#7a63e0', txt: 'Curvas de nivel de Φ', lin: true }]);
      SIM.estadoMotor(C.L === 3 ? `Motor JavaScript · poliedro con ${C.vert ? C.vert.length : 0} vértices` : 'Motor JavaScript · recorte de Sutherland–Hodgman');
    },
    cuadro(dt) { if (SIM.p1calc().L !== 3) dibujar2D(dt); },
    refrescar(origen) {
      const C = SIM.p1calc(), R = C.R, an = C.an, L = C.L;
      if (origen === 'montar') vis.p = E1.p.slice();
      if (L === 3 && esc3) mover3D();
      if (!an.consistente) {
        SIM.cajetin({ titulo: 'Espacio de soluciones', sub: R.E.nombre, mal: true, datos: 'El sistema es inconsistente: el conjunto de soluciones es vacío.' });
        SIM.hoja({ titulo: 'Espacio de soluciones', sub: R.E.nombre, queVes: 'No hay soluciones: ajuste el balance con λ o μ en el laboratorio.', secciones: [] });
        SIM.prop({ titulo: 'Restricciones', chips: [{ txt: 'Sin soluciones', tipo: 'no' }] });
        return;
      }
      const q = P1.caudales(an, E1.p), ok = factible(C, E1.p), nom = an.nombres;
      SIM.cajetin({
        titulo: `Soluciones en R${L === 3 ? '³' : '²'}`, sub: `${R.E.nombre} · ${L} mallas independientes`, mal: !ok,
        datos: `$q = q_p + ${nom.map((n, l) => `${n}\\,c_{${l + 1}}`).join(' + ')}$<br>${nom.map((n, l) => `${n} = <b>${F.num(E1.p[l], 2)}</b>`).join(' · ')} · <span class="${ok ? 'ok' : 'malo'}">${ok ? 'factible' : 'no factible'}</span>${L === 2 && C.pol && C.pol.length ? `<br>Área de la región: <b>${F.num(areaPol(C.pol), 0)}</b> (L/s)²` : ''}`,
      });
      const ineq = C.restr.map(r => {
        const term = r.a.map((a, l) => (Math.abs(a) > 1e-12 ? `${a > 0 ? '+' : '-'}${Math.abs(a) === 1 ? '' : F.tnum(Math.abs(a), 2)}${nom[l]}` : '')).join('');
        const lado = r.tipo === 'cap' ? `q_1 \\le ${F.tnum(E1.capQ1, 0)}` : `q_{${r.e + 1}} \\ge 0`;
        let concl = '';
        const nz = r.a.map((a, l) => (Math.abs(a) > 1e-12 ? l : -1)).filter(l => l >= 0);
        if (nz.length === 1) { const l = nz[0], val = -r.c / r.a[l]; concl = `\\iff ${nom[l]} ${r.a[l] > 0 ? '\\ge' : '\\le'} ${F.tnum(val, 2, { recortar: true })}`; }
        else if (!nz.length) concl = r.c >= 0 ? '\\text{(siempre se cumple)}' : '\\text{(imposible)}';
        return `${lado}: & \\quad ${r.tipo === 'cap' ? `${F.tnum(r.c, 2, { recortar: true })}${term}` : `${F.tnum(r.c, 2, { recortar: true })}${term}`} \\ge 0 & ${concl}`;
      });
      const regionTxt = L === 2
        ? (C.pol && C.pol.length ? (() => { const xs = C.pol.map(p => p[0]), ys = C.pol.map(p => p[1]); const rect = C.pol.length === 4 && C.pol.every(p => [Math.min(...xs), Math.max(...xs)].some(x => Math.abs(p[0] - x) < 1e-6) && [Math.min(...ys), Math.max(...ys)].some(y => Math.abs(p[1] - y) < 1e-6)); return `<p>${rect ? 'La región es el rectángulo' : 'La región es el polígono con vértices'} ${rect ? `$${F.tnum(Math.min(...xs), 0)} \\le t \\le ${F.tnum(Math.max(...xs), 0)},\\ ${F.tnum(Math.min(...ys), 0)} \\le u \\le ${F.tnum(Math.max(...ys), 0)}$` : C.pol.map(p => `$(${F.tnum(p[0], 1)};\\,${F.tnum(p[1], 1)})$`).join(', ')}. El operador puede escoger cualquier punto: cada uno es una forma distinta de repartir el agua que cumple todos los balances.</p>`; })() : '<p>La región es <b>vacía</b>: ninguna distribución cumple a la vez todas las restricciones. Con $q_1 \\le 300$ haría falta $t \\le -5$, pero $q_4 = t \\ge 0$ (Ejercicio 2.4).</p>')
        : `<p>La región es un poliedro convexo en R³ con ${C.vert.length} vértices: ${C.vert.map(p => `$(${p.map(x => F.tnum(x, 0)).join(';\\,')})$`).join(', ')}.</p>`;
      SIM.hoja({
        titulo: 'Espacio de soluciones y región operable',
        sub: `Corolario 2.6: $q = q_p + v$ con $v \\in \\operatorname{Ker} A$ y $\\dim \\operatorname{Ker}A = m - n + 1 = ${R.m} - ${R.n} + 1 = ${an.L}$.`,
        queVes: L === 2
          ? 'Cada punto del plano $(t, u)$ es una solución de $Aq = b$. Las rectas $q_e = 0$ separan los puntos donde la conducción $e$ lleva agua en el sentido de referencia (lado sin tachar) de aquellos donde va al revés. La zona aguamarina cumple todas a la vez: es la región operable. Las elipses violetas son curvas de nivel de la energía $\\Phi(t,u)=\\tfrac12\\sum r_e q_e^2$; su centro (estrella) es la solución de mallas. Arrastre el punto o use los deslizadores.'
          : 'Con los pozos hay tres mallas, así que los parámetros $(t, u, w)$ viven en R³. Las desigualdades $q_e \\ge 0$ son semiespacios y su intersección es el poliedro aguamarina. La esfera blanca es la solución de mallas y la de color, el punto escogido con los deslizadores. Gire la escena con el ratón.',
        secciones: [
          { h: 'Base del espacio nulo (vectores de malla)', html: `$$\\operatorname{Ker}A = \\operatorname{gen}\\left\\{${an.base.map(c => F.tvec(c, 0)).join(',\\ ')}\\right\\}$$<p>${C.mallasNodos.map((ns, l) => `$c_${l + 1}$: ${ns.concat([ns[0]]).join(' → ')}`).join(' · ')}</p>` },
          { h: 'Condiciones de operación', html: `$$\\begin{aligned}${ineq.join('\\\\')}\\end{aligned}$$` },
          { h: 'Región operable', html: regionTxt },
          { h: 'Punto escogido', html: `$$${nom.map((n, l) => `${n}=${F.tnum(E1.p[l], 2)}`).join(',\\ ')}\\ \\Rightarrow\\ q=${F.tfila(q, 2)}\\ \\text{L/s}$$<p>${ok ? 'Todas las conducciones llevan agua en su sentido de referencia' + (E1.capQ1 != null ? ' y se respeta la capacidad de q₁' : '') + '.' : 'Alguna restricción no se cumple: ' + C.restr.filter(r => r.a.reduce((s, a, l) => s + a * E1.p[l], 0) + r.c < -1e-7).map(r => r.texto).join(', ') + '.'}</p>` },
        ],
      });
      const filas = C.restr.map(r => { const h = r.a.reduce((s, a, l) => s + a * E1.p[l], 0) + r.c; return [r.texto, F.num(r.tipo === 'cap' ? E1.capQ1 - h : q[r.e], 2), F.num(h, 2), h < -1e-7 ? '<span class="malo">violada</span>' : Math.abs(h) < 0.5 ? 'activa' : '<span class="bueno">cumple</span>']; });
      SIM.prop({
        titulo: 'Restricciones en el punto escogido', sub: 'Holgura = cuánto le falta a cada condición para dejar de cumplirse.',
        chips: [{ txt: ok ? 'Punto factible' : 'Punto no factible', tipo: ok ? '' : 'no' }, { txt: `dim Ker A = ${an.L}` }, L === 2 && C.pol ? { txt: C.pol.length ? `${C.pol.length} vértices` : 'Región vacía', tipo: C.pol.length ? '' : 'no' } : { txt: `${C.vert ? C.vert.length : 0} vértices` }],
        props: [
          { sim: '$q_p$', val: `$${F.tfila(an.xp, 0)}$`, lee: 'Solución particular: variables libres en cero.' },
          C.ms ? { sim: 'Mallas', val: `$(${C.ms.t.map(x => F.tnum(x, 2)).join(';\\ ')})$`, lee: `La ley de mallas escoge un único punto ${factible(C, C.ms.t) ? 'dentro' : 'fuera'} de la región operable.` } : null,
        ].filter(Boolean),
        despues: [SIM.tabla(['Condición', 'Valor', 'Holgura', 'Estado'], filas)],
      });
    },
  };
  SIM.registrar(mod);
})(window);
