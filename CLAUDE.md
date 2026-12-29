# Álgebra lineal aplicada al agua: macrorred y lagunas

Simulador de los dos proyectos de la guía de álgebra lineal aplicada al recurso hídrico: la macrorred de
Santa Marta y las lagunas de estabilización. Andrés no es programador: explícale los cambios en español y
sin jerga.

- Antes de cambiar algo, lee `.specify/memory/constitution.md` y `specs/001-macrorred-y-lagunas/plan.md`.
  Los comportamientos nuevos pasan por Spec Kit (`/speckit-specify` y las que siguen), en su propia carpeta
  de `specs/`.
- `npm test` repite los resultados de la guía, prueba los motores con casos al azar y usa el simulador en un
  navegador. Debe pasar antes de subir a `main`, porque subir a `main` publica.
- Cada requisito `FR-xxx` de la especificación tiene al menos una prueba que lo nombra.
- Los valores de la guía están en `js/ecuaciones/referencia.js`. Si uno no coincide, lo que se revisa es el
  cálculo, no la referencia.
- Un dato nuevo entra a la pestaña "Datos y supuestos" (`js/app/datos.js`) con su tipo y su fuente.
- Si cambia un motor, corre `node pruebas/exportar_resultados.js` y después `python
  python/validacion_cruzada.py`.

| Dónde | Qué hay |
| --- | --- |
| `js/ecuaciones/` | El cálculo de los dos proyectos y los valores de la guía |
| `js/app/p1-comun.js`, `js/app/p2-comun.js` | El estado de cada proyecto y su enlace |
| `js/app/` | Un archivo por módulo, el informe y el recorrido |
| `js/grafico/` | Animación, vista plana y escena 3D |
| `python/`, `datos/` | El segundo cálculo y la comparación |
| `pruebas/modelos.test.js` | Los motores con los valores de la guía |
| `pruebas/especificacion.test.js`, `pruebas/navegador.test.js` | Una prueba por requisito |
