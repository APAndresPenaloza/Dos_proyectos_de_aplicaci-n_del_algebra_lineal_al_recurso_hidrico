"""
Validación cruzada Python – JavaScript.

Compara los resultados de los scripts de Python con los del motor JavaScript
del simulador (datos/resultados_js.json, generado con
`node pruebas/exportar_resultados.js`) y guarda datos/validacion_cruzada.json.
"""
from __future__ import annotations

import json
from pathlib import Path

import numpy as np

import proyecto1_macrorred as p1
import proyecto2_lagunas as p2

RAIZ = Path(__file__).resolve().parent.parent


def main():
    js = json.loads((RAIZ / "datos" / "resultados_js.json").read_text(encoding="utf-8"))
    casos = []

    def comparar(nombre, a, b):
        d = float(np.max(np.abs(np.asarray(a, dtype=float) - np.asarray(b, dtype=float))))
        casos.append({"caso": nombre, "diferencia": d, "ok": d < 1e-9})

    for esc in ["actual", "pozos"]:
        py = p1.analizar(esc, mostrar=False)
        j = js["p1"][esc]
        comparar(f"P1 {esc}: q_p", py["qp"], j["qp"])
        comparar(f"P1 {esc}: G_R", py["G"], j["G"])
        comparar(f"P1 {esc}: q por mallas", py["q_mallas"], j["q"])
    for i, f in enumerate(p2.tabla1()):
        j = js["p2"]["tabla1"][i]
        comparar(f"P2 Tabla 1 · {f['escenario']}: det y C", [f["det"], *f["c"]], [j["det"], *j["c"]])
    m = p2.modelo(r=0.5)
    comparar("P2 r = 0,5: M⁻¹", m["inv"], js["p2"]["inv_r05"])
    out = {"casos": casos, "maxima_diferencia": max(c["diferencia"] for c in casos), "todos_ok": all(c["ok"] for c in casos)}
    (RAIZ / "datos" / "validacion_cruzada.json").write_text(json.dumps(out, indent=2, ensure_ascii=False), encoding="utf-8")
    for c in casos:
        print(f"{'✓' if c['ok'] else '✗'} {c['caso']:<55} diferencia {c['diferencia']:.1e}")
    print(f"\nMáxima diferencia: {out['maxima_diferencia']:.1e} · {'todas correctas' if out['todos_ok'] else 'hay diferencias'}")


if __name__ == "__main__":
    main()
