# Implementation Plan: Álgebra lineal aplicada al agua: macrorred y lagunas

**Branch**: `001-macrorred-y-lagunas` | **Date**: 2026-12-29 | **Spec**: [spec.md](./spec.md)

## Summary

Dos motores de ecuaciones, uno por proyecto, y ocho módulos que los muestran en 2D o 3D con su desarrollo.
El estado completo viaja en la dirección. Al adoptar la especificación se corrigieron cuatro fallas: ningún
módulo cabía en un celular, un racionamiento equilibrado se abría como "sistema inconsistente" al usar su
enlace, un número dañado en el enlace se quedaba como `NaN` y pegar otro enlace en la misma pestaña no hacía
nada.

## Technical Context

**Language/Version**: JavaScript, HTML y CSS sin compilar; Python 3.10 o superior. Node.js 22 o superior
para las pruebas

**Primary Dependencies**: three.js r128, KaTeX 0.16 y qrcode-generator 1.4.4, incluidos en `lib/`

**Storage**: ninguno: el estado está en la dirección

**Testing**: `node --test`. Las de navegador usan Playwright si está instalado; si no, se saltan

**Target Platform**: navegadores actuales con WebGL, en computador y celular

**Project Type**: sitio web estático, publicado con GitHub Pages

**Performance Goals**: la vista responde mientras se mueve un deslizador

**Constraints**: sin conexión y sin servidor (FR-015, FR-016)

**Scale/Scope**: dos proyectos, ocho módulos, cinco escenarios de la red y seis de las lagunas

## Constitution Check

| Principio | Cómo se cumple |
| --- | --- |
| I. Los números de la guía | FR-001 repite los 41 resultados y FR-002 los compara con Python |
| II. Real, supuesto o agregado | FR-011 revisa que cada dato tenga tipo y fuente |
| III. El procedimiento | FR-005 rehace cada operación de fila; FR-008 compara tres caminos |
| IV. Se puede repetir | FR-012 abre los enlaces generados y compara el estado completo |
| V. Se abre y funciona | FR-015 abre la copia sin conexión; FR-017 mide cada módulo en un celular |

Revisado antes de investigar y después de diseñar: cumple, sin excepciones.

## Project Structure

### Documentation (this feature)

```text
specs/001-macrorred-y-lagunas/
├── spec.md
├── plan.md             # Este archivo
├── research.md         # Decisiones que se conservan y por qué
├── data-model.md       # Los datos y sus reglas
├── quickstart.md        # Cómo comprobarlo
├── checklists/
│   └── requirements.md
└── tasks.md
```

### Source Code (repository root)

```text
index.html, manual.html
js/ecuaciones/            # Álgebra, proyecto 1, proyecto 2 y valores de la guía
js/grafico/               # Animación, vista plana y escena 3D
js/app/                   # Un archivo por módulo, informe, recorrido y comprobación
python/                   # Los dos proyectos y la validación cruzada
datos/                    # Resultados de JavaScript y comparación con Python
css/, img/, lib/
pruebas/                  # Motores, especificación y navegador
```

**Structure Decision**: los motores aparte de la página y un archivo por módulo. Cada proyecto se prueba sin
abrir un navegador y se puede cambiar un módulo sin tocar los demás.

## Complexity Tracking

Sin excepciones a la constitución.
