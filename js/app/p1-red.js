/* ============================================================================
   p1-red.js — Proyecto 1 · Módulo «Red en planta» (R², grafo dirigido)
   ----------------------------------------------------------------------------
   Esquema de la Figura 1 con partículas de agua: velocidad ∝ caudal, sentido
   según el signo, grosor ∝ |q|. Muestra mallas, puentes, balances nodales y
   la matriz de incidencia con la solución general.
   ========================================================================== */
(function (raiz) {
  'use strict';
  const { SIM, P1, AL, FMT: F, ANIM } = raiz;
  const E1 = SIM.p1, vis = SIM.p1vis;
  const COL = { agua: '#2fd6c0', contra: '#ff8f52', planta: '#3d8ff0', pozos: '#8f7bf0', tanque: '#5fe0c8', puente: '#b9a6ff', malla: '#ffffff', tenue: '#6f8796' };
  let flujos = [], claveFlujos = '', sel = null;
  /** Dirección libre para el rótulo de demanda de cada tanque. */
  const DIR_D = { 3: [-0.9, 0.75], 4: [0, -1], 5: [0, 1], 6: [-1.15, 0], 7: [1.05, -0.55], 8: [0, 1] };

  const radio = nd => (nd.tipo === 'tanque' ? 30 : 0);
  function extremo(nd, haciaX, haciaY) {
    if (nd.tipo === 'tanque') { const d = Math.hypot(haciaX - nd.x, haciaY - nd.y) || 1; return [nd.x + ((haciaX - nd.x) / d) * 31, nd.y + ((haciaY - nd.y) / d) * 31]; }
    const w = nd.tipo === 'pozos' ? 48 : 54, h = 21, dx = haciaX - nd.x, dy = haciaY - nd.y;
    const s = Math.min(w / Math.abs(dx || 1e-9), h / Math.abs(dy || 1e-9));
    return [nd.x + dx * s, nd.y + dy * s];
  }

  const mod = {
    id: 'red', sim: 1, nombre: 'Red en planta', esp: 'R², grafo', visor: '2d',
    herramientas: () => [
      { txt: 'Mallas', pulsado: E1.mallas, titulo: 'Mostrar las mallas independientes (vectores de Ker A)', accion: () => { E1.mallas = !E1.mallas; } },
      { txt: 'Etiquetas', pulsado: E1.etiquetas, accion: () => { E1.etiquetas = !E1.etiquetas; } },
      { txt: 'Encuadrar', accion: () => SIM.vista2d().encuadrar() },
    ],
    montar() {
      const C = SIM.p1calc();
      SIM.p1Mando();
      const v = SIM.vista2d();
      v.fijarCaja(C.R.E.pozos ? [215, 450, 800, 880] : [215, 450, 740, 880], [140, 30, 118, 30]);
      v.alTocar = (t, pos) => { sel = t; SIM.tooltip(t ? t.info() : null, pos); };
      v.alArrastrarPunto = null;
      SIM.leyenda([
        { color: COL.agua, txt: 'Flujo a favor', lin: true }, { color: COL.contra, txt: 'Flujo en contra', lin: true },
        { color: COL.planta, txt: 'Planta (oferta)' }, { color: COL.tanque, txt: 'Tanques (demanda)' },
        { color: 'transparent', borde: COL.puente, txt: 'Puente' }, { color: 'transparent', borde: '#fff', txt: 'Malla' },
      ]);
      SIM.estadoMotor('Motor JavaScript · Aq = b resuelto por Gauss–Jordan');
      SIM.ayudaVisor('Rueda: acercar · arrastrar: mover · doble clic: encuadrar · pase el cursor por nodos y conducciones');
      vis.p = E1.p.slice();
      SIM.p1Tiempo([0, 0, 0], E1.p, false);
    },
    refrescar(origen) {
      const C = SIM.p1calc(), R = C.R, an = C.an, L = C.L;
      if (origen === 'montar' || origen === 'escenario') vis.p = E1.p.slice();
      const q = an.consistente ? P1.caudales(an, E1.p) : null;
      const nom = an.nombres || [];
      // ---------------- cajetín
      SIM.cajetin({
        titulo: 'Balance de caudales · A q = b', sub: `${R.E.nombre} · ${R.n} nodos, ${R.m} conducciones`, mal: !an.consistente,
        datos: an.consistente
          ? `rang A = <b>${an.rA}</b> · rang [A|b] = <b>${an.rAb}</b> <span class="ok">consistente</span><br>Oferta = demanda = <b>${F.num(R.oferta, 1)}</b> L/s<br>$q = q_p ${nom.map((n, l) => `+ ${n}c_${l + 1}`).join(' ')}$ · ${nom.map((n, l) => `${n} = <b>${F.num(E1.p[l], 2)}</b>`).join(' · ')}`
          : `rang A = <b>${an.rA}</b> &lt; rang [A|b] = <b>${an.rAb}</b> <span class="malo">inconsistente</span><br>$\\mathbf 1^{\\mathsf T}b = ${F.tnum(R.suma, 1, { recortar: true })}$ L/s: ${R.suma > 0 ? 'falta agua' : 'sobra agua'}<br>No existe ninguna distribución de caudales.`,
      });
      // ---------------- hoja de cálculo
      const aug = AL.aumentar(R.A, R.b);
      const sumaTxt = R.b.map((x, k) => (k ? (x < 0 ? '-' : '+') : x < 0 ? '-' : '') + F.tnum(Math.abs(x), 2, { recortar: true })).join(' ');
      const secciones = [
        { h: 'Definición 2.1 y 2.2: matriz de incidencia y continuidad', html: `$$a_{ke}=\\begin{cases}+1 & \\text{si } e \\text{ llega a } k\\\\ -1 & \\text{si } e \\text{ sale de } k\\\\ 0 & \\text{en otro caso}\\end{cases}\\qquad \\sum_{e\\to k} q_e-\\sum_{k\\to e} q_e=b_k=d_k-s_k$$` },
        { h: `Matriz aumentada [A | b] (${R.n} × ${R.m + 1})`, html: `<p>Filas: nodos 1 a ${R.n}. Columnas: ${R.arcos.map((a, e) => `$q_{${e + 1}}$`).join(', ')} y $b$ (L/s).</p>$$[A\\mid b]=${F.tmat(aug, 2, { aumentada: 1 })}$$` },
        { h: 'Consistencia (Teorema 2.5)', html: `$$\\mathbf 1^{\\mathsf T} b = ${sumaTxt} = ${F.tnum(R.suma, 2, { recortar: true })}$$<p>${an.consistente ? 'La oferta total es igual a la demanda total: el sistema es consistente.' : `La suma no es cero: por el Teorema 2.5 el sistema <b>no tiene solución</b>. ${R.suma > 0 ? `Con racionamiento uniforme $\\lambda = ${F.tnum(R.ofertaBase, 0)}/${F.tnum(R.demandaBase, 0)} \\approx ${F.tnum(R.lambdaEq, 3)}$ se recupera la consistencia.` : 'La holgura se absorbe reduciendo la producción de las plantas o llenando tanques (modelo no estacionario).'}`}</p>` },
        { h: 'Rangos y Rouché–Frobenius', html: `$$\\operatorname{rang} A = ${an.rA} = n-1,\\qquad \\operatorname{rang}[A\\mid b] = ${an.rAb}$$<p>${an.consistente ? `Como $\\operatorname{rang} A = \\operatorname{rang}[A\\mid b] = ${an.rA} < ${R.m}$, hay infinitas soluciones con $${R.m} - ${an.rA} = ${L}$ parámetros libres, igual al número de mallas independientes $m-n+1 = ${C.an.L}$.` : `Como $\\operatorname{rang} A < \\operatorname{rang}[A\\mid b]$, el sistema es inconsistente.`}</p>` },
      ];
      if (an.consistente) {
        secciones.push({ h: 'Solución general (Corolario 2.6)', html: `$$q = ${F.tvec(an.xp, 2, { recortar: true })} ${an.base.map((c, l) => `+ ${nom[l]}${F.tvec(c, 0)}`).join(' ')}$$<p>Variables libres: ${an.libres.map(x => `$q_{${x + 1}}$`).join(' y ')}. Los vectores que multiplican a ${nom.map(n => `$${n}$`).join(' y ')} son vectores de malla (Proposición 2.8): ${C.mallasNodos.map((ns, l) => `$c_${l + 1}$ recorre ${ns.concat([ns[0]]).join(' → ')} (${C.nombresMalla[l]})`).join('; ')}.</p>` });
        secciones.push({ h: 'Con los parámetros elegidos', html: `$$${nom.map((n, l) => `${n} = ${F.tnum(E1.p[l], 2)}`).join(',\\quad ')}\\qquad\\Rightarrow\\qquad q = ${F.tvec(q, 2)}\\ \\text{L/s}$$` });
        const verif = R.nodos.map((nd, k) => { const e = SIM.p1EcNodo(R, k, q); return `\\text{Nodo } ${nd.id}:\\ ${e.tex} = ${e.num} = ${F.tnum(e.suma, 2)} = b_{${nd.id}} \\ ${Math.abs(e.suma - R.b[k]) < 1e-6 ? '\\checkmark' : '\\times'}`; });
        secciones.push({ h: 'Verificación por sustitución en cada nodo', html: `$$\\begin{aligned}${verif.join('\\\\')}\\end{aligned}$$` });
        if (an.puentes.length) secciones.push({ h: 'Conducción puente (Proposición 2.9)', html: an.puentes.map(pu => `<p>$q_{${pu.e + 1}}$ es el único arco entre $S=\\{${pu.S.join(',')}\\}$ y $S^c=\\{${pu.Sc.join(',')}\\}$ y ${pu.llega ? 'llega a' : 'sale de'} $S$:</p>$$q_{${pu.e + 1}} = ${pu.llega ? '' : '-'}\\sum_{k\\in S} b_k = ${pu.llega ? '' : '-('}${pu.S.map(id => F.tnum(R.b[id - 1], 2, { recortar: true })).join('+').replace(/\+-/g, '-')}${pu.llega ? '' : ')'} = ${F.tnum(pu.q, 2, { recortar: true })}\\ \\text{L/s}$$<p>Es el mismo valor en toda solución: ${pu.q >= 0 ? `el sur transfiere ${F.num(pu.q, 1)} L/s al norte` : `el norte transfiere ${F.num(-pu.q, 1)} L/s al sur`} por la interconexión.</p>`).join('') });
      }
      const qv = an.consistente ? 'Cada punto de agua es una partícula que viaja por su conducción: su velocidad es proporcional al caudal, el grosor del tubo a |q| y el color indica si el agua va en el sentido de referencia de la flecha (aguamarina) o al revés (naranja). ' + (L ? `Mueva ${nom.map(n => `$${n}$`).join(' y ')}: cambia la forma de repartir el agua, pero en cada nodo lo que entra menos lo que sale sigue siendo la demanda, porque se suma un vector del espacio nulo de $A$. ` : '') + (an.puentes.length ? `La conducción violeta ($q_{${an.puentes[0].e + 1}}$) es un puente: su caudal no cambia nunca.` : 'Con los pozos ya no hay puentes: el norte y el sur quedan unidos por dos caminos.') : 'La oferta y la demanda no coinciden y no existe ninguna distribución de caudales que cumpla la continuidad en todos los nodos: las conducciones quedan quietas. Active el racionamiento λ o la reducción de producción μ en el laboratorio.';
      SIM.hoja({ titulo: 'Balance de caudales en la macrorred de Santa Marta', sub: `${R.E.nombre} (${R.E.ref}). Sistema $Aq=b$ con ${R.n} ecuaciones y ${R.m} incógnitas.`, queVes: qv, secciones });
      // ---------------- propiedades
      const colsOk = R.A[0].map((_, e) => R.A.reduce((s, f) => s + f[e], 0)).every(x => x === 0);
      const negativos = q ? q.map((x, e) => (x < -1e-9 ? e : -1)).filter(e => e >= 0) : [];
      const chips = [
        { txt: an.conexo ? 'Grafo conexo' : 'Grafo no conexo', tipo: an.conexo ? '' : 'no' },
        { txt: an.consistente ? 'Consistente' : 'Inconsistente', tipo: an.consistente ? '' : 'no' },
        an.consistente ? { txt: `Infinitas soluciones (${L} parámetros)`, tipo: 'aviso' } : null,
        an.puentes.length ? { txt: `Puente: q${an.puentes[0].e + 1}` } : null,
        q ? { txt: negativos.length ? `${negativos.length} caudal(es) en contra` : 'Todos los caudales ≥ 0', tipo: negativos.length ? 'aviso' : '' } : null,
      ].filter(Boolean);
      const props = [
        { sim: '$\\mathbf 1^{\\mathsf T}A$', val: colsOk ? '$\\mathbf 0^{\\mathsf T}$' : 'no nulo', lee: 'Lema 2.3: cada columna tiene un +1 y un −1. Toda el agua que sale de un nodo llega a otro: las conducciones no crean ni pierden agua.' },
        { sim: '$\\operatorname{rang} A$', val: `${an.rA} $= n-1$`, lee: 'Teorema 2.4: una ecuación de continuidad es redundante porque el grafo es conexo. Basta conocer siete balances para deducir el octavo.' },
        { sim: '$\\mathbf 1^{\\mathsf T} b$', val: `${F.num(R.suma, 2)} L/s`, lee: an.consistente ? 'Oferta igual a demanda: existe distribución (Teorema 2.5).' : 'Oferta distinta de la demanda: no existe distribución (Teorema 2.5).' },
        { sim: '$\\dim\\operatorname{Ker} A$', val: `${R.m} − ${an.rA} = ${an.L}`, lee: `Corolario 2.6: ${an.L} mallas independientes. Son los grados de libertad del operador para repartir el agua.` },
        { sim: 'Oferta / demanda', val: `${F.num(R.oferta, 1)} / ${F.num(R.demanda, 1)} L/s`, lee: R.lambda !== 1 ? `Demanda multiplicada por λ = ${F.num(R.lambda, 3)} (racionamiento uniforme).` : R.mu !== 1 ? `Producción multiplicada por μ = ${F.num(R.mu, 3)}.` : 'Supuestos 1.1 y 1.2.' },
      ];
      const despues = [];
      if (q) {
        despues.push('<h3>Caudales <small>L/s · pérdida lineal h = r q en m</small></h3>' + SIM.tabla(['Conducción', 'q', 'r', 'h = r q', 'Estado'], R.arcos.map((a, e) => [`<span class="punto" style="background:${q[e] < 0 ? COL.contra : '#00a888'}"></span>${P1.nombreArco(R, e)}`, `<b>${F.num(q[e], 2)}</b>`, F.num(R.r[e], 3), F.num(R.r[e] * q[e], 3), an.puentes.some(p => p.e === e) ? 'puente' : q[e] < -1e-9 ? '<span class="malo">en contra</span>' : q[e] < 1e-9 ? 'sin flujo' : '<span class="bueno">a favor</span>'])));
      }
      despues.push('<h3>Nodos <small>balance: entra − sale = d − s</small></h3>' + SIM.tabla(['Nodo', 'Oferta s', 'Demanda d', 'b = d − s', q ? 'Entra − sale' : ''], R.nodos.map((nd, k) => [`${nd.id} · ${nd.nombre}`, F.num(R.s[k], 1), F.num(R.d[k], 1), F.num(R.b[k], 1), q ? F.num(AL.aplicar([R.A[k]], q)[0], 2) + ' ✓' : '—'])));
      SIM.prop({ titulo: 'Propiedades de la red', sub: 'Cada resultado con su lectura en ingeniería del agua.', chips, props, despues });
    },
    cuadro(dt) {
      const C = SIM.p1calc(), R = C.R, an = C.an, v = SIM.vista2d(), c = v.iniciar();
      const k = R.arcos.map(a => a.join('-')).join('|');
      if (k !== claveFlujos) { flujos = R.arcos.map(([i, j], e) => new ANIM.Flujo([[0, 0], [1, 1]], 46, e * 31 + 7)); claveFlujos = k; }
      v.rejilla(50);
      const q = an.consistente ? P1.caudales(an, vis.p) : null;
      const qMax = q ? Math.max(1, ...q.map(Math.abs)) : 1;
      const nodo = id => R.nodos[id - 1];
      // --------- mallas
      if (q && E1.mallas) C.mallasNodos.forEach((ns, l) => {
        const pts = ns.map(id => [nodo(id).x, nodo(id).y]), cen = C.mallasCentro[l];
        let area = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; area += a[0] * b[1] - b[0] * a[1]; }
        const [sx, sy] = v.P(cen.x, cen.y), rr = cen.r * v.esc, horario = area > 0;
        c.save(); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 1.6; c.setLineDash([5, 4]); c.beginPath();
        const a0 = -Math.PI / 2 + 0.5, a1 = a0 + 2 * Math.PI - 1.0;
        if (horario) c.arc(sx, sy, rr, a0, a1); else c.arc(sx, sy, rr, a1, a0, true);
        c.stroke(); c.setLineDash([]);
        const af = horario ? a1 : a0, tx = horario ? -Math.sin(af) : Math.sin(af), ty = horario ? Math.cos(af) : -Math.cos(af);
        const px = sx + rr * Math.cos(af), py = sy + rr * Math.sin(af);
        v.flecha([px - tx * 8, py - ty * 8], [px + tx * 2, py + ty * 2], { color: '#fff', ancho: 1.6, punta: 8 });
        c.restore();
        v.texto(sx, sy + 5, `c${F.sub(l + 1)}`, { color: '#fff', tam: 14, peso: 600, alin: 'center' });
        if (E1.etiquetas) v.texto(sx, sy + rr + 13, C.nombresMalla[l], { color: '#9fb6c4', tam: 11, alin: 'center' });
      });
      // --------- conducciones
      R.arcos.forEach(([i, j], e) => {
        const A = nodo(i), B = nodo(j), a = extremo(A, B.x, B.y), b = extremo(B, A.x, A.y);
        const [ax, ay] = v.P(...a), [bx, by] = v.P(...b);
        const qe = q ? q[e] : 0, f = Math.abs(qe) / qMax, ancho = (2 + 11 * f) * Math.min(1.4, v.esc);
        const esPuente = an.puentes.some(p => p.e === e);
        c.save(); c.lineCap = 'round';
        if (esPuente && q) { c.strokeStyle = COL.puente; c.lineWidth = ancho + 9; c.setLineDash([6, 5]); c.globalAlpha = 0.8; c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke(); c.setLineDash([]); c.globalAlpha = 1; }
        c.strokeStyle = 'rgba(160,200,220,.25)'; c.lineWidth = ancho + 4; c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke();
        c.strokeStyle = !q ? 'rgba(150,170,180,.35)' : qe < -1e-9 ? 'rgba(255,143,82,.45)' : 'rgba(47,214,192,.42)'; c.lineWidth = ancho; c.stroke();
        c.restore();
        // flecha del sentido de referencia (tenue) y partículas
        const fl = flujos[e]; fl.fijar([a, b]); fl.q = qe; fl.paso(dt, 0.32);
        if (q && Math.abs(qe) > 0.05) {
          const n = Math.max(4, Math.round(fl.n * Math.min(1, 0.18 + f)));
          c.save(); c.fillStyle = qe < 0 ? '#ffb48a' : '#c9fff4';
          for (let s = 0; s < n; s++) { const [x, y, nx, ny] = fl.punto(fl.u[s]); const [px, py] = v.P(x + nx * fl.lado[s] * (2 + 9 * f), y + ny * fl.lado[s] * (2 + 9 * f)); c.beginPath(); c.arc(px, py, 2.1, 0, 6.283); c.fill(); }
          c.restore();
        }
        // punta de la flecha de referencia en el extremo de llegada
        const ang = Math.atan2(by - ay, bx - ax);
        v.flecha([bx - Math.cos(ang) * 18, by - Math.sin(ang) * 18], [bx, by], { color: 'rgba(233,239,242,.85)', ancho: 1.4, punta: 9 });
        // etiqueta
        const mx = (ax + bx) / 2, my = (ay + by) / 2, L = Math.hypot(bx - ax, by - ay) || 1, ox = (-(by - ay) / L) * 16, oy = ((bx - ax) / L) * 16;
        const txt = `q${F.sub(e + 1)}${q ? ' = ' + F.num(qe, 1) : ''}`;
        if (E1.etiquetas || !q) v.etiqueta(mx + ox, my + oy, txt, { borde: esPuente ? COL.puente : qe < -1e-9 ? COL.contra : 'rgba(255,255,255,.22)', tam: 11.5 });
        v.registrar({ tipo: 'seg', a: [ax, ay], b: [bx, by], r: 9, info: () => `<b>${P1.nombreArco(R, e)}</b><br>${q ? `Caudal: <b>${F.num(qe, 2)} L/s</b> ${qe < -1e-9 ? '(en contra de la flecha)' : ''}<br>Pérdida lineal h = r q = ${F.num(R.r[e], 3)} × ${F.num(qe, 2)} = ${F.num(R.r[e] * qe, 3)} m` : 'Sin solución (sistema inconsistente)'}${esPuente ? '<br>Puente: el mismo caudal en toda solución (Prop. 2.9).' : ''}` });
      });
      // --------- nodos
      R.nodos.forEach((nd, k) => {
        const [x, y] = v.P(nd.x, nd.y), s = Math.min(1.25, v.esc);
        if (nd.tipo === 'tanque') {
          c.save(); c.fillStyle = 'rgba(0,168,136,.22)'; c.strokeStyle = COL.tanque; c.lineWidth = 2; c.beginPath(); c.arc(x, y, 30 * v.esc, 0, 6.283); c.fill(); c.stroke(); c.restore();
          v.texto(x, y - 1, String(nd.id), { color: '#fff', tam: 15 * s, peso: 600, alin: 'center' });
          v.texto(x, y + 13 * s, nd.corto, { color: '#d8f3ee', tam: 11 * s, alin: 'center' });
          const [dx, dy] = DIR_D[nd.id] || [0, 1], rad = 30 * v.esc + 14;
          if (E1.etiquetas) v.etiqueta(x + dx * (rad + 18), y + dy * rad, `d = ${F.num(R.d[k], R.lambda !== 1 ? 1 : 0)}`, { tam: 11, borde: 'rgba(95,224,200,.5)', sub: 'L/s' });
        } else {
          const w = (nd.tipo === 'pozos' ? 96 : 108) * v.esc, h = 42 * v.esc;
          c.save(); c.fillStyle = nd.tipo === 'pozos' ? COL.pozos : COL.planta; c.strokeStyle = '#fff'; c.lineWidth = 1.2; raiz.redondo(c, x - w / 2, y - h / 2, w, h, 6); c.fill(); c.stroke(); c.restore();
          v.texto(x, y - 2 * s, `${nd.id} · ${nd.tipo === 'pozos' ? 'Pozos' : 'PTAP'}`, { color: '#fff', tam: 12.5 * s, peso: 600, alin: 'center' });
          v.texto(x, y + 12 * s, nd.tipo === 'pozos' ? 'Batería' : nd.nombre.replace('PTAP ', ''), { color: '#e6efff', tam: 11 * s, alin: 'center' });
          const [ex] = [x + w / 2];
          v.flecha([ex + 62 * v.esc, y], [ex + 3, y], { color: '#9cc6ff', ancho: 2.2, punta: 10 });
          v.etiqueta(ex + 42 * v.esc, y - 15, `s = ${F.num(R.s[k], R.mu !== 1 ? 1 : 0)}`, { tam: 11, borde: '#9cc6ff', sub: 'L/s' });
        }
        v.registrar({ x, y, r: 32 * v.esc, info: () => `<b>${nd.id} · ${nd.nombre}</b><br>${nd.tipo === 'tanque' ? `${nd.tanques} (${F.num(nd.V, 0)} m³)<br>${nd.zona}<br>Demanda d = ${F.num(R.d[k], 1)} L/s` : `${nd.fuentes}<br>Oferta s = ${F.num(R.s[k], 1)} L/s${nd.id <= 2 ? ` (capacidad ${P1.CAPACIDAD[nd.id]} L/s)` : ''}`}${q ? `<br>Entra − sale = ${F.num(AL.aplicar([R.A[k]], q)[0], 2)} = b = ${F.num(R.b[k], 1)} ✓` : ''}` });
      });
      if (!q) {
        const [cx, cy] = v.P(470, 660);
        v.etiqueta(cx, cy, `Sistema inconsistente: 1ᵀb = ${F.num(R.suma, 0)} L/s ≠ 0`, { borde: '#e2725f', tam: 16, peso: 600, fondo: 'rgba(60,20,20,.85)' });
      }
      // norte
      v.texto(v.w - 30, 96, 'N ↑', { color: '#9fb6c4', tam: 13, alin: 'right' });
    },
  };
  SIM.registrar(mod);
})(window);
