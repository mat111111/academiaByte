/* GRÁFICOS — dibujados a mano en SVG, sin librerías.
   La idea de siempre: una escala convierte el dato en píxeles, y se dibuja una marca por dato.
   Un solo color por gráfico, porque cada uno muestra una sola cosa. */

function lindoMax(v) { if (v <= 5) return Math.max(1, Math.ceil(v)); const p = 10 ** Math.floor(Math.log10(v)); for (const m of [1, 2, 2.5, 5, 10]) if (v <= m * p) return m * p; return 10 * p; }

/* datos: [{x: etiqueta corta, v: número|null, d: texto del globo}] */
function graficar(el, {datos, tipo = 'barras', color = 'var(--tinte)', max, min = 0, meta, metaTxt, ejes, cada = 1}) {
  const W = Math.max(260, el.clientWidth), H = 190, izq = ejes ? 58 : 34, der = 6, arr = 16, aba = 24;
  const tope = max ?? lindoMax(Math.max(meta || 0, ...datos.map(d => d.v || 0)));
  const X = i => izq + (i + .5) * (W - izq - der) / datos.length, Y = v => arr + (1 - (v - min) / (tope - min)) * (H - arr - aba);
  const marcas = ejes || [min, (tope + min) / 2, tope].map(v => [v, dec(v, 1)]);
  let s = marcas.map(([v, t]) => `<line x1="${izq}" x2="${W - der}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--raya)"/><text x="${izq - 8}" y="${Y(v) + 4}" text-anchor="end">${e(t)}</text>`).join('');
  const an = Math.min(24, Math.max(3, (W - izq - der) / datos.length - 3));
  if (tipo === 'barras') s += datos.map((d, i) => { if (!d.v) return ''; const y = Y(d.v), h = Y(min) - y, r = Math.min(4, an / 2, h); return `<path fill="${color}" d="M${X(i) - an / 2} ${Y(min)}v${-(h - r)}q0 ${-r} ${r} ${-r}h${an - 2 * r}q${r} 0 ${r} ${r}v${h - r}z"/>`; }).join('');
  else {
    const con = datos.map((d, i) => d.v == null ? null : [X(i), Y(d.v)]), tramos = []; let act = [];
    con.forEach((p, i) => { if (p) { if (act.length && i - act.ult > 3) { tramos.push(act); act = []; } act.push(p); act.ult = i; } }); if (act.length) tramos.push(act);
    s += tramos.map(t => t.length > 1 ? `<path fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" d="M${t.map(p => p.map(n => n.toFixed(1)).join(' ')).join('L')}"/>` : '').join('');
    if (datos.length <= 31) s += con.map(p => p ? `<circle cx="${p[0]}" cy="${p[1]}" r="4.5" fill="${color}" stroke="var(--tarjeta)" stroke-width="2"/>` : '').join('');
  }
  if (meta) s += `<line x1="${izq}" x2="${W - der}" y1="${Y(meta)}" y2="${Y(meta)}" stroke="var(--tinta2)" stroke-width="1.500" stroke-dasharray="6 4"/>${metaTxt ? `<text x="${W - der}" y="${Y(meta) - 6}" text-anchor="end" class="ref">${e(metaTxt)}</text>` : ''}`;
  s += datos.map((d, i) => (datos.length - 1 - i) % cada ? '' : `<text x="${X(i)}" y="${H - 6}" text-anchor="middle">${e(d.x)}</text>`).join('');
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${e(el.dataset.t || 'Gráfico')}">${s}<line class="guia" y1="${arr}" y2="${H - aba}" stroke="var(--tinta3)" hidden/></svg><div class="globo" hidden></div>`;
  const svg = $('svg', el), globo = $('.globo', el), guia = $('.guia', el);
  const mover = ev => { const r = svg.getBoundingClientRect(), i = Math.max(0, Math.min(datos.length - 1, Math.floor(((ev.clientX - r.left) * W / r.width - izq) / ((W - izq - der) / datos.length))));
    globo.textContent = datos[i].d; globo.hidden = false; guia.removeAttribute('hidden'); guia.setAttribute('x1', X(i)); guia.setAttribute('x2', X(i));
    const m = globo.offsetWidth / 2, px = X(i) * r.width / W; globo.style.left = Math.max(m, Math.min(r.width - m, px)) + 'px'; };
  const salir = () => { globo.hidden = true; guia.setAttribute('hidden', ''); };
  svg.onpointermove = mover; svg.onpointerdown = mover; svg.onpointerleave = salir;
}

/* Datos inventados, sólo para mostrar cómo se ven las estadísticas cuando todavía no hay historia */
function diasDeEjemplo(n) {
  let s = 7; const az = () => (s = (s * 48271) % 2147483647) / 2147483647, ar = Object.keys(AREAS);
  return Array.from({length: n}, (_, i) => {
    const f = sumarDias(hoy(), i - n + 1), dow = deIso(f).getDay(), flojo = az() < .16, mov = !flojo && az() < .6, sue = Math.round((flojo ? 5.2 + az() : 6.3 + az() * 2) * 2) / 2;
    const d = {...DIA0, id: f, animo: Math.max(1, Math.min(5, Math.round(2.2 + (sue - 6) * .6 + (mov ? .8 : 0) + az() * 1.2))), sueno: sue, hab: {}, foco: [], tareas: {}, caps: {}, quiz: [Math.floor(az() * 6), 7]};
    for (const h of HABITOS.filter(h => h.activo)) if (az() < (flojo ? .25 : .72)) d.hab[h.id] = h.tipo === 'cuenta' ? h.meta : 1; d.hab.mover = mov ? 1 : 0;
    const bl = flojo || dow === 6 ? 0 : Math.floor(az() * 5); for (let k = 0; k < bl; k++) d.foco.push({m: 25, a: ar[[2, 2, 2, 3, 3, 4][Math.floor(az() * 6)]]});
    for (let k = 0; k < Math.floor(az() * 4); k++) d.tareas['x' + k] = 5; return d;
  });
}
