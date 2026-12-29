# Research: Álgebra lineal aplicada al agua: macrorred y lagunas

Decisiones que ya estaban tomadas en el código y se conservan. Revisadas el 29 de diciembre de 2026.

## 1. Qué escribir en el enlace cuando el sistema está equilibrado

**Decision**: solo que está equilibrado, sin el factor.

**Rationale**: el factor 320/944 no cabe en cinco decimales: redondeado, el sistema se abría como
inconsistente. Al abrir se vuelve a calcular exacto. Los enlaces viejos, con el factor redondeado, también
se entienden.

**Alternatives considered**: escribir más decimales. Haría el QR más denso y seguiría dependiendo del
redondeo.

## 2. Cómo comprobar Gauss–Jordan

**Decision**: la prueba aplica cada operación a la matriz anterior y la compara con la que se muestra.

**Rationale**: revisar solo el final no detecta un paso mal explicado.

**Alternatives considered**: comparar con una lista de matrices copiadas de la guía. Solo serviría para un
caso.

## 3. Las tablas anchas en un celular

**Decision**: se mueven dentro de su recuadro.

**Rationale**: se conservan todas las columnas, y la página no se mueve de lado.

**Alternatives considered**: esconder columnas. Quitaría datos que la guía pide discutir.
