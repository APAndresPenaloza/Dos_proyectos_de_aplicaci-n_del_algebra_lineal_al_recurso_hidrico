# Tasks: Álgebra lineal aplicada al agua: macrorred y lagunas

**Input**: Design documents from `/specs/001-macrorred-y-lagunas/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md

**Tests**: la constitución pide una prueba por requisito.

El simulador ya estaba publicado. Estas tareas comprueban cada requisito contra lo que hay, agregan las
pruebas que faltaban y corrigen lo que no cumplía.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: se puede hacer en paralelo (otros archivos, sin depender de tareas abiertas)
- **[Story]**: historia de spec.md a la que pertenece

## Phase 1: Setup (Shared Infrastructure)

- [x] T001 Instalar Spec Kit 1.5.1 en `.specify/` y `.claude/skills/`
- [x] T002 Escribir las reglas del proyecto en `.specify/memory/constitution.md`
- [x] T003 [P] Hacer que `npm test` corra todas las pruebas, en `package.json`

---

## Phase 2: Foundational (Blocking Prerequisites)

- [x] T004 Exigir una prueba por requisito en `pruebas/especificacion.test.js`
- [x] T005 Abrir el simulador en un navegador de prueba desde `pruebas/navegador.test.js`

---

## Phase 3: User Story 1 - Repartir el caudal de la macrorred (Priority: P1)

**Independent Test**: resolver el ejemplo 2.13.

- [x] T006 [US1] Comparar con la guía y con Python en `pruebas/especificacion.test.js` (FR-001, FR-002)
- [x] T007 [P] [US1] Probar balances, sistemas sin solución, región operable y energía en siete redes, en
  `pruebas/especificacion.test.js` (FR-003, FR-004, FR-006, FR-007)

---

## Phase 4: User Story 2 - Tratar el agua en las lagunas (Priority: P1)

**Independent Test**: reproducir la Tabla 1.

- [x] T008 [US2] Resolver sesenta sistemas al azar por cuatro caminos en `pruebas/especificacion.test.js`
  (FR-008, FR-009)
- [x] T009 [P] [US2] Comparar el óptimo y el caudal máximo con una búsqueda completa en
  `pruebas/especificacion.test.js` (FR-010)

---

## Phase 5: User Story 3 - Ver el procedimiento paso a paso (Priority: P1)

**Independent Test**: recorrer Gauss–Jordan completo.

- [x] T010 [US3] Rehacer cada operación de fila en `pruebas/especificacion.test.js` (FR-005)

---

## Phase 6: User Story 4 - Entregar y sustentar (Priority: P2)

**Independent Test**: generar un informe y abrir sus dos enlaces.

- [x] T011 [US4] No redondear el factor que equilibra, en `js/app/p1-comun.js` (FR-012)
- [x] T012 [US4] Ignorar los números dañados de un enlace, en `js/app/p1-comun.js` (FR-012)
- [x] T013 [US4] Cargar un enlace pegado en la misma pestaña, en `js/app/principal.js` (FR-012)
- [x] T014 [P] [US4] Probar enlaces, informe y recorrido en `pruebas/navegador.test.js` (FR-012, FR-013,
  FR-014)

---

## Phase 7: User Story 5 - Saber de dónde sale cada dato (Priority: P2)

**Independent Test**: leer la pestaña "Datos y supuestos".

- [x] T015 [US5] Exigir tipo y fuente en cada fila, en `pruebas/navegador.test.js` (FR-011)

---

## Phase 8: User Story 6 - Usarlo en el celular o sin internet (Priority: P2)

**Independent Test**: recorrer los diez módulos en un celular.

- [x] T016 [US6] Ajustar las pestañas y las tablas en `css/simulador.css` y las direcciones largas en
  `manual.html`: los módulos medían entre 402 y 506 puntos en un celular de 390 (FR-017)
- [x] T017 [P] [US6] Abrir la copia sin conexión en `pruebas/navegador.test.js` y buscar envíos de datos en
  `pruebas/especificacion.test.js` (FR-015, FR-016)

---

## Phase 9: Polish & Cross-Cutting Concerns

- [x] T018 [P] Comparar `README.md` y `manual.html` con el código en `pruebas/especificacion.test.js`
  (FR-018)
- [x] T019 [P] Explicar en `README.md` y `CLAUDE.md` cómo se trabaja con Spec Kit

---

## Dependencies & Execution Order

- Las fases 1 y 2 van antes que las historias.
- Las historias no dependen entre sí.

## Implementation Strategy

Primero las historias P1. Un comportamiento nuevo no se agrega aquí: va en su propia carpeta de `specs/`.
