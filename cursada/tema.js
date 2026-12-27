// Se aplica antes de dibujar, para que no parpadee al abrir.
(() => { let t = 'sistema'; try { t = localStorage.getItem('tema') || t; } catch {} 
  const mq = matchMedia('(prefers-color-scheme: dark)');
  window.aplicarTema = x => { if (x) { t = x; try { localStorage.setItem('tema', x); } catch {} } const o = t === 'oscuro' || (t === 'sistema' && mq.matches); document.documentElement.dataset.tema = o ? 'oscuro' : 'claro'; window.monaco?.editor.setTheme(o ? 'cursada-oscuro' : 'cursada-claro'); return t; };
  mq.addEventListener('change', () => window.aplicarTema()); window.aplicarTema(); })();
