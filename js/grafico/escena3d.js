/* ============================================================================
   escena3d.js — Motor gráfico 3D (three.js r128)
   ----------------------------------------------------------------------------
   El grupo «mundo» está girado para que las coordenadas matemáticas (x, y, z)
   tengan z hacia arriba (sistema derecho). Ofrece ejes con marcas, rejilla,
   flechas gruesas, paralelepípedos (imagen del cubo unitario), superficies
   z = f(x, y), poliedros convexos, etiquetas HTML y vistas predefinidas.
   ========================================================================== */
(function (raiz) {
  'use strict';
  const THREE = raiz.THREE;

  class Escena3D {
    constructor(contenedor) {
      this.cont = contenedor;
      this.ok = false;
      try {
        this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
      } catch (e) { this.error = e; return; }
      this.ok = true;
      this.renderer.setPixelRatio(Math.min(2, raiz.devicePixelRatio || 1));
      contenedor.appendChild(this.renderer.domElement);
      this.css = new THREE.CSS2DRenderer();
      Object.assign(this.css.domElement.style, { position: 'absolute', inset: '0', pointerEvents: 'none' });
      contenedor.appendChild(this.css.domElement);
      this.scene = new THREE.Scene();
      this.camera = new THREE.PerspectiveCamera(40, 1, 0.01, 5000);
      this.controls = new THREE.OrbitControls(this.camera, this.renderer.domElement);
      this.controls.enableDamping = true; this.controls.dampingFactor = 0.08;
      this.scene.add(new THREE.AmbientLight(0xffffff, 0.62));
      const sol = new THREE.DirectionalLight(0xffffff, 0.75); sol.position.set(3, 8, 5); this.scene.add(sol);
      const rel = new THREE.DirectionalLight(0x9fd8ff, 0.25); rel.position.set(-5, 2, -4); this.scene.add(rel);
      this.mundo = new THREE.Group(); this.mundo.rotation.x = -Math.PI / 2; this.scene.add(this.mundo);
      this.caja = { min: [-1, -1, -1], max: [1, 1, 1] };
      this.redimensionar();
      if (raiz.ResizeObserver) new ResizeObserver(() => this.redimensionar()).observe(contenedor);
    }
    redimensionar() {
      if (!this.ok) return;
      const b = this.cont.getBoundingClientRect(); if (!b.width || !b.height) return;
      this.renderer.setSize(b.width, b.height); this.css.setSize(b.width, b.height);
      this.camera.aspect = b.width / b.height; this.camera.updateProjectionMatrix();
    }
    /** Coordenadas matemáticas → coordenadas de three (para cámara y objetivo). */
    aThree([x, y, z]) { return new THREE.Vector3(x, z, -y); }
    limpiar() {
      if (!this.ok) return;
      const borrar = o => { o.children.slice().forEach(borrar); if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach(m => m.dispose()); if (o.element && o.element.remove) o.element.remove(); };
      this.mundo.children.slice().forEach(h => { borrar(h); this.mundo.remove(h); });
    }
    grupo() { const g = new THREE.Group(); this.mundo.add(g); return g; }
    cuadro() { if (!this.ok) return; this.controls.update(); this.renderer.render(this.scene, this.camera); this.css.render(this.scene, this.camera); }

    /** Vistas: perspectiva, planta (desde +z), frente (desde −y), lateral (desde +x). */
    vista(nombre = 'perspectiva', caja = this.caja) {
      if (!this.ok) return;
      this.caja = caja; this.nombreVista = nombre;
      const c = caja.min.map((a, i) => (a + caja.max[i]) / 2);
      const R = 0.5 * Math.hypot(...caja.max.map((b, i) => b - caja.min[i])) || 1;
      const d = (R / Math.sin((this.camera.fov * Math.PI) / 360)) * 0.9 * Math.max(1, 0.85 / (this.camera.aspect || 1));
      const dir = { perspectiva: [1.0, -1.25, 0.9], planta: [0, -0.02, 1], frente: [0, -1, 0.12], lateral: [1, 0, 0.12] }[nombre] || [1, -1.2, 0.9];
      const n = Math.hypot(...dir), pos = c.map((x, i) => x + (dir[i] / n) * d);
      this.camera.position.copy(this.aThree(pos)); this.controls.target.copy(this.aThree(c));
      this.camera.up.set(0, 1, 0); this.controls.update();
    }

    // ---------------------------------------------------------- primitivas
    v(p) { return new THREE.Vector3(p[0], p[1], p[2] || 0); }
    etiqueta(padre, texto, p, clase = '') {
      const div = document.createElement('div'); div.className = 'etiqueta3d ' + clase; div.innerHTML = texto;
      const o = new THREE.CSS2DObject(div); o.position.copy(this.v(p)); padre.add(o); return o;
    }
    linea(padre, puntos, color = 0xffffff, { opacidad = 1, guion = null } = {}) {
      const g = new THREE.BufferGeometry().setFromPoints(puntos.map(p => this.v(p)));
      const m = guion ? new THREE.LineDashedMaterial({ color, dashSize: guion[0], gapSize: guion[1], transparent: opacidad < 1, opacity: opacidad }) : new THREE.LineBasicMaterial({ color, transparent: opacidad < 1, opacity: opacidad });
      const l = new THREE.Line(g, m); if (guion) l.computeLineDistances(); padre.add(l); return l;
    }
    tubo(padre, puntos, color, radio = 0.02, opacidad = 1) {
      if (puntos.length < 2) return null;
      const curva = new THREE.CatmullRomCurve3(puntos.map(p => this.v(p)), false, 'catmullrom', 0);
      const g = new THREE.TubeGeometry(curva, Math.max(8, puntos.length * 3), radio, 10, false);
      const m = new THREE.MeshStandardMaterial({ color, roughness: 0.45, metalness: 0.05, transparent: opacidad < 1, opacity: opacidad });
      const o = new THREE.Mesh(g, m); padre.add(o); return o;
    }
    flecha(padre, a, b, color = 0xffffff, { radio = 0.018, punta = 0.09, opacidad = 1 } = {}) {
      const A = this.v(a), B = this.v(b), dir = new THREE.Vector3().subVectors(B, A), L = dir.length();
      const g = new THREE.Group(); padre.add(g);
      if (L < 1e-9) return g;
      const pl = Math.min(punta, L * 0.4), mat = new THREE.MeshStandardMaterial({ color, roughness: 0.4, transparent: opacidad < 1, opacity: opacidad });
      const cil = new THREE.Mesh(new THREE.CylinderGeometry(radio, radio, L - pl, 12), mat);
      const cono = new THREE.Mesh(new THREE.ConeGeometry(radio * 2.6, pl, 16), mat);
      cil.position.y = (L - pl) / 2; cono.position.y = L - pl / 2;
      g.add(cil, cono); g.position.copy(A);
      g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
      return g;
    }
    esfera(padre, p, color = 0xffffff, radio = 0.04) {
      const o = new THREE.Mesh(new THREE.SphereGeometry(radio, 20, 14), new THREE.MeshStandardMaterial({ color, roughness: 0.35, emissive: color, emissiveIntensity: 0.25 }));
      o.position.copy(this.v(p)); padre.add(o); return o;
    }
    /** Ejes con marcas: rangos [[x0,x1],[y0,y1],[z0,z1]], nombres y pasos. */
    ejes(padre, rangos, nombres = ['x', 'y', 'z'], pasos = [1, 1, 1], { formato = x => String(x), color = 0x9fb6c4, origen = [0, 0, 0] } = {}) {
      const g = new THREE.Group(); padre.add(g);
      rangos.forEach(([a, b], i) => {
        const p0 = origen.slice(), p1 = origen.slice(); p0[i] = a; p1[i] = b;
        this.linea(g, [p0, p1], color, { opacidad: 0.8 });
        const pe = origen.slice(); pe[i] = b + (b - a) * 0.06;
        this.etiqueta(g, nombres[i], pe, 'eje');
        const paso = pasos[i]; if (!paso) return;
        const tam = Math.max(...rangos.map(r => r[1] - r[0])) * 0.012;
        for (let v = Math.ceil(a / paso) * paso; v <= b + 1e-9; v += paso) {
          if (Math.abs(v - origen[i]) < 1e-9) continue;
          const q = origen.slice(); q[i] = v; const q2 = q.slice(); q2[(i + 1) % 3] += tam; const q3 = q.slice(); q3[(i + 1) % 3] -= tam;
          this.linea(g, [q2, q3], color, { opacidad: 0.7 });
          const qe = q.slice(); qe[(i + 1) % 3] -= tam * 4; qe[(i + 2) % 3] -= tam * 2;
          this.etiqueta(g, formato(v), qe, 'eje');
        }
      });
      return g;
    }
    rejilla(padre, [x0, x1], [y0, y1], paso, z = 0, color = 0x5d8aa3, opacidad = 0.22) {
      const pts = [];
      for (let x = Math.ceil(x0 / paso) * paso; x <= x1 + 1e-9; x += paso) pts.push([x, y0, z], [x, y1, z]);
      for (let y = Math.ceil(y0 / paso) * paso; y <= y1 + 1e-9; y += paso) pts.push([x0, y, z], [x1, y, z]);
      const g = new THREE.BufferGeometry().setFromPoints(pts.map(p => this.v(p)));
      const l = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color, transparent: true, opacity: opacidad })); padre.add(l); return l;
    }
    /** Imagen del cubo unitario por la matriz T (3×3): caras translúcidas y aristas. */
    paralelepipedo(padre, T, color = 0xf47230, { opacidad = 0.28, escala = 1, origen = [0, 0, 0] } = {}) {
      const g = new THREE.Group(); padre.add(g);
      const vert = [];
      for (let k = 0; k < 8; k++) { const e = [k & 1, (k >> 1) & 1, (k >> 2) & 1]; vert.push(T.map(f => (f[0] * e[0] + f[1] * e[1] + f[2] * e[2]) * escala).map((x, i) => x + origen[i])); }
      const caras = [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]];
      const pos = [];
      caras.forEach(([a, b, c, d]) => { [a, b, c, a, c, d].forEach(i => pos.push(...vert[i])); });
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals();
      g.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, transparent: true, opacity: opacidad, side: THREE.DoubleSide, depthWrite: false, roughness: 0.6 })));
      const aristas = [[0, 1], [1, 3], [3, 2], [2, 0], [4, 5], [5, 7], [7, 6], [6, 4], [0, 4], [1, 5], [2, 6], [3, 7]], pa = [];
      aristas.forEach(([a, b]) => pa.push(this.v(vert[a]), this.v(vert[b])));
      g.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pa), new THREE.LineBasicMaterial({ color })));
      return g;
    }
    /** Superficie z = f(x, y) coloreada por altura. */
    superficie(padre, f, [x0, x1], [y0, y1], n = 60, { colores = [0x1b4f8a, 0x00a888, 0xf2d36b, 0xf47230], escalaZ = 1, zMin, zMax, opacidad = 0.88, malla = true } = {}) {
      const g = new THREE.Group(); padre.add(g);
      const pos = [], col = [], idx = [], Z = [];
      for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n, y = y0 + ((y1 - y0) * j) / n; Z.push(f(x, y)); }
      const zmn = zMin ?? Math.min(...Z), zmx = zMax ?? Math.max(...Z);
      const pal = colores.map(c => new THREE.Color(c)), tmp = new THREE.Color();
      for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
        const k = j * (n + 1) + i, x = x0 + ((x1 - x0) * i) / n, y = y0 + ((y1 - y0) * j) / n;
        pos.push(x, y, Z[k] * escalaZ);
        const s = Math.max(0, Math.min(1, (Z[k] - zmn) / (zmx - zmn || 1))) * (pal.length - 1), a = Math.min(pal.length - 2, Math.floor(s));
        tmp.copy(pal[a]).lerp(pal[a + 1], s - a); col.push(tmp.r, tmp.g, tmp.b);
      }
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + 1, c = a + n + 1, d = c + 1; idx.push(a, b, d, a, d, c); }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(idx); geo.computeVertexNormals();
      g.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: opacidad < 1, opacity: opacidad, roughness: 0.7, depthWrite: opacidad >= 1 })));
      if (malla) {
        const lp = [], paso = Math.max(1, Math.round(n / 12));
        for (let j = 0; j <= n; j += paso) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; lp.push(pos[3 * a], pos[3 * a + 1], pos[3 * a + 2], pos[3 * a + 3], pos[3 * a + 4], pos[3 * a + 5]); }
        for (let i = 0; i <= n; i += paso) for (let j = 0; j < n; j++) { const a = j * (n + 1) + i, b = a + n + 1; lp.push(pos[3 * a], pos[3 * a + 1], pos[3 * a + 2], pos[3 * b], pos[3 * b + 1], pos[3 * b + 2]); }
        const gl = new THREE.BufferGeometry(); gl.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
        g.add(new THREE.LineSegments(gl, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.18 })));
      }
      return g;
    }
    /** Poliedro convexo a partir de sus vértices. */
    poliedro(padre, vertices, color = 0x00a888, opacidad = 0.25) {
      const g = new THREE.Group(); padre.add(g);
      if (vertices.length < 4 || !THREE.ConvexGeometry) return g;
      const geo = new THREE.ConvexGeometry(vertices.map(p => this.v(p)));
      g.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, transparent: true, opacity: opacidad, side: THREE.DoubleSide, depthWrite: false })));
      g.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 1), new THREE.LineBasicMaterial({ color })));
      vertices.forEach(p => this.esfera(g, p, color, 0.01 * this.escalaPuntos()));
      return g;
    }
    escalaPuntos() { return Math.max(...this.caja.max.map((b, i) => b - this.caja.min[i])); }
    captura() { this.cuadro(); return this.renderer.domElement.toDataURL('image/png'); }
  }

  raiz.Escena3D = Escena3D;
})(typeof window !== 'undefined' ? window : globalThis);
