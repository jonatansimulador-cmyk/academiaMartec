/* ranking.cartera.js
   Dibuja el ranking de tipo "cartera" (Meta, Efectivo/Convenio castigo, Efectivo prejudicial, Tarjeta, Total,
   % Alcance, Pendientes + Timming). Cargar DESPUÉS de ranking.vista.js.
   Los rankings de siempre se siguen dibujando con RK original; solo se desvían los que traen filas t:'cp'. */
(function () {
  if (!window.RK) return;
  const esc = s => (s == null ? '' : s).toString().replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fm = n => (n == null || isNaN(n)) ? '' : Number(n).toLocaleString('en-US', { maximumFractionDigits: 1 });
  const datosDe = r => { try { const d = JSON.parse(r.Datos || '[]'); return Array.isArray(d) ? d : []; } catch (_) { return []; } };
  const esCP = r => datosDe(r).some(f => f && (f.t === 'cp' || f.t === 'vz'));

  function tablaCP(sup, filas) {
    const tim = (filas.find(f => f.t === 'tim') || {}).v, rows = filas.filter(f => f.t === 'cp');
    const th = 'background:#46d35a;color:#0f172a;font-weight:800;font-size:12px;text-transform:uppercase;padding:10px 8px;text-align:center;border:1px solid #fff;';
    const td = (bg, ex) => `padding:8px 10px;border:1px solid #e2e8f0;text-align:right;font-weight:700;background:${bg};${ex || ''}`;
    const alc = a => {
      if (a == null) return `<td style="${td('#fff')}"></td>`;
      const h = Math.max(0, Math.min(1, a)) * 120, fl = a >= 0.8 ? ['▲', '#15803d'] : a >= 0.3 ? ['▶', '#d97706'] : ['▼', '#dc2626'];
      return `<td style="${td(`hsl(${h},70%,78%)`, 'text-align:center;')}"><span style="color:${fl[1]};margin-right:6px;">${fl[0]}</span>${Math.round(a * 100)}%</td>`;
    };
    const pend = v => `<td style="${td(v < 0 ? '#fee2e2' : '#dcfce7', 'color:' + (v < 0 ? '#b91c1c' : '#166534') + ';')}">${fm(v)}</td>`;
    return `<div style="margin-bottom:6px;display:flex;align-items:center;gap:14px;flex-wrap:wrap;">
        <b style="font-size:16px;">${esc(sup)}</b>
        ${tim != null ? `<span style="background:#ffee00;color:#0f172a;font-weight:800;padding:4px 14px;border:1px solid #0f172a;">TIMMING &nbsp; ${Math.round(tim * 100)}%</span>` : ''}
      </div>
      <div style="overflow-x:auto;"><table style="border-collapse:collapse;width:100%;font-size:13px;">
        <thead><tr><th style="${th}text-align:left;">Asesores</th><th style="${th}">Meta</th><th style="${th}">Efectivo castigo</th><th style="${th}">Convenio castigo</th><th style="${th}">Efectivo prejudicial</th><th style="${th}">Tarjeta</th><th style="${th}">Total</th><th style="${th}">% Alcance</th><th style="${th}">Pendiente al 100%</th><th style="${th}">Pendiente al 80%</th></tr></thead>
        <tbody>${rows.map(f => `<tr>
          <td style="${td('#fff', 'text-align:left;')}">${esc(f.n)}</td><td style="${td('#fff', 'text-align:center;')}">${fm(f.m)}</td>
          <td style="${td('#d9f2d0', 'text-align:center;')}">${fm(f.ec)}</td><td style="${td('#d9f2d0', 'text-align:center;')}">${fm(f.cc)}</td>
          <td style="${td('#cfe8f7', 'text-align:center;')}">${fm(f.ep)}</td><td style="${td('#cfe8f7', 'text-align:center;')}">${fm(f.tj)}</td>
          <td style="${td('#fff', 'text-align:center;')}">${fm(f.tot)}</td>${alc(f.a)}${pend(f.p1)}${pend(f.p8)}</tr>`).join('')}</tbody></table></div>`;
  }

  // Ranking por bancos (Vanzul): Meta · un banco por columna · Total · % Avance · Pendientes
  function tablaVZ(sup, filas) {
    const tim = (filas.find(f => f.t === 'tim') || {}).v, cols = ((filas.find(f => f.t === 'bkh') || {}).cols) || [], rows = filas.filter(f => f.t === 'vz');
    const th = 'background:#1f6fb5;color:#fff;font-weight:800;font-size:12px;text-transform:uppercase;padding:10px 8px;text-align:center;border:1px solid #fff;';
    const td = (bg, ex) => `padding:8px 10px;border:1px solid #e2e8f0;text-align:right;font-weight:700;background:${bg};${ex || ''}`;
    const alc = a => {
      if (a == null) return `<td style="${td('#fff')}"></td>`;
      const h = Math.max(0, Math.min(1, a)) * 120, fl = a >= 0.8 ? ['▲', '#15803d'] : a >= 0.3 ? ['▶', '#d97706'] : ['▼', '#dc2626'];
      return `<td style="${td(`hsl(${h},70%,78%)`, 'text-align:center;')}"><span style="color:${fl[1]};margin-right:6px;">${fl[0]}</span>${Math.round(a * 100)}%</td>`;
    };
    const pend = v => `<td style="${td(v < 0 ? '#fee2e2' : '#dcfce7', 'color:' + (v < 0 ? '#b91c1c' : '#166534') + ';')}">${fm(v)}</td>`;
    return `<div style="margin-bottom:6px;display:flex;align-items:center;gap:14px;flex-wrap:wrap;">
        <b style="font-size:16px;">${esc(sup)}</b>
        ${tim != null ? `<span style="background:#ffee00;color:#0f172a;font-weight:800;padding:4px 14px;border:1px solid #0f172a;">TIMMING &nbsp; ${Math.round(tim * 100)}%</span>` : ''}
      </div>
      <div style="overflow-x:auto;"><table style="border-collapse:collapse;width:100%;font-size:13px;">
        <thead><tr><th style="${th}text-align:left;">Asesores</th><th style="${th}">Meta</th>${cols.map(c => `<th style="${th}">${esc(c)}</th>`).join('')}<th style="${th}">Total</th><th style="${th}">% Avance</th><th style="${th}">Pendiente al 100%</th><th style="${th}">Pendiente al 80%</th></tr></thead>
        <tbody>${rows.map(f => `<tr>
          <td style="${td('#fff', 'text-align:left;')}">${esc(f.n)}</td><td style="${td('#fff', 'text-align:center;')}">${fm(f.m)}</td>
          ${(f.b || []).map(x => `<td style="${td('#d9f2d0', 'text-align:center;')}">${fm(x)}</td>`).join('')}
          <td style="${td('#fff7a8', 'text-align:center;')}">${fm(f.tot)}</td>${alc(f.a)}${pend(f.p1)}${pend(f.p8)}</tr>`).join('')}</tbody></table></div>`;
  }
  const tablaEsp = (sup, filas) => (filas || []).some(f => f && f.t === 'vz') ? tablaVZ(sup, filas) : tablaCP(sup, filas);

  const tablaOrig = RK.tabla, pintarOrig = RK.pintar;
  RK.tabla = function (sup, filas) {
    if ((filas || []).some(f => f && (f.t === 'cp' || f.t === 'vz'))) return tablaEsp(sup, filas);
    return tablaOrig.apply(RK, arguments);
  };
  RK.pintar = function (id, lista, opts) {
    lista = lista || [];
    const cp = lista.filter(esCP), normal = lista.filter(r => !cp.includes(r)), el = document.getElementById(id);
    if (!cp.length || !el) return pintarOrig.apply(RK, arguments);
    if (normal.length) pintarOrig.call(RK, id, normal, opts); else el.innerHTML = '';
    el.insertAdjacentHTML('beforeend', cp.map(r => `<div style="background:#fff;border-radius:18px;padding:18px;margin-bottom:16px;box-shadow:0 6px 20px rgba(15,23,42,.08);">
      ${opts && opts.borrar ? `<div style="float:right;"><button class="btn-action btn-dark" style="padding:4px 10px;font-size:12px;" onclick="borrarRanking('${esc(r.ID)}')">🗑 Quitar</button></div>` : ''}
      ${tablaEsp(r.Supervisor, datosDe(r))}</div>`).join(''));
  };
})();
