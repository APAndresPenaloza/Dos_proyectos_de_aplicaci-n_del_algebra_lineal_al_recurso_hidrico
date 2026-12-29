# Feature Specification: Álgebra lineal aplicada al agua: macrorred y lagunas

**Feature Branch**: `001-macrorred-y-lagunas`

**Created**: 2026-12-29

**Status**: Publicado

**Input**: User description: "actualiza todos los repositorios que hemos creado usando spec kit github […]
para que suba todo nuevamente sin que sea vide code". El simulador ya estaba publicado. Esta especificación
recoge lo que hace hoy, tomado de su código, su README y sus pruebas, y es el punto de partida de cualquier
cambio.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Repartir el caudal de la macrorred (Priority: P1)

Muevo los parámetros libres y veo cómo cambia el reparto sin que ningún nodo se desbalancee. Con la ley de
mallas encuentro el único reparto real.

**Why this priority**: es el proyecto 1 de la guía.

**Independent Test**: resolver el ejemplo 2.13 y compararlo con la guía.

**Acceptance Scenarios**:

1. **Given** el caudal actual, **When** muevo un parámetro, **Then** todos los balances se cumplen.
2. **Given** la época seca, **When** la abro, **Then** me dice que el sistema no tiene solución, por qué, y
   me ofrece racionar o producir más.
3. **Given** la región operable, **When** arrastro el punto fuera de ella, **Then** alguna conducción queda
   con caudal negativo.
4. **Given** la solución por mallas, **When** la comparo con cualquier otra, **Then** es la de menor
   energía.

---

### User Story 2 - Tratar el agua en las lagunas (Priority: P1)

Cambio la recirculación, el reparto y el caudal, y veo cuánta DBO sale. Reviso el determinante, la regla de
Cramer y la inversa.

**Why this priority**: es el proyecto 2 de la guía.

**Independent Test**: reproducir la Tabla 1 y el ejemplo 3.12.

**Acceptance Scenarios**:

1. **Given** cualquier escenario, **When** resuelvo por cofactores, Cramer o inversa, **Then** obtengo lo
   mismo.
2. **Given** la animación desde agua limpia, **When** termina, **Then** las concentraciones son las del
   sistema lineal.
3. **Given** un límite de DBO, **When** pregunto cuánto caudal se puede tratar, **Then** el simulador lo
   encuentra.

---

### User Story 3 - Ver el procedimiento paso a paso (Priority: P1)

Recorro cada operación de fila, cada menor y cada columna reemplazada con los números de mi caso.

**Why this priority**: en la sustentación se explica el cómo, no solo el resultado.

**Independent Test**: recorrer Gauss–Jordan de la época seca hasta la fila 0 = 624.

**Acceptance Scenarios**:

1. **Given** un paso de Gauss–Jordan, **When** lo aplico a la matriz anterior, **Then** obtengo la que se
   ve.
2. **Given** los dos modos de escoger pivote, **When** termino, **Then** llego a la misma forma reducida.

---

### User Story 4 - Entregar y sustentar (Priority: P2)

Genero un informe con capturas, matrices y un código QR por proyecto, o uso el recorrido guiado para grabar
el video.

**Why this priority**: es lo que se entrega.

**Independent Test**: generar un informe y abrir sus dos enlaces.

**Acceptance Scenarios**:

1. **Given** un informe con mi nombre, **When** reviso sus enlaces, **Then** solo llevan números.
2. **Given** un escenario con racionamiento, **When** abro su enlace, **Then** sigue equilibrado.
3. **Given** el simulador abierto, **When** pego otro enlace en la misma pestaña, **Then** carga esa
   simulación.
4. **Given** el recorrido guiado, **When** lo pauso o avanzo, **Then** me obedece.

---

### User Story 5 - Saber de dónde sale cada dato (Priority: P2)

Consulto qué es medición, qué es supuesto de la guía y qué agregó la aplicación.

**Why this priority**: la guía pide discutir los supuestos.

**Independent Test**: leer la pestaña "Datos y supuestos".

**Acceptance Scenarios**:

1. **Given** cualquier dato del modelo, **When** lo busco en "Datos y supuestos", **Then** encuentro su tipo
   y su fuente.

---

### User Story 6 - Usarlo en el celular o sin internet (Priority: P2)

Abro cualquier módulo desde el celular o desde una copia descargada.

**Why this priority**: en clase no siempre hay computador ni conexión.

**Independent Test**: recorrer los diez módulos en un celular.

