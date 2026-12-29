# Álgebra lineal aplicada al agua · Simulador con animaciones en R² y R³

Simulador web de los dos proyectos de la guía **«Dos proyectos de aplicación del álgebra lineal al recurso hídrico»** (E. G. Chacuto López, Departamento de Matemáticas, Universidad del Magdalena, noviembre de 2026):

1. **Balance de caudales en la macrorred de acueducto de Santa Marta**: sistemas lineales, Gauss–Jordan, rango, Rouché–Frobenius, espacio nulo, solución general y matrices simétricas definidas positivas.
2. **Remoción de DBO₅ en un sistema de lagunas de estabilización interconectadas**: determinantes, cofactores, regla de Cramer, inversa, dominancia diagonal e interpretación de M⁻¹.

El estilo y la organización (cajetín con la matriz, línea de tiempo con velocidad, hoja de cálculo paso a paso, validación al abrir, informe con QR y recorrido guiado) siguen el simulador «Transformaciones lineales en R² y R³» de Peñaloza Fernández y Wong Lubo (2026).

## Módulos

| Proyecto | Módulo | Espacio | Qué se anima |
|---|---|---|---|
| 1 | Red en planta | R² (grafo) | Partículas de agua con velocidad ∝ q y sentido según el signo; mallas, puente, balances nodales |
| 1 | Gauss–Jordan | — | Cada operación elemental de fila sobre [A \| b], con intercambios desplazando filas |
| 1 | Espacio de soluciones | R² o R³ | Región operable (polígono con dos mallas, poliedro con los pozos), punto arrastrable, curvas de nivel de Φ |
| 1 | Mallas y energía | R³ | Paraboloide Φ(t, u) con hessiana G_R y su mínimo; línea piezométrica con cierres de malla |
| 2 | Lagunas en planta | R² (a escala) | Respuesta dinámica Vᵢ dCᵢ/dt = Q (w − Mc)ᵢ hacia el estado estacionario Mc = w |
| 2 | Determinante y Cramer | — | Cofactores, regla de Cramer, Lema 3.3 y dominancia por columnas |
| 2 | Inversa en R³ | R³ | Cubo unitario → M⁻¹ (volumen 1/det M), columnas de M⁻¹ en el octante positivo |
| 2 | Escenarios y sensibilidad | R² | Curvas Cₑ(r), Cₑ(α), Cₑ(Q), det M(r) con la Tabla 1, α óptimo y caudal máximo |

Además: «Datos y supuestos» (trazabilidad del Anexo A y referencias APA 7), «Informe con QR» (vista imprimible con capturas, matrices y dos QR), exportación CSV/JSON, enlaces reproducibles y recorrido guiado de 16 pasos.

## Validación

| Nivel | Comprobaciones | Resultado |
|---|---|---|
| `validar()` al abrir el simulador | 41 (todos los ejemplos numéricos de la guía y la Tabla 1) | todas correctas |
| Pruebas en Node (`node --test pruebas/modelos.test.js`) | 13 grupos | todas correctas |
| Validación cruzada Python – JavaScript (`python python/validacion_cruzada.py`) | 13 casos | diferencia máxima 5,7·10⁻¹⁴ |

## Uso

**Sin instalación:** abra `index.html` con doble clic. Las bibliotecas están en `lib/`.

**Pruebas y scripts:**

```bash
node --test pruebas/modelos.test.js
pip install -r python/requirements.txt
cd python
python proyecto1_macrorred.py --esc actual   # forma escalonada exacta (fracciones)
python proyecto2_lagunas.py --r 0.5
node ../pruebas/exportar_resultados.js && python validacion_cruzada.py
```

**Publicar en GitHub Pages:** suba la carpeta a un repositorio y en **Settings → Pages** elija **Deploy from a branch**, rama `main`, carpeta `/ (root)`.

## Estructura

| Carpeta o archivo | Contenido |
|---|---|
| `index.html`, `manual.html` | Simulador y manual de usuario |
| `css/simulador.css` | Estilos |
| `js/ecuaciones/` | Motor de ecuaciones sin DOM: `algebra.js`, `proyecto1.js`, `proyecto2.js`, `formato.js`, `referencia.js` (valores de la guía) |
| `js/grafico/` | Motor gráfico: `animacion.js` (animador y partículas), `vista2d.js` (Canvas), `escena3d.js` (three.js) |
| `js/app/` | Interfaz: `ui.js`, módulos `p1-*.js` y `p2-*.js`, `datos.js`, `informe.js`, `recorrido.js`, `validar.js`, `principal.js` |
| `python/` | Scripts de los dos proyectos y validación cruzada |
| `pruebas/` | Pruebas de Node y exportador de resultados |
| `datos/` | Resultados de JavaScript y validación cruzada |
| `lib/` | three.js r128, KaTeX 0.16.22, qrcode-generator 1.4.4 y fuentes Barlow (ver `lib/LICENCIAS.md`) |

## Cómo se desarrolla

Con [Spec Kit](https://github.com/github/spec-kit): primero se escribe qué debe hacer, después cómo, y solo entonces se cambia el código.

| Dónde | Qué hay |
|---|---|
| [`.specify/memory/constitution.md`](.specify/memory/constitution.md) | Las reglas que todo cambio respeta |
| [`specs/001-macrorred-y-lagunas/`](specs/001-macrorred-y-lagunas/spec.md) | Qué hace el simulador (`spec.md`), cómo está hecho (`plan.md`) y qué se comprobó (`tasks.md`) |
| `pruebas/` | Al menos una prueba por cada requisito `FR-xxx` |

`npm test` corre todas las pruebas, también en un navegador si Playwright está instalado. Deben pasar antes de subir un cambio a `main`.

## Datos y supuestos

Datos reales de ESSMAR E.S.P. (2022a, 2022b) y Correa Restrepo (2008); supuestos didácticos 1.1 a 1.4 y 2.1 de la guía. Agregados de esta aplicación, marcados como tales en la pestaña «Datos y supuestos»: resistencias r₁₀ = r₁₁ = 0,012 para el Ejercicio 2.3, la respuesta dinámica de las lagunas, la función de energía Φ y la línea piezométrica, y un valor de ejemplo para C* en el Ejercicio 3.5 (la guía no lo fija).

## Licencias de terceros

three.js, KaTeX y qrcode-generator (MIT); Barlow (SIL Open Font License 1.1). «QR Code» es marca registrada de DENSO WAVE INCORPORATED.
