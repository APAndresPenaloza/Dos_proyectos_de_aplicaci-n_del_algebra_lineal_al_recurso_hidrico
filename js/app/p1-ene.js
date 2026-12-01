/* ============================================================================
   p1-ene.js — Proyecto 1 · Módulo «Mallas y energía» (R³)
   ----------------------------------------------------------------------------
   Dos vistas 3D del Teorema 2.11:
   · Superficie Φ(t, u) = ½ Σ r_e q_e²: un paraboloide cuya matriz hessiana es
     G_R = C R Cᵀ (simétrica definida positiva). Su único mínimo, ∇Φ = C R q = 0,
     es la solución de la ley de mallas.
   · Línea piezométrica: cargas H de cada nodo (relativas a la PTAP Mamatoco)
     con h_e = r_e q_e. Si no se cumple la ley de mallas, la carga no «cierra»
     al recorrer una malla (segmento rojo); en la solución de mallas, sí.
   ========================================================================== */
(function (raiz) {
  'use strict';
  const { SIM, P1, AL, FMT: F, THREE } = raiz;
  const E1 = SIM.p1, vis = SIM.p1vis, UI = SIM.UI;
  let esc = null, din = null, pie = null;

  // ----------------------------------------------------------- superficie
  function construirSup() {
    const C = SIM.p1calc(), e = SIM.escena3d(); if (!e.ok || !C.an.consistente) return;
    e.limpiar(); const g = e.grupo(), an = C.an, R = C.R;
    const [rt, ru] = C.rangos, wFijo = C.L === 3 ? (C.ms ? C.ms.t[2] : 0) : 0;
    const phi = (t, u) => P1.energia(R, an, [t, u, wFijo]);
    let zmin = Infinity, zmax = -Infinity;
    for (let i = 0; i <= 20; i++) for (let j = 0; j <= 20; j++) { const z = phi(rt[0] + ((rt[1] - rt[0]) * i) / 20, ru[0] + ((ru[1] - ru[0]) * j) / 20); zmin = Math.min(zmin, z); zmax = Math.max(zmax, z); }
    const Sx = 2.4 / Math.max(rt[1] - rt[0], ru[1] - ru[0]), Sz = 1.3 / (zmax - zmin || 1);
    const T = (t, u, z) => [(t - rt[0]) * Sx, (u - ru[0]) * Sx, (z - zmin) * Sz];
    esc = { T, phi, Sx, Sz, rt, ru, zmin, zmax, wFijo };
    const W = (rt[1] - rt[0]) * Sx, H = (ru[1] - ru[0]) * Sx;
    e.rejilla(g, [0, W], [0, H], 0.2);
    const paso = (v => { let p = 10; while (p * Sx < 0.22) p *= 2; return p; })();
    const ej = e.ejes(g, [[0, W], [0, H], [0, 1.45]], [`${an.nombres[0]} (L/s)`, `${an.nombres[1]} (L/s)`, 'Φ (m·L/s)'], [0, 0, 0], { origen: [0, 0, 0] });
    for (let t = Math.ceil(rt[0] / paso) * paso; t <= rt[1]; t += paso) e.etiqueta(ej, F.num(t, 0), [(t - rt[0]) * Sx, -0.08, 0], 'eje');
    for (let u = Math.ceil(ru[0] / paso) * paso; u <= ru[1]; u += paso) e.etiqueta(ej, F.num(u, 0), [-0.1, (u - ru[0]) * Sx, 0], 'eje');
    [0, 0.5, 1].forEach(s => e.etiqueta(ej, F.num(zmin + (s * 1.3) / Sz, 0), [-0.12, -0.05, s * 1.3], 'eje'));
    e.superficie(g, (x, y) => phi(rt[0] + x / Sx, ru[0] + y / Sx), [0, W], [0, H], 56, { escalaZ: Sz, zMin: zmin, zMax: zmax, opacidad: 0.86 });
    // la superficie se construyó con z = Φ·Sz; se baja zmin·Sz
    g.children[g.children.length - 1].position.z = -zmin * Sz;
    // región operable: en el piso y sobre la superficie
    if (C.pol && C.pol.length) {
      const piso = C.pol.concat([C.pol[0]]).map(p => T(p[0], p[1], zmin));
      e.linea(g, piso, 0x5fe0c8);
      const sobre = [];
      for (let i = 0; i < C.pol.length; i++) { const a = C.pol[i], b = C.pol[(i + 1) % C.pol.length]; for (let s = 0; s <= 20; s++) { const t = a[0] + ((b[0] - a[0]) * s) / 20, u = a[1] + ((b[1] - a[1]) * s) / 20; sobre.push(T(t, u, phi(t, u) + 2 / Sz * 0.004)); } }
      e.linea(g, sobre, 0xffffff, { opacidad: 0.9 });
      const forma = new THREE.Shape(C.pol.map(p => new THREE.Vector2(...T(p[0], p[1], zmin).slice(0, 2))));
      const m = new THREE.Mesh(new THREE.ShapeGeometry(forma), new THREE.MeshBasicMaterial({ color: 0x00a888, transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false }));
      m.position.z = 0.002; g.add(m);
      e.etiqueta(g, 'región operable (piso)', T(C.pol[1][0], C.pol[1][1], zmin), 'agu');
    }
    if (C.ms) {
      const P = T(C.ms.t[0], C.ms.t[1], phi(C.ms.t[0], C.ms.t[1]));
      e.esfera(g, P, 0xffffff, 0.04);
      e.linea(g, [P, [P[0], P[1], 0]], 0xffffff, { opacidad: 0.7, guion: [0.04, 0.03] });
      e.esfera(g, [P[0], P[1], 0], 0xb9a6ff, 0.025);
      e.etiqueta(g, `mínimo de Φ = solución de mallas (${F.num(C.ms.t[0], 2)}; ${F.num(C.ms.t[1], 2)})`, [P[0], P[1], P[2] - 0.2], 'vio');
    }
    din = { g: e.grupo() };
    if (!e._vistaHecha || e._vistaModulo !== 'ene-sup') { e.vista('perspectiva', { min: [0, 0, 0], max: [W, H, 1.3] }); e._vistaModulo = 'ene-sup'; e._vistaHecha = true; }
  }
  function moverSup() {
    const C = SIM.p1calc(), e = SIM.escena3d(); if (!e.ok || !esc || !din) return;
    e.mundo.remove(din.g); din.g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.element) o.element.remove(); });
    din.g = e.grupo();
    const { T, phi } = esc, p = vis.p, z = phi(p[0], p[1]), P = T(p[0], p[1], z);
    e.esfera(din.g, P, 0xff8f52, 0.045);
    e.linea(din.g, [P, [P[0], P[1], 0]], 0xff8f52, { opacidad: 0.7, guion: [0.04, 0.03] });
    e.etiqueta(din.g, `(${F.num(p[0], 1)}; ${F.num(p[1], 1)}) · Φ = ${F.num(z, 1)}`, [P[0], P[1], P[2] + 0.2], 'nar');
    // trayectoria de la transición sobre la superficie
    const tray = []; for (let s = 0; s <= 40; s++) { const t = vis.desde[0] + ((vis.hasta[0] - vis.desde[0]) * s) / 40, u = vis.desde[1] + ((vis.hasta[1] - vis.desde[1]) * s) / 40; tray.push(T(t, u, phi(t, u) + 0.006 / esc.Sz)); }
    e.linea(din.g, tray, 0xffd2b8, { opacidad: 0.85 });
    // −∇Φ en el piso
    const gr = P1.gradEnergia(C.R, C.an, [p[0], p[1], esc.wFijo]), n = Math.hypot(gr[0], gr[1]);
    if (n > 1e-6) { const L = Math.min(0.45, 0.08 + n * esc.Sx * 6); e.flecha(din.g, [P[0], P[1], 0.004], [P[0] - (gr[0] / n) * L, P[1] - (gr[1] / n) * L, 0.004], 0xb9a6ff, { radio: 0.012, punta: 0.06 }); e.etiqueta(din.g, '−∇Φ = −C R q', [P[0] - (gr[0] / n) * L, P[1] - (gr[1] / n) * L, 0.06], 'vio'); }
  }

  // ------------------------------------------------- línea piezométrica
  const POS = nd => [(nd.x - 500) / 120, -(nd.y - 660) / 120];
  function construirPie() {
    const C = SIM.p1calc(), e = SIM.escena3d(); if (!e.ok || !C.an.consistente) return;
    e.limpiar(); const g = e.grupo(), R = C.R;
    // escala vertical fija con la solución de mallas y el punto actual
    const Hs = [C.ms ? P1.cargas(R, C.ms.q).H : [], P1.cargas(R, P1.caudales(C.an, [0, 0, 0])).H].flat();
    const hmin = Math.min(...Hs, 0) - 0.5, hmax = Math.max(...Hs, 0) + 0.5, Ez = 1.5 / (hmax - hmin);
    const xs = R.nodos.map(nd => POS(nd)[0]), ys = R.nodos.map(nd => POS(nd)[1]);
    const caja = { min: [Math.min(...xs) - 0.6, Math.min(...ys) - 0.6, 0], max: [Math.max(...xs) + 0.6, Math.max(...ys) + 0.6, 1.6] };
    e.rejilla(g, [caja.min[0], caja.max[0]], [caja.min[1], caja.max[1]], 0.25);
    const Zm = H => (H - hmin) * Ez;
    // escala de cargas
    const ej = e.grupo(); const x0 = caja.min[0], y0 = caja.max[1];
    e.linea(ej, [[x0, y0, 0], [x0, y0, 1.55]], 0x9fb6c4);
    for (let H = Math.ceil(hmin); H <= hmax; H += 1) { e.linea(ej, [[x0 - 0.03, y0, Zm(H)], [x0 + 0.03, y0, Zm(H)]], 0x9fb6c4); e.etiqueta(ej, `${F.num(H, 0)} m`, [x0 - 0.18, y0, Zm(H)], 'eje'); }
    e.etiqueta(ej, 'carga H (relativa a la PTAP Mamatoco)', [x0, y0, 1.68], 'eje');
    // objetos persistentes que se mueven en cada cuadro
    const geoC = new THREE.CylinderGeometry(1, 1, 1, 12);
    pie = { Zm, R, nodos: [], arcos: [], g };
    R.nodos.forEach(nd => {
      const [x, y] = POS(nd), col = nd.tipo === 'planta' ? 0x3d8ff0 : nd.tipo === 'pozos' ? 0x8f7bf0 : 0x5fe0c8;
      const base = e.esfera(g, [x, y, 0], col, 0.03);
      const esf = e.esfera(g, [x, y, 0], col, 0.055);
      const tallo = e.linea(g, [[x, y, 0], [x, y, 1]], col, { opacidad: 0.55, guion: [0.04, 0.03] });
      const lab = e.etiqueta(g, '', [x, y, 0], nd.tipo === 'tanque' ? 'agu' : 'azu');
      e.etiqueta(g, `${nd.id} · ${nd.corto}`, [x, y - 0.18, 0], 'eje');
      pie.nodos.push({ x, y, esf, tallo, lab, base });
    });
    R.arcos.forEach(([i, j], k) => {
      const tubo = new THREE.Mesh(geoC, new THREE.MeshStandardMaterial({ color: 0x2fd6c0, roughness: 0.4 }));
      const brecha = new THREE.Mesh(geoC, new THREE.MeshStandardMaterial({ color: 0xff5a4a, emissive: 0xff2a1a, emissiveIntensity: 0.4 }));
      const cono = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.09, 14), new THREE.MeshStandardMaterial({ color: 0xffffff }));
      g.add(tubo, brecha, cono);
      const lab = e.etiqueta(g, '', [0, 0, 0], 'nar');
      pie.arcos.push({ i, j, tubo, brecha, cono, lab });
    });
    din = null;
    if (e._vistaModulo !== 'ene-pie') { e.vista('perspectiva', caja); e._vistaModulo = 'ene-pie'; }
    pie.caja = caja;
  }
  function cilindro(m, a, b, r) {
    const A = new THREE.Vector3(a[0], a[1], a[2]), B = new THREE.Vector3(b[0], b[1], b[2]), d = new THREE.Vector3().subVectors(B, A), L = d.length();
    m.visible = L > 1e-4; if (!m.visible) return;
    m.position.copy(A).add(B).multiplyScalar(0.5); m.scale.set(r, L, r);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  }
  function moverPie() {
    if (!pie) return;
    const C = SIM.p1calc(), q = P1.caudales(C.an, vis.p), cg = P1.cargas(C.R, q), Zm = pie.Zm;
    pie.nodos.forEach((n, k) => {
      const z = Zm(cg.H[k]); n.esf.position.set(n.x, n.y, z);
      n.tallo.geometry.setFromPoints([new THREE.Vector3(n.x, n.y, 0), new THREE.Vector3(n.x, n.y, z)]); n.tallo.computeLineDistances();
      n.lab.position.set(n.x + 0.05, n.y, z + 0.1); n.lab.element.textContent = `H${F.sub(k + 1)} = ${F.num(cg.H[k], 2)} m`;
    });
    pie.arcos.forEach((a, e) => {
      const A = pie.nodos[a.i - 1], B = pie.nodos[a.j - 1];
      const zA = Zm(cg.H[a.i - 1]), zFin = Zm(cg.H[a.i - 1] - C.R.r[e] * q[e]), zB = Zm(cg.H[a.j - 1]);
      cilindro(a.tubo, [A.x, A.y, zA], [B.x, B.y, zFin], 0.018);
      a.tubo.material.color.set(q[e] < -1e-9 ? 0xff8f52 : 0x2fd6c0);
      const gap = cg.cierres[e];
      cilindro(a.brecha, [B.x, B.y, zFin], [B.x, B.y, zB], Math.abs(gap) > 1e-3 ? 0.012 : 0);
      a.brecha.visible = Math.abs(gap) > 1e-3;
      const m = [(A.x + B.x) / 2, (A.y + B.y) / 2, (zA + zFin) / 2], d = new THREE.Vector3(B.x - A.x, B.y - A.y, zFin - zA).normalize().multiplyScalar(Math.sign(q[e]) || 1);
      a.cono.position.set(...m); a.cono.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); a.cono.visible = Math.abs(q[e]) > 1e-6;
      a.lab.position.set(B.x + 0.08, B.y, (zFin + zB) / 2); a.lab.element.textContent = `cierre q${F.sub(e + 1)}: ${F.num(gap, 3)} m`; a.lab.visible = Math.abs(gap) > 1e-3; a.lab.element.style.display = Math.abs(gap) > 1e-3 ? '' : 'none';
    });
  }

  const construir = () => (E1.vistaEne === 'pie' ? construirPie() : construirSup());
  const mover = () => (E1.vistaEne === 'pie' ? moverPie() : moverSup());

  const mod = {
    id: 'ene', sim: 1, nombre: 'Mallas y energía', esp: 'R³', visor: '3d',
    herramientas: () => [
      { txt: 'Superficie Φ(t, u)', pulsado: E1.vistaEne === 'sup', accion: () => { E1.vistaEne = 'sup'; SIM.escena3d()._vistaModulo = ''; construir(); mover(); SIM.refrescar('vista'); } },
      { txt: 'Línea piezométrica', pulsado: E1.vistaEne === 'pie', accion: () => { E1.vistaEne = 'pie'; SIM.escena3d()._vistaModulo = ''; construir(); mover(); SIM.refrescar('vista'); } },
      ...[['perspectiva', 'Perspectiva'], ['planta', 'Planta'], ['frente', 'Frente']].map(([k, t]) => ({ txt: t, accion: () => { const e = SIM.escena3d(); e.vista(k, e.caja); } })),
    ],
    montar() {
      const C = SIM.p1calc();
      SIM.p1Mando([UI.grupo('Ley de mallas', 'Teorema 2.11', UI.botones([{ txt: 'Animar hacia el mínimo', clase: 'primario', accion: () => C.ms && SIM.p1Ir(C.ms.t) }, { txt: 'Volver a q_p', accion: () => SIM.p1Ir([0, 0, 0]) }]), UI.nota('La animación lleva el punto $(t, u)$ en línea recta hasta la solución de mallas: $\\Phi$ baja sin parar (es convexa) y en la línea piezométrica los cierres rojos se cierran.'))]);
      vis.p = E1.p.slice();
      SIM.escena3d()._vistaModulo = '';
      construir();
      SIM.p1Tiempo([0, 0, 0], E1.p, false, () => mover());
      mover();
      SIM.leyenda(E1.vistaEne === 'pie'
        ? [{ color: '#2fd6c0', txt: 'Conducción: h = r q', lin: true }, { color: '#ff5a4a', txt: 'Cierre de malla ≠ 0', lin: true }, { color: '#3d8ff0', txt: 'Planta' }, { color: '#5fe0c8', txt: 'Tanque' }]
        : [{ color: '#ff8f52', txt: 'Punto (t, u)' }, { color: '#fff', txt: 'Mínimo (mallas)' }, { color: '#b9a6ff', txt: '−∇Φ', lin: true }, { color: '#5fe0c8', txt: 'Región operable', lin: true }]);
      SIM.estadoMotor('Motor JavaScript · three.js r128');
      SIM.ayudaVisor('Arrastrar: girar · rueda: acercar · clic derecho: desplazar');
    },
    refrescar(origen) {
      const C = SIM.p1calc(), R = C.R, an = C.an;
      if (origen === 'montar') vis.p = E1.p.slice();
      if (!an.consistente) {
        SIM.cajetin({ titulo: 'Mallas y energía', sub: R.E.nombre, mal: true, datos: 'Sistema inconsistente: ajuste el balance con λ o μ.' });
        SIM.hoja({ titulo: 'Ley de mallas linealizada', sub: R.E.nombre, queVes: 'Sin solución de continuidad no hay mallas que resolver.', secciones: [] });
        SIM.prop({ titulo: 'Matriz G_R', chips: [{ txt: 'Sin soluciones', tipo: 'no' }] });
        return;
      }
      if (!['montar', 'vista'].includes(origen)) { construir(); }
      mover();
      const ms = C.ms, q = P1.caudales(an, E1.p), nom = an.nombres, L = C.L;
      const Phi = P1.energia(R, an, E1.p), PhiMin = P1.energia(R, an, ms.t), gr = P1.gradEnergia(R, an, E1.p);
      const cierres = an.base.map(c => c.reduce((s, ce, e) => s + ce * R.r[e] * q[e], 0));
      SIM.cajetin({
        titulo: E1.vistaEne === 'pie' ? 'Línea piezométrica' : 'Energía Φ(t, u)', sub: `${R.E.nombre} · G_R simétrica definida positiva`,
        matriz: `G_R=${F.tmat(ms.G, 3)}`,
        lado: `${nom.map((n, l) => `${n} = <b>${F.num(E1.p[l], 2)}</b>`).join(' · ')}<br>Φ = <b>${F.num(Phi, 2)}</b> (mín. ${F.num(PhiMin, 2)})<br>Cierres de malla: ${cierres.map(x => `<b class="${Math.abs(x) < 1e-6 ? 'ok' : 'malo'}">${F.num(x, 3)}</b>`).join(' · ')} m`,
      });
      const Rm = R.r;
      const sumas = an.base.map((c, l) => {
        const t = c.map((ce, e) => (ce ? `${ce > 0 ? '+' : '-'}r_{${e + 1}}q_{${e + 1}}` : '')).join('').replace(/^\+/, '');
        const n = c.map((ce, e) => (ce ? `${ce > 0 ? '+' : '-'}${F.tnum(Math.abs(Rm[e] * ms.q[e]), 3)}` : '')).join('').replace(/^\+/, '');
        return `\\text{Malla } ${l + 1}:\\ ${t} = ${n} = ${F.tnum(ms.cierres[l], 3)}`;
      });
      SIM.hoja({
        titulo: 'Ley de mallas linealizada y energía', sub: 'Teorema 2.11 (existencia y unicidad) con el método de la teoría lineal (Wood y Charles, 1972).',
        queVes: E1.vistaEne === 'pie'
          ? 'Cada nodo está a la altura de su carga hidráulica $H$ (en metros, relativa a la PTAP Mamatoco); cada conducción baja $h_e = r_e q_e$ en el sentido del agua. Las cargas se calculan recorriendo un árbol de la red; en las conducciones que cierran una malla la carga que llega no coincide con la del nodo: esa diferencia (rojo) es el cierre de la malla, $(C R q)_\\ell$. Solo en la solución de mallas todos los cierres valen cero. Pulse «Animar hacia el mínimo».'
          : 'La superficie es $\\Phi(t,u)=\\tfrac12\\sum_e r_e q_e^2$ evaluada en todas las soluciones $q = q_p + t c_1 + u c_2$. Es un paraboloide porque su matriz hessiana es $G_R = C R C^{\\mathsf T}$, simétrica definida positiva: tiene un único mínimo (esfera blanca). En ese punto $\\nabla\\Phi = C R q = 0$, que es justo la ley de mallas. La flecha violeta $-\\nabla\\Phi$ indica hacia dónde baja la energía.' + (L === 3 ? ' Con tres mallas se muestra el corte $w = w^*$.' : ''),
        secciones: [
          { h: 'Pérdidas y ley de mallas', html: `$$h_e \\approx r_e q_e,\\qquad \\sum_{e\\in\\text{malla}} \\pm r_e q_e = 0 \\iff C R q = 0,\\qquad R=\\operatorname{diag}(${R.r.map(x => F.tnum(x, 3)).join(',')})$$` },
          { h: 'Matriz de mallas C (filas = vectores de malla)', html: `$$C=${F.tmat(an.base, 0)}$$` },
          { h: 'Reducción a un sistema pequeño', html: `$$q = q_p + C^{\\mathsf T}\\mathbf t\\ \\Rightarrow\\ (C R C^{\\mathsf T})\\,\\mathbf t = -C R q_p$$$$G_R = ${F.tmat(ms.G, 3)},\\qquad C R q_p = ${F.tvec(ms.CRqp, 3)}$$` },
          { h: 'Solución', html: `$$\\mathbf t = G_R^{-1}(-C R q_p) = ${F.tvec(ms.t, 4)}\\ \\Rightarrow\\ q = ${F.tfila(ms.q, 2)}\\ \\text{L/s}$$` },
          { h: 'Verificación: cada malla suma cero', html: `$$\\begin{aligned}${sumas.join('\\\\')}\\end{aligned}$$` },
          { h: 'Lectura como optimización', html: `$$\\Phi(\\mathbf t)=\\tfrac12 q^{\\mathsf T} R q,\\quad \\nabla\\Phi = C R q,\\quad \\nabla^2\\Phi = G_R \\succ 0$$<p>En el punto escogido: $\\Phi = ${F.tnum(Phi, 2)}$, $\\nabla\\Phi = ${F.tfila(gr, 4)}$. En la solución de mallas: $\\Phi_{\\min} = ${F.tnum(PhiMin, 2)}$ y $\\nabla\\Phi = 0$.</p>` },
        ],
      });
      const kap = Math.max(...ms.propios) / Math.min(...ms.propios);
      SIM.prop({
        titulo: 'Propiedades de G_R', sub: 'Por qué la ley de mallas da una solución única.',
        chips: [{ txt: ms.simetrica ? 'Simétrica' : 'No simétrica', tipo: ms.simetrica ? '' : 'no' }, { txt: ms.propios.every(x => x > 0) ? 'Definida positiva' : 'No definida positiva', tipo: ms.propios.every(x => x > 0) ? '' : 'no' }, { txt: 'Solución única' }, { txt: an.base.every((c, i) => an.base.every((d, j) => i === j || c.every((x, e) => !(x && d[e])))) ? 'Mallas sin conducciones comunes: G_R diagonal' : 'Mallas con conducciones comunes', tipo: 'aviso' }],
        props: [
          { sim: '$G_R^{\\mathsf T}$', val: '$= G_R$', lee: 'Paso (iii): $R$ es diagonal, así que $C R C^{\\mathsf T}$ es simétrica.' },
          { sim: '$\\lambda(G_R)$', val: ms.propios.map(x => F.num(x, 4)).join('; '), lee: 'Todos positivos: $\\mathbf t^{\\mathsf T}G_R\\mathbf t = \\sum r_e u_e^2 > 0$ (paso iv). La energía crece en cualquier dirección que se aleje del mínimo.' },
          { sim: 'Menores', val: ms.menores.map(x => F.num(x, 5)).join('; '), lee: 'Criterio de Sylvester: los menores principales dominantes son positivos.' },
          { sim: '$\\det G_R$', val: F.num(AL.det(ms.G), 6), lee: 'Distinto de cero: $G_R$ es invertible y el sistema de mallas tiene una sola solución.' },
          { sim: '$\\kappa(G_R)$', val: F.num(kap, 2), lee: kap < 10 ? 'Bien condicionada: los errores en las resistencias se amplifican poco.' : 'Condicionamiento moderado: las resistencias muy distintas hacen más sensible la solución.' },
        ],
        despues: ['<h3>Caudales y pérdidas en la solución de mallas</h3>' + SIM.tabla(['Conducción', 'q (L/s)', 'h = r q (m)'], R.arcos.map((a, e) => [P1.nombreArco(R, e), F.num(ms.q[e], 2), F.num(ms.h[e], 3)]))],
      });
    },
    salir() { pie = null; din = null; esc = null; },
  };
  SIM.registrar(mod);
})(window);
