/* Cajas: resumen de todas las cajas, detalle por caja (BBVA con sus dos cuentas), cheques con BCRA y reportes */
(function () {
  'use strict';
  var esperar = App.demorar(function (f) { f(); }, 250);
  var esc = App.esc, $ = App.$;
  var st = { chTab: 'cart', chFil: 'todos', grupo: '__ALL__', sub: '__ALL__', per: 'mes', desde: '', hasta: '', q: '', n: 40, desglose: false };
  var GRUPOS = [
    { k: 'EFECTIVO', l: 'Efectivo', es: function (h) { return h === 'EFECTIVO'; } },
    { k: 'EFECTIVO TURISMO', l: 'Efectivo Turismo', es: function (h) { return h === 'EFECTIVO TURISMO'; } },
    { k: 'MERCADO PAGO', l: 'Mercado Pago', es: function (h) { return h === 'MERCADO PAGO'; } },
    { k: 'MP EN VIVO', l: 'MP en vivo', es: function (h) { return h === 'MP EN VIVO'; }, info: true },
    { k: 'BBVA', l: 'BBVA', es: function (h) { return /^BBVA/i.test(h); } }
  ];
  var PERIODOS = [['hoy', 'Hoy'], ['ayer', 'Ayer'], ['7', '7 días'], ['mes', 'Este mes'], ['mesant', 'Mes anterior'], ['30', '30 días'], ['todo', 'Todo'], ['rango', 'Personalizado']];
  var TIPOS = { FAC: 'Factura', REC: 'Recibo', ING: 'Ingreso de caja', REV: 'Reversión', FPR: 'Factura de proveedor', GBA: 'Movimiento de fondos' };

  App.ruta('cajas', function (main, p, forzar) {
    App.cargar('cajas', 'cajas', function (d, guardado, err) {
      if (!d) return App.errorEn(main, err);
      pintar(main, d);
    }, { forzar: forzar });
  });

  /* ---------- datos ---------- */
  function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function haceDias(n) { var h = new Date(); return iso(new Date(h.getFullYear(), h.getMonth(), h.getDate() - n)); }
  function ddmm(s) { return s ? s.slice(8, 10) + '/' + s.slice(5, 7) : ''; }
  function rangoPer() {
    var h = new Date(), p = st.per;
    if (p === 'hoy') return { d: haceDias(0), h: haceDias(0), t: 'hoy', s: 'de hoy' };
    if (p === 'ayer') return { d: haceDias(1), h: haceDias(1), t: 'ayer', s: 'de ayer' };
    if (p === '7') return { d: haceDias(6), h: null, t: 'últimos 7 días', s: 'de los últimos 7 días' };
    if (p === '30') return { d: haceDias(29), h: null, t: 'últimos 30 días', s: 'de los últimos 30 días' };
    if (p === 'mes') { var nm = App.nombreMes(iso(h).slice(0, 7)); return { d: iso(h).slice(0, 8) + '01', h: null, t: nm, s: 'de ' + nm }; }
    if (p === 'mesant') { var a = new Date(h.getFullYear(), h.getMonth() - 1, 1), nma = App.nombreMes(iso(a).slice(0, 7)); return { d: iso(a), h: iso(new Date(h.getFullYear(), h.getMonth(), 0)), t: nma, s: 'de ' + nma }; }
    if (p === 'rango') {
      var f = st.desde || null, t = st.hasta || null;
      if (f && t && f > t) { var x = f; f = t; t = x; }
      var lab = f && t ? 'del ' + ddmm(f) + ' al ' + ddmm(t) : f ? 'desde el ' + ddmm(f) : t ? 'hasta el ' + ddmm(t) : 'todo el período';
      return { d: f, h: t, t: lab, s: lab };
    }
    return { d: null, h: null, t: 'todo el período', s: 'de todo el período' };
  }
  function enPer(m) { var r = rangoPer(); return (!r.d || m[0] >= r.d) && (!r.h || m[0] <= r.h); }
  function grupoDe(h) { var g = GRUPOS.filter(function (x) { return x.es(h); })[0]; return g ? g.k : h; }
  function listaGrupos(d) {
    var hay = {}; (d.cajas || []).forEach(function (c) { hay[grupoDe(c.hoja)] = 1; });
    var l = GRUPOS.filter(function (g) { return hay[g.k]; });
    Object.keys(hay).forEach(function (k) { if (!GRUPOS.some(function (g) { return g.k === k; })) l.push({ k: k, l: App.titulo(k) }); });
    return l;
  }
  function etiqueta(k, d) { var g = listaGrupos(d).filter(function (x) { return x.k === k; })[0]; return g ? g.l : App.titulo(k); }
  function cuentasDe(k, d) { return (d.cajas || []).filter(function (c) { return grupoDe(c.hoja) === k; }); }
  function corto(c) { var m = c.hoja.match(/(\d{3}\/\d)/); return m ? m[1] : c.hoja; }
  function saldo(c) { return c.movs.length ? c.movs[c.movs.length - 1][6] : 0; }
  function ultimo(c) { return c.movs.length ? c.movs[c.movs.length - 1][0] : ''; }
  function saldoIni(c) {
    var r = rangoPer(); if (!r.d) return null;
    var prev = null; for (var i = 0; i < c.movs.length && c.movs[i][0] < r.d; i++) prev = c.movs[i];
    return prev ? prev[6] : 0;
  }
  function mov(m) { return m[4] - m[5]; }
  function ing(l) { return l.reduce(function (a, m) { return a + Math.max(0, mov(m)); }, 0); }
  function egr(l) { return l.reduce(function (a, m) { return a + Math.max(0, -mov(m)); }, 0); }
  /** Movimientos del período (más reciente primero), con la cuenta de cada uno. */
  function movsDe(cs, conQ) {
    var q = conQ ? App.norm(st.q) : '', out = [];
    cs.forEach(function (c) {
      c.movs.forEach(function (m, i) {
        if (!enPer(m)) return;
        if (q && App.norm(m[3] + ' ' + m[2] + ' ' + m[1] + ' ' + c.cuenta).indexOf(q) < 0) return;
        out.push({ m: m, c: c, i: i });
      });
    });
    return out.sort(function (a, b) { return a.m[0] < b.m[0] ? 1 : a.m[0] > b.m[0] ? -1 : b.i - a.i; });
  }
  function grupoSaldo(k, d) { return cuentasDe(k, d).reduce(function (a, c) { return a + saldo(c); }, 0); }
  function cheq(d) { return d.cheques || []; }
  function chDisp(d) { var h = App.hoyISO(); return cheq(d).filter(function (c) { return c.fecha && c.fecha <= h; }); }
  function chDif(d) { var h = App.hoyISO(); return cheq(d).filter(function (c) { return !(c.fecha && c.fecha <= h); }); }
  function sumaCh(l) { return l.reduce(function (a, c) { return a + c.importe; }, 0); }
  function sumaCajas(d) { return listaGrupos(d).filter(function (g) { return !g.info; }).reduce(function (a, g) { return a + grupoSaldo(g.k, d); }, 0); }

  /* ---------- pantalla ---------- */
  function pintar(main, d) {
    var grupos = listaGrupos(d);
    if (st.grupo !== '__ALL__' && st.grupo !== '__cheques' && !grupos.some(function (g) { return g.k === st.grupo; })) st.grupo = '__ALL__';
    var tabs = [['__ALL__', 'Todas las cajas', '']].concat(grupos.map(function (g) { return [g.k, g.l, '']; }))
      .concat([['__cheques', 'Cheques en cartera', chDisp(d).length ? '<span class="n tb">' + chDisp(d).length + '</span>' : '']]);
    var esCh = st.grupo === '__cheques';
    main.innerHTML = '<div class="ph"><div><h1>Consulta de cajas</h1><div class="sub">Saldos y movimientos de cada caja</div></div></div>' +
      '<div class="chips ctabs" id="ctabs">' + tabs.map(function (t) { return '<button class="chip ' + (st.grupo === t[0] ? 'on' : '') + '" data-c="' + esc(t[0]) + '">' + esc(t[1]) + t[2] + '</button>'; }).join('') + '</div>' +
      '<div class="tools"><input class="search" id="cq" type="search" placeholder="' + (esCh ? 'Buscar cliente, banco, número o CUIT' : 'Buscar leyenda, cuenta o comprobante') + '" value="' + esc(st.q) + '"' + (esCh ? ' hidden' : '') + '>' +
      '<div class="acts"><button class="btn sm" id="cpdf">' + App.icono('imprimir') + (esCh ? 'PDF de cheques' : st.grupo === '__ALL__' ? 'PDF de todas las cajas' : 'PDF de ' + esc(etiqueta(st.grupo, d))) + '</button><button class="btn sec sm" id="cxls">Excel</button></div></div>' +
      (esCh ? '' : '<div class="chips pers" id="cper"><span class="lbl">Período:</span>' + PERIODOS.map(function (p) { return '<button class="chip sm ' + (st.per === p[0] ? 'on' : '') + '" data-p="' + p[0] + '">' + p[1] + '</button>'; }).join('') + '</div>' +
        (st.per === 'rango' ? '<div class="tools rango"><label class="hint">Desde <input type="date" class="sel" id="cdesde" value="' + esc(st.desde) + '"></label><label class="hint">Hasta <input type="date" class="sel" id="chasta" value="' + esc(st.hasta) + '"></label></div>' : '')) +
      '<div id="cbody"></div>' +
      '<p class="stamp">Movimiento = Debe − Haber: positivo es ingreso y negativo es egreso. El saldo es el de la última fila de cada caja. Datos de «UNITUR - Cajas» (Efectivo Turismo y MP en vivo, de «UNITUR App - Datos»). Actualizado ' + new Date(d.actualizado).toLocaleString('es-AR') + '.</p>';
    App.$$('#ctabs .chip', main).forEach(function (b) { b.onclick = function () { st.grupo = b.dataset.c; st.sub = '__ALL__'; st.n = 40; pintar(main, d); window.scrollTo(0, 0); }; });
    App.$$('#cper .chip', main).forEach(function (b) {
      b.onclick = function () {
        st.per = b.dataset.p; st.n = 40;
        if (st.per === 'rango' && !st.desde && !st.hasta) { st.desde = haceDias(29); st.hasta = App.hoyISO(); }
        pintar(main, d);
      };
    });
    if ($('#cdesde', main)) { $('#cdesde', main).onchange = function (e) { st.desde = e.target.value; st.n = 40; pintar(main, d); }; $('#chasta', main).onchange = function (e) { st.hasta = e.target.value; st.n = 40; pintar(main, d); }; }
    var qi = $('#cq', main);
    qi.oninput = function () { st.q = qi.value; st.n = 40; esperar(function () { cuerpo(main, d); }); };
    $('#cpdf', main).onclick = function () { esCh ? pdfCheques(cheq(d), d.bcra || {}) : pdfCajas(d); };
    $('#cxls', main).onclick = function () { esCh ? (st.chTab === 'hist' && d.chequesHist ? excelHistorial(d) : excelCheques(cheq(d), d.bcra || {})) : excelCajas(d); };
    cuerpo(main, d);
  }

  function cuerpo(main, d) {
    var el = $('#cbody', main);
    if (st.grupo === '__cheques') return st.chTab === 'hist' && d.chequesHist ? pintarHistorial(el, d, main) : pintarCheques(el, cheq(d), d.bcra || {}, d, main);
    var todas = st.grupo === '__ALL__', r = rangoPer(), html = '';
    var cs = todas ? (d.cajas || []).filter(function (c) { return grupoDe(c.hoja) !== 'MP EN VIVO'; }) : cuentasDe(st.grupo, d);
    var vis = !todas && st.sub !== '__ALL__' ? cs.filter(function (c) { return c.hoja === st.sub; }) : cs;
    var sinQ = movsDe(vis, false);
    if (todas) {
      var dif = chDif(d), dis = chDisp(d);
      html += '<div class="kpis k4"><div class="kpi"><div class="l">Saldo en cajas y bancos</div><div class="v">' + App.plata(sumaCajas(d)) + '</div></div>' +
        '<div class="kpi"><div class="l">Cheques en cartera (' + cheq(d).length + ')</div><div class="v">' + App.plata(sumaCh(cheq(d))) + '</div></div>' +
        '<div class="kpi g"><div class="l">Cheques para depositar (' + dis.length + ')</div><div class="v">' + App.plata(sumaCh(dis)) + '</div></div>' +
        '<div class="kpi"><div class="l">Cheques de cobro diferido (' + dif.length + ')</div><div class="v">' + App.plata(sumaCh(dif)) + '</div></div></div>';
      if (!st.q) html += resumen(d);
    } else {
      var ini = vis.reduce(function (a, c) { var s = saldoIni(c); return s == null ? null : (a == null ? 0 : a) + s; }, r.d ? 0 : null);
      html += '<div class="kpis k4">' + (ini != null ? '<div class="kpi"><div class="l">Saldo inicial (al ' + ddmm(diaAntes(r.d)) + ')</div><div class="v">' + App.plata(ini) + '</div></div>' : '<div class="kpi"><div class="l">Movimientos (' + esc(r.t) + ')</div><div class="v">' + sinQ.length + '</div></div>') +
        '<div class="kpi g"><div class="l">Ingresos (' + esc(r.t) + ')</div><div class="v">' + App.plata(ing(sinQ.map(function (x) { return x.m; }))) + '</div></div>' +
        '<div class="kpi rd"><div class="l">Egresos (' + esc(r.t) + ')</div><div class="v">' + App.plata(egr(sinQ.map(function (x) { return x.m; }))) + '</div></div>' +
        '<div class="kpi"><div class="l">Saldo actual</div><div class="v">' + App.plata(vis.reduce(function (a, c) { return a + saldo(c); }, 0)) + '</div></div></div>';
      if (cs.length > 1) html += tarjetasCuentas(cs);
    }
    html += movimientos(d, cs, vis, todas);
    el.innerHTML = html;
    if (st.grupo === 'MP EN VIVO' && cs[0]) avisoMp(el, cs[0]);
    App.$$('.clink', el).forEach(function (b) { b.onclick = function () { st.grupo = b.dataset.k; st.sub = b.dataset.s || '__ALL__'; st.n = 40; pintar(main, d); window.scrollTo(0, 0); }; });
    App.$$('.acccard', el).forEach(function (b) { b.onclick = function () { st.sub = st.sub === b.dataset.t ? '__ALL__' : b.dataset.t; st.n = 40; cuerpo(main, d); }; });
    var dg = $('#cdesg', el); if (dg) dg.onclick = function () { st.desglose = !st.desglose; cuerpo(main, d); };
    var vt = $('#cvertodo', el); if (vt) vt.onclick = function () { st.per = 'todo'; pintar(main, d); };
    var vs = $('#cvertodas', el); if (vs) vs.onclick = function () { st.sub = '__ALL__'; cuerpo(main, d); };
    var mas = $('#cmas', el); if (mas) mas.onclick = function () { st.n += 60; cuerpo(main, d); };
    var cob = $('#ccob', el); if (cob) cob.onclick = function () { App.ir('cobranzas'); location.hash = '#/cobranzas'; };
  }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function diaAntes(s) { var p = s.split('-'); return iso(new Date(+p[0], +p[1] - 1, +p[2] - 1)); }

/* Lo que debe Totals (Acuerdo Totals), para sumar al resumen de cajas.
   * Dólares: meses cerrados con saldo pendiente + el mes en curso, pasados a pesos al dólar BNA billete venta de hoy.
   * Botellas: las que quedan por retirar del mes en curso (crédito − retiradas) × $ 2.250 (precio del crédito: 30.000 botellas = $ 67.500.000). */
    function notaPend(pd, n, PB) {
    if (!pd || !(pd.unid > 0)) return '';
    var imp = Number(pd.importe) || pd.unid * PB, q = n * PB - imp;
    return 'Pendientes de despacho: ' + Math.round(pd.unid).toLocaleString('es-AR') + ' u. ($ ' + Math.round(imp).toLocaleString('es-AR') + ' a lista Totals) → ' + (q >= 0 ? 'quedarían $ ' : 'faltarían $ ') + Math.round(Math.abs(q)).toLocaleString('es-AR');
  }
  function deudaTotals(T) {
    if (!T || !T.meses || !T.meses.length) return null;
    var ms = T.meses, cur = ms.filter(function (m) { return m.enCurso; })[0] || null, h = T.tcHist || [], ult = h[h.length - 1] || {};
    var info = (cur && cur.tcInfo) || {}, tc = Number(info.bna) || Number(cur && cur.tcPlanilla) || Number(ult.tc || ult[1]) || Number(cur && cur.tc) || 0;
    var tcFecha = info.fecha || (cur && cur.hasta) || '';
    if (!tc) return null;
    var PB = 2250, filas = [], usdTot = 0, pesos = 0;
    ms.forEach(function (m) {
      if (m.enCurso || !(m.pendiente > 0.5) || !m.tc) return;
      var u = m.pendiente / m.tc; usdTot += u; pesos += u * tc;
      filas.push({ l: m.label + ' ' + m.anio + ' · dólares', s: 'US$ ' + Math.round(u).toLocaleString('es-AR') + ' pendientes (al TC del mes $ ' + m.tc.toLocaleString('es-AR') + ')', v: u * tc });
    });
    if (cur) {
      if (cur.saldo > 0.5 && cur.tc) { var u2 = cur.saldo / cur.tc; usdTot += u2; pesos += u2 * tc;
        filas.push({ l: cur.label + ' ' + cur.anio + ' (en curso) · dólares', s: 'US$ ' + Math.round(u2).toLocaleString('es-AR') + ' (dólares del mes menos retiros de los socios)', v: u2 * tc }); }
      if (cur.botSaldo > 0.5) {
        var n = cur.aEntregar && cur.retiradas && cur.aEntregar > cur.retiradas ? Math.round(cur.aEntregar - cur.retiradas) : Math.round(cur.botSaldo / PB);
        pesos += n * PB;
        filas.push({ l: cur.label + ' ' + cur.anio + ' (en curso) · botellas por retirar', s: n.toLocaleString('es-AR') + ' botellas × $ ' + PB.toLocaleString('es-AR'), v: n * PB, p: notaPend((App.pendTotals && App.datos.planillas) ? App.pendTotals(App.datos.planillas, T.pendDespacho) : T.pendDespacho, n, PB) });
      }
    }
    if (!filas.length) return null;
    return { filas: filas, usd: usdTot, total: pesos, tc: tc, tcFecha: tcFecha };
  }

  function resumen(d) {
    var filas = [], tot = 0;
    listaGrupos(d).forEach(function (g) {
      if (g.info) return;
      var cs = cuentasDe(g.k, d), s = grupoSaldo(g.k, d); tot += s;
      var sub = cs.length > 1 ? 'Total de las ' + cs.length + ' cuentas' : (cs[0] ? cs[0].cuenta : '');
      if (g.k === 'MERCADO PAGO') { var vivo = cuentasDe('MP EN VIVO', d)[0]; if (vivo && vivo.movs.length) sub += ' · según Mercado Pago (en vivo): ' + App.plata(saldo(vivo)); }
      filas.push('<tr><td><button class="vlink clink" data-k="' + esc(g.k) + '">' + esc(g.l) + '</button><span class="code">' + esc(sub) + '</span></td><td class="r strong">' + App.plata(s) + '</td></tr>');
      if (cs.length > 1 && st.desglose) cs.forEach(function (c) {
        filas.push('<tr class="subacc"><td><button class="vlink clink" data-k="' + esc(g.k) + '" data-s="' + esc(c.hoja) + '">↳ Cuenta ' + esc(corto(c)) + '</button><span class="code">' + esc(c.cuenta) + '</span></td><td class="r">' + App.plata(saldo(c)) + '</td></tr>');
      });
    });
    var ch = cheq(d), sc = sumaCh(ch), dis = chDisp(d), dif = chDif(d); tot += sc;
    filas.push('<tr><td><button class="vlink clink" data-k="__cheques">Cheques en cartera</button><span class="code">' + ch.length + ' cheques · para depositar (' + dis.length + '): ' + App.plata(sumaCh(dis)) + ' · cobro diferido (' + dif.length + '): ' + App.plata(sumaCh(dif)) + '</span></td><td class="r strong">' + App.plata(sc) + '</td></tr>');
    filas.push('<tr class="tot"><td>TOTAL CAJAS, BANCOS Y CHEQUES</td><td class="r">' + App.plata(tot) + '</td></tr>');
    if (d.cobrar) {
      filas.push('<tr><td>' + (App.puede('cobranzas') ? '<button class="vlink" id="ccob">Cuentas a cobrar</button>' : 'Cuentas a cobrar') + '<span class="code">Lo que está a cobrar en la calle · ' + d.cobrar.n + ' comprobantes</span></td><td class="r strong">' + App.plata(d.cobrar.total) + '</td></tr>');
      filas.push('<tr class="tot grand"><td>TOTAL CON CUENTAS A COBRAR</td><td class="r">' + App.plata(tot + d.cobrar.total) + '</td></tr>');
    }
    // Lo que debe Totals (si el usuario ve el Acuerdo Totals)
    if (App.puede('totals')) {
      var TD = App.datos.totals ? deudaTotals(App.datos.totals.tot) : null;
      if (!App.datos.totals && !st.pidioTot) { st.pidioTot = true; App.api('totals').then(function (r) { App.datos.totals = r.datos; if (location.hash.indexOf('#/cajas') === 0 && st.grupo === '__ALL__') cuerpo(App.$('#main') || document.querySelector('main'), d); }).catch(function () {}); }
      if (TD && App.pendTotals && App.puede('carga') && !App.datos.planillas && !st.pidioPl) { st.pidioPl = true; App.api('carga.planillas').then(function (r) { App.datos.planillas = r.datos; if (location.hash.indexOf('#/cajas') === 0 && st.grupo === '__ALL__') cuerpo(App.$('#main') || document.querySelector('main'), d); }).catch(function () {}); }
      if (TD) {
        var base = tot + (d.cobrar ? d.cobrar.total : 0);
        filas.push('<tr class="sechead"><td colspan="2">ACUERDO TOTALS · lo que debe Totals <span class="code">Dólares al BNA billete venta $ ' + TD.tc.toLocaleString('es-AR') + (TD.tcFecha ? ' (' + esc(TD.tcFecha) + ')' : '') + ' · botellas a $ 2.250</span></td></tr>');
        TD.filas.forEach(function (f) { filas.push('<tr><td>' + esc(f.l) + '<span class="code">' + esc(f.s) + '</span>' + (f.p ? '<span class="code pnota">' + esc(f.p) + '</span>' : '') + '</td><td class="r strong">' + App.plata(f.v) + '</td></tr>'); });
        filas.push('<tr class="tot"><td>SUBTOTAL ACUERDO TOTALS<span class="code">US$ ' + Math.round(TD.usd).toLocaleString('es-AR') + ' + botellas</span></td><td class="r">' + App.plata(TD.total) + '</td></tr>');
        filas.push('<tr class="tot grand"><td>TOTAL GENERAL (cajas + cuentas a cobrar + Totals)</td><td class="r">' + App.plata(base + TD.total) + '</td></tr>');
      }
    }
    var multi = listaGrupos(d).some(function (g) { return cuentasDe(g.k, d).length > 1; });
    return '<section class="sec"><h2>Resumen de cajas</h2><div class="h2sub">Saldo actual de cada caja. Tocá una caja para ver su detalle.</div>' +
      '<div class="card tblwrap"><table class="tbl sum"><thead><tr><th>Caja</th><th class="r">Saldo actual</th></tr></thead><tbody>' + filas.join('') + '</tbody></table>' +
      (multi ? '<div class="acchint"><button class="linkbtn" id="cdesg">' + (st.desglose ? 'Ocultar el detalle de cada cuenta bancaria' : 'Ver el detalle de cada cuenta bancaria') + '</button></div>' : '') + '</div></section>';
  }

  function tarjetasCuentas(cs) {
    return '<div class="accgrid">' + cs.map(function (c, i) {
      var p = c.movs.filter(enPer), on = st.sub === c.hoja, off = st.sub !== '__ALL__' && !on;
      return '<button class="acccard acc' + (i % 4) + (on ? ' on' : '') + (off ? ' dim' : '') + '" data-t="' + esc(c.hoja) + '">' +
        '<div class="accname"><span class="accdot"></span>Cuenta ' + esc(corto(c)) + '</div><div class="accdesc">' + esc(c.cuenta) + '</div>' +
        '<div class="accsaldo">' + App.plata(saldo(c)) + '</div>' +
        '<div class="accmeta"><span class="in">+ ' + App.plata(ing(p)) + '</span> <span class="out">− ' + App.plata(egr(p)) + '</span></div>' +
        '<div class="accmeta muted">Último movimiento: ' + (ultimo(c) ? App.fecha(ultimo(c)) : '–') + '</div></button>';
    }).join('') + '</div><div class="acchint">' + (st.sub === '__ALL__' ? 'Se muestran los movimientos de las ' + cs.length + ' cuentas juntos. Tocá una cuenta para ver solo esa.' :
      'Mostrando solo la cuenta ' + esc(corto(cs.filter(function (c) { return c.hoja === st.sub; })[0] || { hoja: st.sub })) + '. <button class="linkbtn" id="cvertodas">Ver todas las cuentas</button>') + '</div>';
  }

  function movimientos(d, cs, vis, todas) {
    var r = rangoPer(), multi = !todas && cs.length > 1;
    var titulo = todas ? 'Últimos movimientos de todas las cajas' : 'Movimientos: ' + etiqueta(st.grupo, d) + (st.sub !== '__ALL__' ? ' — cuenta ' + corto(cs.filter(function (c) { return c.hoja === st.sub; })[0] || { hoja: st.sub }) : '');
    var l = movsDe(vis, true);
    if (!l.length) {
      var msg;
      if (!vis.some(function (c) { return c.movs.length; })) msg = 'Todavía no hay movimientos cargados.';
      else if (st.q) msg = 'Ningún movimiento coincide con la búsqueda.';
      else { var u = vis.map(ultimo).filter(Boolean).sort().pop(); msg = 'Sin movimientos ' + esc(r.s) + '.' + (u ? ' Último movimiento: ' + App.fecha(u) + '.' : '') + ' <button class="linkbtn" id="cvertodo">Ver todos</button>'; }
      return '<section class="sec"><h2>' + esc(titulo) + '</h2><div class="card empty">' + msg + '</div></section>';
    }
    var idx = function (c) { return cs.indexOf(c) % 4; };
    var tag = function (c) { return (multi || (todas && cuentasDe(grupoDe(c.hoja), d).length > 1)) ? '<span class="acctag acc' + (todas ? cuentasDe(grupoDe(c.hoja), d).indexOf(c) % 4 : idx(c)) + '">' + esc(corto(c)) + '</span>' : ''; };
    var ver = l.slice(0, st.n);
    var filas = ver.map(function (x) {
      var m = x.m, v = mov(m), entra = v >= 0;
      var ley = m[3] ? esc(m[3]) : '<span class="muted">' + esc(TIPOS[m[1]] || 'Sin leyenda') + '</span>';
      var comp = esc([m[1], m[2]].filter(Boolean).join(' ')) + (m[1] === 'REV' ? ' · reversión' : '');
      var donde = todas ? etiqueta(grupoDe(x.c.hoja), d) : x.c.cuenta;
      return '<tr class="mv"><td class="tfe">' + App.fecha(m[0]) + '</td><td class="tcu">' + tag(x.c) + esc(donde) + '</td>' +
        '<td class="tle"><span class="ley">' + ley + '</span><span class="code">' + comp + '</span></td>' +
        '<td class="tti"><span class="badge ' + (entra ? 'in' : 'out') + '">' + (entra ? 'Ingreso' : 'Egreso') + '</span></td>' +
        '<td class="r tim ' + (entra ? 'in' : 'out') + '">' + (entra ? '+' : '−') + App.plata(Math.abs(v)) + '</td>' +
        (!todas ? '<td class="r tsa">' + App.plata(m[6]) + '</td>' : '') +
        '<td class="meta2">' + App.fecha(m[0]) + ' · ' + tag(x.c) + esc(todas ? donde : multi ? '' : '') + (!todas ? 'Saldo ' + App.plata(m[6]) : '') + '</td></tr>';
    }).join('');
    if (!todas && !st.q && r.d && ver.length === l.length) {
      filas += vis.map(function (c) {
        var v = saldoIni(c);
        return '<tr class="mv inirow"><td class="tfe">' + App.fecha(diaAntes(r.d)) + '</td><td class="tcu">' + tag(c) + esc(c.cuenta) + '</td><td class="tle"><span class="ley"><b>Saldo inicial</b></span><span class="code">saldo acumulado con el que arrancó el período</span></td><td class="tti"></td>' +
          '<td class="r tim"><b>' + App.plata(v) + '</b></td><td class="r tsa"><b>' + App.plata(v) + '</b></td><td class="meta2">' + App.fecha(diaAntes(r.d)) + ' · ' + tag(c) + 'saldo acumulado</td></tr>';
      }).join('');
    }
    return '<section class="sec"><h2>' + esc(titulo) + '</h2><div class="h2sub">Del más reciente al más antiguo — ' + l.length + ' movimientos ' + esc(r.s) + (multi && st.sub === '__ALL__' ? ' de las ' + cs.length + ' cuentas' : '') + '</div>' +
      '<div class="card tblwrap"><table class="tbl mvt"><thead><tr><th>Fecha</th><th>' + (todas ? 'Caja' : 'Cuenta') + '</th><th>Leyenda</th><th>Movimiento</th><th class="r">Importe</th>' + (!todas ? '<th class="r">Saldo cuenta</th>' : '') + '</tr></thead><tbody>' + filas + '</tbody></table></div>' +
      (l.length > ver.length ? '<div class="more"><button class="btn sec sm" id="cmas">Ver más movimientos (' + (l.length - ver.length) + ' restantes)</button></div>' : '') + '</section>';
  }

  /* ---------- Mercado Pago automático ---------- */
  function avisoMp(el, caja) {
    if (!caja) return;
    var s = caja.sync || {};
    var div = document.createElement('div');
    div.className = 'card pad'; div.style.marginBottom = '14px';
    div.style.background = s.error ? 'var(--warnbg)' : '';
    div.innerHTML = '<b>Extracto automático de Mercado Pago.</b> Se actualiza solo cada 30 minutos (Mercado Pago tarda un rato en armar cada reporte). ' +
      (s.fecha ? 'Última revisión: ' + new Date(s.fecha).toLocaleString('es-AR') + ' — ' + esc(s.msg || '') + '.' : 'Todavía no hubo ninguna revisión.') +
      (App.esAdmin() ? ' <button class="btn sec sm" id="mpya" style="margin-left:6px">Revisar ahora</button>' : '');
    el.insertBefore(div, el.firstChild);
    var b = $('#mpya', div);
    if (b) b.onclick = function () {
      b.disabled = true; b.textContent = 'Revisando…';
      App.api('admin.mpSincronizar').then(function (r) { App.toast('Mercado Pago: ' + r.datos.msg); App.ir(true); })
        .catch(function (e) { App.toast(e.message, true); b.disabled = false; b.textContent = 'Revisar ahora'; });
    };
  }

  /* ---------- cheques + BCRA ---------- */
  function estadoCheque(c) {
    var hoy = App.hoyISO();
    if (c.depositar && c.depositar < hoy) return ['venc', 'Venció el plazo', 'b'];
    if (c.depositar && App.dias(c.depositar) >= -7) return ['urg', 'Urgente', 'w'];
    if (c.fecha && c.fecha <= hoy) return ['ok', 'Para depositar', 'ok'];
    return ['dif', 'Diferido', ''];
  }
  function bcraDe(c, bcra) { return bcra[String(c.cuit || '').replace(/\D/g, '')]; }
  function tagBcra(b) {
    if (!b) return '<span class="tag">BCRA sin datos</span>';
    var sit = parseInt(b.situacion, 10) || 0;
    var cls = sit >= 3 || (b.rechazos && b.rechazos.length && sit >= 2) ? 'b' : (sit === 2 || /revisar/i.test(b.estado)) ? 'w' : 'ok';
    return '<span class="tag ' + cls + '">BCRA: ' + esc(b.situacion || '—') + (b.rechazos && b.rechazos.length ? ' · ' + b.rechazos.length + ' rechazo' + (b.rechazos.length > 1 ? 's' : '') : '') + '</span>';
  }

  function pintarCheques(el, cheques, bcra, d, main) {
    var l = cheques.slice().sort(function (a, b) { return (a.depositar || a.fecha).localeCompare(b.depositar || b.fecha); });
    var sum = function (f) { return l.filter(f).reduce(function (a, c) { return a + c.importe; }, 0); };
    var cnt = function (f) { return l.filter(f).length; };
    var esE = function (k) { return function (c) { return estadoCheque(c)[0] === k; }; };
    var revisar = l.filter(function (c) { var b = bcraDe(c, bcra); return b && (/revisar/i.test(b.estado) || (parseInt(b.situacion, 10) || 0) >= 2); });
    var dep = d && d.chequesHist && App.edita('cajas') && (d.destinosCheque || []).length;
    var html = tabsCheques(d) + '<div class="kpis"><div class="kpi"><div class="l">Total en cartera</div><div class="v">' + App.plata(sum(function () { return true; })) + '</div><div class="s">' + l.length + ' cheques</div></div>' +
      '<div class="kpi g"><div class="l">Para depositar</div><div class="v">' + App.plata(sum(esE('ok'))) + '</div><div class="s">' + cnt(esE('ok')) + ' cheques</div></div>' +
      '<div class="kpi w"><div class="l">Urgentes (7 días o menos)</div><div class="v">' + App.plata(sum(esE('urg')) + sum(esE('venc'))) + '</div><div class="s">' + (cnt(esE('urg')) + cnt(esE('venc'))) + ' cheques</div></div>' +
      '<div class="kpi"><div class="l">Diferidos</div><div class="v">' + App.plata(sum(esE('dif'))) + '</div><div class="s">' + cnt(esE('dif')) + ' cheques</div></div></div>';
    if (revisar.length) html += '<div class="card pad" style="margin-bottom:14px;background:var(--warnbg)"><b>Revisar en el BCRA:</b> ' + revisar.map(function (c) { return esc(bcraDe(c, bcra).librador || c.cliente); }).filter(function (v, i, a) { return a.indexOf(v) === i; }).join(', ') + '. Tocá el cheque para ver el detalle.</div>';
    if (!l.length) html += '<div class="card empty">No hay cheques en cartera.</div>';
    else html += '<div class="card list">' + l.map(function (c, i) {
      var e = estadoCheque(c), b = bcraDe(c, bcra);
      return '<div class="row click ' + (e[0] === 'urg' || e[0] === 'venc' ? 'old' : '') + '" data-i="' + i + '"><div class="t">' + esc(c.cliente) + ' <span class="tag ' + e[2] + '">' + e[1] + '</span></div><div class="a">' + App.plata(c.importe) + '</div>' +
        '<div class="m"><span>' + esc(c.banco) + ' N° ' + esc(c.numero) + '</span><span>Fecha ' + App.fecha(c.fecha) + '</span><span>Depositar antes del ' + App.fecha(c.depositar) + '</span>' + tagBcra(b) + (dep && c.clave ? '<button class="btn sm ghost chdep" data-i="' + i + '">Depositar</button>' : '') + '</div></div>';
    }).join('') + '</div>';
    el.innerHTML = html;
    App.$$('.row[data-i]', el).forEach(function (r) { r.onclick = function () { detalleBcra(l[+r.dataset.i], bcra); }; });
    App.$$('.chdep', el).forEach(function (b) { b.onclick = function (e) { e.stopPropagation(); depositar(l[+b.dataset.i], d, main); }; });
    ligarTabsCheques(el, d, main);
  }

  /* ---------- cheques: historial y depósitos ---------- */
  function tabsCheques(d) {
    if (!d || !d.chequesHist) return '';
    return '<div class="chips" id="chtabs" style="margin-bottom:12px"><button class="chip ' + (st.chTab !== 'hist' ? 'on' : '') + '" data-t="cart">En cartera</button><button class="chip ' + (st.chTab === 'hist' ? 'on' : '') + '" data-t="hist">Historial (' + d.chequesHist.length + ')</button></div>';
  }
  function ligarTabsCheques(el, d, main) {
    App.$$('#chtabs .chip', el).forEach(function (b) { b.onclick = function () { st.chTab = b.dataset.t; cuerpo(main, d); }; });
  }
  function nomCaja(x) { return String(x || '').split(' ').map(function (w) { return /^(BBVA|BNA|ICBC|HSBC|MP)$/i.test(w) || /\d/.test(w) ? w.toUpperCase() : App.titulo(w); }).join(' '); }
  var CH_PROV = 'Entregado a proveedor';
  var EST_CH = { 'En cartera': ['En cartera', ''], 'Depositado': ['Depositado', 'ok'], 'Entregado a proveedor': ['Pago a proveedor', 'ok'], 'Salió de cartera': ['Salió de cartera', 'w'] };
  function recargarCajas(main) {
    App.cargar('cajas', 'cajas', function (d2, g, err) { if (!d2) return App.errorEn(main, err); if (location.hash.indexOf('#/cajas') === 0) pintar(main, d2); }, { forzar: true });
  }
  function depositar(c, d, main) {
    var ds = d.destinosCheque || [], def = ds.filter(function (x) { return /bbva/i.test(x); })[0] || ds[0];
    var cuerpoM = '<p class="gray" style="margin-top:0">' + esc(c.cliente) + ' · ' + esc(c.banco) + ' N° ' + esc(c.numero) + '<br><b style="font-size:17px">' + App.plata(c.importe) + '</b></p>' +
      '<label class="fld"><span id="dpfl">Fecha del depósito</span><input type="date" id="dpf" value="' + App.hoyISO() + '"></label>' +
      '<label class="fld">Destino<select id="dpd">' + ds.map(function (x) { return '<option value="' + esc(x) + '"' + (x === def ? ' selected' : '') + '>Depósito en ' + esc(nomCaja(x)) + '</option>'; }).join('') + '<option value="__proveedor__">Pago a proveedor</option></select></label>' +
      '<label class="fld" id="dpdetw" hidden>Detalle: a qué proveedor se entregó<textarea id="dpdet" rows="2" maxlength="300" placeholder="Ej.: Vidriería Cuyo, factura A 0003-00001234"></textarea></label>' +
      '<p class="hint" id="dphint">El cheque sale de la cartera y queda en el historial. No se carga ningún movimiento en las cajas: eso sigue saliendo del Excel de Tango.</p>';
    var mod = App.modal({ titulo: 'Depositar cheque', cuerpo: cuerpoM, botones: [{ texto: 'Cancelar', clase: 'ghost' }, { texto: 'Guardar', accion: function (cerrar, m, bt) {
      var f = m.querySelector('#dpf').value, dst = m.querySelector('#dpd').value, prov = dst === '__proveedor__', det = (m.querySelector('#dpdet').value || '').trim();
      if (!f) return App.toast(prov ? 'Poné la fecha de entrega.' : 'Poné la fecha del depósito.', true);
      if (prov && !det) return App.toast('Escribí a qué proveedor se entregó el cheque.', true);
      bt.disabled = true; bt.textContent = 'Guardando…';
      App.api('cajas.cheque.depositar', { clave: c.clave, fecha: f, destino: dst, detalle: det }).then(function () {
        cerrar(); App.toast(prov ? 'Cheque registrado como pago a proveedor.' : 'Cheque depositado en ' + nomCaja(dst) + '.'); recargarCajas(main);
      }).catch(function (e) { bt.disabled = false; bt.textContent = 'Guardar'; App.toast(e.message, true); });
    } }] });
    var raiz = (mod && mod.el) || document, sel = raiz.querySelector('#dpd');
    if (sel) sel.onchange = function () { var p = sel.value === '__proveedor__'; raiz.querySelector('#dpdetw').hidden = !p; raiz.querySelector('#dpfl').textContent = p ? 'Fecha de entrega' : 'Fecha del depósito'; if (p) raiz.querySelector('#dpdet').focus(); };
  }
  function deshacer(h, main) {
    App.confirmar(h.estado === CH_PROV ? 'Deshacer pago a proveedor' : 'Deshacer depósito', 'El cheque N° ' + esc(h.numero) + ' de ' + esc(h.cliente) + ' por ' + App.plata(h.importe) + ' vuelve a la cartera.', 'Deshacer').then(function (ok) {
      if (!ok) return;
      App.api('cajas.cheque.deshacer', { clave: h.clave }).then(function () { App.toast('Listo, el cheque volvió a la cartera.'); recargarCajas(main); }).catch(function (e) { App.toast(e.message, true); });
    });
  }
  function filtrarHist(d) {
    var q = App.norm(st.q || '');
    return (d.chequesHist || []).filter(function (h) {
      if (st.chFil === 'cart' && h.estado !== 'En cartera') return false;
      if (st.chFil === 'dep' && h.estado !== 'Depositado') return false;
      if (st.chFil === 'prov' && h.estado !== CH_PROV) return false;
      if (st.chFil === 'sal' && h.estado !== 'Salió de cartera') return false;
      return !q || App.norm([h.cliente, h.banco, h.numero, h.interno, h.cuit, h.destino].join(' ')).indexOf(q) >= 0;
    }).sort(function (a, b) { return (b.fdep || b.fecha || '').localeCompare(a.fdep || a.fecha || ''); });
  }
  function pintarHistorial(el, d, main) {
    var all = d.chequesHist || [], l = filtrarHist(d);
    var s = function (f) { var x = all.filter(f); return [x.length, x.reduce(function (a, c) { return a + c.importe; }, 0)]; };
    var tot = s(function () { return true; }), dp = s(function (h) { return h.estado === 'Depositado'; }), pv = s(function (h) { return h.estado === CH_PROV; }), sa = s(function (h) { return h.estado === 'Salió de cartera'; }), ca = s(function (h) { return h.estado === 'En cartera'; });
    var kpi = function (t, v, cls) { return '<div class="kpi ' + (cls || '') + '"><div class="l">' + t + '</div><div class="v">' + App.plata(v[1]) + '</div><div class="s">' + v[0] + ' cheques</div></div>'; };
    var fil = [['todos', 'Todos'], ['cart', 'En cartera'], ['dep', 'Depositados'], ['prov', 'Pagos a proveedores'], ['sal', 'Salieron de cartera']];
    var html = tabsCheques(d) + '<div class="kpis">' + kpi('Todos los cheques', tot) + kpi('En cartera', ca) + kpi('Depositados (app)', dp, 'g') + kpi('Pagos a proveedores', pv) + kpi('Salieron de cartera', sa) + '</div>' +
      '<div class="chips" id="chfil" style="margin-bottom:10px">' + fil.map(function (f) { return '<button class="chip sm ' + (st.chFil === f[0] ? 'on' : '') + '" data-f="' + f[0] + '">' + f[1] + '</button>'; }).join('') + '</div>';
    var ed = App.edita('cajas');
    if (!l.length) html += '<div class="card empty">No hay cheques para mostrar.</div>';
    else html += '<div class="card list">' + l.map(function (h, i) {
      var e = EST_CH[h.estado] || [h.estado, ''];
      var extra = h.estado === CH_PROV ? '<span>Entregado el ' + App.fecha(h.fdep) + ' a ' + esc(h.destino) + (h.usuario ? ' (' + esc(h.usuario) + ')' : '') + '</span>' + (ed ? '<button class="btn sm ghost chdes" data-i="' + i + '">Deshacer</button>' : '')
        : h.estado === 'Depositado' ? '<span>Depositado el ' + App.fecha(h.fdep) + ' en ' + esc(nomCaja(h.destino)) + (h.usuario ? ' (' + esc(h.usuario) + ')' : '') + '</span>' + (ed ? '<button class="btn sm ghost chdes" data-i="' + i + '">Deshacer</button>' : '')
        : h.estado === 'Salió de cartera' ? '<span>Ya no figura en el Excel de cartera</span>' : '';
      return '<div class="row"><div class="t">' + esc(h.cliente) + ' <span class="tag ' + e[1] + '">' + e[0] + '</span></div><div class="a">' + App.plata(h.importe) + '</div>' +
        '<div class="m"><span>' + esc(h.banco) + ' N° ' + esc(h.numero) + '</span><span>Fecha ' + App.fecha(h.fecha) + '</span><span>' + (h.origen === 'Recibo app' ? 'Recibo ' + esc(h.interno) : 'Interno ' + esc(h.interno)) + '</span>' + extra + '</div></div>';
    }).join('') + '</div>';
    el.innerHTML = html;
    ligarTabsCheques(el, d, main);
    App.$$('#chfil .chip', el).forEach(function (b) { b.onclick = function () { st.chFil = b.dataset.f; cuerpo(main, d); }; });
    App.$$('.chdes', el).forEach(function (b) { b.onclick = function () { deshacer(l[+b.dataset.i], main); }; });
  }
  function excelHistorial(d) {
    App.excel('Historial de cheques ' + App.fecha(App.hoyISO()).replace(/\//g, '-'), [{ nombre: 'Historial', filas: [['N° interno', 'N° cheque', 'Fecha', 'Banco', 'Cliente', 'CUIT', 'Importe', 'Origen', 'Estado', 'Fecha depósito / entrega', 'Depositado en / entregado a', 'Usuario']]
      .concat(filtrarHist(d).map(function (h) { return [h.interno, h.numero, App.fecha(h.fecha), h.banco, h.cliente, h.cuit, h.importe, h.origen, h.estado, App.fecha(h.fdep), h.estado === CH_PROV ? h.destino : nomCaja(h.destino || ''), h.usuario]; })) }]);
  }

  function detalleBcra(c, bcra) {
    var b = bcraDe(c, bcra);
    var cuerpo = '<p class="gray" style="margin-top:0">Cheque ' + esc(c.banco) + ' N° ' + esc(c.numero) + ' por <b>' + App.plata(c.importe) + '</b> de ' + esc(c.cliente) + '.<br>Librador CUIT ' + esc(c.cuit || '—') + '</p>';
    if (!b) cuerpo += '<div class="card pad">Todavía no hay consulta del BCRA para este CUIT. La tarea automática de reportes la hace todos los días hábiles.</div>';
    else {
      cuerpo += '<div class="kpis" style="margin-bottom:12px"><div class="kpi"><div class="l">Librador</div><div class="v" style="font-size:15px;white-space:normal">' + esc(b.librador) + '</div></div><div class="kpi"><div class="l">Peor situación</div><div class="v" style="font-size:15px">' + esc(b.situacion) + '</div><div class="s">' + esc(b.estado) + ' · consulta ' + esc(b.fecha) + (b.periodo ? ' · período ' + esc(b.periodo.slice(4) + '/' + b.periodo.slice(0, 4)) : '') + '</div></div></div>';
      cuerpo += '<div class="blk">Deudas informadas por entidad</div>' + (b.entidades.length ? '<div class="card list" style="box-shadow:none;border:1px solid var(--line)">' + b.entidades.map(function (x) {
        return '<div class="row"><div class="t">' + esc(x.entidad) + '</div><div class="a">' + App.plata(x.monto * 1000, 0) + '</div><div class="m"><span>Situación ' + esc(x.situacion) + '</span></div></div>';
      }).join('') + '</div><p class="hint">El BCRA informa los montos en miles de pesos.</p>' : '<p class="hint">Sin deudas informadas.</p>');
      cuerpo += '<div class="blk" style="margin-top:12px">Cheques rechazados</div>' + (b.rechazos.length ? '<div class="card list" style="box-shadow:none;border:1px solid var(--line)">' + b.rechazos.map(function (x) {
        return '<div class="row"><div class="t">' + esc(x.causal) + '</div><div class="a">' + App.plata(x.monto) + '</div><div class="m"><span>N° ' + esc(x.nro) + '</span><span>Rechazo ' + esc(x.fecha) + '</span><span>' + (x.pago ? 'Pagado ' + esc(x.pago) : 'Sin pago informado') + '</span></div></div>';
      }).join('') + '</div>' : '<p class="hint">No tiene cheques rechazados informados.</p>');
    }
    App.modal({ titulo: 'Central de Deudores del BCRA', cuerpo: cuerpo, botones: [{ texto: 'Cerrar', clase: 'ghost' }] });
  }

  /* ---------- reportes ---------- */
  function excelCajas(d) {
    var r = rangoPer(), cs = d.cajas || [];
    var hojas = [{ nombre: 'Resumen', filas: [['Caja', 'Cuenta', 'Saldo inicial', 'Ingresos', 'Egresos', 'Saldo actual', 'Último movimiento']].concat(cs.map(function (c) {
      var p = c.movs.filter(enPer); var si = saldoIni(c); return [App.titulo(c.hoja), c.cuenta, si == null ? '' : si, ing(p), egr(p), saldo(c), App.fecha(ultimo(c))];
    })) }];
    cs.forEach(function (c) {
      var p = c.movs.filter(function (m) { return enPer(m) && (!st.q || App.norm(m[3] + ' ' + m[2] + ' ' + m[1]).indexOf(App.norm(st.q)) >= 0); });
      var si = saldoIni(c);
      hojas.push({ nombre: App.titulo(c.hoja).replace(/[\\/?*\[\]:]/g, '-'), filas: [['Fecha', 'Tipo', 'Comprobante', 'Leyenda', 'Debe', 'Haber', 'Saldo']].concat(si != null ? [['', '', '', 'Saldo inicial', '', '', si]] : []).concat(p.map(function (m) { return [App.fecha(m[0]), m[1], m[2], m[3], m[4], m[5], m[6]]; })) });
    });
    App.excel('Cajas ' + r.t.replace(/\//g, '-'), hojas);
  }

  /** Tabla de movimientos (del más viejo al más nuevo) para el PDF de una cuenta. */
  function tablaCuentaPdf(c) {
    var p = c.movs.filter(function (m) { return enPer(m) && (!st.q || App.norm(m[3] + ' ' + m[2] + ' ' + m[1]).indexOf(App.norm(st.q)) >= 0); });
    var si = saldoIni(c), filas = [], cls = [];
    if (si != null) { filas.push(['', '<b>Saldo inicial</b> <small>al ' + App.fecha(diaAntes(rangoPer().d)) + '</small>', '', '', App.plata(si)]); cls.push('ini'); }
    p.forEach(function (m) {
      var v = mov(m);
      filas.push([App.fecha(m[0]), (m[3] ? esc(m[3]) : '<span style="color:#8A8698">' + esc(TIPOS[m[1]] || 'Sin leyenda') + '</span>') + '<br><small>' + esc([m[1], m[2]].filter(Boolean).join(' ')) + '</small>',
        '<span class="bd ' + (v >= 0 ? 'in' : 'out') + '">' + (v >= 0 ? 'Ingreso' : 'Egreso') + '</span>', '<span class="' + (v >= 0 ? 'in' : 'out') + '">' + (v >= 0 ? '+' : '−') + App.plata(Math.abs(v)) + '</span>', App.plata(m[6])]);
      cls.push('');
    });
    filas.push(['', 'Ingresos ' + App.plata(ing(p)) + ' · Egresos ' + App.plata(egr(p)), '', '', App.plata(p.length ? p[p.length - 1][6] : (si || saldo(c)))]); cls.push('tot');
    return { html: App.tablaPrint([{ t: 'Fecha' }, { t: 'Leyenda y comprobante' }, { t: 'Tipo' }, { t: 'Importe', r: 1 }, { t: 'Saldo', r: 1 }], filas, cls), n: p.length };
  }

  function pdfCajas(d) {
    var r = rangoPer(), todas = st.grupo === '__ALL__', html = '';
    var pie = 'Movimiento = Debe − Haber: positivo es ingreso y negativo es egreso. Saldo inicial = saldo acumulado al cierre del día anterior al período. Cheques «para depositar»: la fecha del cheque ya llegó.';
    if (todas) {
      var ch = cheq(d), dis = chDisp(d), dif = chDif(d), cs = (d.cajas || []).filter(function (c) { return grupoDe(c.hoja) !== 'MP EN VIVO'; });
      html += App.prKpis([['Saldo en cajas y bancos', App.plata(sumaCajas(d)), 'd'], ['Cheques en cartera (' + ch.length + ')', App.plata(sumaCh(ch))], ['Para depositar (' + dis.length + ')', App.plata(sumaCh(dis)), 'g'], ['Cobro diferido (' + dif.length + ')', App.plata(sumaCh(dif))]]);
      var filas = [], cls = [], tot = 0, tI = 0, tE = 0;
      cs.forEach(function (c) {
        var p = c.movs.filter(enPer), si = saldoIni(c); tot += saldo(c); tI += ing(p); tE += egr(p);
        filas.push(['<b>' + esc(etiqueta(grupoDe(c.hoja), d)) + (cuentasDe(grupoDe(c.hoja), d).length > 1 ? ' ' + esc(corto(c)) : '') + '</b><br><small>' + esc(c.cuenta) + '</small>', si == null ? '—' : App.plata(si), '<span class="in">' + App.plata(ing(p)) + '</span>', '<span class="out">' + App.plata(egr(p)) + '</span>', '<b>' + App.plata(saldo(c)) + '</b>']); cls.push('');
      });
      filas.push(['Cheques en cartera<br><small>' + ch.length + ' cheques · para depositar ' + App.plata(sumaCh(dis)) + ' · diferidos ' + App.plata(sumaCh(dif)) + '</small>', '', '', '', '<b>' + App.plata(sumaCh(ch)) + '</b>']); cls.push('');
      tot += sumaCh(ch);
      filas.push(['TOTAL CAJAS, BANCOS Y CHEQUES', '', App.plata(tI), App.plata(tE), App.plata(tot)]); cls.push('tot');
      if (d.cobrar) {
        filas.push(['Cuentas a cobrar<br><small>' + d.cobrar.n + ' comprobantes pendientes</small>', '', '', '', '<b>' + App.plata(d.cobrar.total) + '</b>']); cls.push('');
        filas.push(['TOTAL CON CUENTAS A COBRAR', '', '', '', App.plata(tot + d.cobrar.total)]); cls.push('grand');
      }
      var TDp = App.puede('totals') && App.datos.totals ? deudaTotals(App.datos.totals.tot) : null;
      if (TDp) {
        TDp.filas.forEach(function (f) { filas.push(['Acuerdo Totals · ' + esc(f.l) + '<br><small>' + esc(f.s) + (f.p ? '<br><span style="color:#9aa0a6">' + esc(f.p) + '</span>' : '') + '</small>', '', '', '', '<b>' + App.plata(f.v) + '</b>']); cls.push(''); });
        filas.push(['SUBTOTAL ACUERDO TOTALS<br><small>dólares al BNA venta $ ' + TDp.tc.toLocaleString('es-AR') + ' · botellas a $ 2.250</small>', '', '', '', App.plata(TDp.total)]); cls.push('tot');
        filas.push(['TOTAL GENERAL (cajas + cuentas a cobrar + Totals)', '', '', '', App.plata(tot + (d.cobrar ? d.cobrar.total : 0) + TDp.total)]); cls.push('grand');
      }
      html += App.prSec('Resumen de cajas', 'Saldo actual y movimientos ' + r.s) + App.tablaPrint([{ t: 'Caja' }, { t: 'Saldo inicial', r: 1 }, { t: 'Ingresos', r: 1 }, { t: 'Egresos', r: 1 }, { t: 'Saldo actual', r: 1 }], filas, cls);
      cs.forEach(function (c) {
        var t = tablaCuentaPdf(c);
        html += App.prSec(etiqueta(grupoDe(c.hoja), d) + (cuentasDe(grupoDe(c.hoja), d).length > 1 ? ' — cuenta ' + corto(c) : ''), c.cuenta + ' · ' + t.n + ' movimientos ' + r.s, true, 'Saldo actual ' + App.plata(saldo(c))) + t.html;
      });
      return App.imprimir('Todas las cajas', cap(r.t) + (st.q ? ' · búsqueda «' + st.q + '»' : ''), html, { pie: pie });
    }
    var cs2 = cuentasDe(st.grupo, d), vis = st.sub !== '__ALL__' ? cs2.filter(function (c) { return c.hoja === st.sub; }) : cs2;
    var todos = []; vis.forEach(function (c) { todos = todos.concat(c.movs.filter(enPer)); });
    var si = vis.reduce(function (a, c) { var s = saldoIni(c); return s == null ? null : (a || 0) + s; }, r.d ? 0 : null);
    html += App.prKpis([[si != null ? 'Saldo inicial (al ' + ddmm(diaAntes(r.d)) + ')' : 'Movimientos', si != null ? App.plata(si) : String(todos.length)], ['Ingresos', App.plata(ing(todos)), 'g'], ['Egresos', App.plata(egr(todos)), 'w'], ['Saldo actual', App.plata(vis.reduce(function (a, c) { return a + saldo(c); }, 0)), 'd']]);
    vis.forEach(function (c, i) {
      var t = tablaCuentaPdf(c);
      html += App.prSec(vis.length > 1 || cs2.length > 1 ? 'Cuenta ' + corto(c) : 'Movimientos', c.cuenta + ' · ' + t.n + ' movimientos ' + r.s, i > 0, 'Saldo actual ' + App.plata(saldo(c))) + t.html;
    });
    App.imprimir('Caja: ' + etiqueta(st.grupo, d) + (st.sub !== '__ALL__' ? ' ' + corto(vis[0]) : ''), cap(r.t) + (st.q ? ' · búsqueda «' + st.q + '»' : ''), html, { pie: pie });
  }
  function excelCheques(cheques, bcra) {
    App.excel('Cheques en cartera ' + App.fecha(App.hoyISO()).replace(/\//g, '-'), [{ nombre: 'Cheques', filas: [['N° interno', 'N° cheque', 'Fecha', 'Depositar antes de', 'Banco', 'Cliente', 'CUIT', 'Importe', 'Estado', 'BCRA situación', 'BCRA estado', 'Rechazos']]
      .concat(cheques.map(function (c) { var b = bcraDe(c, bcra) || {}; return [c.interno, c.numero, App.fecha(c.fecha), App.fecha(c.depositar), c.banco, c.cliente, c.cuit, c.importe, estadoCheque(c)[1], b.situacion || '', b.estado || '', (b.rechazos || []).length]; })) }]);
  }
  function pdfCheques(cheques, bcra) {
    var l = cheques.slice().sort(function (a, b) { return (a.depositar || a.fecha).localeCompare(b.depositar || b.fecha); });
    var tot = l.reduce(function (a, c) { return a + c.importe; }, 0), h = App.hoyISO();
    var dis = l.filter(function (c) { return c.fecha && c.fecha <= h; }), urg = l.filter(function (c) { var e = estadoCheque(c)[0]; return e === 'urg' || e === 'venc'; });
    var s = function (x) { return x.reduce(function (a, c) { return a + c.importe; }, 0); };
    var filas = l.map(function (c) { var b = bcraDe(c, bcra) || {}, e = estadoCheque(c); return [App.fecha(c.depositar), App.fecha(c.fecha), esc(c.banco) + '<br><small>N° ' + esc(c.numero) + '</small>', esc(c.cliente) + (c.cuit ? '<br><small>CUIT ' + esc(c.cuit) + '</small>' : ''), '<span class="bd ' + (e[0] === 'ok' ? 'in' : e[0] === 'dif' ? '' : 'out') + '">' + esc(e[1]) + '</span>', esc((b.situacion || '—') + ((b.rechazos || []).length ? ' · ' + b.rechazos.length + ' rech.' : '')), '<b>' + App.plata(c.importe) + '</b>']; });
    filas.push(['', '', '', 'TOTAL EN CARTERA (' + l.length + ' cheques)', '', '', App.plata(tot)]);
    var clases = l.map(function (c) { var e = estadoCheque(c)[0]; return e === 'urg' || e === 'venc' ? 'old' : ''; }); clases.push('tot');
    var html = App.prKpis([['Total en cartera (' + l.length + ')', App.plata(tot), 'd'], ['Para depositar (' + dis.length + ')', App.plata(s(dis)), 'g'], ['Urgentes (' + urg.length + ')', App.plata(s(urg)), 'w'], ['Diferidos (' + (l.length - dis.length) + ')', App.plata(tot - s(dis))]]) +
      App.prSec('Cheques en cartera', 'Ordenados por fecha límite para depositar') +
      App.tablaPrint([{ t: 'Depositar antes' }, { t: 'Fecha' }, { t: 'Banco' }, { t: 'Cliente' }, { t: 'Estado' }, { t: 'BCRA' }, { t: 'Importe', r: 1 }], filas, clases);
    App.imprimir('Cheques en cartera', l.length + ' cheques al ' + App.fecha(h), html, { pie: 'Para depositar = la fecha del cheque ya llegó. Urgente = quedan 7 días o menos para depositarlo (en naranja). BCRA = peor situación del librador en la Central de Deudores según la última consulta automática.' });
  }
})();
