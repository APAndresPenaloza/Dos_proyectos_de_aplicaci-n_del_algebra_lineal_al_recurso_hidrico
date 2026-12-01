/* ============================================================================
   formato.js — Números en formato colombiano (coma decimal) y LaTeX de
   matrices y vectores para KaTeX.
   ========================================================================== */
(function (raiz) {
  'use strict';
  const limpiar = x => (Math.abs(x) < 5e-13 ? 0 : x);
  /** Número con d decimales, coma decimal y espacio fino de miles. */
  function num(x, d = 2, { recortar = false } = {}) {
    if (x === null || x === undefined || Number.isNaN(x)) return '—';
    if (!Number.isFinite(x)) return x > 0 ? '∞' : '−∞';
    x = limpiar(x);
    let s = Math.abs(x).toFixed(d);
    if (recortar && s.includes('.')) s = s.replace(/0+$/, '').replace(/\.$/, '');
    let [ent, dec] = s.split('.');
    if (ent.length > 4) ent = ent.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    const signo = x < 0 && Number(s) !== 0 ? '−' : '';
    return signo + ent + (dec ? ',' + dec : '');
  }
  /** Número para LaTeX (coma decimal sin espacio extra: {,}). */
  function tnum(x, d = 2, opc) {
    return num(x, d, opc).replace('−', '-').replace(',', '{,}').replace(/ /g, '\\,');
  }
  /** Matriz en LaTeX; marca opcional por celda (función que devuelve color). */
  function tmat(M, d = 2, { corchete = 'bmatrix', color, recortar = true, aumentada = 0 } = {}) {
    const cols = M[0].length;
    const cuerpo = M.map((f, i) => f.map((x, j) => {
      const s = typeof x === 'string' ? x : tnum(x, d, { recortar });
      const c = color && color(i, j);
      return c ? `\\textcolor{${c}}{${s}}` : s;
    }).join(' & ')).join(' \\\\ ');
    if (aumentada) {
      const spec = 'r'.repeat(cols - aumentada) + '|' + 'r'.repeat(aumentada);
      return `\\left[\\begin{array}{${spec}}${cuerpo}\\end{array}\\right]`;
    }
    return `\\begin{${corchete}}${cuerpo}\\end{${corchete}}`;
  }
  const tvec = (v, d = 2, opc = {}) => tmat(v.map(x => [x]), d, opc);
  /** Vector en fila con paréntesis: (a; b; c). */
  const tfila = (v, d = 2, opc) => '(' + v.map(x => tnum(x, d, opc)).join(';\\ ') + ')';
  const fila = (v, d = 2, opc) => '(' + v.map(x => num(x, d, opc)).join('; ') + ')';

  /** Representa con KaTeX si está disponible; si no, deja el texto plano. */
  function K(el, tex, display = false) {
    if (!el) return;
    if (raiz.katex) {
      try { raiz.katex.render(tex, el, { displayMode: display, throwOnError: false, strict: 'ignore', trust: false }); return; } catch (e) { /* sigue */ }
    }
    el.textContent = tex;
  }
  /** HTML con fórmulas: reemplaza $…$ y $$…$$ por KaTeX. */
  function html(s) {
    if (!raiz.katex) return s;
    return s.replace(/\$\$([\s\S]+?)\$\$/g, (_, t) => raiz.katex.renderToString(t, { displayMode: true, throwOnError: false, strict: 'ignore' }))
      .replace(/\$([^$]+?)\$/g, (_, t) => raiz.katex.renderToString(t, { displayMode: false, throwOnError: false, strict: 'ignore' }));
  }
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const sub = n => String(n).split('').map(c => '₀₁₂₃₄₅₆₇₈₉'[+c] || c).join('');

  raiz.FMT = { num, tnum, tmat, tvec, tfila, fila, K, html, esc, sub, limpiar };
  if (typeof module !== 'undefined') module.exports = raiz.FMT;
})(typeof window !== 'undefined' ? window : globalThis);
