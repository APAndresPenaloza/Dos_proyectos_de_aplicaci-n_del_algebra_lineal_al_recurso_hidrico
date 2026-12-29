/* ============================================================================
   principal.js — Arranque: validación interna, lectura del enlace y primer
   módulo.
   ========================================================================== */
(function (raiz) {
  'use strict';
  const { SIM, FMT: F } = raiz;
  const $ = SIM.$;

  function franjaValidacion() {
    const v = raiz.VALIDAR();
    SIM.validacion = v;
    const f = $('franja-val'), ok = v.correctas === v.total;
    f.className = 'franja ' + (ok ? 'bien' : 'mal'); f.hidden = false; f.innerHTML = '';
    f.append(SIM.el('span', {}, ok
      ? `Validación interna: ${v.correctas} de ${v.total} comprobaciones correctas. El simulador reproduce todos los ejemplos numéricos de la guía (2.12 a 2.15, 3.9 a 3.12 y la Tabla 1).`
      : `Validación interna: ${v.correctas} de ${v.total} comprobaciones correctas. Revise: ${v.detalle.filter(x => !x.ok).map(x => x.nombre).join('; ')}.`));
    f.append(SIM.el('button', { onclick: () => (f.hidden = true) }, 'Ocultar'));
    $('val-txt').textContent = `${v.correctas}/${v.total} correctas`;
  }

  function iniciar() {
    SIM.iniciarUI();
    franjaValidacion();
    document.querySelectorAll('[data-ir]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); SIM.cambiar(a.dataset.ir); }));
    const delEnlace = SIM.leerHash();
    const m = SIM.est.m && SIM.MODULOS[SIM.est.m] ? SIM.est.m : SIM.ORDEN[SIM.est.sim][0];
    SIM.cambiar(m, { silencioso: true });
    if (delEnlace && [...new URLSearchParams(location.hash.slice(1)).keys()].some(k => !['sim', 'm'].includes(k))) {
      SIM.aviso(`Se cargó la simulación del enlace: ${F.esc(SIM.MODULOS[SIM.est.m].nombre)} · ${SIM.est.sim === 1 ? 'Proyecto 1' : 'Proyecto 2'}.`, 'info', { txt: 'Volver a los casos base', accion: () => { history.replaceState(null, '', location.pathname); location.reload(); } });
    }
    SIM.guardarHash();
    // Al pegar otro enlace en la misma pestaña, el navegador no vuelve a cargar la página: se carga aquí.
    raiz.addEventListener('hashchange', () => { if (/[#&]sim=/.test(location.hash)) location.reload(); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})(window);
