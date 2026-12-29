# Álgebra lineal aplicada al agua: macrorred y lagunas Constitution

## Core Principles

### I. Los números son los de la guía (NO NEGOCIABLE)

- Todos los ejemplos numéricos de la guía y su Tabla 1 DEBEN salir del cálculo. Al abrirse, la página los
  repite y dice cuántos coinciden.
- El cálculo se hace dos veces, con JavaScript y con Python, y los dos DEBEN coincidir.

Razón: el simulador acompaña una guía de clase: si no la reproduce, confunde.

### II. Real, supuesto o agregado, siempre dicho

- Cada dato DEBE decir si es real, supuesto de la guía o agregado de esta aplicación, con su fuente.
- NUNCA se presenta un supuesto como una medición de ESSMAR ni de las lagunas.

Razón: habla del acueducto de una ciudad de verdad.

### III. Se muestra el procedimiento

- Gauss–Jordan, cofactores, Cramer e inversa se ven paso a paso, con los números del caso.
- Cada resultado viene con su lectura en ingeniería del agua.

### IV. Lo que se entrega se puede repetir

- Un enlace o un código QR DEBE reabrir la misma simulación. Un sistema equilibrado NUNCA se desequilibra
  por redondear el enlace.
- El enlace lleva solo números; NUNCA nombres ni observaciones.

### V. Se abre y funciona

- Abre con doble clic en `index.html`, sin instalar ni conectarse, y NUNCA pide nada a otros sitios.
- Se usa completo en un celular.

## Restricciones técnicas

- HTML, CSS y JavaScript sin compilar. Las bibliotecas (three.js, KaTeX y qrcode-generator) y las letras van
  en `lib/`.
- Los motores de `js/ecuaciones/` no tocan la página, para poder probarlos sin navegador.
- Un archivo por módulo en `js/app/`: los del proyecto 1 empiezan por `p1-` y los del 2, por `p2-`.

## Flujo de desarrollo

- Un comportamiento nuevo pasa por `/speckit-specify`, `/speckit-plan`, `/speckit-tasks` y
  `/speckit-implement`, en ese orden, en una carpeta nueva de `specs/`.
- Corregir un error no necesita otra especificación: se corrige lo que esté mal, el código o el requisito, y
  se agrega la prueba que lo habría detectado.
- Cada requisito `FR-xxx` DEBE tener al menos una prueba que lo nombre.
- `npm test` DEBE pasar antes de subir a `main`, porque subir a `main` publica la página.
- Los títulos de las plantillas de Spec Kit se dejan en inglés para que sus comandos los reconozcan.

## Governance

- Esta constitución manda sobre cualquier otro documento del repositorio.
- Las enmiendas las aprueba Andrés y se registran subiendo la versión: MAYOR si se quita o redefine un
  principio, MENOR si se agrega uno, PARCHE si solo se aclara el texto.
- Todo plan incluye la sección "Constitution Check" y explica cualquier excepción.

**Version**: 1.0.0 | **Ratified**: 2026-12-29 | **Last Amended**: 2026-12-29