**Acceptance Scenarios**:

1. **Given** un celular, **When** recorro los módulos, **Then** ninguno se sale de la pantalla, y las tablas
   anchas se mueven dentro de su recuadro.
2. **Given** la copia descargada, **When** abro `index.html` sin conexión, **Then** funciona completo.

### Edge Cases

- El caudal de la planta con un tope de 300 L/s: no hay reparto posible, y la región operable queda vacía
  (FR-006).
- Un enlace con un número dañado: se ignora ese número y queda el valor de la guía (FR-012).
- La copia abierta sin publicar: el informe pide escribir la dirección pública, porque el QR no puede llevar
  a un archivo del computador.
- Un navegador sin WebGL: los cálculos y las vistas planas siguen funcionando, y se avisa que falta la vista
  3D.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: El simulador DEBE reproducir todos los ejemplos numéricos de la guía y su Tabla 1, y mostrar
  al abrirse cuántos coinciden.
- **FR-002**: JavaScript y Python DEBEN dar el mismo resultado, con una diferencia menor que 10⁻¹².
- **FR-003**: Cualquier reparto que se muestre DEBE cumplir el balance en todos los nodos.
- **FR-004**: Cuando la oferta y la demanda no cierran, el simulador DEBE decir que no hay solución y
  ofrecer racionar la demanda o cambiar la producción.
- **FR-005**: Cada paso de Gauss–Jordan DEBE salir del anterior, y el último DEBE ser la forma escalonada
  reducida.
- **FR-006**: La región operable DEBE contener solo repartos sin caudales negativos y quedar vacía si no hay
  ninguno.
- **FR-007**: La solución por mallas DEBE ser la de menor energía y cerrar la línea piezométrica.
- **FR-008**: Cofactores, regla de Cramer e inversa DEBEN dar la misma solución, y esa solución DEBE cumplir
  el balance de las tres lagunas.
- **FR-009**: La animación de las lagunas DEBE terminar en la solución del sistema lineal.
- **FR-010**: El simulador DEBE encontrar el reparto entre lagunas con menor DBO de salida y el mayor caudal
  que cumple un límite.
- **FR-011**: Cada dato DEBE decir si es real, supuesto o agregado, con su fuente.
- **FR-012**: Un enlace DEBE reabrir la misma simulación, en una pestaña nueva o en la misma. Lo que no se
  entienda DEBE ignorarse.
- **FR-013**: El informe DEBE incluir los módulos elegidos y un código QR por proyecto, y los enlaces NUNCA
  DEBEN llevar nombres ni observaciones.
- **FR-014**: El recorrido guiado DEBE presentar sus dieciséis pasos y poder pausarse, avanzarse y dejarse.
- **FR-015**: El simulador DEBE abrir desde una copia descargada, sin conexión, y NO DEBE pedir nada a otros
  sitios.
- **FR-016**: Lo que se escribe NUNCA DEBE salir del navegador.
- **FR-017**: En un celular, ningún módulo ni el manual DEBEN salirse del ancho.
- **FR-018**: El README y el manual DEBEN decir lo mismo que el código: módulos, comprobaciones y pasos del
  recorrido.

### Key Entities

- **Red**: nodos (plantas, tanques y, en algunos escenarios, los pozos), conducciones con su resistencia,
  ofertas y demandas.
- **Reparto**: el caudal de cada conducción. Sale de una solución particular más los vectores de malla.
- **Sistema de lagunas**: recirculación, reparto entre las dos facultativas, caudal, constantes de remoción,
  DBO de entrada y vertimiento directo.
- **Escenario**: un caso de la guía con sus datos y su referencia.
- **Simulación**: proyecto, módulo y valores. Es lo que viaja en el enlace.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Se reproducen los 41 resultados de la guía.
- **SC-002**: JavaScript y Python difieren menos de 10⁻¹² en los trece casos comparados.
- **SC-003**: El 100 % de los enlaces de las pruebas reabre la misma simulación.
- **SC-004**: Ningún módulo se sale de un ancho de 390 puntos.

## Assumptions

- Los datos y los ejemplos son los de la guía de E. G. Chacuto López (noviembre de 2026), con datos de
  ESSMAR (2022) y de Correa Restrepo (2008).
- La guía no fija el límite de DBO del ejercicio 3.5; el simulador usa un valor de ejemplo y lo dice.
- Las resistencias de los pozos son un supuesto de esta aplicación, marcado como tal.
- Quedan por fuera las cuentas de usuario y cualquier servidor.
