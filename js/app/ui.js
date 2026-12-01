/* ============================================================================
   ui.js — Interfaz común: pestañas, módulos, cajetín, leyenda, línea de
   tiempo, herramientas del visor, constructores de controles y estado
   reproducible en la dirección (#sim=…&m=…).
   ========================================================================== */
(function (raiz) {
  'use strict';
  const F = raiz.FMT;
  const $ = id => document.getElementById(id);
  const el = (tag, atr = {}, ...hijos) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(atr)) {
      if (v === null || v === undefined || v === false) continue;
      if (k === 'class') e.className = v; else if (k === 'html') e.innerHTML = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? '' : v);
    }
    hijos.flat().forEach(h => h != null && e.append(h.nodeType ? h : document.createTextNode(h)));
    return e;
  };

  const SIM = (raiz.SIM = raiz.SIM || {});
  SIM.el = el; SIM.$ = $;
  SIM.MODULOS = {};
  SIM.ORDEN = { 1: ['red', 'gj', 'sol', 'ene'], 2: ['lag', 'det', 'inv', 'sen'], comun: ['datos', 'rep'] };
  SIM.est = { sim: 1, m: 'red' };
  SIM.anim = new raiz.ANIM.Animador();

  // ------------------------------------------------------------ registro
  SIM.registrar = mod => { SIM.MODULOS[mod.id] = mod; };

  // ------------------------------------------------------------ pestañas
  function pintarPestanas() {
    document.querySelectorAll('#proyectos button').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.sim === SIM.est.sim)));
    const cont = $('tabs'); cont.innerHTML = '';
    [...SIM.ORDEN[SIM.est.sim], ...SIM.ORDEN.comun].forEach(id => {
      const m = SIM.MODULOS[id]; if (!m) return;
      cont.append(el('button', { role: 'tab', 'aria-selected': String(SIM.est.m === id), 'data-m': id, onclick: () => SIM.cambiar(id) }, m.nombre, m.esp ? el('span', { class: 'esp' }, m.esp) : null));
    });
  }

  // ------------------------------------------------------- cambio de módulo
  let actual = null;
  SIM.actual = () => actual;
  SIM.cambiar = (id, { sim, silencioso = false } = {}) => {
    if (sim) SIM.est.sim = sim;
    if (!SIM.MODULOS[id]) id = SIM.ORDEN[SIM.est.sim][0];
    const m = SIM.MODULOS[id];
    if (m.sim) SIM.est.sim = m.sim;
    if (actual && actual.salir) actual.salir();
    SIM.anim.pausar();
    actual = m; SIM.est.m = id;
    pintarPestanas();
    const ancho = m.visor === 'ancho';
    $('banco').hidden = ancho; $('calculo').hidden = ancho; $('ancho').hidden = !ancho;
    $('lienzo').hidden = m.visor !== '2d'; $('lienzo3d').hidden = m.visor !== '3d'; $('html-visor').hidden = m.visor !== 'html';
    $('tooltip').hidden = true;
    if (m.visor === '3d') SIM.escena3d();
    if (m.visor === '2d') SIM.vista2d().redimensionar();
    herramientas(m.herramientas ? m.herramientas() : []);
    if (ancho) { m.montar($('ancho')); }
    else {
      m.montar();
      SIM.refrescar('montar');
    }
    if (!silencioso) SIM.guardarHash();
  };
  SIM.cambiarProyecto = sim => { SIM.est.sim = sim; SIM.cambiar(SIM.ORDEN[sim][0]); };

  /** Vuelve a calcular y pintar el módulo actual. */
  SIM.refrescar = (origen = 'estado') => {
    if (!actual || actual.visor === 'ancho') return;
    try { actual.refrescar(origen); } catch (e) { console.error(e); SIM.aviso('Error al calcular: ' + e.message, 'mal'); }
    SIM.guardarHash();
  };

  // ------------------------------------------------------------- visores
  let v2 = null, v3 = null;
  SIM.vista2d = () => (v2 = v2 || new raiz.Vista2D($('lienzo')));
  SIM.escena3d = () => {
    if (!v3) { v3 = new raiz.Escena3D($('lienzo3d')); if (!v3.ok) SIM.aviso('Este navegador no permite WebGL: la vista 3D no está disponible. Los cálculos siguen funcionando.', 'mal'); }
    return v3;
  };
  raiz.ANIM.bucle(dt => {
    if (!actual || actual.visor === 'ancho') return;
    if (actual.cuadro) actual.cuadro(dt);
    if (actual.visor === '3d' && v3 && v3.ok) v3.cuadro();
  });

  // ------------------------------------------------------------- cajetín
  /** {titulo, sub, matriz: tex, ladoMatriz: html, datos: html, mal} */
  SIM.cajetin = ({ titulo = '', sub = '', matriz = null, lado = null, datos = null, mal = false } = {}) => {
    const c = $('cajetin'); c.classList.toggle('mal', !!mal);
    c.innerHTML = '';
    c.append(el('div', { class: 'cab' }, el('b', {}, titulo), sub ? el('span', { html: sub }) : null));
    const cuerpo = el('div', { class: 'cuerpo' });
    if (matriz) { const d = el('div'); F.K(d, matriz); cuerpo.append(d); }
    if (lado || datos) cuerpo.append(el('div', { class: 'dato-c', html: F.html(lado || datos) }));
    if (cuerpo.children.length) c.append(cuerpo);
  };
  SIM.leyenda = items => {
    const l = $('leyenda'); l.innerHTML = '';
    items.forEach(it => l.append(el('span', {}, el('i', { class: it.lin ? 'lin' : '', style: `background:${it.color}` + (it.borde ? `;border:1px dashed ${it.borde};background:transparent` : '') }), it.txt)));
    l.hidden = !items.length;
  };
  SIM.estadoMotor = txt => { $('estado-motor').innerHTML = '<i></i>' + txt; };
  SIM.ayudaVisor = txt => { const a = $('ayuda-visor'); a.textContent = txt || ''; a.hidden = !txt; };

  // ---------------------------------------------------- herramientas visor
  function herramientas(lista) {
    const h = $('visor-herr'); h.innerHTML = '';
    lista.forEach(b => h.append(el('button', { 'aria-pressed': b.pulsado != null ? String(!!b.pulsado) : null, title: b.titulo || null, onclick: ev => { if (b.accion) b.accion(ev); if (actual && actual.herramientas) herramientas(actual.herramientas()); } }, b.txt)));
    h.append(el('button', { title: 'Ver el visor a pantalla completa', onclick: () => { const v = $('visor'); if (document.fullscreenElement) document.exitFullscreen(); else if (v.requestFullscreen) v.requestFullscreen(); } }, 'Pantalla completa'));
  }
  SIM.repintarHerramientas = () => actual && herramientas(actual.herramientas ? actual.herramientas() : []);

  // ------------------------------------------------------- línea de tiempo
  /** Carga una animación: alAplicar(fase), tramos, t inicial, etiqueta(t) para el texto. */
  SIM.tiempo = (alAplicar, { tramos = 1, t = tramos, etiqueta = null, lineal = false } = {}) => {
    SIM._etiquetaT = etiqueta;
    $('t-rango').max = tramos; $('t-rango').step = tramos > 4 ? 0.002 * tramos : 0.001;
    SIM.anim.cargar(alAplicar, tramos, t, { lineal });
  };
  SIM.anim.alCambiar = a => {
    $('t-rango').value = a.t;
    $('t-val').textContent = SIM._etiquetaT ? SIM._etiquetaT(a.t) : `τ = ${F.num(a.t, 2)}`;
    $('t-play').innerHTML = a.activo ? '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2.5h3v11H4zM9 2.5h3v11H9z" fill="currentColor"/></svg>' : '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2.5v11l9-5.5z" fill="currentColor"/></svg>';
    $('t-play').setAttribute('aria-label', a.activo ? 'Pausar la animación' : 'Reproducir la animación');
  };

  // -------------------------------------------------- avisos y franjas
  SIM.aviso = (txt, tipo = 'info', boton = null) => {
    const b = $('banner'); b.className = 'franja ' + tipo; b.hidden = !txt; b.innerHTML = '';
    if (!txt) return;
    b.append(el('span', { html: txt }));
    b.append(boton ? el('button', { onclick: boton.accion }, boton.txt) : el('button', { onclick: () => (b.hidden = true) }, 'Cerrar'));
  };

  // ------------------------------------------------------------ tooltip
  SIM.tooltip = (html, pos) => {
    const t = $('tooltip');
    if (!html) { t.hidden = true; return; }
    t.innerHTML = html; t.hidden = false;
    const v = $('visor').getBoundingClientRect(), w = t.offsetWidth, h = t.offsetHeight;
    t.style.left = Math.min(v.width - w - 8, pos[0] + 14) + 'px';
    t.style.top = Math.min(v.height - h - 70, Math.max(8, pos[1] + 14)) + 'px';
  };

  // ------------------------------------------------- constructores mando
  const UI = (SIM.UI = {});
  UI.limpiar = () => { const m = $('mando'); m.innerHTML = ''; m.scrollTop = 0; return m; };
  UI.grupo = (titulo, peq, ...hijos) => el('section', { class: 'grupo' }, el('h2', {}, titulo, peq ? el('small', {}, peq) : null), ...hijos);
  UI.tarjeta = ({ clave, titulo, sub, pulsado, accion }) => el('button', { class: 'tarjeta', 'aria-pressed': String(!!pulsado), onclick: accion }, el('span', { class: 'clave' }, clave), el('span', {}, el('b', {}, titulo), sub ? el('span', { class: 'sub' }, sub) : null));
  UI.nota = txt => el('p', { class: 'nota', html: F.html(txt) });
  UI.caja = (tipo, titulo, html) => el('div', { class: 'caja ' + tipo, html: `<b class="tit">${titulo}</b>${F.html(html)}` });
  UI.botones = lista => el('div', { class: 'botones' }, lista.filter(Boolean).map(b => el('button', { class: 'btn ' + (b.clase || ''), onclick: b.accion, disabled: b.desactivado || null, title: b.titulo || null }, b.txt)));
  UI.chips = (lista, valor, accion) => el('div', { class: 'chips' }, lista.map(([v, txt]) => el('button', { class: 'chip-btn', 'aria-pressed': String(v === valor), onclick: () => accion(v) }, txt)));
  UI.check = (txt, valor, accion) => el('label', { class: 'check' }, el('input', { type: 'checkbox', checked: valor || null, onchange: e => accion(e.target.checked) }), el('span', { html: F.html(txt) }));
  UI.selector = (txt, opciones, valor, accion) => el('div', { class: 'campo' }, el('div', { class: 'fila' }, el('span', { html: F.html(txt) })), el('select', { onchange: e => accion(e.target.value) }, opciones.map(([v, t]) => el('option', { value: v, selected: String(v) === String(valor) || null }, t))));
  /** Deslizador con caja numérica sincronizada. */
  UI.deslizador = ({ txt, min, max, paso = 0.01, valor, dec = 2, accion, alSoltar }) => {
    const num = el('input', { type: 'number', min, max, step: paso, value: +(+valor).toFixed(dec), 'aria-label': txt.replace(/\$|\\|[{}_^]/g, '') });
    const ran = el('input', { type: 'range', min, max, step: paso, value: valor, 'aria-label': txt.replace(/\$|\\|[{}_^]/g, '') });
    ran.addEventListener('input', () => { num.value = (+ran.value).toFixed(dec); accion(+ran.value, 'arrastre'); });
    ran.addEventListener('change', () => alSoltar && alSoltar(+ran.value));
    num.addEventListener('change', () => { let v = +num.value; if (!Number.isFinite(v)) return; ran.value = v; accion(v, 'numero'); if (alSoltar) alSoltar(v); });
    const caja = el('div', { class: 'campo' }, el('div', { class: 'fila' }, el('span', { html: F.html(txt) }), num), ran);
    caja.fijar = v => { num.value = (+v).toFixed(dec); ran.value = v; };
    return caja;
  };

  // ------------------------------------------------- hoja y propiedades
  /** Hoja de cálculo: {titulo, sub, queVes, secciones:[{h, html}]} (admite $…$). */
  SIM.hoja = ({ titulo, sub, queVes, secciones = [] }) => {
    const h = $('hoja'); h.innerHTML = '';
    h.append(el('h2', { html: F.html(titulo) }));
    if (sub) h.append(el('p', { class: 'sub', html: F.html(sub) }));
    if (queVes) h.append(el('div', { class: 'que-ves', html: '<h4>¿Qué estás viendo?</h4><p>' + F.html(queVes) + '</p>' }));
    secciones.filter(Boolean).forEach(s => { if (s.h) h.append(el('h3', { html: F.html(s.h) })); h.append(el('div', { class: s.clase || 'ec', html: F.html(s.html) })); });
  };
  /** Propiedades: {titulo, sub, chips:[{txt,tipo}], props:[{sim,val,lee}], despues:[nodos|html]} */
  SIM.prop = ({ titulo, sub, chips = [], props = [], despues = [] }) => {
    const p = $('prop'); p.innerHTML = '';
    p.append(el('h2', { html: F.html(titulo) }));
    if (sub) p.append(el('p', { class: 'sub', html: F.html(sub) }));
    if (chips.length) p.append(el('div', { class: 'chips-prop' }, chips.map(c => el('span', { class: c.tipo || '' }, c.txt))));
    props.forEach(r => p.append(el('div', { class: 'prop' }, el('div', { class: 'sim', html: F.html(r.sim) }), el('div', { class: 'val', html: F.html(r.val) }), r.lee ? el('div', { class: 'lee', html: F.html(r.lee) }) : null)));
    despues.filter(Boolean).forEach(d => p.append(typeof d === 'string' ? el('div', { html: F.html(d) }) : d));
  };
  /** Tabla de resultados (HTML con $…$ permitido en celdas). */
  SIM.tabla = (cabeza, filas, { clase = 'res', sel = -1 } = {}) => `<table class="${clase}"><thead><tr>${cabeza.map(c => `<th>${F.html(c)}</th>`).join('')}</tr></thead><tbody>${filas.map((f, i) => `<tr${i === sel ? ' class="sel"' : ''}>${f.map(c => `<td>${F.html(String(c))}</td>`).join('')}</tr>`).join('')}</tbody></table>`;

  // ------------------------------------------------- estado en la dirección
  const HASH = {
    sim: ['sim', v => +v],
    m: ['m', v => v],
  };
  SIM.codificadores = [];       // {aHash(params), deHash(params)} de cada proyecto
  SIM.guardarHash = () => {
    if (SIM._sinHash) return;
    const p = new URLSearchParams();
    p.set('sim', SIM.est.sim); p.set('m', SIM.est.m);
    SIM.codificadores.forEach(c => c.aHash(p));
    const h = '#' + p.toString();
    if (h !== location.hash) { try { history.replaceState(null, '', h); } catch (e) { /* marco sin historial */ } }
  };
  SIM.leerHash = () => {
    if (!location.hash || location.hash.length < 3) return false;
    const p = new URLSearchParams(location.hash.slice(1));
    if (p.get('sim')) SIM.est.sim = HASH.sim[1](p.get('sim')) === 2 ? 2 : 1;
    if (p.get('m')) SIM.est.m = p.get('m');
    SIM.codificadores.forEach(c => c.deHash(p));
    return true;
  };
  SIM.enlace = () => location.href.split('#')[0] + location.hash;

  // ------------------------------------------------------------- arranque
  SIM.iniciarUI = () => {
    document.querySelectorAll('#proyectos button').forEach(b => b.addEventListener('click', () => SIM.cambiarProyecto(+b.dataset.sim)));
    $('t-play').addEventListener('click', () => SIM.anim.alternar());
    $('t-rango').addEventListener('input', e => { SIM.anim.pausar(); SIM.anim.ir(+e.target.value); });
    const vel = $('t-vel');
    [[0.25, '0,25× (16 s)'], [0.5, '0,5× (8 s)'], [1, '1× (4 s)'], [2, '2× (2 s)']].forEach(([v, t]) => vel.append(el('option', { value: v, selected: v === 1 || null }, t)));
    vel.addEventListener('change', () => (SIM.anim.velocidad = +vel.value));
    document.addEventListener('keydown', e => {
      if (e.target.closest('input, textarea, select')) return;
      if (e.key === ' ' && actual && actual.visor !== 'ancho') { e.preventDefault(); SIM.anim.alternar(); }
    });
  };
})(window);
