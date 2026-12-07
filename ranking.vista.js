/* ranking.vista.js — dibuja el ranking guardado en la hoja "RankingImagen".
   Úsalo en back, asesor, supervisor, líder y admin:
   <script src="calidad.core.js"></script><script src="ranking.vista.js"></script>
   RK.mostrar('id-del-div', { periodo:'202611', supervisores:['SARA CONDORI'] })  // supervisores es opcional */
window.RK = (() => {
  const tok = t => (t || '').toString().toUpperCase().replace(/\s+/g, ' ').trim().split(' ').sort().join(' ');
  const esc = s => (s == null ? '' : s).toString().replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fm = n => (n === '' || n == null || isNaN(n)) ? '' : Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const fe = n => (n === '' || n == null || isNaN(n)) ? '' : Math.round(Math.abs(n)).toLocaleString('en-US');

  // escala de 3 colores como Excel (mínimo rojo · mediana amarillo · máximo verde), calculada por bloque
  const mix = (a, b, t) => a.map((x, i) => Math.round(x + (b[i] - x) * t));
  const ROJO = [248, 105, 107], AMAR = [255, 235, 132], VERDE = [99, 190, 123];
  const escala = (v, vals) => {
    if (v == null || v === '' || !vals.length) return '';
    const s = [...vals].sort((x, y) => x - y), mn = s[0], mx = s[s.length - 1], md = s.length % 2 ? s[s.length >> 1] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
    const c = mx === mn ? AMAR : v <= md ? mix(ROJO, AMAR, md === mn ? 1 : (v - mn) / (md - mn)) : mix(AMAR, VERDE, (v - md) / (mx - md));
    return `rgb(${c.join(',')})`;
  };
  const NAVY = '#0f2744';
  const TH = `padding:5px 8px;font-weight:800;color:#fff;background:${NAVY};text-align:right;white-space:nowrap;border:0;`;
  const TD = 'padding:4px 8px;text-align:right;white-space:nowrap;border:0;border-bottom:1px solid #eef1f5;color:#1e293b;background:#fff;';

  function tabla(sup, filas) {
    const secs = []; let cur = { t: '', rows: [] }; secs.push(cur);
    (filas || []).forEach(f => { if (f.t === 'sec') { cur = { t: f.n, rows: [] }; secs.push(cur); } else cur.rows.push(f); });
    const cuerpo = secs.filter(s => s.rows.length).map(s => {
      // bloques: cada fila "grp" (SENIOR, SEMI SENIOR, JUNIOR...) es una cabecera con sus asesores debajo
      const bl = []; let b = null;
      s.rows.forEach(f => { if (f.t === 'grp') { b = { g: f, r: [] }; bl.push(b); } else { if (!b) { b = { g: null, r: [] }; bl.push(b); } b.r.push(f); } });
      const html = bl.map(b => {
        const av = b.r.map(f => f.a).filter(x => x != null && x !== '' && !isNaN(x)), mxd = Math.max(0, ...b.r.map(f => +f.d || 0));
        const cab = b.g ? `<tr><td style="${TD}background:${NAVY};color:#fff;font-weight:900;text-align:left;border-bottom:1px solid ${NAVY};">⊟ ${esc(b.g.n)}</td>
            <td style="${TD}background:${NAVY};color:#fff;font-weight:900;border-bottom:1px solid ${NAVY};">S/ ${fm(b.g.c)}</td><td style="${TD}background:${NAVY};color:#fff;font-weight:900;border-bottom:1px solid ${NAVY};">S/ ${fm(b.g.m)}</td>
            <td style="${TD}background:${NAVY};border-bottom:1px solid ${NAVY};"></td><td style="${TD}background:${NAVY};border-bottom:1px solid ${NAVY};"></td></tr>` : '';
        const filasH = b.r.map(f => {
          const a = f.a, d = f.d, tieneA = a != null && a !== '', w = d > 0 && mxd > 0 ? Math.max(4, d / mxd * 100) : 0;
          const bar = d == null || d === '' ? '' : d > 0
            ? `background:linear-gradient(90deg,#ffc04d 0%,#ffe9bd ${w}%,#fff ${w}%);box-shadow:inset 0 0 0 1px #f5c35a;` : 'background:linear-gradient(90deg,#ef4444 18%,#fff 18%);';
          return `<tr><td style="${TD}text-align:left;${b.g ? 'padding-left:26px;' : ''}">${esc(f.n)}</td>
            <td style="${TD}">S/ ${fm(f.c)}</td><td style="${TD}">S/ ${fm(f.m)}</td>
            <td style="${TD}text-align:right;${tieneA ? `background:${escala(a, av)};` : ''}">${tieneA ? Math.round(a * 100) + '%' : ''}</td>
            <td style="${TD}${bar}">${d < 0 ? '- ' : ''}${fe(d)}</td></tr>`;
        }).join('');
        return cab + filasH;
      }).join('');
      return `<div style="margin-bottom:18px;overflow-x:auto;">
        <table style="border-collapse:collapse;width:100%;min-width:640px;font-size:13px;font-weight:600;color:#1e293b;background:#fff;">
          <tr><td colspan="5" style="background:${NAVY};color:#c8541a;text-align:center;font-weight:800;font-size:17px;padding:8px;text-decoration:underline;">${esc(s.t || 'ASESORES')}</td></tr>
          <tr><th style="${TH}text-align:center;">ASESOR</th><th style="${TH}">Suma de CALCULO</th><th style="${TH}">META</th><th style="${TH}text-align:center;">AVANCE</th><th style="${TH}">DIFERENCIA</th></tr>
          ${html}
        </table></div>`;
    }).join('');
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
