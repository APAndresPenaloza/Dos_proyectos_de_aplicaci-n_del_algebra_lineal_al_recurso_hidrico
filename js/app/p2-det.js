/* ============================================================================
   p2-det.js — Proyecto 2 · Módulo «Determinante y Cramer»
   ----------------------------------------------------------------------------
   Visor con la matriz M en grande. Cuatro animaciones:
   · Cofactores: se tachan la fila 1 y la columna j, aparece el menor y su
     término (−1)^{1+j} m_{1j} M_{1j}; al final se suman (Ejemplo 3.11).
   · Cramer: la columna i se retira y entra w; Cᵢ = det Mᵢ / det M.
   · Triangular: con r = 0, det M es el producto de la diagonal (Lema 3.3).
   · Dominancia: por cada columna, |m_jj| frente a la suma del resto
     (Proposición 3.5 y Teorema de Lévy–Desplanques).
   ========================================================================== */
(function (raiz) {
  'use strict';
  const { SIM, P2, AL, FMT: F } = raiz;
  const E2 = SIM.p2, el = SIM.el, UI = SIM.UI;
  let celdas = [], wCeldas = [], trabajo = null, titulo = null, ultimoK = -1, barras = null;

  const TRAMOS = { cof: 4, cramer: 3, tri: 1, dom: 3 };
  const NOMBRES = { cof: 'Cofactores', cramer: 'Regla de Cramer', tri: 'Lema 3.3 (triangular)', dom: 'Dominancia por columnas' };

  function construir() {
    const C = SIM.p2calc(), m = C.m, cont = SIM.$('html-visor');
    cont.innerHTML = '';
    titulo = el('div', { class: 'gj-op' });
    const malla = el('div', { style: 'display:grid;grid-template-columns:repeat(3,96px);gap:4px 6px;position:relative;padding:6px 14px' });
    celdas = m.M.map((f, i) => f.map((x, j) => { const d = el('div', { style: 'font:500 17px ui-monospace,monospace;text-align:right;padding:8px 6px;border-radius:5px;transition:none;position:relative' }); malla.append(d); return d; }));
    const marco = el('div', { style: 'position:relative;display:flex;align-items:center;gap:26px' });
    const corchete = el('div', { style: 'position:relative' }, el('span', { class: 'gj-cor i' }), malla, el('span', { class: 'gj-cor d' }));
    const wCol = el('div', { style: 'display:grid;grid-template-columns:96px;gap:4px;position:relative;padding:6px 14px' });
    wCeldas = m.w.map(x => { const d = el('div', { style: 'font:500 17px ui-monospace,monospace;text-align:right;padding:8px 6px;color:#ffd2b8;border-radius:5px' }); wCol.append(d); return d; });
    const wMarco = el('div', { style: 'position:relative' }, el('span', { class: 'gj-cor i' }), wCol, el('span', { class: 'gj-cor d' }));
    marco.append(el('div', { style: 'font:600 22px Barlow Condensed;color:#9fb6c4' }, 'M ='), corchete, el('div', { style: 'font:600 22px Barlow Condensed;color:#9fb6c4' }, 'w ='), wMarco);
    trabajo = el('div', { class: 'gj-nota', style: 'min-height:120px;font-size:15px;color:#e9eff2;max-width:820px' });
    barras = el('div', { style: 'display:flex;gap:22px;align-items:flex-end;height:120px' });
    cont.append(el('div', { class: 'gj-marco' }, titulo, marco, barras, trabajo));
    ultimoK = -1;
  }

  function texTrabajo(k) {
    const C = SIM.p2calc(), m = C.m, M = m.M;
    const n = (x, d = 4) => F.tnum(x, d);
    if (E2.detModo === 'cof') {
      if (k < 3) {
        const c = C.cof[k], j = k;
        return `$$M_{1${j + 1}} = \\det${F.tmat(c.menor, 4, { corchete: 'bmatrix' })} = ${n(c.menor[0][0])}\\cdot${n(c.menor[1][1])} - (${n(c.menor[0][1])})(${n(c.menor[1][0])}) = ${n(c.Mij)}$$$$(-1)^{1+${j + 1}}\\,m_{1${j + 1}}\\,M_{1${j + 1}} = ${c.signo > 0 ? '' : '-'}(${n(c.a)})(${n(c.Mij)}) = ${n(c.termino)}$$`;
      }
      return `$$\\det M = ${C.cof.map(c => n(c.termino)).join(' + ').replace(/\+ -/g, '- ')} = ${n(m.D)}$$<p>${Math.abs(M[0][1]) < 1e-12 ? 'Con $r = 0$ los términos 2 y 3 son nulos: solo queda $m_{11}M_{11}$.' : 'Como $m_{23} = m_{32} = 0$, cada menor tiene un solo producto no nulo fuera de la diagonal.'}</p>`;
    }
    if (E2.detModo === 'cramer') {
      const i = Math.min(2, k), Mi = M.map((f, r) => f.map((x, c) => (c === i ? m.w[r] : x)));
      return `$$C_${i + 1} = \\frac{\\det M_${i + 1}}{\\det M} = \\frac{\\det${F.tmat(Mi, 3)}}{${n(m.D)}} = \\frac{${n(C.cra.dets[i], 2)}}{${n(m.D)}} = ${n(C.cra.x[i], 2)}\\ \\text{mg/L}$$`;
    }
    if (E2.detModo === 'tri') {
      return C.tri ? `$$\\det M = m_{11}m_{22}m_{33} = ${n(M[0][0])}\\cdot${n(M[1][1])}\\cdot${n(M[2][2])} = ${n(m.D)}$$<p>Con $r = 0$ no hay recirculación: $M$ es triangular inferior y el determinante es el producto de la diagonal (Lema 3.3).</p>`
        : `<p>Con $r = ${F.tnum(E2.r, 2)} > 0$ las entradas $m_{12} = ${n(M[0][1])}$ y $m_{13} = ${n(M[0][2])}$ no son nulas: $M$ no es triangular y el Lema 3.3 no aplica. Producto de la diagonal: $${n(M[0][0] * M[1][1] * M[2][2])} \\neq \\det M = ${n(m.D)}$.</p>`;
    }
    const d = C.dom[Math.min(2, k)];
    return `$$|m_{${d.j + 1}${d.j + 1}}| = ${n(d.diag)} \\;>\\; \\sum_{i\\neq ${d.j + 1}} |m_{i${d.j + 1}}| = ${n(d.fuera)}\\qquad \\text{holgura } ${n(d.holgura)}$$<p>${['La columna 1 resume la salida de la anaerobia: lo que pasa a las facultativas, $1+r$, es menor que lo que sale más lo que se remueve, $1+r+\\beta_1$.', 'Columna 2: lo que la laguna 2 devuelve por recirculación, $r\\alpha$, es menor que lo que sale más lo que se remueve.', 'Columna 3: análoga con $1-\\alpha$.'][d.j]} (Observación 3.6)</p>`;
  }

  function aplicar(fase) {
    const C = SIM.p2calc(), m = C.m, M = m.M, modo = E2.detModo, N = TRAMOS[modo];
    if (!celdas.length) return;
    const t = fase.t, k = Math.min(N - 1, Math.floor(t)), f = t >= N ? 1 : fase.f;
    const fin = t >= N - 1e-9;
    celdas.forEach((fila, i) => fila.forEach((d, j) => {
      d.textContent = F.num(M[i][j], 4); d.style.opacity = 1; d.style.transform = ''; d.style.background = ''; d.style.outline = ''; d.style.textDecoration = ''; d.style.color = Math.abs(M[i][j]) < 1e-12 ? '#6f8796' : '#e9eff2';
    }));
    wCeldas.forEach((d, i) => { d.textContent = F.num(m.w[i], 2); d.style.opacity = 1; d.style.transform = ''; });
    barras.hidden = modo !== 'dom'; barras.innerHTML = '';
    if (modo === 'cof') {
      celdas[0].forEach(d => (d.style.background = 'rgba(95,224,200,.12)'));
      if (k < 3) {
        const j = k;
        celdas.forEach((fila, i) => fila.forEach((d, c) => { if (i === 0 || c === j) { d.style.opacity = i === 0 && c === j ? 1 : 1 - 0.65 * f; } else { d.style.background = `rgba(37,125,224,${0.28 * f})`; } }));
        celdas[0][j].style.outline = '2px solid #5fe0c8';
        titulo.textContent = `Término ${j + 1}: (−1)^(1+${j + 1}) · m₁${F.sub(j + 1)} · M₁${F.sub(j + 1)}`;
      } else titulo.textContent = 'Suma de los tres términos: det M';
    } else if (modo === 'cramer') {
      const i = k;
      celdas.forEach(fila => { fila[i].style.transform = `translateY(${36 * f}px)`; fila[i].style.opacity = 1 - 0.85 * f; });
      wCeldas.forEach((d, r) => { d.style.background = `rgba(244,114,48,${0.25 * f})`; });
      // valores de w entrando en la columna i
      celdas.forEach((fila, r) => { if (f > 0.55) { fila[i].textContent = F.num(m.w[r], 2); fila[i].style.color = '#ffd2b8'; fila[i].style.opacity = (f - 0.55) / 0.45; fila[i].style.transform = `translateY(${(1 - (f - 0.55) / 0.45) * -20}px)`; } });
      titulo.textContent = `C${F.sub(i + 1)}: se reemplaza la columna ${i + 1} de M por w`;
    } else if (modo === 'tri') {
      celdas.forEach((fila, i) => fila.forEach((d, j) => { if (i === j) { d.style.outline = `2px solid rgba(95,224,200,${f})`; d.style.background = `rgba(95,224,200,${0.2 * f})`; } else if (j > i) { d.style.background = Math.abs(M[i][j]) < 1e-12 ? `rgba(31,122,70,${0.3 * f})` : `rgba(226,114,95,${0.35 * f})`; } }));
      titulo.textContent = C.tri ? 'Triangular inferior: det M = producto de la diagonal' : 'No es triangular: la recirculación llena la fila 1';
    } else {
      const j = k;
      celdas.forEach((fila, i) => { fila[j].style.background = i === j ? `rgba(95,224,200,${0.3 * f})` : `rgba(244,114,48,${0.25 * f})`; });
      const maxv = Math.max(...C.dom.map(d => Math.max(d.diag, d.fuera))) || 1;
      C.dom.forEach((d, c) => {
        const vis = c < j ? 1 : c === j ? f : 0;
        const col = el('div', { style: 'display:flex;flex-direction:column;align-items:center;gap:4px;font-size:12px;color:#c9d8e1' });
        const fila = el('div', { style: 'display:flex;gap:6px;align-items:flex-end;height:90px' },
          el('div', { title: '|m_jj|', style: `width:26px;height:${(90 * d.diag * vis) / maxv}px;background:#5fe0c8;border-radius:3px 3px 0 0` }),
          el('div', { title: 'suma del resto', style: `width:26px;height:${(90 * d.fuera * vis) / maxv}px;background:#ff8f52;border-radius:3px 3px 0 0` }));
        col.append(fila, el('span', {}, `columna ${c + 1} ${vis >= 1 ? (d.ok ? '✓' : '✗') : ''}`));
        barras.append(col);
      });
      titulo.textContent = `Columna ${j + 1}: diagonal (aguamarina) frente a la suma del resto (naranja)`;
    }
    const kk = fin && modo === 'cof' ? 3 : k;
    if (kk !== ultimoK) { trabajo.innerHTML = F.html(texTrabajo(kk)); ultimoK = kk; }
  }

  const mod = {
    id: 'det', sim: 2, nombre: 'Determinante y Cramer', esp: 'cofactores', visor: 'html',
    herramientas: () => Object.entries(NOMBRES).map(([k, t]) => ({ txt: t, pulsado: E2.detModo === k, accion: () => { E2.detModo = k; SIM.cambiar('det'); } })),
    montar() {
      SIM.p2Mando([UI.grupo('Animación', 'qué se calcula',
        UI.chips(Object.entries(NOMBRES), E2.detModo, v => { E2.detModo = v; SIM.cambiar('det'); }),
        UI.botones([{ txt: 'Reproducir', clase: 'primario', accion: () => SIM.anim.reproducir(0) }, { txt: 'Ver todo', accion: () => { SIM.anim.pausar(); SIM.anim.ir(TRAMOS[E2.detModo]); } }]),
        UI.nota('Cada tramo de la línea de tiempo es un término del desarrollo, una incógnita de Cramer o una columna de la prueba de dominancia.'))]);
      construir();
      SIM.leyenda([{ color: 'rgba(95,224,200,.7)', txt: 'Fila 1 / diagonal' }, { color: 'rgba(37,125,224,.8)', txt: 'Menor' }, { color: '#ffd2b8', txt: 'Vector w' }, { color: '#ff8f52', txt: 'Fuera de la diagonal' }]);
      SIM.estadoMotor('Motor JavaScript · determinantes por cofactores y por eliminación');
      SIM.ayudaVisor('');
      SIM.tiempo(aplicar, { tramos: TRAMOS[E2.detModo], t: 0, etiqueta: t => `${NOMBRES[E2.detModo]} · tramo ${Math.min(TRAMOS[E2.detModo], Math.floor(t + 1e-9))} de ${TRAMOS[E2.detModo]}` });
    },
    animarCambio() { SIM.anim.reproducir(0); },
    refrescar(origen) {
      const C = SIM.p2calc(), m = C.m, M = m.M, b = m.beta, r = E2.r, a = E2.alfa;
      if (origen !== 'montar') { construir(); SIM.anim.ir(SIM.anim.t); }
      SIM.cajetin({
        titulo: 'Determinante de M', sub: `r = ${F.num(r, 2)} · α = ${F.num(a, 2)} · ${C.tri ? 'triangular inferior' : 'acoplada'}`,
        datos: `det M = <b>${F.num(m.D, 4)}</b> (cofactores) · <b>${F.num(P2.detCerrado(r, a, b), 4)}</b> (fórmula cerrada)<br>Cramer: C = (${C.cra.x.map(x => F.num(x, 2)).join('; ')}) mg/L<br>Dominancia por columnas: ${C.dom.map(d => (d.ok ? '<span class="ok">✓</span>' : '<span class="malo">✗</span>')).join(' ')}`,
      });
      const n = (x, d = 4) => F.tnum(x, d);
      const desarrollo = `\\det M = m_{11}\\begin{vmatrix} m_{22} & m_{23}\\\\ m_{32} & m_{33}\\end{vmatrix} - m_{12}\\begin{vmatrix} m_{21} & m_{23}\\\\ m_{31} & m_{33}\\end{vmatrix} + m_{13}\\begin{vmatrix} m_{21} & m_{22}\\\\ m_{31} & m_{32}\\end{vmatrix}`;
      SIM.hoja({
        titulo: 'Determinante, cofactores y regla de Cramer', sub: 'Ejemplos 3.10 y 3.11 de la guía, con los parámetros actuales.',
        queVes: 'La matriz $M$ del balance de masa está en el visor. Escoja la animación arriba a la derecha: en «Cofactores» se tachan la fila 1 y una columna para formar cada menor; en «Regla de Cramer» la columna $i$ de $M$ sale y entra el vector $w$; en «Lema 3.3» se resalta la diagonal; en «Dominancia» se compara cada entrada diagonal con la suma de su columna. El trabajo numérico aparece debajo de la matriz.',
        secciones: [
          { h: 'Matriz y vector', html: `$$M = ${F.tmat(M, 4)},\\qquad w = ${F.tvec(m.w, 2)}$$` },
          { h: 'Desarrollo por cofactores (fila 1)', html: `$$${desarrollo}$$$$= ${n(M[0][0])}(${n(C.cof[0].Mij)}) - (${n(M[0][1])})(${n(C.cof[1].Mij)}) + (${n(M[0][2])})(${n(C.cof[2].Mij)}) = ${C.cof.map(c => n(c.termino)).join(' + ').replace(/\+ -/g, '- ')} = ${n(m.D)}$$` },
          { h: 'Forma cerrada (Ejercicio 3.2)', html: `$$\\det M = (1+r+\\beta_1)\\,a_2a_3 - r\\alpha^2(1+r)\\,a_3 - r(1-\\alpha)^2(1+r)\\,a_2,\\quad a_2 = \\alpha(1+r)+\\beta_2,\\ a_3=(1-\\alpha)(1+r)+\\beta_3$$<p>Con los parámetros actuales: $a_2 = ${n(a * (1 + r) + b[1])}$, $a_3 = ${n((1 - a) * (1 + r) + b[2])}$ y $\\det M = ${n(P2.detCerrado(r, a, b))}$. Cada término es positivo o se resta en una cantidad menor: $\\det M > 0$ para $r \\ge 0$.</p>` },
          C.tri ? { h: 'Lema 3.3', html: `$$\\det M = ${n(M[0][0])}\\cdot${n(M[1][1])}\\cdot${n(M[2][2])} = ${n(m.D)}$$` } : null,
          { h: 'Regla de Cramer', html: `$$${[0, 1, 2].map(i => `C_${i + 1} = \\frac{\\det M_${i + 1}}{\\det M} = \\frac{${n(C.cra.dets[i], 2)}}{${n(m.D)}} = ${n(C.cra.x[i], 2)}`).join(',\\quad ')}$$<p>$M_i$ es $M$ con la columna $i$ reemplazada por $w$. ${E2.W ? '' : `Como $w = (C_0, 0, 0)$, $\\det M_1 = C_0\\,(m_{22}m_{33} - m_{23}m_{32})$.`}</p>` },
          { h: 'Teorema 3.4 (Lévy–Desplanques)', html: '<p>Si $M$ es estrictamente diagonal dominante por filas o por columnas, $\\det M \\neq 0$. La Proposición 3.5 muestra que la matriz de las lagunas es dominante por columnas para todo $r \\ge 0$, $\\alpha \\in [0,1]$ y $\\beta_i > 0$: la dominancia viene de la conservación de la masa, no de los datos.</p>' },
        ].filter(Boolean),
      });
      SIM.prop({
        titulo: 'Propiedades de M', sub: 'Dominancia por columnas (Proposición 3.5).',
        chips: [{ txt: 'det M ≠ 0' }, { txt: C.dom.every(d => d.ok) ? 'Dominante por columnas' : 'No dominante', tipo: C.dom.every(d => d.ok) ? '' : 'no' }, { txt: C.tri ? 'Triangular inferior' : 'No triangular', tipo: C.tri ? '' : 'aviso' }, { txt: M.every((f, i) => f.every((x, j) => i === j || x <= 1e-15)) ? 'M = D − N con N ≥ 0' : 'Signos atípicos', tipo: '' }],
        props: [
          { sim: '$\\det M$', val: F.num(m.D, 4), lee: 'Mide cuánto «estira» $M$ el volumen. Al ser positivo, $M$ es invertible y la planta tiene un único estado estacionario.' },
          { sim: '$\\det M^{-1}$', val: F.num(1 / m.D, 5), lee: '$1/\\det M$: el volumen del paralelepípedo del módulo «Inversa en R³».' },
          { sim: 'Producto diagonal', val: F.num(M[0][0] * M[1][1] * M[2][2], 4), lee: C.tri ? 'Igual a $\\det M$ (Lema 3.3).' : 'Mayor que $\\det M$: la recirculación resta los dos términos cruzados.' },
          { sim: '$\\lambda(M)$', val: C.propiosM.map(z => (Math.abs(z.im) < 1e-9 ? F.num(z.re, 4) : `${F.num(z.re, 3)} ± ${F.num(Math.abs(z.im), 3)}i`)).filter((x, i, A) => A.indexOf(x) === i).join(' · '), lee: 'Su producto es $\\det M$. Todos tienen parte real positiva (Gershgorin por columnas).' },
        ],
        despues: ['<h3>Dominancia por columnas</h3>' + SIM.tabla(['Columna', '|m_jj|', 'Σ |m_ij|, i ≠ j', 'Holgura', ''], C.dom.map(d => [`${d.j + 1}`, F.num(d.diag, 4), F.num(d.fuera, 4), F.num(d.holgura, 4), d.ok ? '<span class="bueno">✓</span>' : '<span class="malo">✗</span>']))],
      });
    },
  };
  SIM.registrar(mod);
})(window);
