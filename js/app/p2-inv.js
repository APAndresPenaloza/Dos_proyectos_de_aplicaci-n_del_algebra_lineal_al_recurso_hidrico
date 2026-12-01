/* ============================================================================
   p2-inv.js — Proyecto 2 · Módulo «Inversa en R³»
   ----------------------------------------------------------------------------
   El espacio de concentraciones (C₁, C₂, C₃) por unidad de carga. La
   transformación T(x) = M⁻¹x lleva el cubo unitario a un paralelepípedo de
   volumen det M⁻¹ = 1/det M, contenido en el octante positivo (M⁻¹ ≥ 0,
   Teorema 3.7). Sus aristas son las columnas de M⁻¹: la respuesta de las tres
   lagunas a una carga unitaria en cada una (Observación 3.8). El punto
   c/C₀ = M⁻¹e₁ es el estado de la planta normalizado.
   ========================================================================== */
(function (raiz) {
  'use strict';
  const { SIM, P2, AL, FMT: F } = raiz;
  const E2 = SIM.p2, UI = SIM.UI;
  let din = null, esc = 1, base = null;
  const COLS = [0xff8f52, 0x3d8ff0, 0xb9a6ff];

  function construir() {
    const C = SIM.p2calc(), m = C.m, e = SIM.escena3d(); if (!e.ok) return;
    e.limpiar(); base = e.grupo();
    const lim = Math.max(1, ...m.Minv.flat()) * 1.15;
    esc = 2 / lim;
    const S = x => x * esc;
    const L = S(lim);
    e.rejilla(base, [0, L], [0, L], S(0.1) * (lim > 2 ? 5 : 1), 0, 0x5d8aa3, 0.18);
    const ej = e.ejes(base, [[0, L], [0, L], [0, L]], ['C₁ (anaerobia)', 'C₂ (facultativa 1)', 'C₃ (facultativa 2)'], [0, 0, 0]);
    const paso = lim > 3 ? 1 : lim > 1.5 ? 0.5 : 0.2;
    for (let v = paso; v <= lim + 1e-9; v += paso) { e.etiqueta(ej, F.num(v, 1), [S(v), -0.08, 0], 'eje'); e.etiqueta(ej, F.num(v, 1), [-0.08, S(v), 0], 'eje'); e.etiqueta(ej, F.num(v, 1), [-0.06, -0.06, S(v)], 'eje'); }
    // planos del octante positivo
    [[[0, 0, 0], [L, 0, 0], [L, L, 0], [0, L, 0]], [[0, 0, 0], [L, 0, 0], [L, 0, L], [0, 0, L]], [[0, 0, 0], [0, L, 0], [0, L, L], [0, 0, L]]].forEach(q => {
      const g = new raiz.THREE.BufferGeometry(); const P = [q[0], q[1], q[2], q[0], q[2], q[3]].flat(); g.setAttribute('position', new raiz.THREE.Float32BufferAttribute(P, 3));
      base.add(new raiz.THREE.Mesh(g, new raiz.THREE.MeshBasicMaterial({ color: 0x00a888, transparent: true, opacity: 0.05, side: raiz.THREE.DoubleSide, depthWrite: false })));
    });
    e.etiqueta(base, 'octante positivo: M⁻¹ ≥ 0 lo deja invariante', [L * 0.8, L * 0.8, 0.02], 'agu');
    // cubo unitario original
    e.paralelepipedo(base, [[1, 0, 0], [0, 1, 0], [0, 0, 1]], 0x3d8ff0, { opacidad: 0.06, escala: esc });
    e.etiqueta(base, 'cubo unitario', [S(1), S(1), S(1) + 0.08], 'azu');
    // trayectoria de c/C₀ al variar r de 0 a 2
    const tray = []; for (let i = 0; i <= 60; i++) { const r = (2 * i) / 60, mm = P2.modelo(Object.assign({}, E2, { r, W: 0 })); tray.push(mm.Minv.map(f => S(f[0]))); }
    e.linea(base, tray, 0xffd2b8, { opacidad: 0.7, guion: [0.04, 0.03] });
    e.etiqueta(base, 'c/C₀ con r de 0 a 2', tray[tray.length - 1].map((x, i) => x + (i === 0 ? 0.25 : i === 2 ? 0.05 : 0)), 'nar');
    din = { g: e.grupo() };
    const caja = { min: [-0.35, -0.35, -0.25], max: [L, L, L * 1.3] };
    if (e._vistaModulo !== 'inv') { e.vista(E2.vistaInv || 'perspectiva', caja); e._vistaModulo = 'inv'; }
    e._cajaInv = caja;
  }

  function mover(fase) {
    const C = SIM.p2calc(), m = C.m, e = SIM.escena3d(); if (!e.ok || !din) return;
    e.mundo.remove(din.g); din.g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.element) o.element.remove(); });
    din.g = e.grupo();
    const f = fase ? fase.f : 1;
    const T = m.Minv.map((fila, i) => fila.map((x, j) => (i === j ? 1 : 0) + (x - (i === j ? 1 : 0)) * f));
    e.paralelepipedo(din.g, T, 0xf47230, { opacidad: 0.26, escala: esc });
    const col = j => T.map(fl => fl[j] * esc);
    [0, 1, 2].forEach(j => {
      e.flecha(din.g, [0, 0, 0], col(j), COLS[j], { radio: 0.014, punta: 0.07 });
      if (j === 0 && f >= 1 && !E2.W) return;
      e.etiqueta(din.g, `${f < 1 ? 'T' : 'M⁻¹'}e${F.sub(j + 1)} = (${T.map(fl => F.num(fl[j], 3)).join('; ')})`, col(j).map((x, i) => x + (i === 2 ? 0.07 : 0.02)), ['nar', 'azu', 'vio'][j]);
    });
    // estado normalizado c/C₀ (sin vertimiento: igual a la primera columna)
    const cN = m.c.map(x => (x / E2.C0) * esc * f + 0);
    const cAnim = m.c.map((x, i) => ((i === 0 ? 1 : 0) + (x / E2.C0 - (i === 0 ? 1 : 0)) * f) * esc);
    e.esfera(din.g, cAnim, 0x5fe0c8, 0.04);
    e.etiqueta(din.g, `${f >= 1 && !E2.W ? 'c/C₀ = M⁻¹e₁ = ' : 'c/C₀ = '}(${m.c.map(x => F.num(x / E2.C0, 4)).join('; ')})`, cAnim.map((x, i) => x + (i === 2 ? 0.14 : i === 1 ? -0.1 : 0)), 'agu');
    if (E2.W > 0 && f >= 1) {
      const base0 = P2.modelo(Object.assign({}, E2, { W: 0 })).c.map(x => (x / E2.C0) * esc);
      e.esfera(din.g, base0, 0x5fe0c8, 0.025);
      e.flecha(din.g, base0, cAnim, 0xff8f52, { radio: 0.01, punta: 0.05 });
      e.etiqueta(din.g, `Δc/C₀ por W en L${E2.Wj}`, base0.map((x, i) => (x + cAnim[i]) / 2 + (i === 2 ? 0.06 : 0)), 'nar');
    }
    const vol = AL.det(T);
    e.etiqueta(din.g, `volumen = det = ${F.num(vol, 4)}`, T.reduce((s, fl) => s, [0, 1, 2].map(i => T[i].reduce((a, x) => a + x, 0) * esc * 0.5)), 'nar');
  }

  const mod = {
    id: 'inv', sim: 2, nombre: 'Inversa en R³', esp: 'cubo → M⁻¹', visor: '3d',
    herramientas: () => [['perspectiva', 'Perspectiva'], ['planta', 'Planta C₁C₂'], ['frente', 'Frente C₁C₃'], ['lateral', 'Lateral C₂C₃']].map(([k, t]) => ({ txt: t, pulsado: E2.vistaInv === k, accion: () => { E2.vistaInv = k; const e = SIM.escena3d(); e.vista(k, e._cajaInv); } })).concat([{ txt: 'Encuadrar', accion: () => { const e = SIM.escena3d(); e.vista(E2.vistaInv, e._cajaInv); } }]),
    montar() {
      SIM.p2Mando([UI.grupo('Transformación T(x) = M⁻¹x', 'línea de tiempo', UI.nota('La línea de tiempo deforma el cubo unitario con $T_\\tau = (1-\\tau)I + \\tau M^{-1}$. Al final, sus aristas son las columnas de $M^{-1}$ y su volumen es $\\det M^{-1} = 1/\\det M$.'), UI.botones([{ txt: 'Animar I → M⁻¹', clase: 'primario', accion: () => SIM.anim.reproducir(0) }]))]);
      SIM.escena3d()._vistaModulo = '';
      construir();
      SIM.tiempo(f => mover(f), { tramos: 1, t: 1, etiqueta: t => `T = (1 − τ) I + τ M⁻¹ · τ = ${F.num(t, 2)}` });
      SIM.leyenda([{ color: '#3d8ff0', txt: 'Cubo unitario' }, { color: '#f47230', txt: 'Imagen por M⁻¹' }, { color: '#5fe0c8', txt: 'c/C₀' }, { color: '#ffd2b8', txt: 'c/C₀ al variar r', lin: true }]);
      SIM.estadoMotor('Motor JavaScript · three.js r128 · M⁻¹ por Gauss–Jordan');
      SIM.ayudaVisor('Arrastrar: girar · rueda: acercar · clic derecho: desplazar');
    },
    animarCambio() { SIM.anim.reproducir(0); },
    refrescar(origen) {
      const C = SIM.p2calc(), m = C.m, N = C.neu, Mi = m.Minv;
      if (origen !== 'montar') { construir(); mover(SIM.anim.fase(SIM.anim.t)); }
      SIM.cajetin({ titulo: 'Inversa de M', sub: `r = ${F.num(E2.r, 2)} · α = ${F.num(E2.alfa, 2)}`, matriz: `M^{-1}=${F.tmat(Mi, 4)}`, lado: `det M⁻¹ = <b>${F.num(1 / m.D, 5)}</b><br>ρ = ‖ND⁻¹‖₁ = <b>${F.num(N.rho, 4)}</b> &lt; 1<br>${Mi.flat().every(x => x > 1e-12) ? '<span class="ok">M⁻¹ &gt; 0 (todas positivas)</span>' : '<span class="ok">M⁻¹ ≥ 0</span>'}` });
      const aug = m.M.map((f, i) => f.concat([0, 1, 2].map(j => +(i === j))));
      const fin = Mi.map((f, i) => [0, 1, 2].map(j => +(i === j)).concat(f));
      const lee = (i, j) => (Math.abs(Mi[i][j]) < 1e-12 ? 'no llega' : F.num(Mi[i][j], 4));
      SIM.hoja({
        titulo: 'Inversa, interpretación física y serie de Neumann', sub: 'Teorema 3.7 y Observación 3.8.',
        queVes: 'Los ejes son las concentraciones de las tres lagunas por unidad de carga. El cubo azul es el cubo unitario; el naranja es su imagen por $M^{-1}$. Sus aristas (flechas) son las columnas de $M^{-1}$: la columna $j$ dice cuánto sube cada laguna por cada mg/L de carga equivalente que entra a la laguna $j$. Todo queda en el octante positivo porque $M^{-1} \\ge 0$: una carga nunca baja la DBO de ninguna laguna. El punto aguamarina es el estado de la planta, $c/C_0$; la curva punteada muestra cómo se mueve al aumentar la recirculación.',
        secciones: [
          { h: 'Gauss–Jordan sobre [M | I]', html: `$$[M\\mid I] = ${F.tmat(aug, 4, { aumentada: 3 })}\\ \\longrightarrow\\ ${F.tmat(fin, 4, { aumentada: 3 })}$$` },
          { h: 'Solución con la inversa', html: `$$c = M^{-1}w = ${F.tmat(Mi, 4)}${F.tvec(m.w, 2)} = ${F.tvec(m.c, 2)}\\ \\text{mg/L}$$` },
          { h: 'Lectura de las columnas (Observación 3.8)', html: `<p>Una carga adicional $W_j$ (g/d) en la laguna $j$ cambia $w$ en $(W_j/Q)\\,e_j$; por linealidad $\\Delta c = (W_j/Q)\\,M^{-1}e_j$.</p><p>${E2.r === 0 ? 'Con $r = 0$ las columnas 2 y 3 tienen ceros: lo que se vierte en una facultativa no llega a las demás lagunas (no hay camino de regreso).' : 'Con $r > 0$ todas las entradas son positivas (Ejercicio 3.1): la recirculación conecta todas las lagunas entre sí.'}</p>${E2.W ? `$$\\Delta c = \\frac{${F.tnum(E2.W * 1000, 0)}}{${F.tnum(m.Qd, 1)}}\\,M^{-1}e_${E2.Wj} = ${F.tnum(m.carga, 2)}\\cdot${F.tvec(Mi.map(f => f[E2.Wj - 1]), 4)} = ${F.tvec(Mi.map(f => f[E2.Wj - 1] * m.carga), 2)}$$` : ''}` },
          { h: 'Serie de Neumann (Teorema 3.7)', html: `$$M = D - N,\\quad B = ND^{-1} = ${F.tmat(N.B, 4)},\\quad \\|B\\|_1 = \\rho = ${F.tnum(N.rho, 4)} < 1$$$$M^{-1} = D^{-1}\\sum_{k\\ge 0} B^k \\ge 0$$<p>Como $B \\ge 0$ y cada potencia $B^k \\ge 0$, la suma es no negativa. Con ${N.K} términos el error es menor que $10^{-8}$.</p>` },
        ],
      });
      const g = SIM.lienzoGrafica(200);
      const kap = AL.normaUno(m.M) * AL.normaUno(Mi);
      SIM.prop({
        titulo: 'Propiedades de M⁻¹', sub: 'Cada entrada con su lectura física.',
        chips: [{ txt: Mi.flat().every(x => x > 1e-12) ? 'M⁻¹ > 0' : 'M⁻¹ ≥ 0' }, { txt: `ρ = ${F.num(N.rho, 3)} < 1` }, { txt: `Neumann: ${N.K} términos` }, { txt: `κ₁(M) = ${F.num(kap, 2)}`, tipo: kap < 50 ? '' : 'aviso' }],
        props: [
          { sim: '$\\det M^{-1}$', val: F.num(1 / m.D, 5), lee: 'Volumen del paralelepípedo naranja. Es $1/\\det M$: cuanto más remueven las lagunas (β grandes), más pequeño.' },
          { sim: '$\\kappa_1(M)$', val: F.num(kap, 2), lee: 'Número de condición: los errores relativos en $w$ se amplifican a lo sumo esta cantidad en $c$.' },
          { sim: '$(M^{-1})_{11}$', val: F.num(Mi[0][0], 4), lee: `Fracción de la DBO afluente que queda en la anaerobia: $C_1/C_0 = ${F.tnum(Mi[0][0], 4)}$.` },
        ],
        despues: ['<h3>Entradas de M⁻¹ <small>respuesta de la fila i a una carga en la columna j</small></h3>' + SIM.tabla(['', 'carga en L1', 'carga en L2', 'carga en L3'], [0, 1, 2].map(i => [`<b>Laguna ${i + 1}</b>`, lee(i, 0), lee(i, 1), lee(i, 2)])), '<h3>Convergencia de la serie <small>‖D⁻¹S_K − M⁻¹‖₁ en escala logarítmica</small></h3>', g],
      });
      requestAnimationFrame(() => g.dibujar({ x: [1, Math.max(2, N.K)], y: [-9, 0], ejeX: 'términos K', ejeY: 'log₁₀ error', nx: Math.min(10, N.K), series: [{ pts: N.errores.map((er, k) => [k + 1, Math.log10(Math.max(er, 1e-16))]), color: '#7a63e0', nombre: 'error' }], marcas: N.errores.map((er, k) => ({ x: k + 1, y: Math.log10(Math.max(er, 1e-16)), color: '#7a63e0', r: 3 })), hlineas: [{ y: -8, color: '#1f7a46', txt: 'tolerancia 10⁻⁸' }] }));
    },
    salir() { din = null; },
  };
  SIM.registrar(mod);
})(window);
