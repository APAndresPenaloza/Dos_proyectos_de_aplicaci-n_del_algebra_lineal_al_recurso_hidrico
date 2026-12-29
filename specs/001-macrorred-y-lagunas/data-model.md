# Data Model: Álgebra lineal aplicada al agua: macrorred y lagunas

## Proyecto 1 (en el enlace)

| Clave | Qué es | Si no está |
| --- | --- | --- |
| `esc` | Escenario: `seca`, `lluvias`, `pozos` o `secaPozos` | caudal actual |
| `t`, `u`, `w` | Parámetros libres, en L/s, entre −10.000 y 10.000 | 0 |
| `aj` | Ajuste: `racionar` o `producir` | sin ajuste |
| `lam`, `mu` | Factor del ajuste, solo si no es el que equilibra | el que equilibra |
| `iq5`, `cap`, `r` | Sentido de q₅, tope de q₁ y resistencias | los de la guía |
| `piv`, `ve` | Pivoteo parcial y vista de la línea piezométrica | como a mano, superficie |

## Proyecto 2 (en el enlace)

| Clave | Qué es | Límites |
| --- | --- | --- |
| `r` | Recirculación | 0 a 5 |
| `a` | Reparto α a la laguna 2 | 0 a 1 |
| `Q` | Caudal, en L/s | 1 a 400 |
| `fk` | Factor de las constantes kᵢ | 0,05 a 5 |
| `C0`, `E` | DBO de entrada y eficiencias | 1 a 2.000 mg/L; entre 0 y 1 |
| `W`, `Wj` | Vertimiento directo, en kg/d, y en cuál laguna | 0 a 2.000; 1 a 3 |
| `Cs`, `dm`, `sx` | Límite C*, modo del determinante y curva | |

Todo enlace empieza por `#sim=1` o `#sim=2` y `m`, el módulo.
