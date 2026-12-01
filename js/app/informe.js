/* ============================================================================
   informe.js — Pestaña «Informe con QR»: el estudiante escribe título,
   autores y observaciones, escoge módulos y genera una vista imprimible con
   capturas del visor, matrices, resultados y un código QR que reabre cada
   proyecto con los mismos valores. También exporta CSV y JSON.
   ========================================================================== */
(function (raiz) {
  'use strict';
  const { SIM, P1, P2, AL, FMT: F } = raiz;
  const el = SIM.el;
  const MODS = [['red', 'P1 · Red en planta'], ['gj', 'P1 · Gauss–Jordan'], ['sol', 'P1 · Espacio de soluciones'], ['ene', 'P1 · Mallas y energía'], ['lag', 'P2 · Lagunas en planta'], ['det', 'P2 · Determinante y Cramer'], ['inv', 'P2 · Inversa en R³'], ['sen', 'P2 · Escenarios']];
  const form = { titulo: 'Álgebra lineal aplicada al agua: macrorred de Santa Marta y lagunas de estabilización', autores: '', curso: 'Álgebra Lineal · Universidad del Magdalena', obs: '', base: '', sel: { red: true, sol: true, ene: true, lag: true, inv: true, sen: false, gj: false, det: false } };

  const espera = ms => new Promise(r => setTimeout(r, ms));
  let ultimoHtml = null;
  const tex = (t, d = true) => (raiz.katex ? raiz.katex.renderToString(t, { displayMode: d, throwOnError: false, strict: 'ignore' }) : t);

  /** Enlace reproducible para un proyecto con el estado actual. */
  function enlace(sim, m) {
    const p = new URLSearchParams(); p.set('sim', sim); p.set('m', m);
    const g = SIM.est.sim; SIM.est.sim = sim; SIM.codificadores.forEach(c => c.aHash(p)); SIM.est.sim = g;
    const base = (form.base || '').trim() || (location.protocol.startsWith('http') ? location.href.split('#')[0] : location.href.split('#')[0]);
    return base + '#' + p.toString();
  }
  function qrSvg(texto) {
    if (!raiz.qrcode) return '';
    const q = raiz.qrcode(0, 'M'); q.addData(texto); q.make();
    return q.createSvgTag({ cellSize: 3, margin: 2, scalable: true });
  }

  function resumenP1() {
    const C = SIM.p1calc(), R = C.R, an = C.an;
    if (!an.consistente) return `<p>Escenario «${R.E.nombre}»: el sistema es inconsistente (1ᵀb = ${F.num(R.suma, 1)} L/s).</p>`;
    const q = P1.caudales(an, SIM.p1.p), ms = C.ms;
    return `<p>Escenario «${R.E.nombre}» (${R.E.ref}). ${R.n} nodos y ${R.m} conducciones; rang A = rang [A|b] = ${an.rA}; ${an.libres.length} parámetros libres.</p>
      ${tex(`q = q_p + ${an.nombres.map((n, l) => `${n}c_{${l + 1}}`).join(' + ')},\\quad ${an.nombres.map((n, l) => `${n} = ${F.tnum(SIM.p1.p[l], 2)}`).join(',\\ ')}`)}
      <table><thead><tr><th>Conducción</th><th>q escogido (L/s)</th><th>q por mallas (L/s)</th></tr></thead><tbody>${R.arcos.map((a, e) => `<tr><td>${P1.nombreArco(R, e)}</td><td>${F.num(q[e], 2)}</td><td>${F.num(ms.q[e], 2)}</td></tr>`).join('')}</tbody></table>
      ${tex(`G_R = ${F.tmat(ms.G, 3)},\\quad \\mathbf t^* = ${F.tvec(ms.t, 4)}`)}`;
  }
  function resumenP2() {
    const m = SIM.p2calc().m, e = SIM.p2;
    return `<p>r = ${F.num(e.r, 2)}, α = ${F.num(e.alfa, 2)}, Q = ${F.num(e.Q, 2)} L/s, factor k = ${F.num(e.fk, 2)}, C₀ = ${F.num(e.C0, 1)} mg/L${e.W ? `, vertimiento ${F.num(e.W, 0)} kg/d en la laguna ${e.Wj}` : ''}.</p>
      ${tex(`M = ${F.tmat(m.M, 4)},\\quad \\det M = ${F.tnum(m.D, 4)},\\quad M^{-1} = ${F.tmat(m.Minv, 4)}`)}
      <table><thead><tr><th>Laguna</th><th>Cᵢ (mg/L)</th><th>θᵢ (d)</th><th>kᵢ (d⁻¹)</th></tr></thead><tbody>${[0, 1, 2].map(i => `<tr><td>${P2.NOMBRES[i]}</td><td>${F.num(m.c[i], 2)}</td><td>${Number.isFinite(m.theta[i]) ? F.num(m.theta[i], 2) : '∞'}</td><td>${F.num(m.k[i], 3)}</td></tr>`).join('')}</tbody></table>
      <p>Efluente Cₑ = ${F.num(m.Ce, 2)} mg/L; eficiencia E = ${F.num(100 * m.E, 2)} %.</p>`;
  }

  async function capturar(ids) {
    const fotos = {}, previo = SIM.est.m;
    SIM._sinHash = true;
    for (const id of ids) {
      SIM.cambiar(id, { silencioso: true });
      SIM.anim.pausar(); SIM.anim.ir(SIM.anim.tramos);
      await espera(350);
      const m = SIM.MODULOS[id];
      try {
        let src = null;
        if (m.visor === '2d') src = SIM.vista2d().canvas;
        else if (m.visor === '3d' && SIM.escena3d().ok) { SIM.escena3d().cuadro(); src = SIM.escena3d().renderer.domElement; }
        if (src) {
          const c = document.createElement('canvas'); c.width = src.width; c.height = src.height;
          const x = c.getContext('2d'), g = x.createRadialGradient(c.width / 2, c.height * 0.4, 10, c.width / 2, c.height * 0.4, c.width * 0.7);
          g.addColorStop(0, '#183a50'); g.addColorStop(1, '#0d2132'); x.fillStyle = g; x.fillRect(0, 0, c.width, c.height);
          x.drawImage(src, 0, 0);
          fotos[id] = c.toDataURL('image/jpeg', 0.9);
        }
      } catch (e) { /* sin captura */ }
    }
    SIM._sinHash = false;
    return fotos;
  }

  async function crear() {
    const ids = MODS.map(x => x[0]).filter(id => form.sel[id]);
    SIM.aviso('Generando el informe: se recorren los módulos escogidos para tomar las capturas…', 'info');
    const fotos = await capturar(ids);
    const v = SIM.validacion || raiz.VALIDAR();
    const l1 = enlace(1, 'red'), l2 = enlace(2, 'lag');
    const hoy = new Date().toLocaleDateString('es-CO', { year: 'numeric', month: 'long', day: 'numeric' });
    const html = `
      <div class="qr-par" style="float:right;display:flex;gap:10px;margin:0 0 8px 14px"><div class="qr">${qrSvg(l1)}<br>Proyecto 1</div><div class="qr">${qrSvg(l2)}<br>Proyecto 2</div></div>
      <h1>${F.esc(form.titulo)}</h1>
      <p><b>${F.esc(form.autores || 'Autores: ________')}</b><br>${F.esc(form.curso)} · ${hoy}</p>
      <p>Validación interna del simulador: ${v.correctas} de ${v.total} comprobaciones correctas frente a los ejemplos de la guía.</p>
      <h2>Proyecto 1 · Balance de caudales en la macrorred de Santa Marta</h2>
      <div class="bloque">${resumenP1()}</div>
      ${ids.filter(id => SIM.MODULOS[id].sim === 1).map(id => `<div class="bloque"><h2>${F.esc(MODS.find(x => x[0] === id)[1])}</h2>${fotos[id] ? `<img class="captura" src="${fotos[id]}" alt="Captura del módulo">` : '<p>(Este módulo se muestra en la pantalla del simulador; sus cálculos están en el resumen.)</p>'}</div>`).join('')}
      <h2>Proyecto 2 · Remoción de DBO en lagunas interconectadas</h2>
      <div class="bloque">${resumenP2()}</div>
      ${ids.filter(id => SIM.MODULOS[id].sim === 2).map(id => `<div class="bloque"><h2>${F.esc(MODS.find(x => x[0] === id)[1])}</h2>${fotos[id] ? `<img class="captura" src="${fotos[id]}" alt="Captura del módulo">` : '<p>(Este módulo se muestra en la pantalla del simulador; sus cálculos están en el resumen.)</p>'}</div>`).join('')}
      <h2>Observaciones</h2><p>${F.esc(form.obs || '—').replace(/\n/g, '<br>')}</p>
      <p style="font-size:9pt;color:#555">Enlaces reproducibles:<br>${F.esc(l1)}<br>${F.esc(l2)}</p>`;
    SIM.$('informe-imp').innerHTML = html;
    ultimoHtml = html;
    SIM.aviso('');
    SIM.cambiar('rep', { silencioso: true });
    SIM.$('ancho').scrollIntoView({ behavior: 'smooth' });
  }
  function mostrarPrevia(previa) {
    if (!ultimoHtml) return;
    const html = ultimoHtml;
    previa.innerHTML = '';
    previa.append(el('h3', {}, 'Vista previa'));
    previa.append(el('div', { class: 'botones' }, el('button', { class: 'btn primario', onclick: imprimir }, 'Imprimir o guardar en PDF')));
    previa.append(el('div', { style: 'border:1px solid #cbd8df;border-radius:8px;padding:18px;margin-top:10px;background:#fff', class: 'previa-informe', html }));
    previa.querySelectorAll('.qr').forEach(q => (q.style.cssText = 'width:120px;text-align:center;font-size:12px'));
    previa.querySelectorAll('img.captura').forEach(i => (i.style.cssText = 'width:100%;border:1px solid #cbd8df;border-radius:6px'));
    previa.querySelectorAll('table').forEach(t => (t.style.cssText = 'border-collapse:collapse;font-size:13px;margin:6px 0') || t.querySelectorAll('td,th').forEach(c => (c.style.cssText = 'border-bottom:1px solid #e1e9ee;padding:3px 8px;text-align:right')));
  }
  function imprimir() { document.body.classList.add('imprimiendo'); setTimeout(() => { raiz.print(); document.body.classList.remove('imprimiendo'); }, 50); }

  function descargar(nombre, tipo, contenido) {
    const a = el('a', { href: URL.createObjectURL(new Blob([contenido], { type: tipo })), download: nombre });
    document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  function csv() {
    const C = SIM.p1calc(), R = C.R, an = C.an, m = SIM.p2calc().m, filas = [];
    const n = x => String(+x.toFixed(6)).replace('.', ',');
    filas.push('Proyecto 1;' + R.E.nombre);
    filas.push('Conduccion;desde;hasta;r;q_escogido;q_mallas');
    if (an.consistente) { const q = P1.caudales(an, SIM.p1.p); R.arcos.forEach((a, e) => filas.push(`q${e + 1};${a[0]};${a[1]};${n(R.r[e])};${n(q[e])};${n(C.ms.q[e])}`)); }
    filas.push('Nodo;oferta;demanda;b');
    R.nodos.forEach((nd, k) => filas.push(`${nd.id} ${nd.nombre};${n(R.s[k])};${n(R.d[k])};${n(R.b[k])}`));
    filas.push(''); filas.push('Proyecto 2;r=' + n(SIM.p2.r) + ';alfa=' + n(SIM.p2.alfa) + ';Q=' + n(SIM.p2.Q));
    filas.push('Laguna;C_mg_L;beta;k;theta_d;M_i1;M_i2;M_i3;Minv_i1;Minv_i2;Minv_i3');
    [0, 1, 2].forEach(i => filas.push(`${P2.NOMBRES[i]};${n(m.c[i])};${n(m.beta[i])};${n(m.k[i])};${Number.isFinite(m.theta[i]) ? n(m.theta[i]) : ''};${m.M[i].map(n).join(';')};${m.Minv[i].map(n).join(';')}`));
    filas.push(`Efluente;${n(m.Ce)};;;;;;;;;`); filas.push(`det M;${n(m.D)}`);
    descargar('simulador-agua-resultados.csv', 'text/csv;charset=utf-8', '﻿' + filas.join('\n'));
  }
  function json() {
    const C = SIM.p1calc(), m = SIM.p2calc().m;
    const datos = {
      generado: new Date().toISOString(), validacion: (SIM.validacion || raiz.VALIDAR()).correctas,
      proyecto1: { estado: SIM.p1, escenario: C.R.E.nombre, A: C.R.A, b: C.R.b, rangoA: C.an.rA, rangoAb: C.an.rAb, libres: C.an.libres.map(x => x + 1), qp: C.an.xp, base: C.an.base, mallas: C.ms && { G: C.ms.G, t: C.ms.t, q: C.ms.q } },
      proyecto2: { estado: SIM.p2, M: m.M, w: m.w, det: m.D, inversa: m.Minv, c: m.c, Ce: m.Ce, eficiencia: m.E, beta: m.beta, k: m.k },
      enlaces: { p1: enlace(1, 'red'), p2: enlace(2, 'lag') },
    };
    descargar('simulador-agua-resultados.json', 'application/json', JSON.stringify(datos, null, 2));
  }

  const mod = {
    id: 'rep', nombre: 'Informe con QR', visor: 'ancho',
    montar(cont) {
      cont.innerHTML = '';
      const previa = el('div');
      const campo = (txt, clave, tipo = 'text') => el('label', {}, txt, tipo === 'area' ? el('textarea', { oninput: e => (form[clave] = e.target.value) }, form[clave]) : el('input', { type: 'text', value: form[clave], oninput: e => (form[clave] = e.target.value) }));
      cont.append(
        el('h2', {}, 'Informe con QR'),
        el('p', { class: 'sub' }, 'Arma un informe imprimible con capturas de los módulos, las matrices y resultados del estado actual de cada proyecto y dos códigos QR que reabren el simulador con los mismos valores.'),
        (() => { let enMarco = false; try { enMarco = raiz.self !== raiz.top; } catch (e) { enMarco = true; } return enMarco ? el('div', { class: 'caja supuesto', html: '<b class="tit">Vista dentro de otra página</b>Aquí el navegador bloquea la impresión y las descargas. El informe se arma y se ve igual, pero para imprimirlo o exportar CSV y JSON abra el simulador desde su GitHub Pages o desde el archivo <code>index.html</code>.' }) : null; })(),
        el('div', { class: 'dos-col form-informe' },
          el('div', {}, campo('Título', 'titulo'), campo('Autores', 'autores'), campo('Curso y grupo', 'curso'), campo('Observaciones (qué concluyen de los escenarios)', 'obs', 'area'),
            campo('Dirección pública del simulador (para el QR; por ejemplo, su GitHub Pages)', 'base'),
            el('p', { class: 'nota', style: 'font-size:13px;color:#73858f' }, location.protocol.startsWith('http') ? 'Si la deja vacía se usa la dirección actual.' : 'Está abriendo el archivo localmente: escriba la dirección pública para que el QR funcione en el celular.')),
          el('div', {}, el('label', {}, 'Módulos con captura'),
            ...MODS.map(([id, t]) => el('label', { class: 'check' }, el('input', { type: 'checkbox', checked: form.sel[id] || null, onchange: e => (form.sel[id] = e.target.checked) }), t)),
            el('div', { class: 'botones' },
              el('button', { class: 'btn primario', onclick: () => crear() }, 'Crear informe con QR'),
              el('button', { class: 'btn', onclick: csv }, 'Exportar CSV'),
              el('button', { class: 'btn', onclick: json }, 'Exportar JSON'),
              el('button', { class: 'btn', onclick: e => { const t = enlace(SIM.est.sim, SIM.ORDEN[SIM.est.sim][0]); (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => (e.target.textContent = 'Enlace copiado'), () => prompt('Copie el enlace:', t)); } }, 'Copiar enlace')),
            el('p', { style: 'font-size:13px;color:#475a67' }, 'El informe usa el estado actual de cada proyecto: ajuste antes los escenarios en sus pestañas. Para el PDF, elija «Guardar como PDF» en el cuadro de impresión.'))),
        previa);
      mostrarPrevia(previa);
    },
  };
  SIM.registrar(mod);
})(window);
