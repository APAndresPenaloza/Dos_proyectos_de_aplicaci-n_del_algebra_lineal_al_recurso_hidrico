/* ============================================================================
   p1-gj.js — Proyecto 1 · Módulo «Gauss–Jordan paso a paso»
   ----------------------------------------------------------------------------
   Anima cada operación elemental de fila sobre [A | b]: los números cambian
   de forma continua, la fila que cambia se sombrea, el pivote se recuadra y
   los intercambios desplazan las filas. Termina en la forma escalonada
   reducida de la guía (o en la fila 0 = c ≠ 0 si el sistema es inconsistente).
   ========================================================================== */
(function (raiz) {
  'use strict';
  const { SIM, P1, AL, FMT: F } = raiz;
  const E1 = SIM.p1, el = SIM.el, UI = SIM.UI;
  let datos = null, tabla = null, celdas = [], filasTr = [], opEl = null, notaEl = null;

  const nombreOp = (p, d = 3) => {
    if (!p) return 'Matriz aumentada inicial [A | b]';
    const k = x => F.num(x, d, { recortar: true });
    if (p.tipo === 'intercambio') return `F${F.sub(p.i + 1)} ↔ F${F.sub(p.j + 1)}`;
    if (p.tipo === 'escalar') return `F${F.sub(p.i + 1)} ← (${k(p.k)})·F${F.sub(p.i + 1)}`;
    return `F${F.sub(p.i + 1)} ← F${F.sub(p.i + 1)} ${p.k < 0 ? '−' : '+'} ${k(Math.abs(p.k))}·F${F.sub(p.j + 1)}`;
  };
  const texOp = p => {
    const k = x => F.tnum(x, 3, { recortar: true });
    if (p.tipo === 'intercambio') return `F_{${p.i + 1}} \\leftrightarrow F_{${p.j + 1}}`;
    if (p.tipo === 'escalar') return `F_{${p.i + 1}} \\leftarrow (${k(p.k)})\\,F_{${p.i + 1}}`;
    return `F_{${p.i + 1}} \\leftarrow F_{${p.i + 1}} ${p.k < 0 ? '-' : '+'} ${k(Math.abs(p.k))}\\,F_{${p.j + 1}}`;
  };

  function preparar() {
    const C = SIM.p1calc(), R = C.R;
    const M0 = AL.aumentar(R.A, R.b);
    const r = AL.rrefPasos(M0, R.m, { pivoteo: E1.pivoteo });
    datos = { C, R, M0, pasos: r.pasos, final: r.R, pivotes: r.pivotes, mats: [M0].concat(r.pasos.map(p => p.M)) };
  }

  function construirTabla() {
    const { R, M0 } = datos, cont = SIM.$('html-visor');
    cont.innerHTML = '';
    opEl = el('div', { class: 'gj-op' });
    tabla = el('table', { class: 'gj-tabla' });
    const cab = el('tr', { class: 'gj-cab' }, el('td', {}, ''), R.arcos.map((a, e) => el('td', {}, `q${F.sub(e + 1)}`)), el('td', {}, 'b'));
    tabla.append(cab);
    celdas = []; filasTr = [];
    M0.forEach((f, i) => {
      const tr = el('tr', {}, el('td', { class: 'gj-fila' }, `F${F.sub(i + 1)}`));
      celdas.push(f.map((x, j) => { const td = el('td', { class: j === R.m ? 'b' : '' }); tr.append(td); return td; }));
      filasTr.push(tr); tabla.append(tr);
    });
    const marco = el('div', { style: 'position:relative' }, tabla);
    notaEl = el('div', { class: 'gj-nota' });
    cont.append(el('div', { class: 'gj-marco' }, opEl, marco, notaEl));
  }

  function aplicar(fase) {
    if (!datos || !tabla) return;
    const N = datos.pasos.length, { mats, pasos, R } = datos;
    const t = fase.t, k = Math.min(N, Math.floor(t)), f = t >= N ? 1 : fase.f;
    const antes = mats[Math.min(k, N)], despues = mats[Math.min(k + 1, N)], p = t >= N ? null : pasos[k];
    const M = antes.map((fila, i) => fila.map((x, j) => x + ((despues[i][j] - x) * f)));
    const rowH = filasTr[0] ? filasTr[0].getBoundingClientRect().height : 30;
    filasTr.forEach((tr, i) => { tr.className = ''; tr.style.transform = ''; });
    celdas.forEach((fila, i) => fila.forEach((td, j) => {
      let x = M[i][j];
      if (p && p.tipo === 'intercambio' && (i === p.i || i === p.j)) x = antes[i][j];
      const v = Math.abs(x) < 5e-4 ? 0 : x;
      td.textContent = Number.isInteger(Math.round(v * 1000) / 1000) ? F.num(v, 0) : F.num(v, 2);
      td.className = (j === R.m ? 'b ' : '') + (Math.abs(v) < 5e-4 ? 'cero ' : '');
    }));
    if (p) {
      if (p.tipo === 'intercambio') {
        const d = (p.j - p.i) * rowH * f;
        filasTr[p.i].style.transform = `translateY(${d}px)`; filasTr[p.j].style.transform = `translateY(${-d}px)`;
        filasTr[p.i].classList.add('act'); filasTr[p.j].classList.add('act');
      } else {
        filasTr[p.i].classList.add('act');
        if (p.tipo === 'eliminar') filasTr[p.j].classList.add('fuente');
      }
      celdas.forEach(fila => fila[p.col].classList.add('col'));
      celdas[p.piv][p.col].classList.add('piv');
      opEl.textContent = `Paso ${k + 1} de ${N}: ${nombreOp(p)}`;
      notaEl.textContent = p.tipo === 'intercambio' ? `Se intercambian filas para tener un pivote no nulo en la columna q${F.sub(p.col + 1)}.` : p.tipo === 'escalar' ? `Se escala la fila del pivote para que el pivote valga 1.` : `Se anula la entrada de la columna q${F.sub(p.col + 1)} en la fila ${p.i + 1} usando la fila del pivote.`;
    } else {
      // forma escalonada reducida final
      const fin = mats[N];
      fin.forEach((fila, i) => {
        const nula = fila.slice(0, R.m).every(x => Math.abs(x) < 1e-9);
        if (nula) filasTr[i].classList.add(Math.abs(fila[R.m]) > 1e-9 ? 'incons' : 'nula');
      });
      datos.pivotes.forEach((c, i) => celdas[i][c].classList.add('piv'));
      opEl.textContent = t <= 0 ? nombreOp(null) : `Forma escalonada reducida (${N} operaciones)`;
      const an = datos.C.an;
      notaEl.textContent = t <= 0 ? 'Pulse ▶ para aplicar las operaciones elementales una a una, o use los botones de paso.'
        : an.consistente ? `Pivotes en las columnas ${datos.pivotes.map(c => 'q' + F.sub(c + 1)).join(', ')}. La última fila es nula (refleja 1ᵀA = 0ᵀ). Variables libres: ${an.libres.map(c => 'q' + F.sub(c + 1)).join(' y ')}.`
          : `La última fila dice 0 = ${F.num(fin[fin.length - 1][R.m], 2)}: es imposible. rang A = ${an.rA} < rang [A|b] = ${an.rAb}; el sistema es inconsistente.`;
      if (t <= 0) celdas.forEach(f2 => f2.forEach(td => td.classList.remove('piv')));
    }
    SIM.cajetin({
      titulo: 'Gauss–Jordan sobre [A | b]', sub: `${R.E.nombre} · ${E1.pivoteo === 'primero' ? 'pivote: primera entrada no nula (como a mano)' : 'pivoteo parcial (máximo |a|)'}`,
      mal: t >= N && !datos.C.an.consistente,
      datos: p ? `Paso <b>${k + 1}</b> de <b>${N}</b> · columna del pivote: <b>q${F.sub(p.col + 1)}</b><br>$${texOp(p)}$` : t <= 0 ? 'Matriz aumentada inicial: filas = nodos, columnas = conducciones' : `Rango de A = <b>${datos.C.an.rA}</b> · rango de [A|b] = <b>${datos.C.an.rAb}</b>`,
    });
  }

  const mod = {
    id: 'gj', sim: 1, nombre: 'Gauss–Jordan', esp: 'paso a paso', visor: 'html',
    herramientas: () => [
      { txt: '⏮ Inicio', accion: () => { SIM.anim.pausar(); SIM.anim.ir(0); } },
      { txt: '◀ Paso', accion: () => { SIM.anim.pausar(); SIM.anim.ir(Math.max(0, Math.ceil(SIM.anim.t) - 1)); } },
      { txt: 'Paso ▶', accion: () => { SIM.anim.pausar(); const k = Math.floor(SIM.anim.t + 1e-9); SIM.anim.ir(Math.min(datos.pasos.length, k + 1)); } },
      { txt: 'Final ⏭', accion: () => { SIM.anim.pausar(); SIM.anim.ir(datos.pasos.length); } },
    ],
    montar() {
      preparar();
      SIM.p1Mando([UI.grupo('Gauss–Jordan', 'operaciones elementales',
        UI.chips([['primero', 'Como a mano'], ['parcial', 'Pivoteo parcial']], E1.pivoteo, v => { E1.pivoteo = v; SIM.p1Rehacer(); }),
        UI.nota('«Como a mano» toma como pivote la primera entrada no nula de la columna; el pivoteo parcial toma la de mayor valor absoluto (más estable con decimales). La forma escalonada reducida es la misma: es única.'),
        UI.botones([{ txt: 'Reproducir todo', clase: 'primario', accion: () => SIM.anim.reproducir(0) }, { txt: 'Ver resultado', accion: () => { SIM.anim.pausar(); SIM.anim.ir(datos.pasos.length); } }]))]);
      construirTabla();
      SIM.leyenda([{ color: 'rgba(95,224,200,.6)', txt: 'Fila que cambia' }, { color: 'rgba(37,125,224,.7)', txt: 'Fila del pivote' }, { color: 'transparent', borde: '#5fe0c8', txt: 'Pivote' }, { color: '#ffd2b8', txt: 'Columna b' }]);
      SIM.estadoMotor(`Motor JavaScript · ${datos.pasos.length} operaciones elementales`);
      SIM.ayudaVisor('');
      SIM.tiempo(aplicar, { tramos: Math.max(1, datos.pasos.length), t: 0, lineal: false, etiqueta: t => `Paso ${Math.min(datos.pasos.length, Math.floor(t + 1e-9))} de ${datos.pasos.length}` });
    },
    refrescar() {
      const { C, R, final, pivotes, pasos, M0 } = datos, an = C.an;
      const k = Math.min(pasos.length, Math.floor(SIM.anim.t + 1e-9));
      const lista = pasos.map((p, i) => `<li${i === k - 1 ? ' style="font-weight:600;color:#0a6fd6"' : ''}>$${texOp(p)}$</li>`).join('');
      const ecs = final.filter(f => f.slice(0, R.m).some(x => Math.abs(x) > 1e-9)).map(f => {
        const t = f.slice(0, R.m).map((x, j) => (Math.abs(x) > 1e-9 ? `${x < 0 ? '-' : '+'}${Math.abs(Math.abs(x) - 1) < 1e-9 ? '' : F.tnum(Math.abs(x), 3, { recortar: true })}q_{${j + 1}}` : '')).join('').replace(/^\+/, '');
        return `${t} &= ${F.tnum(f[R.m], 2, { recortar: true })}`;
      });
      const secciones = [
        { h: 'Matriz aumentada inicial', html: `$$[A\\mid b]=${F.tmat(M0, 2, { aumentada: 1 })}$$` },
        { h: `Operaciones elementales (${pasos.length})`, clase: '', html: `<ol style="columns:2;font-size:14px;margin:4px 0">${lista}</ol>` },
        { h: 'Forma escalonada reducida', html: `$$\\operatorname{FER}[A\\mid b]=${F.tmat(final, 2, { aumentada: 1, color: (i, j) => (pivotes[i] === j ? 'teal' : null) })}$$<p>Pivotes (en verde) en las columnas ${pivotes.map(c => `$q_{${c + 1}}$`).join(', ')}.</p>` },
      ];
      if (an.consistente) {
        secciones.push({ h: 'Lectura de las filas', html: `$$\\begin{aligned}${ecs.join('\\\\')}\\end{aligned}$$<p>Con las variables libres ${an.libres.map((c, l) => `$q_{${c + 1}} = ${an.nombres[l]}$`).join(' y ')} se despejan las demás: es la solución general $q = q_p + ${an.nombres.map((n, l) => `${n}c_${l + 1}`).join(' + ')}$ del módulo «Red en planta».</p>` });
        secciones.push({ h: 'Rouché–Frobenius', html: `$$\\operatorname{rang}A=\\operatorname{rang}[A\\mid b]=${an.rA}<${R.m}\\ \\Rightarrow\\ \\text{infinitas soluciones con } ${R.m}-${an.rA}=${an.libres.length}\\text{ parámetros.}$$` });
      } else {
        secciones.push({ h: 'Rouché–Frobenius', html: `<p>La última fila no nula del lado izquierdo desaparece pero queda $0 = ${F.tnum(final[final.length - 1][R.m], 2)}$:</p>$$\\operatorname{rang}A=${an.rA}<\\operatorname{rang}[A\\mid b]=${an.rAb}\\ \\Rightarrow\\ \\text{sistema inconsistente.}$$` });
      }
      SIM.hoja({
        titulo: 'Eliminación de Gauss–Jordan', sub: `${R.E.nombre}: ${R.n} ecuaciones, ${R.m} incógnitas.`,
        queVes: 'La matriz aumentada vive en el visor. Cada tramo de la línea de tiempo es una operación elemental de fila: los números cambian de forma continua, la fila que se modifica se sombrea en aguamarina, la fila del pivote en azul y el pivote queda recuadrado. Las operaciones elementales no cambian el conjunto de soluciones; al final se leen los rangos y la solución general.',
        secciones,
      });
      const cuenta = t => pasos.filter(p => p.tipo === t).length;
      SIM.prop({
        titulo: 'Resultado de la eliminación', sub: 'Qué dice la forma escalonada sobre la red.',
        chips: [{ txt: an.consistente ? 'Consistente' : 'Inconsistente', tipo: an.consistente ? '' : 'no' }, { txt: `${pivotes.length} pivotes` }, an.consistente ? { txt: `${an.libres.length} variables libres`, tipo: 'aviso' } : null].filter(Boolean),
        props: [
          { sim: 'Operaciones', val: `${pasos.length}`, lee: `${cuenta('intercambio')} intercambios, ${cuenta('escalar')} escalamientos y ${cuenta('eliminar')} eliminaciones. Ninguna cambia las soluciones: son invertibles.` },
          { sim: '$\\operatorname{rang}A$', val: `${an.rA}`, lee: 'Número de pivotes: ecuaciones de continuidad independientes.' },
          { sim: '$\\operatorname{rang}[A\\mid b]$', val: `${an.rAb}`, lee: an.consistente ? 'Igual al rango de A: la columna b no agrega un pivote.' : 'Uno más que el rango de A: la columna b agrega un pivote, señal de inconsistencia.' },
          { sim: 'Fila nula', val: an.consistente ? '$0 = 0$' : `$0 = ${F.tnum(final[final.length - 1][R.m], 2)}$`, lee: 'La suma de todas las filas de A es cero (Lema 2.3). Si además la suma de b es cero, la última fila se anula por completo.' },
          an.consistente ? { sim: 'Libres', val: an.libres.map(c => `$q_{${c + 1}}$`).join(', '), lee: 'Las columnas sin pivote son las conducciones cuyo caudal puede escoger el operador.' } : null,
        ].filter(Boolean),
      });
    },
  };
  SIM.registrar(mod);
})(window);
