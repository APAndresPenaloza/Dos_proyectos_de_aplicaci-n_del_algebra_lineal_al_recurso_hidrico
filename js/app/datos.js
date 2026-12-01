/* ============================================================================
   datos.js — Pestaña «Datos y supuestos»: datos reales con su fuente,
   supuestos didácticos, trazabilidad (Anexo A), validación interna y
   referencias en APA 7.
   ========================================================================== */
(function (raiz) {
  'use strict';
  const { SIM, P1, P2, FMT: F } = raiz;

  const mod = {
    id: 'datos', nombre: 'Datos y supuestos', visor: 'ancho',
    montar(cont) {
      const v = SIM.validacion || raiz.VALIDAR();
      const tanques = P1.NODOS.filter(n => n.V);
      const d944 = P1.demandas(944), d1315 = P1.demandas(1315);
      cont.innerHTML = F.html(`
        <h2>Datos, supuestos y trazabilidad</h2>
        <p class="sub">Qué es dato publicado, qué es supuesto didáctico y qué agrega esta aplicación. Los supuestos deben discutirse en el informe (fase F6 del Proyecto 1 y F7 del Proyecto 2).</p>
        <div class="dos-col">
          <div>
            <h3>Proyecto 1 · Macrorred de Santa Marta</h3>
            <div class="caja dato"><b class="tit">Datos reales (ESSMAR E.S.P., 2022a, Tabla 1) · L/s</b>
            ${SIM.tabla(['Fuente', 'Concesión', 'Mínimo seco', 'Máximo lluvia', 'Actual', 'Planta'], P1.FUENTES.map(f => [f.nombre, f.concesion, f.minimo, f.maximo, `<b>${f.actual}</b>`, f.planta === 1 ? 'Mamatoco' : 'El Roble']), { clase: 'traza' })}
            <p>Capacidades: PTAP Mamatoco 800 L/s (dos módulos de 400), PTAP El Roble 450 L/s (ESSMAR, 2022b). 47 pozos profundos con capacidad sumada de 371 L/s (suma calculada por el autor de la guía).</p></div>
            <div class="caja dato"><b class="tit">Datos reales (ESSMAR E.S.P., 2022b, Tabla 14) y demandas del Supuesto 1.2</b>
            ${SIM.tabla(['Nodo', 'Tanques', 'Zona', 'V (m³)', 'd con 944', 'd con 1 315'], tanques.map((n, i) => [n.id, n.tanques, n.zona, F.num(n.V, 0), d944[i], d1315[i]]), { clase: 'traza' })}
            <p>Total modelado 21 490 m³ de 25 560 m³ (24 tanques). $d_i = \\text{oferta}\\cdot V_i/21\\,490$, redondeado.</p></div>
          </div>
          <div>
            <h3>Proyecto 2 · Lagunas de Santa Fe de Antioquia</h3>
            <div class="caja dato"><b class="tit">Datos reales (Correa Restrepo, 2008)</b>
            <p>Una anaerobia (110 × 50 m, 2,5 m) seguida de una cámara que reparte el caudal por igual entre dos facultativas en paralelo (133 × 54 m, 1,5 m). Caudal medio de diseño 62,35 L/s; afluente medido 34,5 L/s; efluente medido 47,7 L/s; facultativas (muestreo 2) 13,8 y 13,7 L/s. DBO₅ total afluente (muestreos 1 a 4): 296,3; 281,1; 122,0 y 303,3 mg/L. Eficiencias en DBO₅ soluble: 89 %, 59 % y 62 %; sistema 92 %. Tiempos de retención medidos: 6, 13 y 10 días. Temperatura media de diseño: 27 °C.</p></div>
            <div class="caja supuesto"><b class="tit">Supuesto didáctico 2.1</b>
            <p>(a) Mezcla completa en estado estacionario con decaimiento de primer orden $k_iV_iC_i$. (b) Volúmenes prismáticos: $V_1 = 13\\,750$ m³ y $V_2 = V_3 = 10\\,773$ m³. (c) $Q = 34{,}5$ L/s $= 2\\,980{,}8$ m³/d y $C_0 = ${F.tnum(P2.C0_EXACTO, 3)} \\approx 250{,}7$ mg/L. (d) Las $k_i$ se calibran con las eficiencias en DBO₅ soluble; mezclar DBO total con eficiencias solubles es una simplificación que debe discutirse.</p></div>
            <div class="caja supuesto"><b class="tit">Supuestos didácticos 1.1 a 1.4</b>
            <p>(1.1) Solo agua superficial con el caudal actual: $s_1 = 546$, $s_2 = 398$ L/s. (1.2) Demanda proporcional al almacenamiento. (1.3) Topología simplificada de la Figura 1: no reproduce el trazado real de ESSMAR; un caudal negativo indica flujo contrario a la flecha. (1.4) Resistencias linealizadas $r = (0{,}010;\\ 0{,}008;\\ 0{,}012;\\ 0{,}015;\\ 0{,}020;\\ 0{,}006;\\ 0{,}009;\\ 0{,}014;\\ 0{,}016)$ m por L/s.</p></div>
          </div>
        </div>
        <h3>Trazabilidad (Anexo A de la guía y agregados de esta aplicación)</h3>
        ${SIM.tabla(['Elemento', 'Tipo', 'Fuente o justificación'], [
          ['Caudales por fuente (actual, mínimo, máximo)', '<span class="etq real">Dato real</span>', 'ESSMAR (2022a)'],
          ['Capacidad de las PTAP y de los tanques', '<span class="etq real">Dato real</span>', 'ESSMAR (2022b)'],
          ['Capacidad total de los pozos (371 L/s)', '<span class="etq calc">Suma calculada</span>', 'ESSMAR (2022a), Tabla 2'],
          ['Demanda por nodo', '<span class="etq sup">Supuesto 1.2</span>', 'Proporcional a la capacidad de almacenamiento'],
          ['Topología de la red', '<span class="etq sup">Supuesto 1.3</span>', 'Esquema didáctico (Figura 1)'],
          ['Resistencias r₁ a r₉', '<span class="etq sup">Supuesto 1.4</span>', 'Valores ilustrativos'],
          ['Resistencias r₁₀ y r₁₁ (conducciones de los pozos)', '<span class="etq hip">Supuesto de la aplicación</span>', 'La guía no las da; se toman 0,012 m·s/L para resolver mallas en el Ejercicio 2.3'],
          ['Geometría, caudales, DBO₅ y eficiencias de las lagunas', '<span class="etq real">Dato real</span>', 'Correa Restrepo (2008)'],
          ['Volúmenes prismáticos', '<span class="etq calc">Cálculo</span>', 'A partir de las dimensiones'],
          ['Constantes kᵢ', '<span class="etq calc">Calibración</span>', 'Ejemplo 3.9 de la guía'],
          ['Recirculación, α ≠ 0,5 y escenarios', '<span class="etq hip">Hipotéticos</span>', 'Guía (Tabla 1)'],
          ['Respuesta dinámica Vᵢ dCᵢ/dt = Q (w − M c)ᵢ', '<span class="etq hip">Extensión de la aplicación</span>', 'Mismo balance de masa sin el supuesto de estado estacionario; su límite es la solución de la guía'],
          ['Energía Φ = ½ Σ rₑ qₑ² y línea piezométrica', '<span class="etq hip">Extensión de la aplicación</span>', 'Lectura del Teorema 2.11: ∇Φ = C R q y ∇²Φ = G_R'],
          ['Límite C* del Ejercicio 3.5', '<span class="etq hip">Valor de ejemplo</span>', 'La guía no fija el valor: consulte la norma vigente'],
        ], { clase: 'traza' })}
        <h3>Validación interna: ${v.correctas} de ${v.total} comprobaciones correctas</h3>
        <ul class="lista-val">${v.detalle.map(x => `<li class="${x.ok ? 'ok' : ''}">${x.ok ? '✓' : '✗'} ${F.esc(x.nombre)} <small style="color:#73858f">(dif. ${x.dif === 0 ? '0' : x.dif.toExponential(1)})</small></li>`).join('')}</ul>
        <h3>Aviso de verificación (de la guía)</h3>
        <ul style="font-size:14.5px">
          <li>El año 2008 y la naturaleza del documento de Correa Restrepo se tomaron de la versión digital en CORE: verifíquelos en la portada antes de citarlo formalmente.</li>
          <li>El protocolo de ESSMAR indica en su portada el año 2021, pero cubre el periodo de febrero a junio de 2022. El título completo del PEC 2022 se infirió de su nombre de archivo.</li>
          <li>No se verificó si las constantes kᵢ calibradas son coherentes con los rangos publicados para el clima de la región.</li>
        </ul>
        <h3>Referencias</h3>
        <div class="ref-apa">
          <p>Chacuto López, E. G. (2026). <i>Dos proyectos de aplicación del álgebra lineal al recurso hídrico</i> [Guía docente]. Departamento de Matemáticas, Universidad del Magdalena.</p>
          <p>Chapra, S. C. (1997). <i>Surface water-quality modeling</i>. McGraw-Hill.</p>
          <p>Correa Restrepo, G. (2008). <i>Evaluación y monitoreo del sistema de lagunas de estabilización del municipio de Santa Fé de Antioquia, Colombia</i> [Documento académico, Universidad de Antioquia]. https://core.ac.uk/download/286649305.pdf</p>
          <p>Empresa de Servicios Públicos del Distrito de Santa Marta [ESSMAR E.S.P.]. (2022a). <i>Protocolo de actuación, evento Fenómeno del Niño y/o sequía</i>. https://essmar.gov.co/wp-content/uploads/Protocolo-Fenomeno-del-Nino-o-Sequia.pdf</p>
          <p>Empresa de Servicios Públicos del Distrito de Santa Marta [ESSMAR E.S.P.]. (2022b). <i>PEC ESSMAR E.S.P. 2022</i> [Plan de emergencia y contingencia]. https://essmar.gov.co/wp-content/uploads/PEC-ESSMAR-E.S.P.-2022.pdf</p>
          <p>Horn, R. A., y Johnson, C. R. (2013). <i>Matrix analysis</i> (2.ª ed.). Cambridge University Press.</p>
          <p>Lay, D. C., Lay, S. R., y McDonald, J. J. (2016). <i>Linear algebra and its applications</i> (5.ª ed.). Pearson.</p>
          <p>Peñaloza Fernández, A. M., y Wong Lubo, E. C. M. (2026). <i>Transformaciones lineales en R² y R³ aplicadas a la ingeniería del agua: simulador 3D</i> (Versión 1.0) [Software]. GitHub. https://apandrespenaloza.github.io/serie-hidrica-transformaciones_lineales/</p>
          <p>Wood, D. J., y Charles, C. O. A. (1972). Hydraulic network analysis using linear theory. <i>Journal of the Hydraulics Division, 98</i>(7). https://doi.org/10.1061/JYCEAJ.0003348</p>
        </div>`);
    },
  };
  SIM.registrar(mod);
})(window);
