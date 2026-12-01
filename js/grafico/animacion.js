/* ============================================================================
   animacion.js — Motor de animación
   ----------------------------------------------------------------------------
   Animador: recorre un parámetro τ ∈ [0, tramos]; cada tramo dura
   DURACION/velocidad segundos con suavizado cúbico. Respeta «reducir
   movimiento» (salta al final). Partículas de flujo sobre polilíneas:
   velocidad ∝ caudal, el signo del caudal da el sentido.
   ========================================================================== */
(function (raiz) {
  'use strict';
  const suave = x => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  const reducido = () => !!(raiz.matchMedia && raiz.matchMedia('(prefers-reduced-motion: reduce)').matches);

  class Animador {
    constructor() { this.tramos = 1; this.t = 1; this.velocidad = 1; this.activo = false; this.alAplicar = () => {}; this.alCambiar = () => {}; this._paso = this._paso.bind(this); this.lineal = false; }
    get duracion() { return Animador.DURACION / this.velocidad; }
    cargar(alAplicar, tramos = 1, t = tramos, { lineal = false } = {}) { this.pausar(); this.alAplicar = alAplicar; this.tramos = Math.max(1, tramos); this.lineal = lineal; this.ir(t); }
    fase(t) {
      const k = Math.min(Math.floor(t), this.tramos - 1), x = Math.max(0, Math.min(1, t - k));
      return { k, f: this.lineal ? x : suave(x), x, t, total: this.tramos };
    }
    ir(t) { this.t = Math.max(0, Math.min(this.tramos, t)); this.alAplicar(this.fase(this.t)); this.alCambiar(this); }
    reproducir(desde = 0, alTerminar) {
      this.alTerminar = alTerminar;
      if (reducido()) { this.ir(this.tramos); this.activo = false; this.alCambiar(this); if (alTerminar) alTerminar(); return; }
      this.t = desde; this.activo = true; this._ult = performance.now(); this.alCambiar(this); requestAnimationFrame(this._paso);
    }
    alternar() { if (this.activo) this.pausar(); else this.reproducir(this.t >= this.tramos - 1e-9 ? 0 : this.t); }
    pausar() { if (this.activo) { this.activo = false; this.alCambiar(this); } }
    _paso(ahora) {
      if (!this.activo) return;
      const dt = Math.min(0.1, Math.max(0, (ahora - this._ult) / 1000)); this._ult = ahora;
      this.ir(this.t + dt / this.duracion);
      if (this.t >= this.tramos) { this.activo = false; this.alCambiar(this); if (this.alTerminar) this.alTerminar(); return; }
      requestAnimationFrame(this._paso);
    }
  }
  Animador.DURACION = 4;

  /** Generador pseudoaleatorio reproducible. */
  function azar(semilla = 1) { let s = semilla % 2147483647 || 1; return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; }

  /** Partículas que recorren una polilínea (en coordenadas de mundo). */
  class Flujo {
    constructor(puntos, n = 40, semilla = 1) {
      const a = azar(semilla);
      this.n = n; this.q = 0; this.velocidad = 1;
      this.u = Float32Array.from({ length: n }, () => a());
      this.lado = Float32Array.from({ length: n }, () => a() - 0.5);
      this.fijar(puntos);
    }
    fijar(puntos) {
      this.p = puntos; this.seg = []; let L = 0;
      for (let i = 1; i < puntos.length; i++) { const l = Math.hypot(puntos[i][0] - puntos[i - 1][0], puntos[i][1] - puntos[i - 1][1]); this.seg.push(l); L += l; }
      this.L = L || 1;
    }
    /** avance en unidades de mundo por segundo = q · escala */
    paso(dt, escala) {
      const du = (this.q * escala * dt) / this.L;
      for (let i = 0; i < this.n; i++) this.u[i] = (((this.u[i] + du) % 1) + 1) % 1;
    }
    punto(u) {
      let d = u * this.L;
      for (let i = 0; i < this.seg.length; i++) {
        if (d <= this.seg[i] || i === this.seg.length - 1) {
          const s = this.seg[i] ? Math.min(1, d / this.seg[i]) : 0, A = this.p[i], B = this.p[i + 1];
          const tx = (B[0] - A[0]) / (this.seg[i] || 1), ty = (B[1] - A[1]) / (this.seg[i] || 1);
          return [A[0] + s * (B[0] - A[0]), A[1] + s * (B[1] - A[1]), -ty, tx];
        }
        d -= this.seg[i];
      }
      return [this.p[0][0], this.p[0][1], 0, 1];
    }
  }

  /** Bucle continuo de cuadros; se detiene si la pestaña está oculta. */
  function bucle(cuadro) {
    let ult = performance.now();
    const f = ahora => { const dt = Math.min(0.1, Math.max(0, (ahora - ult) / 1000)); ult = ahora; if (!(raiz.document && raiz.document.hidden)) cuadro(dt); requestAnimationFrame(f); };
    requestAnimationFrame(f);
  }

  /** Interpolación de colores hex. */
  function mezclarColor(c1, c2, f) {
    const a = parseInt(c1.slice(1), 16), b = parseInt(c2.slice(1), 16);
    const r = Math.round(((a >> 16) & 255) + ((((b >> 16) & 255) - ((a >> 16) & 255)) * f));
    const g = Math.round(((a >> 8) & 255) + ((((b >> 8) & 255) - ((a >> 8) & 255)) * f));
    const bl = Math.round((a & 255) + (((b & 255) - (a & 255)) * f));
    return '#' + ((1 << 24) | (r << 16) | (g << 8) | bl).toString(16).slice(1);
  }
  /** Escala secuencial de un tono (aguamarina) para concentraciones: f=0 limpio, f=1 cargado. */
  const ESCALA_DBO = ['#d9f4ee', '#9fe0d0', '#5fc4b0', '#c79a3b', '#8a5a12'];
  function colorDBO(f) {
    f = Math.max(0, Math.min(1, f));
    const k = Math.min(ESCALA_DBO.length - 2, Math.floor(f * (ESCALA_DBO.length - 1)));
    return mezclarColor(ESCALA_DBO[k], ESCALA_DBO[k + 1], f * (ESCALA_DBO.length - 1) - k);
  }

  raiz.ANIM = { suave, reducido, Animador, Flujo, bucle, azar, mezclarColor, colorDBO, ESCALA_DBO };
})(typeof window !== 'undefined' ? window : globalThis);
