"""
Proyecto 2 · Remoción de DBO₅ en lagunas de estabilización interconectadas.

Reproduce los ejemplos 3.9 a 3.12 y la Tabla 1 de la guía. Uso:

    python proyecto2_lagunas.py                 # caso base y Tabla 1
    python proyecto2_lagunas.py --r 0.5         # otro escenario
    python proyecto2_lagunas.py --grafica       # Cₑ frente a r (requiere matplotlib)
"""
from __future__ import annotations

import argparse

import numpy as np

V = np.array([110 * 50 * 2.5, 133 * 54 * 1.5, 133 * 54 * 1.5])   # Supuesto 2.1 (b)
E = np.array([0.89, 0.59, 0.62])                                  # Correa Restrepo (2008)
Q_CAL = 34.5                                                      # L/s
C0 = 250.7                                                        # mg/L, Supuesto 2.1 (c)


def calibrar(alfa: float = 0.5):
    """Ejemplo 3.9."""
    beta = np.array([E[0] / (1 - E[0]), alfa * E[1] / (1 - E[1]), (1 - alfa) * E[2] / (1 - E[2])])
    k = beta * Q_CAL * 86.4 / V
    return beta, k


def matriz(r: float, a: float, b) -> np.ndarray:
    return np.array([[1 + r + b[0], -r * a, -r * (1 - a)],
                     [-a * (1 + r), a * (1 + r) + b[1], 0.0],
                     [-(1 - a) * (1 + r), 0.0, (1 - a) * (1 + r) + b[2]]])


def modelo(r=0.0, alfa=0.5, Q=Q_CAL, fk=1.0, c0=C0, W=0.0, Wj=2):
    _, k = calibrar()
    Qd = Q * 86.4
    beta = k * fk * V / Qd
    M = matriz(r, alfa, beta)
    w = np.array([c0, 0.0, 0.0])
    if W:
        w[Wj - 1] += W * 1000 / Qd
    c = np.linalg.solve(M, w)
    Ce = alfa * c[1] + (1 - alfa) * c[2]
    return {"M": M, "w": w, "det": np.linalg.det(M), "inv": np.linalg.inv(M), "c": c, "Ce": Ce, "E": 1 - Ce / c0, "beta": beta, "k": k * fk}


def cramer(M, w):
    D = np.linalg.det(M)
    dets = []
    for i in range(3):
        Mi = M.copy()
        Mi[:, i] = w
        dets.append(np.linalg.det(Mi))
    return D, np.array(dets), np.array(dets) / D


TABLA1 = [("Base (r = 0, α = 0,5)", {}), ("Recirculación r = 0,5", {"r": 0.5}), ("Recirculación r = 1", {"r": 1}),
          ("Reparto desigual α = 0,7", {"alfa": 0.7}), ("Caudal de diseño 62,35 L/s", {"Q": 62.35}), ("kᵢ reducidas 30 %", {"fk": 0.7})]


def tabla1():
    filas = []
    for nombre, p in TABLA1:
        m = modelo(**p)
        filas.append({"escenario": nombre, "det": m["det"], "c": m["c"].tolist(), "Ce": m["Ce"], "E": 100 * m["E"]})
    return filas


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--r", type=float, default=0.0)
    ap.add_argument("--alfa", type=float, default=0.5)
    ap.add_argument("--Q", type=float, default=Q_CAL)
    ap.add_argument("--grafica", action="store_true")
    a = ap.parse_args()
    beta, k = calibrar()
    print("=== Proyecto 2 · Lagunas de Santa Fe de Antioquia ===")
    print("β =", np.round(beta, 4), " k =", np.round(k, 3), "d⁻¹  (Ejemplo 3.9)")
    m = modelo(a.r, a.alfa, a.Q)
    np.set_printoptions(precision=4, suppress=True)
    print("M =\n", m["M"])
    print(f"det M = {m['det']:.4f}")
    D, dets, x = cramer(m["M"], m["w"])
    print("Cramer: det Mᵢ =", np.round(dets, 2), " C =", np.round(x, 2), "mg/L")
    print("M⁻¹ =\n", m["inv"], "\n  (todas las entradas ≥ 0: Teorema 3.7)")
    print(f"Cₑ = {m['Ce']:.2f} mg/L, E = {100 * m['E']:.2f} %")
    mv = modelo(W=50, Wj=2)
    print("Ejemplo 3.12 · vertimiento de 50 kg/d en la laguna 2: ΔC =", np.round(mv["c"] - modelo()["c"], 3))
    print("\nTabla 1")
    for f in tabla1():
        print(f"  {f['escenario']:<28} det = {f['det']:6.2f}  C = {np.round(f['c'], 2)}  Cₑ = {f['Ce']:6.2f}  E = {f['E']:.2f} %")
    if a.grafica:
        import matplotlib.pyplot as plt
        rs = np.linspace(0, 2, 101)
        plt.plot(rs, [modelo(r=x)["Ce"] for x in rs], label="Cₑ")
        plt.xlabel("recirculación r"); plt.ylabel("DBO₅ (mg/L)"); plt.legend(); plt.grid(alpha=.3)
        plt.title("Efluente frente a la recirculación"); plt.savefig("ce_vs_r.png", dpi=150); print("Gráfica guardada en ce_vs_r.png")
