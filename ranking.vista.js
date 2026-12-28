/* ranking.vista.js — dibuja el ranking guardado en la hoja "RankingImagen".
   Úsalo en back, asesor, supervisor, líder y admin:
   <script src="calidad.core.js"></script><script src="ranking.vista.js"></script>
   RK.mostrar('id-del-div', { periodo:'202611', supervisores:['SARA CONDORI'] })  // supervisores es opcional */
window.RK = (() => {
  const tok = t => (t || '').toString().toUpperCase().replace(/\s+/g, ' ').trim().split(' ').sort().join(' ');
  const esc = s => (s == null ? '' : s).toString().replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = n => (n === '' || n == null || isNaN(n)) ? null : Number(n);
  const fm = n => n == null ? '—' : n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  // sin redondear hacia arriba: 99.6% no debe verse como 100%
  const pct = a => a == null ? '—' : Math.floor(a * 100 + 1e-7) + '%';
  const nom = s => (s || '').toString().toLowerCase().replace(/(^|\s)(\S)/g, (_, e, l) => e + l.toUpperCase());
  const ini = s => (s || '?').toString().trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase();
  const nivel = a => a == null ? 'gris' : a >= 1 ? 'meta' : a >= .7 ? 'bien' : a >= .4 ? 'medio' : 'bajo';
  const avance = (a, c, m) => a != null ? a : (c != null && m > 0 ? c / m : null);
  const suma = (l, k) => l.reduce((t, x) => t + (x[k] || 0), 0);
  const quieto = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  const CSS = `
.rk,.rk *{box-sizing:border-box}
.rk{font-family:'Outfit',system-ui,sans-serif;color:#10233f;text-align:left;margin-bottom:8px}
.rk button{font-family:inherit;cursor:pointer;border:0;margin:0}
.rk button:focus-visible{outline:3px solid #3b82f6;outline-offset:2px}
.rk-chips{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 14px}
.rk .rk-chip{background:#e9eef6;color:#41546f;font-weight:700;font-size:13px;padding:8px 15px;border-radius:99px;line-height:1.2}
.rk .rk-chip[aria-pressed="true"]{background:#10233f;color:#fff}

.rk-escena{position:relative;overflow:hidden;border-radius:24px;padding:20px 18px 0;color:#fff;
  background:radial-gradient(ellipse 55% 75% at 50% 0%,rgba(255,200,60,.38),transparent 70%),linear-gradient(165deg,#173a6a,#0a1a33 75%)}
.rk-cab{display:flex;justify-content:space-between;align-items:flex-start;gap:14px;flex-wrap:wrap;position:relative}
.rk-cab h3{margin:0;font-size:23px;font-weight:800;line-height:1.15;color:#fff}
.rk-cab p{margin:3px 0 0;font-size:13px;color:#a9bddb;font-weight:600}
.rk-total{min-width:210px;flex:0 1 270px;font-size:13px;font-weight:600;color:#a9bddb}
.rk-total b{font-size:26px;color:#fff;font-weight:800;margin-right:6px}
.rk-total .rk-barra{background:rgba(255,255,255,.16);margin:4px 0}
.rk-podio{display:grid;grid-template-columns:1fr 1.25fr 1fr;grid-template-areas:"p2 p1 p3";gap:10px;align-items:end;max-width:720px;margin:22px auto 0;position:relative}
.rk-puesto{text-align:center;min-width:0;display:flex;flex-direction:column;align-items:center}
.rk-p1{grid-area:p1}.rk-p2{grid-area:p2}.rk-p3{grid-area:p3}
.rk-ava{display:flex;align-items:center;justify-content:center;border-radius:50%;font-weight:800;flex:none}
.rk-puesto .rk-ava{width:56px;height:56px;font-size:19px;color:#10233f;background:#dbe4f0;border:3px solid #b9c7da}
.rk-p3 .rk-ava{background:#f6d3b4;border-color:#d8905a}
.rk-p1 .rk-ava{width:88px;height:88px;font-size:30px;background:#ffe08a;border-color:#f5b301;animation:rk-brillo 2.4s ease-in-out infinite}
.rk-corona{font-size:36px;line-height:1;margin-bottom:-4px;filter:drop-shadow(0 4px 8px rgba(0,0,0,.35))}
.rk-puesto strong{display:block;margin-top:8px;font-size:13px;line-height:1.25;overflow-wrap:anywhere}
.rk-p1 strong{font-size:17px}
.rk-pct{font-size:24px;font-weight:800;line-height:1.2}
.rk-p1 .rk-pct{font-size:44px;color:#ffd24a}
.rk-monto{font-size:12px;color:#a9bddb;font-weight:600;margin-bottom:8px}
.rk-base{width:100%;border-radius:14px 14px 0 0;font-weight:800;display:flex;justify-content:center;align-items:flex-start;padding-top:8px;color:#10233f;
  height:52px;background:linear-gradient(#dbe4f0,#8fa3c0);font-size:22px;transform-origin:bottom;animation:rk-sube .7s cubic-bezier(.2,.9,.3,1.2) both}
.rk-p1 .rk-base{height:84px;font-size:34px;background:linear-gradient(#ffd24a,#e09a00)}
.rk-p3 .rk-base{height:36px;background:linear-gradient(#f0bd92,#b9723d)}
.rk-confeti{position:absolute;top:-12px;width:8px;height:13px;border-radius:2px;pointer-events:none;animation:rk-cae 2.6s ease-in forwards}

.rk-lista{list-style:none;margin:14px 0 0;padding:0;display:grid;gap:8px}
.rk-fila{display:grid;grid-template-columns:30px 42px minmax(0,1fr) 92px;gap:12px;align-items:center;background:#fff;border:1px solid #e3e9f2;border-radius:16px;padding:11px 14px;margin:0}
.rk-fila.rk-lider{border:2px solid #f5b301;background:linear-gradient(90deg,#fff6d6,#fff 70%)}
.rk-num{font-weight:800;font-size:17px;color:#8494ab;text-align:center}
.rk-fila .rk-ava{width:42px;height:42px;font-size:15px;background:#e9eef6;color:#41546f}
.rk-lider .rk-ava{background:#ffe08a;color:#10233f}
.rk-nombre{font-weight:800;font-size:14px;line-height:1.3}
.rk-tag{display:inline-block;font-size:11px;font-weight:700;background:#e9eef6;color:#56698a;padding:1px 8px;border-radius:99px;margin-left:6px;vertical-align:1px}
.rk-barra{height:10px;border-radius:99px;background:#edf1f7;overflow:hidden}
.rk-fila .rk-barra{margin:6px 0 5px}
.rk-barra i{display:block;height:100%;border-radius:99px;animation:rk-llena .9s ease-out both;transform-origin:left}
.rk-meta i{background:linear-gradient(90deg,#0c9b72,#35d399)}
.rk-bien i{background:linear-gradient(90deg,#2563eb,#38bdf8)}
.rk-medio i{background:linear-gradient(90deg,#e8890c,#fbbf24)}
.rk-bajo i{background:linear-gradient(90deg,#dc3b46,#fb7185)}
.rk-det{display:flex;justify-content:space-between;gap:4px 12px;flex-wrap:wrap;font-size:12px;font-weight:600;color:#6b7c96}
.rk-det em{font-style:normal;color:#41546f}
.rk-det em.rk-ok{color:#08805d}
.rk-der{text-align:right;font-size:23px;font-weight:800}
.rk-der.rk-meta{color:#08805d}.rk-der.rk-bien{color:#1d4ed8}.rk-der.rk-medio{color:#b86a00}.rk-der.rk-bajo{color:#c72c38}
.rk-vacio{color:#64748b;font-weight:600;padding:20px;text-align:center}
.rk-pie{font-family:'Outfit',system-ui,sans-serif;font-size:11px;color:#64748b;font-weight:700;margin:10px 0 30px}

.rk-equipos{display:flex;gap:10px;overflow-x:auto;padding:4px 2px 12px}
.rk .rk-equipo{flex:1 0 170px;text-align:left;background:#fff;border:2px solid #e3e9f2;border-radius:16px;padding:11px 14px;color:#10233f}
.rk .rk-equipo[aria-pressed="true"]{border-color:#10233f;background:#eef3fb}
.rk-equipo span{display:block;font-size:12px;font-weight:700;color:#6b7c96}
.rk-equipo strong{display:block;font-size:14px;line-height:1.3;margin:2px 0}
.rk-equipo b{font-size:22px;font-weight:800}

@keyframes rk-llena{from{transform:scaleX(0)}}
@keyframes rk-sube{from{transform:scaleY(0)}}
@keyframes rk-brillo{50%{box-shadow:0 0 0 10px rgba(245,179,1,.18),0 0 34px rgba(245,179,1,.65)}}
@keyframes rk-cae{to{transform:translateY(420px) rotate(540deg);opacity:0}}
@media (max-width:560px){
  .rk-podio{grid-template-columns:1fr 1fr;grid-template-areas:"p1 p1" "p2 p3"}
  .rk-p1 .rk-base{height:44px;font-size:26px}
  .rk-total{flex-basis:100%}
  .rk-fila{grid-template-columns:24px minmax(0,1fr) 64px;gap:9px;padding:10px}
  .rk-fila .rk-ava{display:none}
  .rk-der{font-size:19px}
}
@media (prefers-reduced-motion:reduce){.rk *{animation:none!important}}`;
  if (!document.getElementById('rk-css')) {
    const st = document.createElement('style'); st.id = 'rk-css'; st.textContent = CSS; document.head.appendChild(st);
  }

  // Ordena las filas de la hoja: secciones → categorías (SENIOR, JUNIOR...) → asesores
  function leer(filas) {
    const secs = []; let cur = { t: '', as: [], grupos: [] }, g = null; secs.push(cur);
    (filas || []).forEach(f => {
      if (f.t === 'sec') { cur = { t: f.n, as: [], grupos: [] }; secs.push(cur); g = null; }
      else if (f.t === 'grp') { g = { n: f.n, c: num(f.c), m: num(f.m) }; cur.grupos.push(g); }
      else {
        const c = num(f.c), m = num(f.m);
        cur.as.push({ n: f.n, c, m, a: avance(num(f.a), c, m), g: g ? g.n : '' });
      }
    });
    return secs.filter(s => s.as.length).map(s => ({ ...s, as: s.as.sort((x, y) => (y.a ?? -1) - (x.a ?? -1) || (y.c || 0) - (x.c || 0)) }));
  }
  const totales = (s, grupo) => {
    const as = grupo ? s.as.filter(x => x.g === grupo) : s.as;
    const g = grupo && s.grupos.find(x => x.n === grupo);
    const c = g && g.c != null ? g.c : suma(as, 'c'), m = g && g.m != null ? g.m : suma(as, 'm');
    return { as, c, m, a: m > 0 ? c / m : null };
  };
  const barra = a => `<div class="rk-barra rk-${nivel(a)}"><i style="width:${Math.min(100, Math.max(0, (a || 0) * 100))}%"></i></div>`;
  const falta = x => (x.c == null || !(x.m > 0)) ? '' : x.c >= x.m
    ? `<em class="rk-ok">✅ Meta lograda${x.c > x.m ? `, +S/ ${fm(x.c - x.m)}` : ''}</em>`
    : `<em>Faltan S/ ${fm(x.m - x.c)}</em>`;

  function cuerpo(sup, secs, iSec, grupo) {
    const s = secs[iSec]; const t = totales(s, grupo);
    const top = t.as.filter(x => x.a > 0).slice(0, 3);
    const chip = (tipo, val, txt, on) => `<button type="button" class="rk-chip" data-rk-${tipo}="${esc(val)}" aria-pressed="${on}">${esc(txt)}</button>`;
    const tabs = secs.length > 1 ? `<div class="rk-chips">${secs.map((x, i) => chip('sec', i, nom(x.t || 'Asesores'), i === iSec)).join('')}</div>` : '';
    const cats = s.grupos.length > 1 ? `<div class="rk-chips" style="margin-top:14px">${chip('grp', '', 'Todos', !grupo)}${s.grupos.map(g => chip('grp', g.n, nom(g.n), g.n === grupo)).join('')}</div>` : '';
    const podio = top.length ? `<div class="rk-podio">${top.map((x, i) => `
        <div class="rk-puesto rk-p${i + 1}">
          ${i === 0 ? '<div class="rk-corona" aria-hidden="true">👑</div>' : ''}
          <div class="rk-ava" aria-hidden="true">${esc(ini(x.n))}</div>
          <strong>${esc(nom(x.n))}</strong>
          <div class="rk-pct">${pct(x.a)}</div>
          <div class="rk-monto">S/ ${fm(x.c)}</div>
          <div class="rk-base">${i + 1}°</div>
        </div>`).join('')}</div>`
      : '<p style="text-align:center;padding:26px 0 30px;margin:0;font-weight:700">Todavía no hay avance. El primer puesto está libre 🚀</p>';
    const lista = t.as.map((x, i) => `
      <li class="rk-fila${i === 0 && x.a > 0 ? ' rk-lider' : ''}">
        <div class="rk-num">${i + 1}</div>
        <div class="rk-ava" aria-hidden="true">${esc(ini(x.n))}</div>
        <div>
          <div class="rk-nombre">${esc(nom(x.n))}${x.g && !grupo ? `<span class="rk-tag">${esc(nom(x.g))}</span>` : ''}</div>
          ${barra(x.a)}
          <div class="rk-det"><span>S/ ${fm(x.c)} de S/ ${fm(x.m)}</span>${falta(x)}</div>
        </div>
        <div class="rk-der rk-${nivel(x.a)}">${pct(x.a)}</div>
      </li>`).join('');
    return `${tabs}
      <div class="rk-escena">
        <div class="rk-cab">
          <div><h3>Equipo de ${esc(nom(sup))}</h3><p>${esc(nom(s.t || 'Asesores'))}: ${t.as.length} en competencia</p></div>
          <div class="rk-total"><b>${pct(t.a)}</b>de la meta ${grupo ? 'de la categoría' : 'del equipo'}${barra(t.a)}S/ ${fm(t.c)} de S/ ${fm(t.m)}</div>
        </div>
        ${podio}
      </div>
      ${cats}
      <ol class="rk-lista">${lista}</ol>`;
  }

  function tabla(sup, filas) {
    const secs = leer(filas);
    if (!secs.length) return `<div class="rk rk-vacio">${esc(sup)}: este ranking no tiene asesores.</div>`;
    const datos = encodeURIComponent(JSON.stringify({ sup, secs }));
    return `<div class="rk" data-rk="${datos}" data-sec="0" data-grp="">${cuerpo(sup, secs, 0, '')}</div>`;
  }

  function festejar(caja) {
    const e = caja && caja.querySelector('.rk-escena');
    if (!e || !e.querySelector('.rk-p1') || quieto()) return;
    const col = ['#ffd24a', '#35d399', '#38bdf8', '#fb7185', '#fff'];
    for (let i = 0; i < 45; i++) {
      const p = document.createElement('span'); p.className = 'rk-confeti';
      p.style.cssText = `left:${Math.random() * 100}%;background:${col[i % col.length]};animation-delay:${Math.random() * .8}s`;
      e.appendChild(p); setTimeout(() => p.remove(), 3600);
    }
  }

  // un solo escuchador para filtros, pestañas y el confeti del primer puesto
  document.addEventListener('click', ev => {
    const caja = ev.target.closest && ev.target.closest('.rk[data-rk]');
    if (!caja) return;
    if (ev.target.closest('.rk-p1')) return festejar(caja);
    const b = ev.target.closest('[data-rk-sec],[data-rk-grp]'); if (!b) return;
    if (b.dataset.rkSec != null) { caja.dataset.sec = b.dataset.rkSec; caja.dataset.grp = ''; }
    else caja.dataset.grp = b.dataset.rkGrp;
    const { sup, secs } = JSON.parse(decodeURIComponent(caja.dataset.rk));
    caja.innerHTML = cuerpo(sup, secs, +caja.dataset.sec, caja.dataset.grp);
  });

  // rows = filas de la hoja RankingImagen; o = { supervisores, borrar }
  function pintar(el, rows, o = {}) {
    el = typeof el === 'string' ? document.getElementById(el) : el;
    const permit = o.supervisores && o.supervisores.length ? o.supervisores.map(s => tok(s)) : null;
    const l = rows.filter(r => !permit || permit.includes(tok(r.Supervisor))).map(r => {
      let f = []; try { f = JSON.parse(r.Datos || '[]'); } catch (_) { }
      const s = leer(f)[0];
      return { r, f, t: s ? totales(s) : { a: null } };
    }).sort((a, b) => (b.t.a ?? -1) - (a.t.a ?? -1) || (a.r.Supervisor || '').localeCompare(b.r.Supervisor || ''));
    if (!l.length) { el.innerHTML = '<div class="rk rk-vacio">Aún no hay ranking cargado para este periodo.</div>'; return; }

    const ver = i => {
      const { r, f } = l[i];
      const fecha = r.Fecha ? new Date(r.Fecha).toLocaleString('es-PE', { dateStyle: 'short', timeStyle: 'short' }) : '';
      const det = el.querySelector('.rk-detalle');
      det.innerHTML = `${tabla(r.Supervisor, f)}
        <div class="rk-pie">Actualizado ${esc(fecha)}${r['Subido por'] ? ' por ' + esc(r['Subido por']) : ''}
        ${o.borrar ? ` <button class="btn-action btn-dark" style="padding:3px 9px;font-size:11px;margin-left:8px;" onclick="borrarRanking('${esc(r.ID)}')">🗑 Quitar</button>` : ''}</div>`;
      el.querySelectorAll('.rk-equipo').forEach((b, j) => b.setAttribute('aria-pressed', j === i));
      festejar(det);
    };
    // con varios supervisores: tarjetas de equipos, ordenadas por avance
    el.innerHTML = (l.length > 1 ? `<div class="rk"><div class="rk-equipos">${l.map((x, i) => `
      <button type="button" class="rk-equipo">
        <span>${i === 0 && x.t.a > 0 ? '🏆 Equipo líder' : `Puesto ${i + 1}`}</span>
        <strong>${esc(nom(x.r.Supervisor))}</strong><b>${pct(x.t.a)}</b>${barra(x.t.a)}
      </button>`).join('')}</div></div>` : '') + '<div class="rk-detalle"></div>';
    el.querySelectorAll('.rk-equipo').forEach((b, i) => b.onclick = () => ver(i));
    ver(0);
  }

  async function mostrar(el, o = {}) {
    const R = await QC.leerVarios(['RankingImagen']);
    const rows = ((R.RankingImagen.success && R.RankingImagen.data) || []).filter(r => r.ID && (!o.periodo || r.Periodo === o.periodo));
    pintar(el, rows, o);
  }
  return { tabla, pintar, mostrar, tok };
})();
