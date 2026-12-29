# Quickstart: comprobar que cumple

## A. Todas las pruebas

`npm test` repite los resultados de la guía, revisa miles de repartos y sistemas al azar, compara los
documentos con el código y, si está Playwright, usa el simulador en un navegador. Toma menos de un minuto y
debe terminar en `fail 0`.

## B. A mano, en la página publicada

| # | Hacer | Debe pasar | Requisito |
| --- | --- | --- | --- |
| 1 | Abrir la página | La franja verde dice "41 de 41 comprobaciones correctas" | FR-001 |
| 2 | Tocar "Época seca" y luego "Racionar demanda λ" | Primero dice que el sistema es inconsistente; después, queda equilibrado | FR-004 |
| 3 | Copiar la dirección y abrirla en otra pestaña | Sigue equilibrado | FR-012 |
| 4 | Crear un informe y escanear sus dos códigos | Cada uno abre su proyecto con los mismos valores | FR-013 |
| 5 | Recorrer los módulos en un celular | Nada se sale de la pantalla | FR-017 |
