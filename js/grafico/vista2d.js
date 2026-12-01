/* ============================================================================
   vista2d.js — Motor gráfico 2D (Canvas)
   ----------------------------------------------------------------------------
   Lienzo con coordenadas de mundo, zoom con la rueda, arrastre para desplazar,
   «Encuadrar», alta densidad de píxeles y utilidades de dibujo para el visor
   oscuro: rejilla, flechas, etiquetas con recuadro y elementos «tocables»
   (para la información al pasar el cursor).
   ========================================================================== */
(function (raiz) {
  'use strict';

  class Vista2D {
    constructor(contenedor) {
      this.cont = contenedor;
      this.canvas = document.createElement('canvas');
      this.canvas.setAttribute('role', 'img');
      contenedor.appendChild(this.canvas);
      this.ctx = this.canvas.getContext('2d');
      this.esc = 1; this.ox = 0; this.oy = 0;       // pantalla = mundo·esc + o
      this.invY = false;                              // true: y del mundo hacia arriba
      this.caja = [0, 0, 100, 100];
      this.tocables = [];
      this.alTocar = null; this.alArrastrarPunto = null;
      this._eventos();
      this.redimensionar();
      if (raiz.ResizeObserver) new ResizeObserver(() => this.redimensionar()).observe(contenedor);
    }
    redimensionar() {
      const r = raiz.devicePixelRatio || 1, b = this.cont.getBoundingClientRect();
      if (!b.width || !b.height) return;
      const cambio = Math.abs(b.width - (this.w || 0)) > 1 || Math.abs(b.height - (this.h || 0)) > 1;
      this.w = b.width; this.h = b.height; this.dpr = r;
      this.canvas.width = Math.round(b.width * r); this.canvas.height = Math.round(b.height * r);
      if (cambio) this.encuadrar();
    }
    /** Fija la caja de mundo [x0, y0, x1, y1] y los márgenes de pantalla [arriba, derecha, abajo, izquierda]. */
    fijarCaja(caja, margen = [150, 40, 100, 40], invY = false) { this.caja = caja; this.margen = margen; this.invY = invY; this.encuadrar(); }
    encuadrar() {
      const [x0, y0, x1, y1] = this.caja; let [mt, mr, mb, ml] = this.margen || [40, 40, 40, 40];
    if (this.w < 640 && mt + mb > 60) { mt = 130; mb = 112; mr = Math.min(mr, 8); ml = Math.min(ml, 8); }
      const W = Math.max(50, this.w - ml - mr), H = Math.max(50, this.h - mt - mb);
      this.esc = Math.min(W / (x1 - x0 || 1), H / (y1 - y0 || 1));
      const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
      this.ox = ml + W / 2 - cx * this.esc;
      this.oy = mt + H / 2 - (this.invY ? -cy : cy) * this.esc;
    }
    P(x, y) { return [x * this.esc + this.ox, (this.invY ? -y : y) * this.esc + this.oy]; }
    M(px, py) { return [(px - this.ox) / this.esc, ((py - this.oy) / this.esc) * (this.invY ? -1 : 1)]; }
    iniciar() {
      const c = this.ctx; c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); c.clearRect(0, 0, this.w, this.h);
      this.tocables = [];
      return c;
    }
    _eventos() {
      const cv = this.canvas; let arr = null;
      const pos = e => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
      cv.addEventListener('wheel', e => {
        e.preventDefault();
        const [px, py] = pos(e), f = Math.exp(-e.deltaY * 0.0015), [mx, my] = this.M(px, py);
        this.esc *= f; const [nx, ny] = this.P(mx, my); this.ox += px - nx; this.oy += py - ny;
      }, { passive: false });
      cv.addEventListener('pointerdown', e => {
        const p = pos(e), t = this.tocar(p);
        if (t && t.arrastrable && this.alArrastrarPunto) arr = { modo: 'punto', t };
        else arr = { modo: 'mover', p, ox: this.ox, oy: this.oy };
        cv.setPointerCapture(e.pointerId); cv.classList.add('arrastrando');
      });
      cv.addEventListener('pointermove', e => {
        const p = pos(e);
        if (arr && arr.modo === 'mover') { this.ox = arr.ox + p[0] - arr.p[0]; this.oy = arr.oy + p[1] - arr.p[1]; }
        else if (arr && arr.modo === 'punto') this.alArrastrarPunto(arr.t, this.M(p[0], p[1]));
        else if (this.alTocar) this.alTocar(this.tocar(p), p);
      });
      const fin = e => { arr = null; cv.classList.remove('arrastrando'); try { cv.releasePointerCapture(e.pointerId); } catch (_) { /* nada */ } };
      cv.addEventListener('pointerup', fin); cv.addEventListener('pointercancel', fin);
      cv.addEventListener('pointerleave', () => { if (this.alTocar && !arr) this.alTocar(null); });
      cv.addEventListener('dblclick', () => this.encuadrar());
    }
    tocar([px, py]) {
      let mejor = null, d = Infinity;
      for (const t of this.tocables) {
        const dd = t.tipo === 'seg' ? distSeg(px, py, t.a, t.b) : Math.hypot(px - t.x, py - t.y);
        if (dd <= (t.r || 10) && dd < d) { d = dd; mejor = t; }
      }
      return mejor;
    }
    registrar(t) { this.tocables.push(t); }

    // ------------------------------------------------------------ dibujo
    rejilla(paso = 50, color = 'rgba(160,200,220,0.07)') {
      const c = this.ctx, [x0, y0] = this.M(0, 0), [x1, y1] = this.M(this.w, this.h);
      let p = paso; while (p * this.esc < 24) p *= 2; while (p * this.esc > 120) p /= 2;
      c.save(); c.strokeStyle = color; c.lineWidth = 1; c.beginPath();
      for (let x = Math.floor(Math.min(x0, x1) / p) * p; x <= Math.max(x0, x1); x += p) { const [sx] = this.P(x, 0); c.moveTo(sx, 0); c.lineTo(sx, this.h); }
      for (let y = Math.floor(Math.min(y0, y1) / p) * p; y <= Math.max(y0, y1); y += p) { const [, sy] = this.P(0, y); c.moveTo(0, sy); c.lineTo(this.w, sy); }
      c.stroke(); c.restore();
      return p;
    }
    flecha(a, b, { color = '#fff', ancho = 2, punta = 10, guion = null, alfa = 1 } = {}) {
      const c = this.ctx, [x0, y0] = a, [x1, y1] = b, ang = Math.atan2(y1 - y0, x1 - x0);
      c.save(); c.globalAlpha = alfa; c.strokeStyle = color; c.fillStyle = color; c.lineWidth = ancho; c.lineCap = 'round';
      if (guion) c.setLineDash(guion);
      c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1 - Math.cos(ang) * punta * 0.6, y1 - Math.sin(ang) * punta * 0.6); c.stroke();
      c.setLineDash([]); c.beginPath(); c.moveTo(x1, y1);
      c.lineTo(x1 - punta * Math.cos(ang - 0.42), y1 - punta * Math.sin(ang - 0.42));
      c.lineTo(x1 - punta * Math.cos(ang + 0.42), y1 - punta * Math.sin(ang + 0.42)); c.closePath(); c.fill();
      c.restore();
    }
    /** Etiqueta con recuadro oscuro; borde de color opcional. */
    etiqueta(x, y, texto, { borde = 'rgba(255,255,255,.22)', fondo = 'rgba(13,33,50,.88)', color = '#fff', tam = 12, peso = 500, alin = 'center', base = 'middle', sub = null, colorSub = '#9fb6c4' } = {}) {
      const c = this.ctx; c.save();
      c.font = `${peso} ${tam}px Barlow, system-ui, sans-serif`;
      const w1 = c.measureText(texto).width; let w2 = 0;
      if (sub) { c.font = `400 ${tam - 1}px Barlow, system-ui, sans-serif`; w2 = c.measureText(' ' + sub).width; }
      const W = w1 + w2 + 12, H = tam + 8;
      let bx = alin === 'center' ? x - W / 2 : alin === 'right' ? x - W : x;
      let by = base === 'middle' ? y - H / 2 : base === 'bottom' ? y - H : y;
      c.fillStyle = fondo; c.strokeStyle = borde; c.lineWidth = 1;
      redondo(c, bx, by, W, H, 4); c.fill(); c.stroke();
      c.fillStyle = color; c.textBaseline = 'middle'; c.font = `${peso} ${tam}px Barlow, system-ui, sans-serif`; c.fillText(texto, bx + 6, by + H / 2 + 0.5);
      if (sub) { c.fillStyle = colorSub; c.font = `400 ${tam - 1}px Barlow, system-ui, sans-serif`; c.fillText(' ' + sub, bx + 6 + w1, by + H / 2 + 0.5); }
      c.restore();
      return [bx, by, W, H];
    }
    texto(x, y, s, { color = '#9fb6c4', tam = 12, peso = 400, alin = 'left', base = 'alphabetic', fuente = 'Barlow' } = {}) {
      const c = this.ctx; c.save(); c.fillStyle = color; c.font = `${peso} ${tam}px ${fuente}, system-ui, sans-serif`; c.textAlign = alin; c.textBaseline = base; c.fillText(s, x, y); c.restore();
    }
  }

  function redondo(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function distSeg(px, py, a, b) {
    const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy || 1;
    const s = Math.max(0, Math.min(1, ((px - a[0]) * dx + (py - a[1]) * dy) / L));
    return Math.hypot(px - a[0] - s * dx, py - a[1] - s * dy);
  }

  raiz.Vista2D = Vista2D;
  raiz.redondo = redondo;
})(typeof window !== 'undefined' ? window : globalThis);
