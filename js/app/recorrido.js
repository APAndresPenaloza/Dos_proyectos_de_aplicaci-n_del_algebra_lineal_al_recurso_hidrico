/* ============================================================================
   recorrido.js — Recorrido guiado: presentación automática de los dos
   proyectos con subtítulos, pensada para grabar el video de la sustentación.
   ========================================================================== */
(function (raiz) {
  'use strict';
  const { SIM } = raiz;
  const $ = SIM.$;

  const p1 = cambios => { Object.assign(SIM.p1, SIM.p1Inicial(), cambios); SIM.p1vis.p = SIM.p1.p.slice(); };
  const p2 = cambios => { Object.assign(SIM.p2, SIM.p2Inicial(), cambios); };

  const PASOS = [
    { m: 'red', antes: () => p1({}), titulo: 'Proyecto 1 · La macrorred como grafo', texto: 'Ocho nodos (dos plantas y seis grupos de tanques) y nueve conducciones. La continuidad en cada nodo da el sistema Aq = b con la matriz de incidencia A. Cada partícula es agua: su velocidad es proporcional al caudal.', dur: 10 },
    { m: 'red', despues: () => SIM.p1Ir([60, 120]), titulo: 'Infinitas soluciones', texto: 'rang A = rang [A|b] = 7 < 9: hay dos parámetros libres, t y u. Al moverlos se suma un vector de malla: el reparto cambia, pero lo que entra menos lo que sale de cada nodo sigue siendo su demanda. El puente q₅ no cambia nunca: siempre 90 L/s.', dur: 10 },
    { m: 'gj', despues: () => SIM.anim.reproducir(0), velocidad: 4, titulo: 'Gauss–Jordan paso a paso', texto: 'Cada tramo es una operación elemental de fila. La forma escalonada reducida tiene pivotes en q₁, q₂, q₃, q₅, q₆, q₇ y q₈; q₄ y q₉ quedan libres y la última fila es nula porque 1ᵀA = 0ᵀ.', dur: 12 },
    { m: 'sol', antes: () => p1({ p: [60, 120, 0] }), titulo: 'Región operable en R²', texto: 'Cada condición qₑ ≥ 0 es un semiplano en el plano (t, u). Su intersección es el rectángulo 0 ≤ t ≤ 110, 0 ≤ u ≤ 178: todas las formas de repartir el agua sin invertir ninguna conducción.', dur: 9 },
    { m: 'ene', antes: () => p1({ p: [60, 120, 0], vistaEne: 'sup' }), despues: () => SIM.p1calc().ms && SIM.p1Ir(SIM.p1calc().ms.t), titulo: 'Ley de mallas y energía en R³', texto: 'Φ(t, u) = ½ Σ rₑqₑ² es un paraboloide con hessiana G_R = C R Cᵀ, simétrica definida positiva. Su único mínimo, donde ∇Φ = C R q = 0, es la solución de mallas: t = 4,4 y u ≈ 49,78.', dur: 10 },
    { m: 'ene', antes: () => p1({ p: [60, 120, 0], vistaEne: 'pie' }), despues: () => SIM.p1calc().ms && SIM.p1Ir(SIM.p1calc().ms.t), titulo: 'Línea piezométrica', texto: 'Cada nodo sube a su carga hidráulica. Si no se cumple la ley de mallas, al recorrer una malla la carga no cierra (segmentos rojos). En la solución de mallas todos los cierres valen cero.', dur: 10 },
    { m: 'red', antes: () => p1({ esc: 'seca' }), titulo: 'Época seca: sistema inconsistente', texto: 'Con los mínimos de ESSMAR la oferta es 320 L/s frente a 944 L/s de demanda: 1ᵀb = 624 ≠ 0 y rang [A|b] = 8 > rang A = 7. No existe ninguna distribución: hay que racionar.', dur: 9 },
    { m: 'red', antes: () => p1({ esc: 'seca', ajuste: 'racionar' }), titulo: 'Racionamiento λ = 320/944', texto: 'Multiplicando cada demanda por λ ≈ 0,339 el balance vuelve a cerrar y el sistema es consistente otra vez: la red entrega un tercio de la demanda en todos los sectores.', dur: 8 },
    { m: 'sol', antes: () => p1({ esc: 'pozos' }), titulo: 'Con los pozos: soluciones en R³', texto: 'Al agregar la batería de pozos (371 L/s) con dos conducciones aparece una tercera malla y q₅ deja de ser puente. Los parámetros (t, u, w) viven en R³ y la región operable es un poliedro.', dur: 9 },
    { sim: 2, m: 'lag', antes: () => p2({}), despues: () => SIM.MODULOS.lag.herramientas()[0].accion(), titulo: 'Proyecto 2 · Lagunas a escala real', texto: 'Una anaerobia de 110 × 50 m y dos facultativas de 133 × 54 m. La animación arranca con agua limpia y resuelve Vᵢ dCᵢ/dt = Q (w − Mc)ᵢ: la planta se estabiliza en la solución de Mc = w, C = (27,57; 11,31; 10,48) mg/L.', dur: 11 },
    { m: 'lag', despues: () => SIM.p2Escenario(raiz.P2.ESCENARIOS[1]), titulo: 'Recirculación r = 0,5', texto: 'Con recirculación la matriz deja de ser triangular y el efluente empeora: Cₑ pasa de 10,89 a 13,27 mg/L. Recircular diluye la entrada, pero resta tiempo de retención a las facultativas.', dur: 10 },
    { m: 'det', antes: () => p2({ r: 0.5, detModo: 'cof' }), despues: () => SIM.anim.reproducir(0), titulo: 'Determinante por cofactores', texto: 'Se tachan la fila 1 y cada columna para formar los menores: det M = 22,068 − 0,294 − 0,276 = 21,499. Como M es dominante por columnas, det M ≠ 0 para todo r ≥ 0.', dur: 11 },
    { m: 'det', antes: () => p2({ r: 0.5, detModo: 'cramer' }), despues: () => SIM.anim.reproducir(0), titulo: 'Regla de Cramer', texto: 'La columna i de M se reemplaza por w: Cᵢ = det Mᵢ / det M. Resultan C₁ = 26,83, C₂ = 13,69 y C₃ = 12,85 mg/L.', dur: 10 },
    { m: 'inv', antes: () => p2({ r: 0.5 }), despues: () => SIM.anim.reproducir(0), titulo: 'La inversa en R³', texto: 'El cubo unitario se deforma con M⁻¹ y queda dentro del octante positivo: M⁻¹ ≥ 0, así que ninguna carga baja la DBO de ninguna laguna. Con r > 0 todas las entradas son positivas.', dur: 10 },
    { m: 'lag', antes: () => p2({}), despues: () => SIM.p2Cambiar({ W: 50, Wj: 2 }, { animar: true }), titulo: 'Vertimiento de un carrotanque', texto: 'Cincuenta kilogramos de DBO al día en la laguna 2 suben C₂ en 0,82 × 16,77 ≈ 13,75 mg/L y no cambian las otras: sin recirculación la columna 2 de M⁻¹ tiene ceros.', dur: 10 },
    { m: 'sen', antes: () => p2({ senX: 'alfa' }), despues: () => SIM.anim.reproducir(0), titulo: 'Escenarios y reparto óptimo', texto: 'Recorriendo α se ve que el reparto 50/50 está muy cerca del óptimo α* ≈ 0,47. El simulador reproduce las seis filas de la Tabla 1 de la guía.', dur: 9 },
  ];

  let i = 0, pausado = false, t0 = 0, tPausa = 0, temporizador = null, activo = false, pendiente = null;
  function mostrar() {
    const P = PASOS[i];
    SIM.anim.velocidad = P.velocidad || 1;
    if (P.antes) P.antes();
    SIM.cambiar(P.m, { sim: P.sim || SIM.MODULOS[P.m].sim });
    clearTimeout(pendiente);
    if (P.despues) { const k = i; pendiente = setTimeout(() => { if (activo && k === i) { try { P.despues(); } catch (e) { console.warn(e); } } }, 600); }
    $('sub-h').textContent = P.titulo; $('sub-p').textContent = P.texto; $('sub-n').textContent = `${i + 1} / ${PASOS.length}`;
    t0 = performance.now(); tPausa = 0;
  }
  function tic() {
    if (!activo) return;
    const P = PASOS[i], dur = P.dur * 1000;
    const tr = pausado ? tPausa : performance.now() - t0;
    $('sub-barra').style.width = Math.min(100, (100 * tr) / dur) + '%';
    if (!pausado && tr >= dur) { if (i < PASOS.length - 1) { i++; mostrar(); } else { salir(); return; } }
    temporizador = requestAnimationFrame(tic);
  }
  function iniciar() {
    activo = true; i = 0; pausado = false; $('subtitulo').hidden = false; $('sub-pausa').textContent = 'Pausa';
    $('franja-val').hidden = true; $('banner').hidden = true;
    const v = $('visor'); if (v.requestFullscreen) v.requestFullscreen().catch(() => v.scrollIntoView({ behavior: 'smooth', block: 'center' })); else v.scrollIntoView();
    mostrar(); tic();
  }
  function salir() { activo = false; clearTimeout(pendiente); cancelAnimationFrame(temporizador); $('subtitulo').hidden = true; SIM.anim.velocidad = +$('t-vel').value; if (document.fullscreenElement) document.exitFullscreen(); }

  document.addEventListener('DOMContentLoaded', () => {
    $('btn-recorrido').addEventListener('click', iniciar);
    $('sub-salir').addEventListener('click', salir);
    $('sub-sig').addEventListener('click', () => { if (i < PASOS.length - 1) { i++; mostrar(); } });
    $('sub-ant').addEventListener('click', () => { if (i > 0) { i--; mostrar(); } });
    $('sub-pausa').addEventListener('click', () => { pausado = !pausado; if (pausado) { tPausa = performance.now() - t0; } else { t0 = performance.now() - tPausa; } $('sub-pausa').textContent = pausado ? 'Seguir' : 'Pausa'; });
    document.addEventListener('keydown', e => { if (activo && e.key === 'Escape') salir(); });
  });
  SIM.recorrido = { iniciar, salir, PASOS };
})(window);
