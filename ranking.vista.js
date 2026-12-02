/* ranking.vista.js — dibuja el ranking guardado en la hoja "RankingImagen".
   Úsalo en back, asesor, supervisor, líder y admin:
   <script src="calidad.core.js"></script><script src="ranking.vista.js"></script>
   RK.mostrar('id-del-div', { periodo:'202611', supervisores:['SARA CONDORI'] })  // supervisores es opcional */
window.RK = (() => {
  const tok = t => (t || '').toString().toUpperCase().replace(/\s+/g, ' ').trim().split(' ').sort().join(' ');
  const esc = s => (s == null ? '' : s).toString().replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fm = n => (n === '' || n == null || isNaN(n)) ? '' : Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const fe = n => (n === '' || n == null || isNaN(n)) ? '' : Math.round(Math.abs(n)).toLocaleString('en-US');
  const color = a => `hsl(${Math.max(0, Math.min(1, a)) * 120},68%,72%)`; // rojo → amarillo → verde
  const TH = 'padding:5px 8px;font-weight:800;color:#fff;text-align:right;white-space:nowrap;';
  const TD = 'padding:4px 8px;text-align:right;white-space:nowrap;border-bottom:1px solid #f1d9cc;';

  function tabla(sup, filas) {
    const secs = []; let cur = { t: '', rows: [] }; secs.push(cur);
    (filas || []).forEach(f => { if (f.t === 'sec') { cur = { t: f.n, rows: [] }; secs.push(cur); } else cur.rows.push(f); });
    const cuerpo = secs.filter(s => s.rows.length).map(s => `
      <div style="margin-bottom:18px;overflow-x:auto;">
        <table style="border-collapse:collapse;width:100%;min-width:640px;font-size:13px;font-weight:600;color:#1e293b;">
          ${s.t ? `<tr><td colspan="5" style="background:#0f2744;color:#e0782e;text-align:center;font-weight:800;font-size:17px;padding:8px;">${esc(s.t)}</td></tr>` : ''}
          <tr style="background:#0f2744;"><th style="${TH}text-align:center;">ASESOR</th><th style="${TH}">Suma de CALCULO</th><th style="${TH}">META</th><th style="${TH}text-align:center;">AVANCE</th><th style="${TH}">DIFERENCIA</th></tr>
          ${s.rows.map(f => {
            const g = f.t === 'grp', a = f.a, d = f.d, w = f.m > 0 && d > 0 ? Math.min(100, d / f.m * 100) : 0;
            return `<tr style="${g ? 'font-weight:900;background:#fdf0e8;' : ''}">
              <td style="${TD}text-align:left;${g ? '' : 'padding-left:22px;'}">${esc(f.n)}</td>
              <td style="${TD}">S/ ${fm(f.c)}</td><td style="${TD}">S/ ${fm(f.m)}</td>
              <td style="${TD}text-align:center;${!g && a != null && a !== '' ? `background:${color(a)};` : ''}">${!g && a != null && a !== '' ? Math.round(a * 100) + '%' : ''}</td>
              <td style="${TD}${!g && d != null ? `background:linear-gradient(90deg,${d > 0 ? '#fbbf24' : '#ef4444'} ${d > 0 ? w : 18}%,transparent 0);` : ''}">${d < 0 ? '- ' : ''}${fe(d)}</td></tr>`;
          }).join('')}
        </table></div>`).join('');
    return `<div style="display:inline-block;background:#a9c8ee;padding:6px 40px 6px 14px;font-weight:900;font-size:19px;text-decoration:underline;margin-bottom:8px;">${esc(sup)}</div>${cuerpo}`;
  }

  // rows = filas de la hoja RankingImagen; o = { supervisores, borrar }
  function pintar(el, rows, o = {}) {
    el = typeof el === 'string' ? document.getElementById(el) : el;
    const permit = o.supervisores && o.supervisores.length ? o.supervisores.map(s => tok(s)) : null;
    const l = rows.filter(r => !permit || permit.includes(tok(r.Supervisor))).sort((a, b) => (a.Supervisor || '').localeCompare(b.Supervisor || ''));
    if (!l.length) { el.innerHTML = '<div style="color:#64748b;font-weight:600;padding:20px;">Aún no hay ranking cargado para este periodo.</div>'; return; }
    el.innerHTML = l.map(r => {
      let f = []; try { f = JSON.parse(r.Datos || '[]'); } catch (_) { }
      const fecha = r.Fecha ? new Date(r.Fecha).toLocaleString('es-PE', { dateStyle: 'short', timeStyle: 'short' }) : '';
      return `<div style="margin-bottom:34px;">${tabla(r.Supervisor, f)}
        <div style="font-size:11px;color:#64748b;font-weight:700;">Actualizado ${esc(fecha)}${r['Subido por'] ? ' · ' + esc(r['Subido por']) : ''}
        ${o.borrar ? ` <button class="btn-action btn-dark" style="padding:3px 9px;font-size:11px;margin-left:8px;" onclick="borrarRanking('${esc(r.ID)}')">🗑 Quitar</button>` : ''}</div></div>`;
    }).join('');
  }

  async function mostrar(el, o = {}) {
    const R = await QC.leerVarios(['RankingImagen']);
    const rows = ((R.RankingImagen.success && R.RankingImagen.data) || []).filter(r => r.ID && (!o.periodo || r.Periodo === o.periodo));
    pintar(el, rows, o);
  }
  return { tabla, pintar, mostrar, tok };
})();
