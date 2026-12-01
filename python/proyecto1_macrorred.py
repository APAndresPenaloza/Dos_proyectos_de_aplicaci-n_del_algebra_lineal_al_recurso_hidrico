"""
Proyecto 1 · Balance de caudales en la macrorred de acueducto de Santa Marta.

Reproduce los ejemplos 2.12 a 2.15 y los ejercicios 2.3 y 2.6 de la guía
«Dos proyectos de aplicación del álgebra lineal al recurso hídrico»
(Chacuto López, Universidad del Magdalena, 2026).

La forma escalonada reducida se calcula con fracciones exactas (sin errores de
redondeo), como se haría a mano. Uso:

    python proyecto1_macrorred.py              # caudal actual
    python proyecto1_macrorred.py --esc seca   # época seca (inconsistente)
    python proyecto1_macrorred.py --esc pozos  # ejercicio 2.3 (tres mallas)
"""
from __future__ import annotations

import argparse
import json
from fractions import Fraction
from pathlib import Path

import numpy as np

# ---------------------------------------------------------------- datos
ARCOS = [(1, 3), (1, 4), (4, 5), (3, 5), (6, 3), (2, 7), (2, 8), (7, 6), (8, 6)]  # Figura 1
ARCOS_POZOS = [(9, 3), (9, 7)]                    # Ejercicio 2.3
R = [0.010, 0.008, 0.012, 0.015, 0.020, 0.006, 0.009, 0.014, 0.016]  # Supuesto 1.4
R_POZOS = [0.012, 0.012]                          # supuesto de la aplicación
VOLUMENES = {3: 9000, 4: 2990, 5: 2500, 6: 2000, 7: 1000, 8: 4000}  # ESSMAR (2022b)
V_TOTAL = 21490
ESCENARIOS = {
    "actual": {"s": {1: 546, 2: 398}, "demanda": 944, "pozos": False},
    "seca": {"s": {1: 120, 2: 200}, "demanda": 944, "pozos": False},
    "lluvias": {"s": {1: 765, 2: 400}, "demanda": 944, "pozos": False},
    "pozos": {"s": {1: 546, 2: 398, 9: 371}, "demanda": 1315, "pozos": True},
    "secaPozos": {"s": {1: 120, 2: 200, 9: 371}, "demanda": 944, "pozos": True},
}


def demandas(total: int) -> dict[int, int]:
    """Supuesto 1.2: demanda proporcional al almacenamiento, redondeada."""
    return {k: round(total * v / V_TOTAL) for k, v in VOLUMENES.items()}


def red(esc: str = "actual"):
    E = ESCENARIOS[esc]
    arcos = ARCOS + (ARCOS_POZOS if E["pozos"] else [])
    r = R + (R_POZOS if E["pozos"] else [])
    n = 9 if E["pozos"] else 8
    d = demandas(E["demanda"])
    A = np.zeros((n, len(arcos)), dtype=int)
    for e, (i, j) in enumerate(arcos):       # Definición 2.1
        A[j - 1, e] = 1
        A[i - 1, e] = -1
    b = np.array([d.get(k, 0) - E["s"].get(k, 0) for k in range(1, n + 1)], dtype=float)
    return A, b, np.array(r), arcos


def rref(M):
    """Forma escalonada reducida exacta (Gauss–Jordan con fracciones)."""
    R = [[Fraction(int(x)) if float(x).is_integer() else Fraction(x).limit_denominator() for x in fila] for fila in M]
    filas, cols = len(R), len(R[0])
    piv, f = [], 0
    for c in range(cols - 1):
        p = next((i for i in range(f, filas) if R[i][c] != 0), None)
        if p is None:
            continue
        R[f], R[p] = R[p], R[f]
        R[f] = [x / R[f][c] for x in R[f]]
        for i in range(filas):
            if i != f and R[i][c] != 0:
                R[i] = [a - R[i][c] * bb for a, bb in zip(R[i], R[f])]
        piv.append(c)
        f += 1
        if f == filas:
            break
    return R, piv


def analizar(esc: str = "actual", mostrar: bool = True) -> dict:
    A, b, r, arcos = red(esc)
    n, m = A.shape
    rA = np.linalg.matrix_rank(A)
    rAb = np.linalg.matrix_rank(np.column_stack([A, b]))
    out = {"escenario": esc, "n": n, "m": m, "suma_b": float(b.sum()), "rango_A": int(rA), "rango_Ab": int(rAb)}
    if mostrar:
        print(f"\n=== Proyecto 1 · escenario «{esc}» ===")
        print(f"n = {n} nodos, m = {m} conducciones")
        print("1ᵀb =", b.sum(), " (Teorema 2.5: consistente si y solo si vale 0)")
        print(f"rang A = {rA}, rang [A|b] = {rAb}")
    if rA != rAb:
        lam = sum(ESCENARIOS[esc]["s"].values()) / sum(demandas(ESCENARIOS[esc]["demanda"]).values())
        out["lambda"] = lam
        if mostrar:
            print(f"Sistema INCONSISTENTE. Racionamiento uniforme λ = {lam:.4f}")
        return out
    E, piv = rref(np.column_stack([A, b]))
    libres = [c for c in range(m) if c not in piv]
    xp = np.zeros(m)
    for i, c in enumerate(piv):
        xp[c] = float(E[i][m])
    base = []
    for l in libres:
        v = np.zeros(m)
        v[l] = 1
        for i, c in enumerate(piv):
            v[c] = -float(E[i][l])
        base.append(v)
    C = np.array(base)
    # Teorema 2.11: q = qp + Cᵀt, (C R Cᵀ) t = −C R qp
    G = C @ np.diag(r) @ C.T
    t = np.linalg.solve(G, -C @ np.diag(r) @ xp)
    q = xp + C.T @ t
    out.update({"libres": [c + 1 for c in libres], "pivotes": [c + 1 for c in piv], "qp": xp.tolist(), "base": C.tolist(),
                "G": G.tolist(), "t": t.tolist(), "q_mallas": q.tolist(), "cierres": (C @ (r * q)).tolist(),
                "autovalores_G": np.linalg.eigvalsh(G).tolist()})
    if mostrar:
        print("Forma escalonada reducida [A|b]:")
        for fila in E:
            print("  [" + " ".join(f"{str(x):>6}" for x in fila) + " ]")
        print("Variables libres:", ", ".join(f"q{c + 1}" for c in libres))
        print("Solución particular q_p =", xp)
        for l, v in enumerate(base):
            print(f"Vector de malla c{l + 1} =", v.astype(int))
        print("G_R = C R Cᵀ =\n", np.round(G, 6))
        print("t =", np.round(t, 6))
        print("q (mallas) =", np.round(q, 2), "L/s")
        print("Cierres de malla C R q =", np.round(C @ (r * q), 12))
        print("Autovalores de G_R:", np.round(np.linalg.eigvalsh(G), 6), "(todos > 0: definida positiva)")
    return out


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--esc", default="actual", choices=list(ESCENARIOS))
    a = ap.parse_args()
    analizar(a.esc)
