// Cuadros de festejo con papelitos.
import { el, esc } from './ui.js';
const quieto = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
function papelitos(c) {
  if (quieto()) return; const x = c.getContext('2d'), W = c.width = innerWidth, H = c.height = innerHeight, col = ['#2B4FB3', '#0B8F86', '#E0A21B', '#D1495B', '#7C3AED', '#3FA34D'];
  const ps = Array.from({ length: 150 }, (_, i) => ({ x: Math.random() * W, y: -Math.random() * H * .9 - 20, v: 2 + Math.random() * 3.5, a: Math.random() * 6.3, g: (Math.random() - .5) * .2, w: 6 + Math.random() * 7, c: col[i % col.length] })); const t0 = performance.now();
  (function f(t) { if (!c.isConnected) return; x.clearRect(0, 0, W, H); let vivos = false; for (const p of ps) { p.y += p.v; p.x += Math.sin(p.y / 40 + p.a) * 1.2; p.a += p.g; if (p.y < H + 20) vivos = true; x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.fillStyle = p.c; x.fillRect(-p.w / 2, -p.w / 4, p.w, p.w / 2); x.restore(); } if (vivos && t - t0 < 9000) requestAnimationFrame(f); else x.clearRect(0, 0, W, H); })(t0);
}
// botones: [[texto, ruta o null]]
export function cuadro({ sello = '★', color = '', titulo, cuerpo, botones, fiesta = true }) {
  document.querySelector('dialog.fest')?.remove();
  const d = el(`<dialog class="fest" aria-labelledby="ft"${color ? ` style="--sello:${color}"` : ''}><div class="sello" aria-hidden="true">${sello}</div><h2 id="ft">${titulo}</h2>${cuerpo}<div class="bots">${botones.map(([t, r], i) => `<button class="${i ? 'mini' : 'pri'}" data-r="${esc(r ?? '')}">${t}</button>`).join('')}</div></dialog>`);
  if (fiesta) d.prepend(el('<canvas aria-hidden="true"></canvas>'));
  document.body.append(d); d.addEventListener('close', () => d.remove());
  d.querySelectorAll('button').forEach(b => b.onclick = () => { d.close(); if (b.dataset.r) location.hash = b.dataset.r; });
  d.showModal(); if (fiesta) papelitos(d.querySelector('canvas')); return d;
}
