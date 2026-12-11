/* Informes de Gastos por socio y sociedad (HTML para imprimir/PDF y Excel con formato).
 * Las funciones de abajo están copiadas TAL CUAL del artefacto «Gastos por socio y sociedad»
 * (generado por tools/portar_gastos.py; no editar a mano). Solo cambia de dónde salen los datos (dash) y cómo se entregan. */
(function () {
  'use strict';
  function cargar(src, glob) {
    if (window[glob]) return Promise.resolve(window[glob]);
    return new Promise(function (res, rej) { var s = document.createElement('script'); s.src = src; s.onload = function () { res(window[glob]); }; s.onerror = function () { rej(new Error('No se pudo cargar ' + src)); }; document.head.appendChild(s); });
  }
  function cargarExcelJS() { return cargar('vendor/exceljs.min.js', 'ExcelJS'); }

  /** Arma el entorno que esperan las funciones del artefacto: datos, filtros (período y socio/sociedad) y formatos. */
  function crear(filas, periodo, entidad) {
    var d3 = window.d3;
    var datos = filas.map(function (r) { return { id: r.id, fecha: r.fecha, mes: r.fecha.slice(0, 7), asignado: r.asignado, tipo: r.tipo, descripcion: r.descripcion, importe: r.importe, caja: r.caja, comprobante: r.comprobante }; });
    var meses = Array.from(new Set(datos.map(function (r) { return r.mes; }))).sort();
    var dash = { data: function () { return { status: 'ok', data: datos }; }, params: function () { return { periodo: periodo || '', entidad: entidad || '' }; } };
    const loc = d3.formatLocale({ decimal: ',', thousands: '.', grouping: [3], currency: ['$ ', ''] });
    const money = loc.format('$,.0f'), money2 = loc.format('$,.2f'), pct = loc.format('.0%');
    const MESES = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
    function compact(v) { const a = Math.abs(v); if (a >= 1e6) return '$ ' + loc.format(',.1f')(v / 1e6) + ' M'; if (a >= 1e3) return '$ ' + loc.format(',.0f')(v / 1e3) + ' mil'; return money(v); }
    const mesLargo = (m) => { const [y, mm] = m.split('-'); return MESES[+mm - 1] + ' ' + y; };
    const perLabel = (p) => (p ? mesLargo(p) : (meses.length ? (meses[0].slice(0, 4) === meses[meses.length - 1].slice(0, 4) ? MESES[+meses[0].slice(5) - 1] : mesLargo(meses[0])) + ' a ' + mesLargo(meses[meses.length - 1]) : ''));
    const fecha = (s) => { const [y, m, d] = s.split('-'); return d + '/' + m + '/' + y; };
    const cap = (s) => s.replace(/^./, (c) => c.toUpperCase());
    const G = { money, money2, pct, compact, mesLargo, perLabel, fecha, cap };
  const ORDEN = ['PEÑA MIGUEL', 'PEÑA GEORGINA', 'PEÑA JOSE', 'PEÑA GISELA', 'TURISMO', 'UNITUR', 'ADOBE', 'ALTAVID', 'OROPEL', 'NIHUIL'];
  const PAL = ['#5cae84', '#7fb1d6', '#e39d7c', '#a593d4', '#d4b65a', '#58b1aa', '#9aaa86', '#d98aa6', '#8fcfa8', '#f0b99a'];
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function informeHTML() {
    const g = dash.data('gastos');
    if (g.status !== 'ok') return null;
    const p = dash.params();
    const per = g.data.filter((r) => !p.periodo || r.mes === p.periodo);
    const rows = per.filter((r) => !p.entidad || r.asignado === p.entidad).map((r) => Object.assign({}, r, { imp: +r.importe }));
    const todo = d3.sum(per, (r) => +r.importe);
    const total = d3.sum(rows, (r) => r.imp);
    const titulo = p.entidad ? p.entidad : 'Resumen general';
    const periodo = G.cap(G.perLabel(p.periodo));
    const hoy = new Date();
    const emit = String(hoy.getDate()).padStart(2, '0') + '/' + String(hoy.getMonth() + 1).padStart(2, '0') + '/' + hoy.getFullYear();
    const kpi = (k, v) => `<div class="k"><span>${esc(k)}</span><b>${esc(v)}</b></div>`;
    let kpis = kpi('Total de gastos', G.money(total)) + kpi('Movimientos', String(rows.length));
    if (p.entidad) kpis += kpi('Parte del total', G.pct(todo ? total / todo : 0)) + kpi('Promedio por movimiento', G.money(rows.length ? total / rows.length : 0));
    else { const s = d3.sum(rows.filter((r) => r.tipo === 'Socio'), (r) => r.imp); kpis += kpi('Socios', G.money(s) + ' · ' + G.pct(total ? s / total : 0)) + kpi('Sociedades', G.money(total - s) + ' · ' + G.pct(total ? (total - s) / total : 0)); }
    const groups = (key) => d3.rollups(rows, (v) => ({ t: d3.sum(v, (r) => r.imp), n: v.length, tipo: v[0].tipo }), (r) => key(r)).map(([k, o]) => ({ k, ...o })).sort((a, b) => b.t - a.t);
    function barsSVG(items, colorOf) {
      const W = 680, rh = 30, lw = 210, H = items.length * rh + 6, max = d3.max(items, (d) => d.t) || 1;
      return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img">` + items.map((d, i) => {
        const w = Math.max(2, (Math.max(0, d.t) / max) * (W - lw - 150)), y = i * rh + 4;
        return `<text x="${lw - 10}" y="${y + 15}" text-anchor="end" font-size="12" fill="#222">${esc(d.k.length > 30 ? d.k.slice(0, 29) + '…' : d.k)}</text>` +
          `<rect x="${lw}" y="${y + 3}" width="${w.toFixed(1)}" height="18" rx="6" fill="${colorOf(d, i)}"/>` +
          `<text x="${(lw + w + 8).toFixed(1)}" y="${y + 15}" font-size="12" fill="#222">${esc(G.compact(d.t))} · ${esc(G.pct(total ? d.t / total : 0))}</text>`;
      }).join('') + '</svg>';
    }
    function donutSVG(items) {
      const S = 220, R = 100, ri = 64, pie = d3.pie().value((d) => Math.max(0, d.t)).sort(null), arc = d3.arc().innerRadius(ri).outerRadius(R).cornerRadius(4).padAngle(0.01);
      const arcs = pie(items).map((a, i) => `<path d="${arc(a)}" fill="${PAL[i % PAL.length]}" transform="translate(${S / 2},${S / 2})"/>`).join('');
      const leg = items.map((d, i) => `<div class="lg"><i style="background:${PAL[i % PAL.length]}"></i><span>${esc(d.k)}</span><b>${esc(G.pct(total ? d.t / total : 0))}</b><em>${esc(G.money(d.t))}</em></div>`).join('');
      return `<div class="donut"><svg viewBox="0 0 ${S} ${S}" width="220" height="220">${arcs}<text x="110" y="106" text-anchor="middle" font-size="11" fill="#666">TOTAL</text><text x="110" y="128" text-anchor="middle" font-size="18" font-weight="600" fill="#111">${esc(G.compact(total))}</text></svg><div class="legs">${leg}</div></div>`;
    }
    const meses = Array.from(new Set(g.data.map((r) => r.mes))).sort();
    const mrows = meses.map((m) => ({ k: G.cap(G.mesLargo(m)), t: d3.sum(rows.filter((r) => r.mes === m), (r) => r.imp), n: rows.filter((r) => r.mes === m).length }));
    function colsSVG(items) {
      const W = 680, H = 220, b = 26, t = 22, max = d3.max(items, (d) => d.t) || 1, bw = (W / items.length) * 0.6;
      return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img"><line x1="0" x2="${W}" y1="${H - b}" y2="${H - b}" stroke="#ccc"/>` + items.map((d, i) => {
        const cx = (i + 0.5) * (W / items.length), h = Math.max(0, d.t) / max * (H - b - t);
        return `<rect x="${(cx - bw / 2).toFixed(1)}" y="${(H - b - h).toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" rx="6" fill="${PAL[0]}"/>` +
          `<text x="${cx.toFixed(1)}" y="${H - 8}" text-anchor="middle" font-size="11" fill="#555">${esc(d.k.slice(0, 3))}</text>` +
          (d.t ? `<text x="${cx.toFixed(1)}" y="${(H - b - h - 6).toFixed(1)}" text-anchor="middle" font-size="11" fill="#222">${esc(G.compact(d.t).replace('$ ', ''))}</text>` : '');
      }).join('') + '</svg>';
    }
    const tabla = (heads, body) => `<table><thead><tr>${heads.map((h, i) => `<th${i >= heads.length - 2 ? ' class="r"' : ''}>${esc(h)}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table>`;
    let secciones = '';
    if (!p.entidad) {
      const ents = groups((r) => r.asignado);
      const S = 300, R = 146, ri = 92, pie = d3.pie().value((d) => Math.max(0, d.t)).sort(null), arc = d3.arc().innerRadius(ri).outerRadius(R).cornerRadius(6).padAngle(0.012);
      const ps = pie(ents);
      const arcs = ps.map((a, i) => `<path d="${arc(a)}" fill="${PAL[i % PAL.length]}" transform="translate(${S / 2},${S / 2})"/>`).join('');
      const lab = ps.filter((a) => a.endAngle - a.startAngle > 0.32).map((a) => { const [x, y] = arc.centroid(a); return `<text x="${(x + S / 2).toFixed(1)}" y="${(y + S / 2 + 4).toFixed(1)}" text-anchor="middle" font-size="12" font-weight="700" fill="#fff">${esc(G.pct(total ? a.data.t / total : 0))}</text>`; }).join('');
      const donut = `<svg viewBox="0 0 ${S} ${S}" width="300" height="300" role="img">${arcs}${lab}<text x="150" y="134" text-anchor="middle" font-size="12" fill="#5e6b63" letter-spacing="1.5">TOTAL</text><text x="150" y="164" text-anchor="middle" font-size="26" font-weight="700" fill="#111">${esc(G.compact(total))}</text><text x="150" y="186" text-anchor="middle" font-size="11.5" fill="#5e6b63">${rows.length} movimientos</text></svg>`;
      const maxT = d3.max(ents, (d) => d.t) || 1;
      const filas = ents.map((d, i) => `<tr><td><span class="dot" style="background:${PAL[i % PAL.length]}"></span><b>${esc(d.k)}</b><small>${esc(d.tipo)}</small></td><td class="bc"><div class="bt"><i style="width:${(Math.max(0, d.t) / maxT * 100).toFixed(1)}%;background:${PAL[i % PAL.length]}"></i></div></td><td class="r pc">${esc(G.pct(total ? d.t / total : 0))}</td><td class="r">${d.n}</td><td class="r am">${esc(G.money2(d.t))}</td></tr>`).join('');
      secciones += `<h2>Reparto del total por socio y sociedad</h2><div class="rep"><div class="rd">${donut}</div><table class="rt"><thead><tr><th>Socio / sociedad</th><th></th><th class="r">%</th><th class="r">Mov.</th><th class="r">Total</th></tr></thead><tbody>${filas}<tr class="tot"><td>Total</td><td></td><td class="r">100%</td><td class="r">${rows.length}</td><td class="r am">${esc(G.money2(total))}</td></tr></tbody></table></div>`;
    } else {
      const conc = groups((r) => r.descripcion.trim().toUpperCase()).slice(0, 12);
      const cajas = groups((r) => r.caja);
      secciones += `<h2>¿En qué se gastó?</h2>${barsSVG(conc, (d, i) => PAL[i % PAL.length])}`;
      secciones += `<h2>¿De qué caja salió?</h2>${donutSVG(cajas)}`;
    }
    if (!p.periodo) secciones += `<h2>Mes a mes</h2>${colsSVG(mrows)}` + tabla(['Mes', 'Movimientos', 'Total'], mrows.map((d) => `<tr><td>${esc(d.k)}</td><td class="r">${d.n}</td><td class="r">${esc(G.money2(d.t))}</td></tr>`).join(''));
    const det = rows.slice().sort((a, b) => (a.fecha < b.fecha ? -1 : a.fecha > b.fecha ? 1 : (+a.id) - (+b.id)));
    secciones += `<h2 class="pb">Detalle de movimientos (${det.length})</h2>` + tabla(['Fecha', 'Asignado a', 'Descripción', 'Caja', 'Comprobante', 'Importe'],
      det.map((r) => `<tr><td>${esc(G.fecha(r.fecha))}</td><td>${esc(r.asignado)}</td><td>${esc(r.descripcion)}</td><td>${esc(r.caja)}</td><td class="r">${esc(r.comprobante)}</td><td class="r${r.imp < 0 ? ' neg' : ''}">${esc(G.money2(r.imp))}</td></tr>`).join(''));
    const css = `*{box-sizing:border-box}body{font-family:ui-rounded,"SF Pro Rounded",Nunito,"Varela Round","Arial Rounded MT Bold",system-ui,sans-serif;color:#111;margin:0;background:#fff}
.w{max-width:860px;margin:0 auto;padding:36px 32px}.hd{border-radius:20px;padding:26px 28px;background:linear-gradient(135deg,#e9f6ee,#fdf1ea);margin-bottom:22px}
.ey{font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:#5e6b63;margin:0 0 6px}h1{font-size:30px;margin:0 0 4px}.sb{color:#5e6b63;margin:0;font-size:14px}
.ks{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:10px}.k{border:1px solid #e3ece3;border-radius:14px;padding:12px 14px}.k span{display:block;font-size:11px;color:#5e6b63;margin-bottom:4px}.k b{font-size:17px}
h2{font-size:16px;margin:28px 0 10px}.donut{display:flex;gap:24px;align-items:center;flex-wrap:wrap}.legs{flex:1;min-width:260px;display:grid;gap:6px}
.lg{display:grid;grid-template-columns:12px 1fr auto auto;gap:10px;align-items:center;font-size:12.5px}.lg i{width:12px;height:12px;border-radius:4px}.lg b{font-weight:600}.lg em{font-style:normal;color:#5e6b63;min-width:110px;text-align:right}
table{width:100%;border-collapse:collapse;font-size:12px;margin-top:8px}th{text-align:left;font-size:10.5px;text-transform:uppercase;letter-spacing:.05em;color:#5e6b63;border-bottom:1px solid #dcebdc;padding:7px 8px}
td{padding:7px 8px;border-bottom:1px solid #eef4ee}.r{text-align:right;white-space:nowrap}.neg{color:#b4473c}tr.tot td{font-weight:700;border-top:1.5px solid #9aaa9e}tbody tr:nth-child(even) td{background:#f8fbf8}
.rep{display:flex;flex-direction:column;align-items:center;gap:18px;border:1px solid #e3ece3;border-radius:20px;padding:22px 20px 14px}.rd{display:flex;justify-content:center}
.rt{margin:0}.rt td{padding:8px 8px;vertical-align:middle}.rt td b{font-weight:600;font-size:12.5px}.rt td small{display:block;color:#7a877f;font-size:10.5px;margin-left:20px}
.dot{display:inline-block;width:11px;height:11px;border-radius:4px;margin-right:9px;vertical-align:-1px}.bc{width:34%}.bt{height:9px;border-radius:9px;background:#eef4ee;overflow:hidden}.bt i{display:block;height:100%;border-radius:9px}
.pc{font-weight:700}.am{font-weight:600}.rt tbody tr:nth-child(even) td{background:transparent}.bt,.bt i,.dot{-webkit-print-color-adjust:exact;print-color-adjust:exact}
.ft{margin-top:28px;font-size:11px;color:#7a877f;border-top:1px dashed #dcebdc;padding-top:12px;line-height:1.6}
@media print{.w{padding:0}.pb{break-before:page}.hd,.k,tbody tr:nth-child(even) td{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
@page{margin:14mm}`;
    const html = `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>${esc('Informe de gastos - ' + titulo + ' - ' + periodo)}</title><style>${css}</style></head><body><div class="w">
<div class="hd"><p class="ey">UNITUR · Informe de gastos</p><h1>${esc(titulo)}</h1><p class="sb">${esc(periodo)} · emitido el ${esc(emit)}</p></div>
<div class="ks">${kpis}</div>${secciones}
<div class="ft">Egresos de Efectivo, Mercado Pago y BBVA (030/7 y 031/4) con descripción que nombra a un socio o sociedad, más los pagos hechos por Totals a su nombre. Lo que dice "turismo" va a TURISMO. Las reversiones restan. Para guardarlo en PDF: abrilo y usá Imprimir → Guardar como PDF.</div>
</div></body></html>`;
    return { html, nombre: ('Informe gastos - ' + titulo + ' - ' + periodo).replace(/[\\/:*?"<>|]/g, '-') };
  }
    const PERI = () => dash.params().periodo || '';
  function datosPeriodo() {
    const g = dash.data('gastos');
    if (g.status !== 'ok') return null;
    const p = PERI();
    const rows = g.data.filter((r) => !p || r.mes === p).map((r) => Object.assign({}, r, { imp: +r.importe }))
      .sort((a, b) => (a.fecha < b.fecha ? -1 : a.fecha > b.fecha ? 1 : (+a.id) - (+b.id)));
    const pos = (n) => (ORDEN.indexOf(n) < 0 ? 99 : ORDEN.indexOf(n));
    const ents = d3.rollups(rows, (v) => ({ rows: v, t: d3.sum(v, (r) => r.imp), n: v.length, tipo: v[0].tipo }), (r) => r.asignado)
      .map(([k, o]) => ({ k, ...o })).sort((a, b) => b.t - a.t || pos(a.k) - pos(b.k));
    const etiqueta = p ? G.cap(G.mesLargo(p)) + ' (' + p.slice(5, 7) + '/' + p.slice(0, 4) + ')' : 'Todos los períodos (' + G.cap(G.perLabel('')) + ')';
    return { p, rows, ents, total: d3.sum(rows, (r) => r.imp), etiqueta, archivo: p ? p.slice(5, 7) + '-' + p.slice(0, 4) : 'todos los periodos' };
  }
  function informeCompleto() {
    const D = datosPeriodo();
    if (!D) return null;
    const { rows, ents, total } = D;
    const hoy = new Date();
    const emit = String(hoy.getDate()).padStart(2, '0') + '/' + String(hoy.getMonth() + 1).padStart(2, '0') + '/' + hoy.getFullYear();
    const socios = d3.sum(rows.filter((r) => r.tipo === 'Socio'), (r) => r.imp);
    const kpi = (k, v) => `<div class="k"><span>${esc(k)}</span><b>${esc(v)}</b></div>`;
    const kpis = kpi('Total de gastos', G.money(total)) + kpi('Movimientos', String(rows.length)) + kpi('Socios', G.money(socios) + ' · ' + G.pct(total ? socios / total : 0)) + kpi('Sociedades', G.money(total - socios) + ' · ' + G.pct(total ? (total - socios) / total : 0));
    const S = 300, R = 146, ri = 92, pie = d3.pie().value((d) => Math.max(0, d.t)).sort(null), arc = d3.arc().innerRadius(ri).outerRadius(R).cornerRadius(6).padAngle(0.012);
    const ps = pie(ents);
    const arcs = ps.map((a, i) => `<path d="${arc(a)}" fill="${PAL[i % PAL.length]}" transform="translate(150,150)"/>`).join('');
    const lab = ps.filter((a) => a.endAngle - a.startAngle > 0.32).map((a) => { const [x, y] = arc.centroid(a); return `<text x="${(x + 150).toFixed(1)}" y="${(y + 154).toFixed(1)}" text-anchor="middle" font-size="12" font-weight="700" fill="#fff">${esc(G.pct(total ? a.data.t / total : 0))}</text>`; }).join('');
    const donut = `<svg viewBox="0 0 ${S} ${S}" width="300" height="300">${arcs}${lab}<text x="150" y="134" text-anchor="middle" font-size="12" fill="#5e6b63" letter-spacing="1.5">TOTAL</text><text x="150" y="164" text-anchor="middle" font-size="26" font-weight="700" fill="#111">${esc(G.compact(total))}</text><text x="150" y="186" text-anchor="middle" font-size="11.5" fill="#5e6b63">${rows.length} movimientos</text></svg>`;
    const maxT = d3.max(ents, (d) => d.t) || 1;
    const filas = ents.map((d, i) => `<tr><td><span class="dot" style="background:${PAL[i % PAL.length]}"></span><a href="#e${i}"><b>${esc(d.k)}</b></a><small>${esc(d.tipo)}</small></td><td class="bc"><div class="bt"><i style="width:${(Math.max(0, d.t) / maxT * 100).toFixed(1)}%;background:${PAL[i % PAL.length]}"></i></div></td><td class="r pc">${esc(G.pct(total ? d.t / total : 0))}</td><td class="r">${d.n}</td><td class="r am">${esc(G.money2(d.t))}</td></tr>`).join('');
    let html = `<h2>Resumen general</h2><div class="rep"><div class="rd">${donut}</div><table class="rt"><thead><tr><th>Socio / sociedad</th><th></th><th class="r">%</th><th class="r">Mov.</th><th class="r">Total</th></tr></thead><tbody>${filas}<tr class="tot"><td>Total</td><td></td><td class="r">100%</td><td class="r">${rows.length}</td><td class="r am">${esc(G.money2(total))}</td></tr></tbody></table></div>`;
    html += `<h2 class="pb">Detalle por socio y sociedad</h2>`;
    ents.forEach((d, i) => {
      const cajas = d3.rollups(d.rows, (v) => d3.sum(v, (r) => r.imp), (r) => r.caja).sort((a, b) => b[1] - a[1]).map(([c, v]) => esc(c) + ' ' + esc(G.money(v))).join(' · ');
      html += `<section class="ent" id="e${i}"><div class="eh" style="border-color:${PAL[i % PAL.length]}"><div><h3>${esc(d.k)}</h3><p>${esc(d.tipo)} · ${d.n} movimientos · ${esc(G.pct(total ? d.t / total : 0))} del total</p><p class="cj">${cajas}</p></div><b>${esc(G.money2(d.t))}</b></div>`;
      html += `<table><thead><tr><th>Fecha</th><th>Descripción</th><th>Caja</th><th class="r">Comprobante</th><th class="r">Importe</th></tr></thead><tbody>` +
        d.rows.map((r) => `<tr><td>${esc(G.fecha(r.fecha))}</td><td>${esc(r.descripcion)}</td><td>${esc(r.caja)}</td><td class="r">${esc(r.comprobante)}</td><td class="r${r.imp < 0 ? ' neg' : ''}">${esc(G.money2(r.imp))}</td></tr>`).join('') +
        `<tr class="tot"><td colspan="4">Total ${esc(d.k)}</td><td class="r">${esc(G.money2(d.t))}</td></tr></tbody></table></section>`;
    });
    const css = `*{box-sizing:border-box}body{font-family:Nunito,ui-rounded,"SF Pro Rounded","Arial Rounded MT Bold",system-ui,sans-serif;color:#111;margin:0;background:#fff}a{color:inherit;text-decoration:none}
.w{max-width:880px;margin:0 auto;padding:36px 32px}.hd{border-radius:20px;padding:26px 28px;background:linear-gradient(135deg,#e9f6ee,#fdf1ea);margin-bottom:22px}
.ey{font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:#5e6b63;margin:0 0 6px}h1{font-size:30px;margin:0 0 4px}.sb{color:#5e6b63;margin:0;font-size:14px}
.ks{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:10px}.k{border:1px solid #e3ece3;border-radius:14px;padding:12px 14px}.k span{display:block;font-size:11px;color:#5e6b63;margin-bottom:4px}.k b{font-size:16px}
h2{font-size:18px;margin:30px 0 12px}table{width:100%;border-collapse:collapse;font-size:12px;margin-top:8px}th{text-align:left;font-size:10.5px;text-transform:uppercase;letter-spacing:.05em;color:#5e6b63;border-bottom:1px solid #dcebdc;padding:7px 8px}
td{padding:7px 8px;border-bottom:1px solid #eef4ee;vertical-align:top}.r{text-align:right;white-space:nowrap}.neg{color:#b4473c}tr.tot td{font-weight:700;border-top:1.5px solid #9aaa9e;border-bottom:0}
.rep{display:flex;flex-direction:column;align-items:center;gap:18px;border:1px solid #e3ece3;border-radius:20px;padding:22px 20px 14px}
.rt{margin:0}.rt td{padding:8px;vertical-align:middle}.rt td b{font-weight:600;font-size:12.5px}.rt td small{display:block;color:#7a877f;font-size:10.5px;margin-left:20px}
.dot{display:inline-block;width:11px;height:11px;border-radius:4px;margin-right:9px;vertical-align:-1px}.bc{width:34%}.bt{height:9px;border-radius:9px;background:#eef4ee;overflow:hidden}.bt i{display:block;height:100%;border-radius:9px}.pc{font-weight:700}.am{font-weight:600}
.ent{margin:0 0 26px;break-inside:auto}.eh{display:flex;justify-content:space-between;align-items:flex-end;gap:16px;border-left:6px solid;border-radius:12px;background:#f6faf7;padding:12px 16px}
.eh h3{margin:0 0 2px;font-size:16px}.eh p{margin:0;font-size:12px;color:#5e6b63}.eh .cj{margin-top:3px;font-size:11px}.eh b{font-size:17px;white-space:nowrap}
.ft{margin-top:28px;font-size:11px;color:#7a877f;border-top:1px dashed #dcebdc;padding-top:12px;line-height:1.6}
@media print{.w{padding:0}.pb{break-before:page}.eh,.hd,.k,.bt,.bt i,.dot{-webkit-print-color-adjust:exact;print-color-adjust:exact}.eh{break-after:avoid}}@page{margin:14mm}`;
    const doc = `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>${esc('Informe de gastos - ' + D.etiqueta)}</title><link href="https://fonts.googleapis.com/css2?family=Nunito:wght@400;600;700;800&display=swap" rel="stylesheet"><style>${css}</style></head><body><div class="w">
<div class="hd"><p class="ey">UNITUR · Informe de gastos por socio y sociedad</p><h1>${esc(D.etiqueta)}</h1><p class="sb">Emitido el ${esc(emit)}</p></div>
<div class="ks">${kpis}</div>${html}
<div class="ft">Egresos de Efectivo, Mercado Pago y BBVA con descripción que nombra a un socio o sociedad, gastos asignados a mano y pagos hechos por Totals a su nombre. Las reversiones restan. Para guardarlo en PDF: abrilo y usá Imprimir → Guardar como PDF.</div>
</div></body></html>`;
    return { data: doc, nombre: 'Informe gastos ' + D.archivo + '.html' };
  }
  const XPAL = ['5CAE84', '7FB1D6', 'E39D7C', 'A593D4', 'D4B65A', '58B1AA', '9AAA86', 'D98AA6', '8FCFA8', 'F0B99A'];
  function lienzo(w, h) { const c = document.createElement('canvas'); c.width = w * 2; c.height = h * 2; const x = c.getContext('2d'); x.scale(2, 2); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); return [c, x]; }
  const FNT = (s, b) => (b ? '700 ' : '400 ') + s + 'px Nunito, Arial, sans-serif';
  function graficoAnillo(titulo, items, total) {
    const W = 640, H = Math.max(340, 70 + Math.min(items.length, 10) * 27), [c, x] = lienzo(W, H);
    x.fillStyle = '#111'; x.font = FNT(17, 1); x.fillText(titulo, 20, 32);
    const cx = 170, cy = Math.max(190, H / 2 + 10), R = 120, r = 74; let a0 = -Math.PI / 2;
    items.forEach((d, i) => { const a1 = a0 + (Math.max(0, d.t) / (total || 1)) * Math.PI * 2; x.beginPath(); x.arc(cx, cy, R, a0, a1); x.arc(cx, cy, r, a1, a0, true); x.closePath(); x.fillStyle = '#' + XPAL[i % XPAL.length]; x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 2; x.stroke(); a0 = a1; });
    x.textAlign = 'center'; x.fillStyle = '#5e6b63'; x.font = FNT(11, 0); x.fillText('TOTAL', cx, cy - 6); x.fillStyle = '#111'; x.font = FNT(18, 1); x.fillText(G.compact(total), cx, cy + 16); x.textAlign = 'left';
    items.slice(0, 10).forEach((d, i) => { const y = 72 + i * 27; x.fillStyle = '#' + XPAL[i % XPAL.length]; x.beginPath(); x.roundRect ? x.roundRect(330, y - 11, 14, 14, 4) : x.rect(330, y - 11, 14, 14); x.fill(); x.fillStyle = '#111'; x.font = FNT(13, 1); x.fillText(d.k, 354, y); x.font = FNT(12, 0); x.fillStyle = '#5e6b63'; x.fillText(G.pct(total ? d.t / total : 0) + ' · ' + G.money(d.t), 354, y + 15); });
    return [c.toDataURL('image/png'), H];
  }
  function graficoBarras(titulo, items) {
    const W = 640, rh = 30, H = 60 + items.length * rh, [c, x] = lienzo(W, H);
    x.fillStyle = '#111'; x.font = FNT(17, 1); x.fillText(titulo, 20, 32);
    const L = 170, max = d3.max(items, (d) => d.t) || 1, bw = W - L - 130;
    items.forEach((d, i) => {
      const y = 52 + i * rh, w = Math.max(3, Math.max(0, d.t) / max * bw);
      x.fillStyle = '#222'; x.font = FNT(12, 1); x.textAlign = 'right'; x.fillText(d.k, L - 10, y + 14); x.textAlign = 'left';
      x.fillStyle = '#EEF4EE'; x.beginPath(); x.roundRect ? x.roundRect(L, y + 3, bw, 16, 8) : x.rect(L, y + 3, bw, 16); x.fill();
      x.fillStyle = d.tipo === 'Socio' ? '#5CAE84' : '#E39D7C'; x.beginPath(); x.roundRect ? x.roundRect(L, y + 3, w, 16, 8) : x.rect(L, y + 3, w, 16); x.fill();
      x.fillStyle = '#111'; x.font = FNT(12, 0); x.fillText(G.compact(d.t), L + bw + 10, y + 15);
    });
    return [c.toDataURL('image/png'), H];
  }
  async function excelCompleto() {
    const D = datosPeriodo();
    if (!D) return null;
    const ExcelJS = await cargarExcelJS();
    const wb = new ExcelJS.Workbook(); wb.creator = 'UNITUR';
    const F = (o) => Object.assign({ name: 'Arial', size: 10, color: { argb: 'FF222222' } }, o || {});
    const solid = (h) => ({ type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF' + h } });
    const line = (h) => ({ style: 'thin', color: { argb: 'FF' + h } });
    const MON = '"$ "#,##0.00;[Red]-"$ "#,##0.00', MON0 = '"$ "#,##0;[Red]-"$ "#,##0';
    const toDate = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); };
    const hoy = new Date(), emit = String(hoy.getDate()).padStart(2, '0') + '/' + String(hoy.getMonth() + 1).padStart(2, '0') + '/' + hoy.getFullYear();
    const used = new Set();
    const hoja = (n) => { let b = n.replace(/[\\/*?:\[\]]/g, ' ').slice(0, 28).trim(), s = b, i = 2; while (used.has(s.toUpperCase())) s = b.slice(0, 25) + ' ' + i++; used.add(s.toUpperCase()); return s; };
    function banda(ws, rango, texto, color, size) { ws.mergeCells(rango); const c = ws.getCell(rango.split(':')[0]); c.value = texto; c.font = F({ size: size || 16, bold: true, color: { argb: 'FFFFFFFF' } }); c.fill = solid(color); c.alignment = { vertical: 'middle', indent: 1 }; }
    function encabezado(row, textos, color) { textos.forEach((t, i) => { const c = row.getCell(i + 1); c.value = t; c.font = F({ bold: true, color: { argb: 'FFFFFFFF' } }); c.fill = solid(color); c.alignment = { vertical: 'middle', horizontal: i >= textos.length - 1 ? 'right' : 'left', indent: 1 }; c.border = { bottom: line(color) }; }); row.height = 22; }
    const allName = 'Todos los movimientos';
    const res = wb.addWorksheet(hoja('Resumen'), { properties: { tabColor: { argb: 'FF3F8F66' } }, views: [{ showGridLines: false }] });
    const ALL = `'${allName}'`, NR = D.rows.length + 1;
    res.columns = [{ width: 3 }, { width: 28 }, { width: 13 }, { width: 14 }, { width: 20 }, { width: 18 }, { width: 3 }];
    banda(res, 'B1:F1', 'Gastos por socio y sociedad', '3F8F66', 18); res.getRow(1).height = 38;
    res.mergeCells('B2:F2'); res.getCell('B2').value = D.etiqueta + '  ·  emitido el ' + emit; res.getCell('B2').font = F({ italic: true, color: { argb: 'FF5E6B63' } }); res.getCell('B2').fill = solid('EEF6F0'); res.getRow(2).height = 20;
    // KPIs
    const kp = [['B', 'Total de gastos', `SUM(${ALL}!G2:G${NR})`, D.total, MON0, 'E9F6EE'], ['C', 'Movimientos', `COUNT(${ALL}!G2:G${NR})`, D.rows.length, '0', 'F3F6F3'], ['E', 'Socios', `SUMIF(${ALL}!C2:C${NR},"Socio",${ALL}!G2:G${NR})`, d3.sum(D.rows.filter((r) => r.tipo === 'Socio'), (r) => r.imp), MON0, 'E9F6EE'], ['F', 'Sociedades', `SUMIF(${ALL}!C2:C${NR},"Sociedad",${ALL}!G2:G${NR})`, d3.sum(D.rows.filter((r) => r.tipo === 'Sociedad'), (r) => r.imp), MON0, 'FDF1EA']];
    res.mergeCells('C4:D4'); res.mergeCells('C5:D5');
    kp.forEach(([col, lab, f, v, fmt, bg]) => { const a = res.getCell(col + '4'), b = res.getCell(col + '5'); a.value = lab; a.font = F({ size: 9, color: { argb: 'FF5E6B63' } }); b.value = { formula: f, result: v }; b.numFmt = fmt; b.font = F({ size: 14, bold: true, color: { argb: 'FF111111' } }); [a, b].forEach((c) => { c.fill = solid(bg); c.alignment = { indent: 1, vertical: 'middle', horizontal: 'left' }; }); });
    res.getRow(5).height = 26;
    // tabla por socio
    const T0 = 7;
    res.mergeCells(`B${T0}:F${T0}`); res.getCell('B' + T0).value = 'Por socio y sociedad'; res.getCell('B' + T0).font = F({ size: 12, bold: true });
    const hr = res.getRow(T0 + 1); ['', 'Socio / sociedad', 'Tipo', 'Movimientos', 'Total', '%'].forEach((t, i) => { if (!i) return; const c = hr.getCell(i + 1); c.value = t; c.font = F({ bold: true, color: { argb: 'FFFFFFFF' } }); c.fill = solid('3F8F66'); c.alignment = { horizontal: i >= 3 ? 'right' : 'left', indent: 1, vertical: 'middle' }; }); hr.height = 22;
    const tTot = T0 + 2 + D.ents.length;
    const det = [];
    D.ents.forEach((e, i) => {
      const nombre = hoja(e.k); det.push([e, nombre, XPAL[i % XPAL.length]]);
      const rr = T0 + 2 + i, r = res.getRow(rr), last = 5 + e.rows.length;
      r.getCell(2).value = { text: e.k, hyperlink: "#'" + nombre + "'!A1" }; r.getCell(2).font = F({ bold: true, color: { argb: 'FF2E6B4C' } });
      r.getCell(3).value = e.tipo; r.getCell(3).font = F({ color: { argb: e.tipo === 'Socio' ? 'FF3F8F66' : 'FFC0714F' } });
      r.getCell(4).value = { formula: `COUNT('${nombre}'!F6:F${last})`, result: e.n };
      r.getCell(5).value = { formula: `'${nombre}'!F${last + 1}`, result: e.t }; r.getCell(5).numFmt = MON;
      r.getCell(6).value = { formula: `IF($E$${tTot}=0,0,E${rr}/$E$${tTot})`, result: D.total ? e.t / D.total : 0 }; r.getCell(6).numFmt = '0.0%';
      [2, 3, 4, 5, 6].forEach((c) => { const cl = r.getCell(c); if (c >= 4) cl.font = F(); cl.fill = solid(i % 2 ? 'FFFFFF' : 'F6FAF7'); cl.border = { bottom: line('E3ECE3') }; cl.alignment = { indent: 1, horizontal: c >= 4 ? 'right' : 'left' }; });
      r.getCell(2).border = { left: { style: 'thick', color: { argb: 'FF' + XPAL[i % XPAL.length] } }, bottom: line('E3ECE3') };
    });
    const tr = res.getRow(tTot);
    tr.getCell(2).value = 'Total'; tr.getCell(4).value = { formula: `SUM(D${T0 + 2}:D${tTot - 1})`, result: D.rows.length };
    tr.getCell(5).value = { formula: `SUM(E${T0 + 2}:E${tTot - 1})`, result: D.total }; tr.getCell(5).numFmt = MON;
    tr.getCell(6).value = { formula: `IF(E${tTot}=0,0,1)`, result: 1 }; tr.getCell(6).numFmt = '0.0%';
    [2, 3, 4, 5, 6].forEach((c) => { const cl = tr.getCell(c); cl.font = F({ bold: true }); cl.fill = solid('DDEFE3'); cl.border = { top: line('3F8F66') }; cl.alignment = { indent: 1, horizontal: c >= 4 ? 'right' : 'left' }; });
    // tabla por medio de pago
    const cajas = d3.rollups(D.rows, (v) => ({ t: d3.sum(v, (r) => r.imp), n: v.length }), (r) => r.caja).map(([k, o]) => ({ k, ...o })).sort((a, b) => b.t - a.t);
    const C0 = tTot + 3;
    res.mergeCells(`B${C0}:F${C0}`); res.getCell('B' + C0).value = 'Por medio de pago'; res.getCell('B' + C0).font = F({ size: 12, bold: true });
    const ch = res.getRow(C0 + 1); ['Medio de pago', '', 'Movimientos', 'Total', '%'].forEach((t, i) => { const c = ch.getCell(i + 2); c.value = t; c.font = F({ bold: true, color: { argb: 'FFFFFFFF' } }); c.fill = solid('C0714F'); c.alignment = { horizontal: i >= 2 ? 'right' : 'left', indent: 1, vertical: 'middle' }; }); ch.height = 22;
    const cTot = C0 + 2 + cajas.length;
    cajas.forEach((d, i) => {
      const rr = C0 + 2 + i, r = res.getRow(rr);
      r.getCell(2).value = d.k; r.getCell(2).font = F({ bold: true });
      r.getCell(4).value = { formula: `COUNTIF(${ALL}!E2:E${NR},B${rr})`, result: d.n };
      r.getCell(5).value = { formula: `SUMIF(${ALL}!E2:E${NR},B${rr},${ALL}!G2:G${NR})`, result: d.t }; r.getCell(5).numFmt = MON;
      r.getCell(6).value = { formula: `IF($E$${cTot}=0,0,E${rr}/$E$${cTot})`, result: D.total ? d.t / D.total : 0 }; r.getCell(6).numFmt = '0.0%';
      [2, 3, 4, 5, 6].forEach((c) => { const cl = r.getCell(c); if (c >= 4) cl.font = F(); cl.fill = solid(i % 2 ? 'FFFFFF' : 'FDF6F1'); cl.border = { bottom: line('F1E4DA') }; cl.alignment = { indent: 1, horizontal: c >= 4 ? 'right' : 'left' }; });
      r.getCell(2).border = { left: { style: 'thick', color: { argb: 'FF' + XPAL[i % XPAL.length] } }, bottom: line('F1E4DA') };
    });
    const ct = res.getRow(cTot);
    ct.getCell(2).value = 'Total'; ct.getCell(4).value = { formula: `SUM(D${C0 + 2}:D${cTot - 1})`, result: D.rows.length };
    ct.getCell(5).value = { formula: `SUM(E${C0 + 2}:E${cTot - 1})`, result: D.total }; ct.getCell(5).numFmt = MON;
    ct.getCell(6).value = { formula: `IF(E${cTot}=0,0,1)`, result: 1 }; ct.getCell(6).numFmt = '0.0%';
    [2, 3, 4, 5, 6].forEach((c) => { const cl = ct.getCell(c); cl.font = F({ bold: true }); cl.fill = solid('F6E3D7'); cl.border = { top: line('C0714F') }; cl.alignment = { indent: 1, horizontal: c >= 4 ? 'right' : 'left' }; });
    res.getCell('B' + (cTot + 2)).value = 'Los gráficos son una foto del período al momento de bajar el archivo; las tablas se recalculan solas.'; res.getCell('B' + (cTot + 2)).font = F({ size: 8, italic: true, color: { argb: 'FF8A968E' } });
    // gráficos
    const [b64a, ha] = graficoAnillo('Por medio de pago', cajas, D.total);
    const g1 = wb.addImage({ base64: b64a, extension: 'png' });
    res.addImage(g1, { tl: { col: 7.2, row: 3 }, ext: { width: 520, height: Math.round(ha * 520 / 640) } });
    const [b64b, hb] = graficoBarras('Total por socio y sociedad', D.ents);
    const g2 = wb.addImage({ base64: b64b, extension: 'png' });
    res.addImage(g2, { tl: { col: 7.2, row: 19 }, ext: { width: 520, height: Math.round(hb * 520 / 640) } });
    const [b64c, hc] = graficoAnillo('Reparto del total', D.ents, D.total);
    const g3 = wb.addImage({ base64: b64c, extension: 'png' });
    res.addImage(g3, { tl: { col: 7.2, row: 21 + Math.ceil(hb * 520 / 640 / 20) }, ext: { width: 520, height: Math.round(hc * 520 / 640) } });
    // hojas por socio
    det.forEach(([e, nombre, col]) => {
      const ws = wb.addWorksheet(nombre, { properties: { tabColor: { argb: 'FF' + col } }, views: [{ state: 'frozen', ySplit: 5, showGridLines: false }] });
      ws.columns = [{ width: 13 }, { width: 48 }, { width: 19 }, { width: 18 }, { width: 3 }, { width: 18 }];
      banda(ws, 'A1:F1', e.k, col, 16); ws.getRow(1).height = 34;
      ws.mergeCells('A2:D2'); ws.getCell('A2').value = e.tipo + ' · ' + e.n + ' movimientos · ' + G.pct(D.total ? e.t / D.total : 0) + ' del total · ' + D.etiqueta; ws.getCell('A2').font = F({ italic: true, color: { argb: 'FF5E6B63' } });
      ws.getCell('F2').value = { text: '← Resumen', hyperlink: "#'Resumen'!A1" }; ws.getCell('F2').font = F({ color: { argb: 'FF2E6B4C' }, underline: true }); ws.getCell('F2').alignment = { horizontal: 'right' };
      const cj = d3.rollups(e.rows, (v) => d3.sum(v, (r) => r.imp), (r) => r.caja).sort((a, b) => b[1] - a[1]);
      ws.mergeCells('A3:F3'); ws.getCell('A3').value = cj.map(([k, v]) => k + ': ' + G.money(v)).join('   ·   '); ws.getCell('A3').font = F({ size: 9, color: { argb: 'FF5E6B63' } }); ws.getCell('A3').fill = solid('F6FAF7');
      const h = ws.getRow(5); ['Fecha', 'Descripción', 'Medio de pago', 'Comprobante', '', 'Importe'].forEach((t, i) => { const c = h.getCell(i + 1); c.value = t; c.font = F({ bold: true, color: { argb: 'FFFFFFFF' } }); c.fill = solid(col); c.alignment = { horizontal: i === 5 ? 'right' : 'left', indent: 1, vertical: 'middle' }; }); h.height = 22;
      e.rows.forEach((r, j) => {
        const row = ws.getRow(6 + j);
        row.getCell(1).value = toDate(r.fecha); row.getCell(1).numFmt = 'dd/mm/yyyy';
        row.getCell(2).value = r.descripcion; row.getCell(3).value = r.caja; row.getCell(4).value = r.comprobante; row.getCell(6).value = r.imp; row.getCell(6).numFmt = MON;
        [1, 2, 3, 4, 5, 6].forEach((c) => { const cl = row.getCell(c); cl.font = F(c === 6 && r.imp < 0 ? { color: { argb: 'FFB4473C' } } : {}); cl.fill = solid(j % 2 ? 'FFFFFF' : 'F6FAF7'); cl.border = { bottom: line('E8EFE8') }; cl.alignment = { indent: 1, vertical: 'middle', horizontal: c === 6 ? 'right' : 'left' }; });
      });
      const t = ws.getRow(6 + e.rows.length);
      t.getCell(1).value = 'Total ' + e.k; t.getCell(6).value = { formula: `SUM(F6:F${5 + e.rows.length})`, result: e.t }; t.getCell(6).numFmt = MON;
      [1, 2, 3, 4, 5, 6].forEach((c) => { const cl = t.getCell(c); cl.font = F({ bold: true, size: 11 }); cl.fill = solid(col); cl.font = F({ bold: true, size: 11, color: { argb: 'FFFFFFFF' } }); cl.alignment = { indent: 1, horizontal: c === 6 ? 'right' : 'left' }; });
      t.height = 22;
    });
    // todos
    const all = wb.addWorksheet(allName, { properties: { tabColor: { argb: 'FF8A968E' } }, views: [{ state: 'frozen', ySplit: 1 }] });
    all.columns = [{ width: 13 }, { width: 18 }, { width: 11 }, { width: 46 }, { width: 19 }, { width: 18 }, { width: 18 }];
    encabezado(all.getRow(1), ['Fecha', 'Asignado a', 'Tipo', 'Descripción', 'Medio de pago', 'Comprobante', 'Importe'], '3F8F66');
    D.rows.forEach((r, j) => {
      const row = all.getRow(2 + j);
      [toDate(r.fecha), r.asignado, r.tipo, r.descripcion, r.caja, r.comprobante, r.imp].forEach((v, i) => { const c = row.getCell(i + 1); c.value = v; c.font = F(i === 6 && r.imp < 0 ? { color: { argb: 'FFB4473C' } } : {}); c.fill = solid(j % 2 ? 'FFFFFF' : 'F6FAF7'); c.border = { bottom: line('E8EFE8') }; c.alignment = { indent: 1, horizontal: i === 6 ? 'right' : 'left' }; });
      row.getCell(1).numFmt = 'dd/mm/yyyy'; row.getCell(7).numFmt = MON;
    });
    const at = all.getRow(2 + D.rows.length);
    at.getCell(1).value = 'Total (según filtro)'; at.getCell(7).value = { formula: `SUBTOTAL(9,G2:G${1 + D.rows.length})`, result: D.total }; at.getCell(7).numFmt = MON;
    [1, 2, 3, 4, 5, 6, 7].forEach((c) => { const cl = at.getCell(c); cl.font = F({ bold: true, color: { argb: 'FFFFFFFF' } }); cl.fill = solid('3F8F66'); cl.alignment = { indent: 1, horizontal: c === 7 ? 'right' : 'left' }; });
    all.autoFilter = { from: 'A1', to: 'G' + (1 + D.rows.length) };
    const buf = await wb.xlsx.writeBuffer();
    return { data: new Uint8Array(buf), nombre: 'Gastos por socio y sociedad ' + D.archivo + '.xlsx' };
  }
    return { informeHTML, informeCompleto, excelCompleto };
  }

  /** Imprime el informe HTML tal cual (Imprimir → Guardar como PDF). */
  function imprimirDoc(html, nombre) {
    // En el celular (app o navegador) imprimir un iframe imprime la pantalla de atrás: se imprime desde la página misma.
    if (matchMedia('(pointer: coarse)').matches || /Android|iPhone|iPad|; wv\)/i.test(navigator.userAgent)) return App.imprimir(nombre, '', '', { doc: html });
    var f = document.createElement('iframe');
    f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden';
    document.body.appendChild(f);
    var d = f.contentWindow.document; d.open(); d.write(html.replace(/<title>[^<]*<\/title>/, '<title>' + App.esc(nombre) + '</title>')); d.close();
    var listo = false, ir = function () { if (listo) return; listo = true; try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { window.open(URL.createObjectURL(new Blob([html], { type: 'text/html' }))); } setTimeout(function () { f.remove(); }, 60000); };
    var fn = f.contentWindow.document.fonts;
    if (fn && fn.ready) Promise.race([fn.ready, new Promise(function (r) { setTimeout(r, 1500); })]).then(function () { setTimeout(ir, 150); }); else setTimeout(ir, 600);
  }

  App.GastosInformes = {
    /** PDF: con un socio/sociedad elegido, el informe de esa entidad; si no, el informe completo del período. */
    pdf: function (filas, periodo, entidad, btn) {
      var old = btn && btn.innerHTML; if (btn) { btn.disabled = true; btn.textContent = 'Armando…'; }
      return cargar('vendor/d3.min.js', 'd3').then(function () {
        var m = crear(filas, periodo, entidad);
        if (entidad) { var r = m.informeHTML(); imprimirDoc(r.html, r.nombre); }
        else { var c = m.informeCompleto(); imprimirDoc(c.data, c.nombre.replace(/\.html$/, '')); }
      }).catch(function (e) { console.error(e); App.toast('No se pudo armar el informe.', true); })
        .finally(function () { if (btn) { btn.disabled = false; btn.innerHTML = old; } });
    },
    /** Excel del período con formato, fórmulas, gráficos y una hoja por socio/sociedad. */
    excel: function (filas, periodo, btn) {
      var old = btn && btn.innerHTML; if (btn) { btn.disabled = true; btn.textContent = 'Generando…'; }
      return cargar('vendor/d3.min.js', 'd3').then(function () { return crear(filas, periodo, '').excelCompleto(); })
        .then(function (r) {
          var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([r.data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })); a.download = r.nombre;
          document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000); App.toast('Excel descargado.');
        }).catch(function (e) { console.error(e); App.toast('No se pudo generar el Excel.', true); })
        .finally(function () { if (btn) { btn.disabled = false; btn.innerHTML = old; } });
    }
  };
})();
