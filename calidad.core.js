/* ===== calidad.core.js · utilidades compartidas de las plataformas de Calidad ===== */
const QC = {
  API_URL: 'https://script.google.com/macros/s/AKfycbzyM3I6HcMcI6IwTjI7o9VEZvXYy4i6cEStZORsoBwoDzBP5EMxqYGjI47oyLyuGiue/exec',

  // Valores por defecto (formato MONITOREO). El admin puede cambiarlos desde calidad.admin.html (hoja CalidadConfig).
  DEFAULT: {
    bloques: { '1': 'SALUDO', '2': 'SONDEO', '3': 'NEGOCIACION', '4': 'HABILIDAD DE NEGOCIACION', '5': 'HABILIDADES' },
    items: [
      ['1.1', 'Consulta con nombre y apellidos del titular', 3/70], ['1.2', 'Menciona la empresa que representa', 3/70],
      ['1.3', 'Indica su nombre y apellido', 3/70], ['1.4', 'Motivo de llamada y datos de la deuda', 3/70],
      ['2.1', 'Motivo de no pago', 3/70], ['2.2', 'Situación económica actual', 3/70], ['2.3', 'Solicita sustento de pago', 3/70],
      ['3.1', 'Transmite la urgencia de pago', 0.10], ['3.2', 'Ofrece facilidades de pago escalonada', 0.10], ['3.3', 'Manejo de objeciones', 0.10],
      ['3.4', 'Transmite consecuencias', 0.10], ['3.5', 'Transmite beneficios', 0.10],
      ['4.1', 'Reafirma acuerdo de pago (o parafrasea si no hay acuerdo)', 0.04], ['4.2', 'Indica lugares de pago y horarios', 0.02],
      ['4.3', 'Actualiza datos del cliente', 0.02], ['4.4', 'Despedida', 0.02],
      ['5.1', 'Autocontrol - Empatia', 0.05], ['5.2', 'Tipificación', 0.05]
    ].map(([codigo, texto, peso]) => ({ codigo, bloque: codigo.split('.')[0], texto, peso })),
    tipos: ['TRATAMIENTO TITULAR', 'VOLVER A LLAMAR', 'CLIENTE POSIBLE NEGOCIACION', 'PDP CAMPAÑA', 'PDP EXCEPCION', 'PDP MULTIPLES DESC', 'PDP MULTIPLES DESC - EXCEPCION'],
    umbrales: { excelente: 0.85, cumple: 0.70 }
  },
  cfg: null,
  plantillas: {}, // Mapa de todas las plantillas: { DEFAULT: { id, nombre, carteras, calidadDnis, cfg }, ... }
  plantillaActivaId: 'DEFAULT',
  DEFAULT_PLANO() { return QC.copiarDefault(); },
  cfgDesdeHoja: false,

  // ---------- utilidades ----------
  norm: s => (s || '').toString().trim().toLowerCase(),
  esc: s => (s == null ? '' : s).toString().replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
  num: v => { const n = parseFloat((v == null ? '' : v).toString().replace(',', '.')); return isNaN(n) ? 0 : n; },
  kDni: d => (d == null ? '' : d).toString().trim().replace(/^0+/, ''),
  urls: s => (s || '').split('|').map(x => x.trim()).filter(Boolean),
  post: body => fetch(QC.API_URL, { method: 'POST', body: JSON.stringify(body) }).then(r => r.json()),
  fechaISO(f) {
    const t = (f || '').toString().trim();
    if (/^\d{4}-\d{2}-\d{2}/.test(t)) return t.slice(0, 10);
    const p = t.split(/[\/\-]/);
    if (p.length !== 3) return '';
    return `${p[2].length === 2 ? '20' + p[2] : p[2]}-${p[1].padStart(2, '0')}-${p[0].padStart(2, '0')}`;
  },
  // Fecha y hora exactas en que Calidad registró la evaluación (columna "Fecha Registro", formato dd/mm/aaaa HH:MM)
  fechaHoraReg(e) {
    const t = (e && e['Fecha Registro'] != null ? e['Fecha Registro'] : '').toString().trim(), p = n => String(n).padStart(2, '0');
    if (!t) return { fecha: '', hora: '' };
    let m = t.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})[\sT,]+(\d{1,2}):(\d{2})/);
    if (m) return { fecha: `${p(m[1])}/${p(m[2])}/${m[3]}`, hora: `${p(m[4])}:${m[5]}` };
    if (/^\d{4}-\d{2}-\d{2}T/.test(t)) { const d = new Date(t); if (!isNaN(d)) return { fecha: `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()}`, hora: `${p(d.getHours())}:${p(d.getMinutes())}` }; }
    m = t.match(/(\d{1,2}):(\d{2})/);
    return m ? { fecha: '', hora: `${p(m[1])}:${m[2]}` } : { fecha: '', hora: '' };
  },
  horaReg: e => QC.fechaHoraReg(e).hora,
  tdHora: e => `<td style="white-space:nowrap; font-weight:700; color:#1e3a8a;">${QC.horaReg(e) ? '🕒 ' + QC.horaReg(e) : '<span style="color:#94a3b8;">—</span>'}</td>`,
  fechaConHora: e => (e ? QC.esc(e.Fecha) + (QC.horaReg(e) ? ' · ' + QC.horaReg(e) : '') : '—'),
  // ---------- Feedback estructurado (Calidad) y respuesta del asesor ----------
  OBJETIVO_FB: 'Promover la mejora continua y asegurar el cumplimiento de los objetivos establecidos.',
  obsCompose: o => `📊 Indicadores: ${o.ind.trim()}\n🎯 Puntos de mejora: ${o.mej.trim()}\n⏰ Tiempo de revisión: ${o.tiempo.trim()}`,
  obsParse(t) {
    t = (t == null ? '' : t).toString().trim();
    const m = t.match(/^📊 Indicadores:\s*([\s\S]*?)\s*\n🎯 Puntos de mejora:\s*([\s\S]*?)\s*\n⏰ Tiempo de revisión:\s*([\s\S]*)$/);
    return m ? { estructurada: true, ind: m[1].trim(), mej: m[2].trim(), tiempo: m[3].trim() } : { estructurada: false, texto: t };
  },
  // pendiente = tiene feedback y el asesor aún no responde; sin-feedback = no hay observaciones
  respEstado(e) {
    const c = QC.norm(e && e.Conformidad);
    if (c) return c.startsWith('no') ? 'no' : 'si';
    return ((e && e.Observaciones) || '').toString().trim() ? 'pendiente' : 'sin-feedback';
  },
  badgeResp(e) {
    const s = QC.respEstado(e);
    return s === 'si' ? '<span class="badge-activo">✅ De acuerdo</span>' : s === 'no' ? '<span class="badge-falta">❌ No de acuerdo</span>' : s === 'pendiente' ? '<span class="badge-medio">⏳ Pendiente</span>' : '<span style="color:#94a3b8;">—</span>';
  },
  tdRespuesta: e => `<td style="white-space:nowrap;">${QC.badgeResp(e)}</td>`,
  elegirConf(v) {
    QC._conf = v;
    const si = document.getElementById('btn-conf-si'), no = document.getElementById('btn-conf-no');
    if (si) si.style.cssText = v === 'De acuerdo' ? 'background:#16a34a; color:#fff;' : 'background:#e2e8f0; color:#334155;';
    if (no) no.style.cssText = v === 'No de acuerdo' ? 'background:#dc2626; color:#fff;' : 'background:#e2e8f0; color:#334155;';
  },
  bloqueRespuesta(e, responder) {
    const s = QC.respEstado(e), E = QC.esc, caja = 'background:#fff; border:1px solid #e2e8f0; border-radius:12px; padding:12px; white-space:pre-wrap; font-weight:500;';
    if (s === 'sin-feedback') return '';
    if (s !== 'pendiente') return `<h4 style="margin:18px 0 6px;">🤝 Compromiso de mejora del asesor</h4>
      <div style="${caja}">${E(e['Compromiso Asesor']) || '-'}</div>
      <div style="margin-top:8px; font-size:13px; font-weight:700;">${QC.badgeResp(e)}${e['Fecha Respuesta'] ? ` &nbsp; 📅 Respondió el ${E(e['Fecha Respuesta'])}` : ''}</div>`;
    if (!responder) return '<div style="margin-top:18px; background:#fffbeb; border:1px solid #fde68a; border-radius:12px; padding:12px; font-weight:700; color:#92400e;">⏳ El asesor aún no responde esta evaluación (compromiso de mejora y conformidad).</div>';
    QC._conf = '';
    return `<div style="margin-top:18px; background:#f0f9ff; border:1.5px solid #7dd3fc; border-radius:14px; padding:16px;">
      <h4 style="margin:0 0 4px;">🤝 Compromiso de mejora <span style="color:#be123c; font-size:12px;">* obligatorio</span></h4>
      <div style="font-size:12px; color:#475569; font-weight:600; margin-bottom:8px;">Acciones concretas que se realizarán para mejorar los resultados.</div>
      <textarea id="resp-compromiso" rows="4" style="width:100%; box-sizing:border-box; padding:10px; border:1.5px solid #cbd5e1; border-radius:10px; font-family:inherit; font-size:14px;" placeholder="Escribe aquí tu compromiso de mejora..."></textarea>
      <div style="font-size:12px; font-weight:800; color:#1e3a8a; margin:12px 0 6px;">¿Estás de acuerdo con la evaluación? <span style="color:#be123c;">*</span></div>
      <div style="display:flex; gap:10px; flex-wrap:wrap;">
        <button type="button" id="btn-conf-si" class="btn-action" style="background:#e2e8f0; color:#334155;" onclick="QC.elegirConf('De acuerdo')">✅ Estoy de acuerdo</button>
        <button type="button" id="btn-conf-no" class="btn-action" style="background:#e2e8f0; color:#334155;" onclick="QC.elegirConf('No de acuerdo')">❌ No estoy de acuerdo</button>
      </div>
      <div style="text-align:right; margin-top:14px;"><button type="button" class="btn-action" onclick="responderEvaluacion('${E(e.ID)}')">📨 Enviar mi respuesta</button></div>
      <div style="font-size:11px; color:#64748b; font-weight:600; margin-top:6px;">Una vez enviada, tu respuesta queda registrada y no se puede modificar.</div></div>`;
  },
  toast(m) {
    let t = document.getElementById('toast');
    if (!t) { t = document.createElement('div'); t.id = 'toast'; document.body.appendChild(t); }
    t.innerText = m; t.style.display = 'block'; clearTimeout(QC._tt); QC._tt = setTimeout(() => t.style.display = 'none', 3500);
  },
  loader(m) {
    let l = document.getElementById('loader');
    if (!l) { l = document.createElement('div'); l.id = 'loader'; l.innerHTML = '<div id="loader-msg"></div>'; document.body.appendChild(l); }
    l.style.display = m ? 'flex' : 'none'; if (m) document.getElementById('loader-msg').innerText = m;
  },

  // ---------- sesión ----------
  sesion(rolesOk) {
    let u = null; try { u = JSON.parse(localStorage.getItem('martec_user') || 'null'); } catch (_) {}
    const rol = u ? QC.norm(u.rol) : '';
    const ok = u && rolesOk.some(r => r === rol || (r === 'lider' && rol === 'líder') || (r === 'admin' && rol === 'administrador'));
    if (!ok) { window.location.href = 'index.html'; return null; }
    return u;
  },

  // ---------- configuración de criterios (Multi-Plantilla) ----------
  copiarDefault() {
    const d = QC.DEFAULT;
    return { bloques: Object.assign({}, d.bloques), items: d.items.map(i => Object.assign({}, i)), tipos: d.tipos.slice(), umbrales: Object.assign({}, d.umbrales) };
  },
  async cargarConfig() {
    let r; try { r = await QC.post({ action: 'leer', tabla: 'CalidadConfig' }); } catch (_) { r = { success: false }; }
    return QC.aplicarConfigHoja(r);
  },
  _parsearGrupoCfg(rows) {
    const bloques = {}, items = [], tipos = [], umb = {};
    rows.forEach(x => {
      const t = (x.Tipo || '').toString().trim().toUpperCase();
      const cod = (x.Codigo || '').toString().trim().replace(t === 'UMBRAL' ? /^$/ : /^[cb]/i, '');
      const blq = (x.Bloque || '').toString().trim().replace(/^b/i, '');
      if (t === 'BLOQUE' && cod) bloques[cod] = (x.Texto || '').toString().trim();
      else if (t === 'ITEM' && cod) items.push({ codigo: cod, bloque: (blq || cod.split('.')[0]).toString().trim(), texto: (x.Texto || '').toString().trim(), peso: QC.num(x.Valor) / 100, orden: QC.num(x.Orden) });
      else if (t === 'TIPO' && x.Texto) tipos.push({ texto: x.Texto.toString().trim(), orden: QC.num(x.Orden) });
      else if (t === 'UMBRAL') umb[cod.toUpperCase()] = QC.num(x.Valor) / 100;
    });
    if (!items.length) return null;
    items.sort((a, b) => a.orden - b.orden);
    items.forEach(i => { if (!bloques[i.bloque]) bloques[i.bloque] = 'Bloque ' + i.bloque; });
    return {
      bloques, items,
      tipos: tipos.length ? tipos.sort((a, b) => a.orden - b.orden).map(t => t.texto) : QC.DEFAULT.tipos.slice(),
      umbrales: { excelente: umb.EXCELENTE || 0.85, cumple: umb.CUMPLE || 0.70 }
    };
  },
  aplicarConfigHoja(r) {
    QC.cfg = QC.copiarDefault();
    QC.plantillas = {
      DEFAULT: { id: 'DEFAULT', nombre: 'Plantilla General (Por defecto)', carteras: '', calidadDnis: [], cfg: QC.copiarDefault() }
    };
    QC.plantillaActivaId = 'DEFAULT';
    QC.cfgDesdeHoja = false;

    try {
      if (!r || !r.success || !(r.data || []).length) return false;
      const rows = r.data.filter(x => (x.Tipo || '').toString().trim().toUpperCase() !== 'CONTROL');
      const metas = {};
      const grupos = {};

      // 1. Detectar cabeceras Tipo = PLANTILLA
      rows.forEach(x => {
        const t = (x.Tipo || '').toString().trim().toUpperCase();
        if (t === 'PLANTILLA') {
          const pid = (x.Codigo || 'DEFAULT').toString().trim() || 'DEFAULT';
          metas[pid] = {
            id: pid,
            nombre: (x.Texto || pid).toString().trim(),
            carteras: (x.Bloque || '').toString().trim(),
            calidadDnis: (x.Valor || '').toString().split(/[;|,]/).map(d => QC.kDni(d)).filter(Boolean),
            orden: QC.num(x.Orden)
          };
        }
      });

      // 2. Agrupar filas por prefijo de plantilla en ID (ej: "TPL2__BL-1" -> grupo "TPL2", sin "__" -> grupo "DEFAULT")
      rows.forEach(x => {
        const t = (x.Tipo || '').toString().trim().toUpperCase();
        if (t === 'PLANTILLA') return;
        const idStr = (x.ID || '').toString().trim();
        const pid = idStr.includes('__') ? idStr.split('__')[0] : 'DEFAULT';
        (grupos[pid] = grupos[pid] || []).push(x);
      });

      const nuevasPlantillas = {};
      const allIds = new Set([...Object.keys(metas), ...Object.keys(grupos)]);
      if (!allIds.size) allIds.add('DEFAULT');

      allIds.forEach(pid => {
        const parsed = QC._parsearGrupoCfg(grupos[pid] || []);
        const meta = metas[pid] || { id: pid, nombre: pid === 'DEFAULT' ? 'Plantilla General (Por defecto)' : pid, carteras: '', calidadDnis: [] };
        nuevasPlantillas[pid] = {
          id: pid,
          nombre: meta.nombre,
          carteras: meta.carteras,
          calidadDnis: meta.calidadDnis,
          cfg: parsed || QC.copiarDefault()
        };
      });

      // La plantilla general siempre existe (y va primera) aunque aún no se haya guardado en la hoja
      QC.plantillas = Object.assign({ DEFAULT: { id: 'DEFAULT', nombre: 'Plantilla General (Por defecto)', carteras: '', calidadDnis: [], cfg: QC.copiarDefault() } }, nuevasPlantillas);
      const def = QC.plantillas.DEFAULT;
      QC.plantillaActivaId = def.id;
      QC.cfg = def.cfg;
      QC.cfgDesdeHoja = true;
      return true;
    } catch (_) { return false; }
  },
  // Selecciona automáticamente la plantilla asignada al usuario de Calidad (por DNI o por Cartera)
  seleccionarPlantillaUsuario(usuarioObj) {
    const lista = Object.values(QC.plantillas);
    if (!lista.length) return QC.cfg;
    const dni = QC.kDni(usuarioObj && usuarioObj.DNI);
    const carteraUsr = (usuarioObj && (usuarioObj.Cartera || usuarioObj.Supervisor || '')) || '';

    // 1. Prioridad: asignación directa por DNI del Calidad
    let elegida = lista.find(p => p.calidadDnis && p.calidadDnis.includes(dni));
    // 2. Segunda prioridad: coincidencia por Cartera configurada en la plantilla
    if (!elegida && carteraUsr) {
      elegida = lista.find(p => p.carteras && QC.carteraTokens(p.carteras).some(c => QC.carteraTokens(carteraUsr).includes(c)));
    }
    // 3. Fallback: plantilla DEFAULT o la primera disponible
    if (!elegida) elegida = QC.plantillas.DEFAULT || lista[0];

    QC.plantillaActivaId = elegida.id;
    QC.cfg = elegida.cfg;
    return elegida;
  },

  // ---------- calificación ----------
  calificar: p => { const u = QC.cfg.umbrales, r = Math.round(p * 1e6) / 1e6; return r >= u.excelente ? 'Excelente' : (r >= u.cumple ? 'Cumple' : 'Refuerzo inmediato'); },
  clsCalif: c => c === 'Excelente' ? 'badge-activo' : (c === 'Cumple' ? 'badge-medio' : 'badge-falta'),
  badgeNota(n) { return `<span class="${QC.clsCalif(QC.calificar(n / 20))}">${Math.round(n * 10) / 10}</span>`; },
  badgeCalif: c => `<span class="${QC.clsCalif(c)}">${QC.esc(c) || '-'}</span>`,

  // ---------- lectura de datos ----------
  ordenar: arr => arr.filter(e => e.ID).sort((a, b) => parseInt((b.ID || '').replace(/\D/g, '') || 0) - parseInt((a.ID || '').replace(/\D/g, '') || 0)),

  async leerVarios(tablas) {
    const ls = k => { try { return localStorage.getItem(k); } catch (_) { return null; } }, lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (_) {} };
    const ind = () => Promise.all(tablas.map(t => QC.post({ action: 'leer', tabla: t }).catch(() => ({ success: false }))));
    const varios = () => QC.post({ action: 'leer_varios', tablas }).then(r => (r && r.success && r.data) ? r : null).catch(() => null);
    const deInd = rs => { const o = {}; tablas.forEach((t, i) => o[t] = rs[i]); return o; };
    if (Date.now() - (parseInt(ls('qc_varios_no')) || 0) < 600000) return deInd(await ind());
    const pInd = ls('qc_varios') === 'ok' ? null : ind();
    const r = await varios();
    if (r) { lsSet('qc_varios', 'ok'); const o = {}; tablas.forEach(t => o[t] = r.data[t] ? { success: true, data: r.data[t] } : { success: false }); return o; }
    lsSet('qc_varios', ''); lsSet('qc_varios_no', String(Date.now()));
    return deInd(await (pInd || ind()));
  },
  async cargarDatos() {
    QC.loader('Cargando datos...');
    try {
      const R = await QC.leerVarios(['Usuarios', 'Calidad', 'PerfilAsesor', 'CalidadConfig', 'RankingAsesores']);
      QC.aplicarConfigHoja(R.CalidadConfig);
      return {
        usuarios: (R.Usuarios.success && R.Usuarios.data) || [],
        ev: R.Calidad.success ? { ok: true, data: QC.ordenar(R.Calidad.data || []) } : { ok: false, data: [] },
        perf: QC.perfilCombinado((R.Usuarios.success && R.Usuarios.data) || [], R.RankingAsesores.data || [], R.PerfilAsesor.data || []), cfgRes: R.CalidadConfig
      };
    } finally { QC.loader(null); }
  },
  asegurarExcelJS() {
    return new Promise((ok, no) => {
      if (typeof ExcelJS !== 'undefined') return ok();
      const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/exceljs@4.4.0/dist/exceljs.min.js';
      s.onload = ok; s.onerror = () => no(new Error('No se pudo cargar la librería de Excel. Revisa tu conexión.')); document.head.appendChild(s);
    });
  },

  async leerEvaluaciones() {
    try {
      const r = await QC.post({ action: 'leer', tabla: 'Calidad' });
      if (!r.success) throw new Error(r.message);
      const d = (r.data || []).filter(e => e.ID).sort((a, b) => parseInt((b.ID || '').replace(/\D/g, '') || 0) - parseInt((a.ID || '').replace(/\D/g, '') || 0));
      return { ok: true, data: d };
    } catch (_) { return { ok: false, data: [] }; }
  },
  async leerPerfiles() {
    const m = {};
    try {
      const r = await QC.post({ action: 'leer', tabla: 'PerfilAsesor' });
      if (r.success) (r.data || []).forEach(p => { m[QC.kDni(p.DNI)] = (p.Perfil || '').toString().trim().toUpperCase(); });
    } catch (_) {}
    return m;
  },
  carteraTokens: s => (s == null ? '' : s).toString().split(/[;|,]/).map(x => x.trim().toUpperCase()).filter(Boolean),
  carteraVisible(item, usuario) { const u = QC.carteraTokens(usuario); if (!u.length) return true; const i = QC.carteraTokens(item); return !i.length || i.includes('TODAS') || i.some(c => u.includes(c)); },
  tokens: s => QC.norm(s).replace(/\s+/g, ' ').split(' ').filter(Boolean).sort().join(' '),
  perfilCombinado(usuarios, rankRows, perfilRows) {
    const ok = g => { g = (g || '').toString().trim().toUpperCase(); return ['ALTO', 'MEDIO', 'BAJO'].includes(g) ? g : null; };
    const porDni = {}, porNom = {}, antes = {}, out = {};
    (rankRows || []).slice().sort((a, b) => String(a.Periodo).localeCompare(String(b.Periodo))).forEach(r => { const p = ok(r.Grupo); if (!p) return; if (r.DNI) porDni[QC.kDni(r.DNI)] = p; porNom[QC.tokens(r.Asesor)] = p; });
    (perfilRows || []).forEach(r => { const p = ok(r.Perfil); if (p) antes[QC.kDni(r.DNI)] = p; });
    (usuarios || []).filter(u => QC.norm(u.Rol) === 'asesor').forEach(u => { const k = QC.kDni(u.DNI); out[k] = porDni[k] || porNom[QC.tokens(u.Nombres)] || antes[k] || ''; });
    return out;
  },
  badgePerfil(p) {
    const st = { ALTO: 'background:#dcfce7;color:#15803d', MEDIO: 'background:#fef3c7;color:#b45309', BAJO: 'background:#ffe4e6;color:#be123c' }[p];
    return st ? `<span style="${st}; padding:4px 12px; border-radius:999px; font-size:11px; font-weight:800;">${p[0] + p.slice(1).toLowerCase()}</span>` : '<span style="color:#94a3b8; font-size:12px;">—</span>';
  },

  respuestas(e) {
    let det = null; try { det = JSON.parse(e.Detalle || 'null'); } catch (_) {}
    if (Array.isArray(det) && det.length) return det.map(d => ({ codigo: d[0], texto: d[1], peso: d[2], resp: d[3], bloque: (d[0] + '').split('.')[0], bloqueNombre: d[4] || '', tipCorrecta: d[5] || '' }));
    return QC.DEFAULT.items.map(i => ({ codigo: i.codigo, texto: i.texto, peso: i.peso, resp: e['Item ' + i.codigo] || '', bloque: i.bloque, bloqueNombre: QC.DEFAULT.bloques[i.bloque] }));
  },

  stats(evs) {
    const n = evs.length, lim = QC.cfg.umbrales.cumple * 20;
    const prom = n ? evs.reduce((a, e) => a + QC.num(e.Nota), 0) / n : null;
    const ult = n ? QC.num(evs[0].Nota) : null;
    const alerta = n > 0 && (ult < lim || prom < lim);
    const motivo = !n ? '' : (ult < lim && prom < lim ? 'Última nota y promedio por debajo del mínimo' : (ult < lim ? 'Última nota por debajo del mínimo' : 'Promedio por debajo del mínimo'));
    return { n, prom, ult, fecha: n ? evs[0].Fecha : '-', alerta, motivo };
  },
  agrupar(evals) { const m = {}; evals.forEach(e => { (m[QC.kDni(e['DNI Asesor'])] = m[QC.kDni(e['DNI Asesor'])] || []).push(e); }); return m; },

  detalleHTML(e, opts) {
    const au = QC.urls(e.Audios), im = QC.urls(e.Imagenes), E = QC.esc;
    const caja = t => `<div style="background:#fff; border:1px solid #e2e8f0; border-radius:12px; padding:12px; white-space:pre-wrap; font-weight:500;">${t}</div>`;
    let bl = '', filas = '';
    QC.respuestas(e).forEach(r => {
      if (r.bloque !== bl) { bl = r.bloque; filas += `<tr><td colspan="3" style="background:#eff6ff; font-weight:800; color:#1e3a8a;">BLOQUE ${E(bl)} · ${E(r.bloqueNombre || (QC.cfg && QC.cfg.bloques[bl]) || '')}</td></tr>`; }
      filas += `<tr><td style="font-weight:800; color:#2563eb;">${E(r.codigo)}</td><td>${E(r.texto)}</td><td style="text-align:center;"><span class="${r.resp === 'SI' ? 'badge-activo' : (r.resp === 'NA' ? 'badge-gris' : 'badge-falta')}">${E(r.resp) || '-'}</span></td></tr>`;
      if (r.tipCorrecta) filas += `<tr><td></td><td colspan="2" style="background:#fff7ed; color:#9a3412; font-weight:700;">✅ Tipificación correcta según Calidad: ${E(r.tipCorrecta)}</td></tr>`;
    });
    return `
      <div style="display:flex; flex-wrap:wrap; gap:18px; font-size:13px; font-weight:600; margin-bottom:14px;">
        <div>📅 ${E(e.Fecha)}</div>${QC.horaReg(e) ? `<div>🕒 Registrada a las ${E(QC.horaReg(e))}</div>` : ''}${e.IDC ? `<div>🔖 IDC: ${E(e.IDC)}</div>` : ''}<div>👤 Sup. ${E(e.Supervisor)}</div>
        <div>📋 ${E(e['Tipo de gestion'])}</div>${e['Celular Cliente'] ? `<div>📱 Cliente: ${E(e['Celular Cliente'])}</div>` : ''}<div>🎧 Evaluó: ${E(e.Calidad)}</div></div>
      <div class="resultado" style="justify-content:flex-start; margin:0 0 14px;">
        <div><small>PUNTAJE</small><span class="big">${E(e.Puntaje)}%</span></div>
        <div><small>NOTA (0-20)</small><span class="big">${E(e.Nota)}</span></div>
        <div><small>CALIFICACIÓN</small>${QC.badgeCalif(e.Calificacion)}</div></div>
      <table><thead><tr><th>Ítem</th><th>Detalle</th><th style="text-align:center;">Resultado</th></tr></thead><tbody>${filas}</tbody></table>
      <h4 style="margin:18px 0 6px;">Observaciones / Feedback</h4>${(() => { const o = QC.obsParse(e.Observaciones); return o.estructurada ? `${caja('<b>📊 Indicadores</b>\n' + E(o.ind))}<div style="height:8px;"></div>${caja('<b>🎯 Puntos de mejora</b>\n' + E(o.mej))}<div style="height:8px;"></div>${caja('<b>⏰ Tiempo de revisión</b>\n' + E(o.tiempo))}<div style="margin-top:8px; font-size:12px; font-weight:700; color:#15803d;">✅ Objetivo: ${E(QC.OBJETIVO_FB)}</div>` : caja(E(o.texto) || '-'); })()}
      ${QC.bloqueRespuesta(e, opts && opts.responder)}
      ${e.Feedback ? `<h4 style="margin:18px 0 6px;">Feedback (registro anterior)</h4>${caja(E(e.Feedback))}` : ''}
      ${au.length ? '<h4 style="margin:18px 0 6px;">🎧 Audios</h4>' + au.map((u, i) => `<div style="margin-bottom:6px; font-size:12px; font-weight:700;">Audio ${i + 1}</div><audio controls preload="none" src="${E(u)}" style="width:100%; margin-bottom:10px;"></audio>`).join('') : ''}
      ${im.length ? '<h4 style="margin:18px 0 6px;">🖼️ Capturas</h4><div class="img-grid">' + im.map(u => `<a href="${E(u)}" target="_blank"><img src="${E(u)}" loading="lazy"></a>`).join('') + '</div>' : ''}`;
  },
  abrirDetalle(e, titulo, opts) {
    document.getElementById('det-titulo').innerText = titulo || ('Evaluación - ' + e.Asesor);
    document.getElementById('det-contenido').innerHTML = QC.detalleHTML(e, opts);
    document.getElementById('modal-detalle').style.display = 'flex';
  },

  async exportarMonitoreo(lista, titulo, archivo, conCalidad) {
    if (!lista.length) return alert('No hay evaluaciones para exportar.');
    try { QC.loader('Preparando Excel...'); await QC.asegurarExcelJS(); } catch (e) { QC.loader(null); return alert(e.message); }
    QC.loader(null);
    const IT = QC.cfg.items, N = IT.length, FIN = Math.max(393, lista.length + 4);
    const cI = 7, cP = 7 + N, cN = 8 + N, cC = 9 + N, cO = 10 + N, COL_FIN = cO + (conCalidad ? 2 : 0);
    const L = n => { let s = ''; while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; };
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('MONITOREO', { views: [{ showGridLines: false, zoomScale: 85 }] });
    const borde = { style: 'thin', color: { argb: 'FFDCE4F7' } }, bordes = { top: borde, left: borde, bottom: borde, right: borde };
    const rell = argb => ({ type: 'pattern', pattern: 'solid', fgColor: { argb } });
    [7.4, 10, 38.9, 14.9, 10, 27.6, ...IT.map(() => 11.5), 13.9, 9, 16.3, 94, ...(conCalidad ? [24, 14] : [])].forEach((w, i) => ws.getColumn(i + 1).width = w);

    ws.mergeCells(1, 1, 1, COL_FIN - 1); ws.mergeCells(2, 1, 2, COL_FIN - 1); ws.mergeCells('A4:E4');
    ws.getCell('A1').value = titulo; ws.getCell('A1').font = { name: 'Arial', size: 14, bold: true, color: { argb: 'FF1E2761' } };
    ws.getCell('A1').alignment = { horizontal: 'left', vertical: 'middle' };
    ws.getCell('A2').value = 'El monitor marca SI/NO/NA en cada ítem al escuchar la llamada (lista desplegable; NA = no aplica, se cuenta como cumplido). El Puntaje, la Nota (0-20) y la Calificación se calculan solos una vez marcados todos los ítems. Pesos de referencia en la fila 4.';
    ws.getCell('A2').font = { name: 'Arial', size: 9.5, italic: true, color: { argb: 'FF5A6392' } };
    ws.getCell('A2').alignment = { vertical: 'top', wrapText: true };
    ws.getRow(1).height = 21.75; ws.getRow(2).height = 27.6; ws.getRow(3).height = 60;

    const cab = ['Fecha', 'IDC', 'Asesor', 'Celular Cliente', 'Supervisor', 'Tipo de gestion', ...IT.map(i => `${i.codigo} ${i.texto}`), 'Puntaje', 'Nota (0-20)', 'Calificación', 'Observaciones (PDP/TAT)', ...(conCalidad ? ['Evaluado por (Calidad)', 'Hora de registro'] : [])];
    cab.forEach((t, i) => { const c = ws.getCell(3, i + 1); c.value = t; c.font = { name: 'Arial', size: 9, bold: true, color: { argb: 'FFFFFFFF' } }; c.fill = rell('FF1E2761'); c.border = bordes; c.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true }; });

    ws.getCell('A4').value = 'PESO DEL ÍTEM →'; ws.getCell('A4').font = { name: 'Arial', size: 8.5, bold: true, italic: true, color: { argb: 'FF141A47' } };
    ws.getCell('A4').alignment = { horizontal: 'right', vertical: 'middle' };
    for (let c = 1; c <= COL_FIN; c++) ws.getCell(4, c).fill = rell('FFCADCFC');
    IT.forEach((it, i) => { const c = ws.getCell(4, cI + i); c.value = it.peso; c.numFmt = '0.0%'; c.font = { name: 'Arial', size: 8, bold: true, color: { argb: 'FFB8860B' } }; c.alignment = { horizontal: 'center', vertical: 'middle' }; c.border = bordes; });
    ws.getRow(4).height = 13.05;

    const parseFecha = f => { const m = (f || '').toString().split('/'); return m.length === 3 ? new Date(Date.UTC(+m[2], +m[1] - 1, +m[0])) : (f || null); };
    const rngI = r => `${L(cI)}${r}:${L(cI + N - 1)}${r}`, rngW = `$${L(cI)}$4:$${L(cI + N - 1)}$4`;
    for (let r = 5; r <= FIN; r++) {
      const e = lista[r - 5]; ws.getRow(r).height = 13.05;
      for (let c = 1; c <= COL_FIN; c++) {
        const cell = ws.getCell(r, c); cell.border = bordes;
        if (c < cP || c >= cO) cell.fill = rell('FFEDF2FC');
        if (c >= cI && c < cP) { cell.font = { name: 'Calibri', size: 11 }; cell.alignment = { horizontal: 'center', vertical: 'middle' }; }
        else if (c <= 6 || c > cO) { cell.font = { name: 'Arial', size: 8.7, bold: c === 3, color: { argb: 'FF22284F' } }; cell.alignment = { horizontal: c === 3 ? undefined : 'center', vertical: 'middle' }; }
        else if (c === cO) { cell.font = { name: 'Arial', size: 8.7, color: { argb: 'FF22284F' } }; cell.alignment = { vertical: 'middle', wrapText: true }; }
      }
      ws.getCell(r, 1).numFmt = 'd-mmm';
      ws.getCell(r, cP).value = { formula: `IF(COUNTBLANK(${rngI(r)})>0,"",SUMPRODUCT(${rngW},((${rngI(r)}="SI")+(${rngI(r)}="NA"))*1)/SUM(${rngW}))`, result: e ? QC.num(e.Puntaje) / 100 : '' };
      ws.getCell(r, cN).value = { formula: `IF(${L(cP)}${r}="","",ROUND(${L(cP)}${r}*20,1))`, result: e ? QC.num(e.Nota) : '' };
      ws.getCell(r, cC).value = { formula: `IF(${L(cP)}${r}="","",IF(${L(cP)}${r}>=${QC.cfg.umbrales.excelente},"Excelente",IF(${L(cP)}${r}>=${QC.cfg.umbrales.cumple},"Cumple","Refuerzo inmediato")))`, result: e ? (e.Calificacion || '') : '' };
      ws.getCell(r, cP).numFmt = '0.0%'; ws.getCell(r, cN).numFmt = '0.0';
      ws.getCell(r, cP).font = { name: 'Arial', size: 9, bold: true, color: { argb: 'FF1E2761' } };
      ws.getCell(r, cN).font = { name: 'Arial', size: 9, bold: true, color: { argb: 'FF22284F' } };
      ws.getCell(r, cC).font = { name: 'Arial', size: 8.7, bold: true, color: { argb: 'FF22284F' } };
      [cP, cN, cC].forEach(c => ws.getCell(r, c).alignment = { horizontal: 'center', vertical: 'middle' });
      if (e) {
        const mapa = {}; QC.respuestas(e).forEach(x => mapa[x.codigo] = x.resp);
        ws.getCell(r, 1).value = parseFecha(e.Fecha); ws.getCell(r, 2).value = e.IDC || ''; ws.getCell(r, 3).value = e.Asesor || '';
        ws.getCell(r, 4).value = e['Celular Cliente'] || ''; ws.getCell(r, 5).value = e.Supervisor || ''; ws.getCell(r, 6).value = e['Tipo de gestion'] || '';
        IT.forEach((it, i) => ws.getCell(r, cI + i).value = mapa[it.codigo] || null);
        ws.getCell(r, cO).value = e.Observaciones || '';
        if (conCalidad) { ws.getCell(r, cO + 1).value = e.Calidad || ''; ws.getCell(r, cO + 2).value = QC.horaReg(e) || ''; }
      }
    }
    ws.dataValidations.add(`${L(cI)}5:${L(cI + N - 1)}${FIN}`, { type: 'list', allowBlank: true, formulae: ['"SI,NO,NA"'] });
    const regla = (t, fondo, letra) => ({ type: 'cellIs', operator: 'equal', formulae: [`"${t}"`], style: { font: { bold: true, color: { argb: letra } }, fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: fondo } } } });
    ws.addConditionalFormatting({ ref: `${L(cC)}5:${L(cC)}${FIN}`, rules: [regla('Excelente', 'FFE3F3EC', 'FF1E7A5A'), regla('Cumple', 'FFFFF6E4', 'FFB8860B'), regla('Refuerzo inmediato', 'FFFDF0EE', 'FF7A2E3A')] });
    ws.autoFilter = { from: 'A3', to: `${L(COL_FIN)}${FIN}` };

    // ---- Pestaña 2: feedback de Calidad + compromiso y conformidad del asesor (siempre, para todos los roles) ----
    const w2 = wb.addWorksheet('COMPROMISOS', { views: [{ showGridLines: false, zoomScale: 90, state: 'frozen', ySplit: 3 }] });
    const cols2 = [['Fecha', 11], ['Hora registro', 10], ['IDC', 13], ['Asesor', 34], ['Supervisor', 20], ['Evaluó (Calidad)', 22], ['Tipo de gestión', 24], ['Nota (0-20)', 9], ['Calificación', 17],
      ['📊 Indicadores', 42], ['🎯 Puntos de mejora', 42], ['⏰ Tiempo de revisión', 30], ['Respuesta del asesor', 17], ['🤝 Compromiso de mejora del asesor', 60], ['Fecha respuesta', 17]];
    cols2.forEach(([, w], i) => w2.getColumn(i + 1).width = w);
    w2.mergeCells(1, 1, 1, cols2.length); w2.mergeCells(2, 1, 2, cols2.length);
    w2.getCell('A1').value = 'COMPROMISOS DE MEJORA Y CONFORMIDAD DEL ASESOR - ' + titulo.replace(/^.*CALIDAD - /, 'CALIDAD - ');
    w2.getCell('A1').font = { name: 'Arial', size: 14, bold: true, color: { argb: 'FF1E2761' } };
    w2.getCell('A2').value = 'Feedback entregado por Calidad (indicadores, puntos de mejora y tiempo de revisión) y la respuesta del asesor: si está de acuerdo o no, su compromiso de mejora y cuándo respondió. "Pendiente" = el asesor aún no responde.';
    w2.getCell('A2').font = { name: 'Arial', size: 9.5, italic: true, color: { argb: 'FF5A6392' } };
    w2.getCell('A2').alignment = { vertical: 'top', wrapText: true };
    w2.getRow(1).height = 21.75; w2.getRow(2).height = 27.6; w2.getRow(3).height = 32;
    cols2.forEach(([t], i) => { const c = w2.getCell(3, i + 1); c.value = t; c.font = { name: 'Arial', size: 9, bold: true, color: { argb: 'FFFFFFFF' } }; c.fill = rell('FF1E2761'); c.border = bordes; c.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true }; });
    const ESTADO = { si: ['De acuerdo', 'FFE3F3EC', 'FF1E7A5A'], no: ['No de acuerdo', 'FFFDF0EE', 'FF7A2E3A'], pendiente: ['Pendiente', 'FFFFF6E4', 'FFB8860B'], 'sin-feedback': ['Sin feedback', 'FFEDF2FC', 'FF5A6392'] };
    lista.forEach((e, k) => {
      const r = k + 4, o = QC.obsParse(e.Observaciones), est = ESTADO[QC.respEstado(e)];
      const vals = [parseFecha(e.Fecha), QC.horaReg(e) || '', e.IDC || '', e.Asesor || '', e.Supervisor || '', e.Calidad || '', e['Tipo de gestion'] || '', QC.num(e.Nota), e.Calificacion || '',
        o.estructurada ? o.ind : (o.texto || ''), o.estructurada ? o.mej : '', o.estructurada ? o.tiempo : '', est[0], e['Compromiso Asesor'] || '', e['Fecha Respuesta'] || ''];
      vals.forEach((v, i) => {
        const c = w2.getCell(r, i + 1); c.value = v; c.border = bordes;
        c.font = { name: 'Arial', size: 8.7, bold: i === 3 || i === 12, color: { argb: i === 12 ? est[2] : 'FF22284F' } };
        c.alignment = { vertical: 'top', horizontal: [3, 9, 10, 11, 13].includes(i) ? 'left' : 'center', wrapText: true };
        if (i === 12) c.fill = rell(est[1]);
      });
      w2.getCell(r, 1).numFmt = 'dd/mm/yyyy'; w2.getCell(r, 8).numFmt = '0.0';
    });
    w2.autoFilter = { from: 'A3', to: `${L(cols2.length)}${Math.max(4, lista.length + 3)}` };

    const buf = await wb.xlsx.writeBuffer();
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
    a.download = archivo; document.body.appendChild(a); a.click(); a.remove();
  }
};
QC.cfg = QC.copiarDefault();
