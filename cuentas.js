/* Cuentas corrientes y recibos: lista de clientes, cuenta con Debe/Haber/Saldo, recibos (carga, revisión, anulación,
 * notas y adjuntos internos), ajustes, saldo a favor, comisiones e informe de cobranzas. */
(function () {
  'use strict';
  var esc = App.esc, $ = App.$, $$ = App.$$;
  var st = { tab: 'clientes', q: '', vend: '', soloSaldo: true, sub: 'no', cli: '', recEst: '', recPer: 'mes', desde: '', hasta: '' };
  var FORMAS = { efectivo: 'Efectivo', transferencia: 'Transferencia', cheque: 'Cheque', echeq: 'eCheq', retencion: 'Retención', comision: 'A cuenta de comisiones', bonificacion: 'Bonificación especial', descuento: 'Descuento' };
  var GRUPO = { efectivo: 'ingreso', transferencia: 'ingreso', cheque: 'ingreso', echeq: 'ingreso', retencion: 'retencion', comision: 'sin', bonificacion: 'sin', descuento: 'sin' };
  var CUENTAS = ['BBVA', 'Mercado Pago', 'Otra'];
  var RETS = ['IIBB', 'Ganancias', 'IVA', 'SUSS'];
  var DESC = ['Flete', 'Rotura de cajas', 'Mercadería', 'Otro'];

  var r2 = function (n) { return Math.round((Number(n) || 0) * 100) / 100; };
  var plata = App.plata, fecha = App.fecha;
  var num = function (s) { s = String(s == null ? '' : s).trim(); if (!s) return 0; if (s.indexOf(',') >= 0) s = s.replace(/\./g, '').replace(',', '.'); var n = parseFloat(s.replace(/[^\d.\-]/g, '')); return isNaN(n) ? 0 : n; };
  var venc = function (f) { var d = new Date(f + 'T00:00:00'); d.setDate(d.getDate() + 30); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  var nro = function (s) { s = String(s || ''); var m = s.match(/^([A-Z])(\d{5})(\d{8})$/); return m ? m[1] + ' ' + m[2].slice(0, 4) + '-' + m[3] : s; };
  var cuitOk = function (c) { c = String(c || '').replace(/\D/g, ''); if (c.length !== 11) return false; var m = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2], s = 0; for (var i = 0; i < 10; i++) s += +c[i] * m[i]; var v = 11 - (s % 11); if (v === 11) v = 0; if (v === 10) v = 9; return v === +c[10]; };
  var cuitFmt = function (c) { c = String(c || '').replace(/\D/g, ''); return c.length === 11 ? c.slice(0, 2) + '-' + c.slice(2, 10) + '-' + c.slice(10) : c; };
  var estTag = function (e) { return '<span class="tag ' + ({ 'Aprobado': 'ok', 'En revisión': 'a', 'Rechazado': 'b', 'Anulado': 'b' }[e] || '') + '">' + esc(e) + '</span>'; };
  var tipoTxt = function (m) { return { FAC: 'Factura', REC: 'Recibo', 'N/C': 'Nota de crédito', 'N/D': 'Nota de débito', DIN: 'Débito interno', CIN: 'Crédito interno', PLA: 'Planilla', AJU: 'Ajuste' }[m.tipo] || m.tipo; };
  var detalleForma = function (f) {
    var x = FORMAS[f.tipo] || f.tipo;
    if (f.tipo === 'transferencia') x += ' · ' + (f.cuenta || '');
    if (f.tipo === 'cheque' || f.tipo === 'echeq') x += (f.propio ? ' propio' : ' de 3°') + ' · ' + f.banco + ' N° ' + f.numero + ' · cobro ' + fecha(f.cobro) + ' · ' + (f.librador || '') + ' · CUIT ' + cuitFmt(f.cuit);
    if (f.tipo === 'retencion') x += ' ' + (f.retTipo || '') + ' · certificado ' + (f.certificado || '');
    if (f.tipo === 'comision') x += ' · ' + App.titulo(f.vendedor || '');
    if (f.tipo === 'bonificacion') x += ' · ' + (f.motivo || '');
    if (f.tipo === 'descuento') x = (f.concepto || 'Descuento') + (f.motivo ? ' · ' + f.motivo : '');
    return x;
  };

  /* ---------- datos ---------- */
  function cargar(main, forzar, fn) {
    App.cargar('cc', 'cc', function (d, deCache, err) {
      if (err) return App.errorEn(main, err);
      if (d) fn(d, deCache);
    }, { forzar: forzar });
  }
  function recargar() { App.datos.cc = null; App.datos.cobranzas = null; App.datos.resumen = null; App.LS.del('cache.' + App.user.usuario + '.cc'); App.LS.del('cache.' + App.user.usuario + '.cobranzas'); }
  function pendientes(d, cli) { return Object.keys(d.deb).map(function (k) { return d.deb[k]; }).filter(function (x) { return x.cli === cli && x.pend > 0.004; }).sort(function (a, b) { return a.fecha.localeCompare(b.fecha) || String(a.nro).localeCompare(String(b.nro)); }); }
  function vencido(d, cli) { return r2(pendientes(d, cli).filter(function (x) { return App.dias(x.fecha) > 30; }).reduce(function (a, x) { return a + x.pend; }, 0)); }
  function cuenta(m) { return !(m.estado === 'Anulado' || (m.recibo && m.estado !== 'Aprobado')); }

  App.ruta('cuentas', function (main, p, forzar) {
    var que = p[0];
    if (que === 'c') { var cod = String(p[1] || '').toUpperCase(); st.cli = cod; st.sub = 'no'; return cargar(main, forzar, function (d) { pintarCuenta(main, d, cod); }); }
    if (que === 'r') return cargar(main, forzar, function (d) { pintarRecibo(main, d, p[1]); });
    if (que === 'nuevo' || que === 'editar' || que === 'rehacer') return cargar(main, forzar, function (d, deCache) { if (!main.querySelector('#rform') || !deCache) formRecibo(main, d, que, p[1]); });
    cargar(main, forzar, function (d) { pintarLista(main, d); });
  });

  /* ---------- lista ---------- */
  function pintarLista(main, d) {
    var cls = Object.keys(d.clientes).map(function (k) { return d.clientes[k]; });
    var tot = r2(cls.reduce(function (a, c) { return a + c.saldo; }, 0)), fav = r2(cls.reduce(function (a, c) { return a + c.favor; }, 0));
    var ven = r2(cls.reduce(function (a, c) { return a + vencido(d, c.cod); }, 0));
    var rev = d.recibos.filter(function (r) { return r.estado === 'En revisión'; });
    var html = '<div class="ph"><div><h1>Cuentas corrientes</h1><div class="sub">' + cls.length + ' clientes · historial de Tango al ' + fecha(d.corte || '') + ' + recibos y planillas de la app</div></div>' +
      '<div class="acts">' + (d.puede.cargar ? '<a class="btn" href="#/cuentas/nuevo">' + App.icono('mas2') + 'Nuevo recibo</a>' : '') + '</div></div>';
    html += '<div class="kpis"><div class="kpi"><div class="l">Saldo de las cuentas</div><div class="v">' + plata(tot) + '</div></div>' +
      '<div class="kpi w"><div class="l">Pendiente +30 días</div><div class="v">' + plata(ven) + '</div></div>' +
      '<div class="kpi g"><div class="l">Saldos a favor</div><div class="v">' + plata(fav) + '</div></div>' +
      (d.puede.admin ? '<div class="kpi' + (rev.length ? ' w click' : '') + '" id="krev"><div class="l">Recibos a revisar</div><div class="v">' + rev.length + '</div><div class="s">' + (rev.length ? 'Tocá para revisarlos' : 'Nada pendiente') + '</div></div>' :
        (rev.length ? '<div class="kpi"><div class="l">Tus recibos en revisión</div><div class="v">' + rev.length + '</div></div>' : '')) + '</div>';
    html += '<div class="chips" id="ctabs">' + [['clientes', 'Clientes'], ['recibos', 'Recibos'], ['comisiones', 'Comisiones']].map(function (t) { return '<button class="chip' + (st.tab === t[0] ? ' on' : '') + '" data-t="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div>';
    html += '<div id="cbody"></div>';
    if (d.puede.admin) html += '<p class="stamp">Cobranzas se calcula desde <b>' + (d.fuenteCobranzas === 'listado' ? 'el listado de Tango que subís en «Cargar datos»' : 'las cuentas corrientes') + '</b>. <button class="vlink" id="cfuente">Cambiar a ' + (d.fuenteCobranzas === 'listado' ? 'cuentas corrientes' : 'el listado de Tango') + '</button></p>';
    main.innerHTML = html;
    $$('#ctabs .chip', main).forEach(function (b) { b.onclick = function () { st.tab = b.dataset.t; pintarLista(main, d); }; });
    var kr = $('#krev', main); if (kr && rev.length) kr.onclick = function () { st.tab = 'recibos'; st.recEst = 'En revisión'; st.recPer = 'todo'; pintarLista(main, d); };
    var cf = $('#cfuente', main); if (cf) cf.onclick = function () {
      var nueva = d.fuenteCobranzas === 'listado' ? 'cc' : 'listado';
      App.api('cc.fuente', { fuente: nueva }).then(function () { recargar(); App.toast('Listo: Cobranzas ahora sale de ' + (nueva === 'cc' ? 'las cuentas corrientes.' : 'el listado de Tango.')); App.ir(true); }).catch(function (e) { App.toast(e.message, true); });
    };
    var body = $('#cbody', main);
    if (st.tab === 'recibos') return listaRecibos(body, d);
    if (st.tab === 'comisiones') return listaComisiones(body, d);
    listaClientes(body, d);
  }

  function listaClientes(el, d) {
    var vends = d.vendedores.filter(function (v) { return Object.keys(d.clientes).some(function (k) { return d.clientes[k].vend === v; }); });
    var h = '<div class="tools"><input class="search" id="cq" type="search" placeholder="Buscar cliente o código" value="' + esc(st.q) + '"></div>' +
      (vends.length > 1 ? '<div class="chips">' + [''].concat(vends).map(function (v) { return '<button class="chip' + (st.vend === v ? ' on' : '') + '" data-v="' + esc(v) + '">' + (v ? esc(App.titulo(v)) : 'Todos los vendedores') + '</button>'; }).join('') + '</div>' : '') +
      '<div class="chips"><button class="chip' + (st.soloSaldo ? ' on' : '') + '" data-s="1">Con saldo</button><button class="chip' + (!st.soloSaldo ? ' on' : '') + '" data-s="0">Todos</button></div><div id="clist"></div>';
    el.innerHTML = h;
    var pintar = function () {
      var q = st.q.toLowerCase();
      var l = Object.keys(d.clientes).map(function (k) { return d.clientes[k]; }).filter(function (c) {
        return (!st.vend || c.vend === st.vend) && (!st.soloSaldo || Math.abs(c.saldo) > 0.004 || c.favor > 0.004) && (!q || (c.razon + ' ' + c.cod).toLowerCase().indexOf(q) >= 0);
      }).sort(function (a, b) { return b.saldo - a.saldo; });
      $('#clist', el).innerHTML = l.length ? '<div class="card kb-res cc-cl"><div class="kb-rh"><span>Cliente</span><span class="n">Saldo</span><span class="n">+30 días</span><span class="n hide-s">A favor</span></div>' +
        l.map(function (c) { var v = vencido(d, c.cod); return '<a class="kb-rr click" href="#/cuentas/c/' + encodeURIComponent(c.cod) + '"><span class="vn">' + esc(c.razon) + '<small>' + esc(c.cod) + (c.vend ? ' · ' + esc(App.titulo(c.vend)) : '') + '</small></span><span class="n strong">' + plata(c.saldo) + '</span><span class="n ' + (v ? 'wrn' : 'muted') + '">' + (v ? plata(v) : '—') + '</span><span class="n hide-s ' + (c.favor ? 'okc' : 'muted') + '">' + (c.favor ? plata(c.favor) : '—') + '</span></a>'; }).join('') +
        '<div class="kb-rr tot"><span class="vn">Total (' + l.length + ')</span><span class="n">' + plata(l.reduce(function (a, c) { return a + c.saldo; }, 0)) + '</span><span class="n">' + plata(l.reduce(function (a, c) { return a + vencido(d, c.cod); }, 0)) + '</span><span class="n hide-s">' + plata(l.reduce(function (a, c) { return a + c.favor; }, 0)) + '</span></div></div>'
        : '<div class="card empty">No hay clientes para mostrar.</div>';
    };
    pintar();
    $('#cq', el).oninput = App.demorar(function () { st.q = this.value; pintar(); }, 200);
    $$('[data-v]', el).forEach(function (b) { b.onclick = function () { st.vend = b.dataset.v; listaClientes(el, d); }; });
    $$('[data-s]', el).forEach(function (b) { b.onclick = function () { st.soloSaldo = b.dataset.s === '1'; listaClientes(el, d); }; });
  }

  function periodos(d) {
    var hoy = App.hoyISO(), m = hoy.slice(0, 7), dd = new Date(hoy + 'T00:00:00'); dd.setMonth(dd.getMonth() - 1);
    var ant = dd.getFullYear() + '-' + String(dd.getMonth() + 1).padStart(2, '0');
    var rg = st.desde && st.hasta ? fecha(st.desde) + ' al ' + fecha(st.hasta) : st.desde ? 'Desde el ' + fecha(st.desde) : st.hasta ? 'Hasta el ' + fecha(st.hasta) : 'Elegir fechas';
    return { mes: [m, 'Este mes'], ant: [ant, 'Mes anterior'], todo: ['', 'Todos'], rango: ['rango', rg] };
  }
  function enPeriodo(d) {
    var per = periodos(d)[st.recPer][0];
    return function (r) { if (per === 'rango') return (!st.desde || r.fecha >= st.desde) && (!st.hasta || r.fecha <= st.hasta); return !per || r.fecha.slice(0, 7) === per; };
  }
  function infoFiltrados(d) { var f = enPeriodo(d); return (d.recibosInfo || []).filter(f); }
  function recibosFiltrados(d) {
    var per = periodos(d)[st.recPer][0];
    var enPer = enPeriodo(d);
    return d.recibos.filter(function (r) { return (!st.recEst || r.estado === st.recEst) && enPer(r); }).sort(function (a, b) { return b.fecha.localeCompare(a.fecha) || b.numero.localeCompare(a.numero); });
  }
  function porForma(l) {
    var o = {}, g = { ingreso: 0, retencion: 0, sin: 0 };
    l.forEach(function (r) { if (r.estado !== 'Aprobado') return; r.formas.forEach(function (f) { var k = f.tipo === 'transferencia' ? 'Transferencia ' + f.cuenta : f.tipo === 'descuento' ? (f.concepto || 'Descuento') : FORMAS[f.tipo]; o[k] = o[k] || { n: k, g: GRUPO[f.tipo], t: 0, c: 0 }; o[k].t += f.importe; o[k].c++; g[GRUPO[f.tipo]] += f.importe; }); });
    return { lista: Object.keys(o).map(function (k) { return o[k]; }).sort(function (a, b) { return b.t - a.t; }), g: g };
  }

  function listaRecibos(el, d) {
    var P = periodos(d);
    var h = '<div class="chips">' + Object.keys(P).map(function (k) { return '<button class="chip' + (st.recPer === k ? ' on' : '') + '" data-p="' + k + '">' + P[k][1] + '</button>'; }).join('') + '</div>' +
      '<div class="chips">' + [['', 'Todos'], ['En revisión', 'En revisión'], ['Aprobado', 'Aprobados'], ['Rechazado', 'Rechazados'], ['Anulado', 'Anulados']].map(function (e) { var n = d.recibos.filter(function (r) { return !e[0] || r.estado === e[0]; }).length; return '<button class="chip' + (st.recEst === e[0] ? ' on' : '') + '" data-e="' + e[0] + '">' + e[1] + (e[0] && n ? ' <span class="n tb">' + n + '</span>' : '') + '</button>'; }).join('') + '</div>';
    if (st.recPer === 'rango') h += '<div class="row2" style="display:flex;gap:10px;flex-wrap:wrap;margin:4px 0 10px"><label class="fld" style="flex:1;min-width:140px">Desde<input type="date" id="rdesde" value="' + esc(st.desde) + '"></label><label class="fld" style="flex:1;min-width:140px">Hasta<input type="date" id="rhasta" value="' + esc(st.hasta) + '"></label></div>';
    var l = recibosFiltrados(d), pf = porForma(l);
    h += '<div class="kpis"><div class="kpi g"><div class="l">Ingresó plata</div><div class="v">' + plata(pf.g.ingreso) + '</div><div class="s">efectivo, transferencias y cheques</div></div><div class="kpi"><div class="l">Retenciones</div><div class="v">' + plata(pf.g.retencion) + '</div></div><div class="kpi w"><div class="l">Sin ingreso</div><div class="v">' + plata(pf.g.sin) + '</div><div class="s">comisiones, bonificaciones y descuentos</div></div></div>';
    if (pf.lista.length) h += '<div class="card kb-res cc-fp"><div class="kb-rh"><span>Forma de cobro (recibos aprobados)</span><span class="n">Cant.</span><span class="n">Importe</span></div>' + pf.lista.map(function (x) { return '<div class="kb-rr"><span class="vn"><i class="dot ' + (x.g === 'ingreso' ? 'c1' : x.g === 'sin' ? 'c4' : 'c3') + '"></i>' + esc(x.n) + '</span><span class="n">' + x.c + '</span><span class="n strong">' + plata(x.t) + '</span></div>'; }).join('') + '</div>';
    var C = comisiones(l, d);
    if (C.lista.length) h += '<div class="card kb-res cc-com"><div class="kb-rh"><span>Comisiones por vendedor <small class="muted" style="font-weight:400;text-transform:none;letter-spacing:0">· sobre lo que entró en plata</small></span><span class="n hide-s">Base</span><span class="n">Comisión</span><span class="n hide-s">Ya retenido</span><span class="n">A pagar</span></div>' +
      C.lista.map(function (x) { return '<div class="kb-rr"><span class="vn"><button class="btn ghost sm cvpdf" data-v="' + esc(x.v) + '" title="Informe individual" style="padding:2px 8px;margin-right:6px">PDF</button>' + esc(App.titulo(x.v)) + ' <small class="muted">' + x.n + ' rec.' + (x.nInfo ? ' (' + x.nInfo + ' Tango)' : '') + ' · ' + pctTxt(x.pct) + '</small></span><span class="n hide-s">' + plata(x.base) + '</span><span class="n">' + plata(x.com) + '</span><span class="n hide-s">' + (x.ret ? plata(x.ret) : '—') + '</span><span class="n strong' + (x.pagar < 0 ? ' neg' : '') + '">' + plata(x.pagar) + '</span></div>'; }).join('') +
      '<div class="kb-rr tot"><span class="vn">Total</span><span class="n hide-s">' + plata(C.tot.base) + '</span><span class="n">' + plata(C.tot.com) + '</span><span class="n hide-s">' + plata(C.tot.ret) + '</span><span class="n">' + plata(C.tot.pagar) + '</span></div></div>';
    h += '<div class="acts" style="margin:14px 0"><button class="btn sec sm" id="ipdf">' + App.icono('imprimir') + 'Informe PDF</button><button class="btn sec sm" id="ixls">Excel</button></div>';
    h += l.length ? '<div class="card list">' + l.map(function (r) {
      return '<a class="row click" style="text-decoration:none;color:inherit" href="#/cuentas/r/' + encodeURIComponent(r.id) + '"><div class="t">' + esc(r.numero) + ' · ' + esc(r.razon) + '</div><div class="a">' + plata(r.total) + '</div><div class="m">' + estTag(r.estado) + '<span>' + fecha(r.fecha) + '</span><span>' + esc(App.titulo(r.vend || '')) + '</span><span>' + esc(resumen(r)) + '</span>' + (r.adjuntos.length ? '<span>📎 ' + r.adjuntos.length + '</span>' : '') + '<span class="muted">cargó ' + esc(r.cargo) + '</span></div></a>';
    }).join('') + '</div>' : '<div class="card empty">No hay recibos en este período.</div>';
    el.innerHTML = h;
    $$('[data-p]', el).forEach(function (b) { b.onclick = function () { st.recPer = b.dataset.p; listaRecibos(el, d); }; });
    ['rdesde', 'rhasta'].forEach(function (id) { var i = $('#' + id, el); if (i) i.onchange = function () { st[id === 'rdesde' ? 'desde' : 'hasta'] = i.value; listaRecibos(el, d); }; });
    $$('[data-e]', el).forEach(function (b) { b.onclick = function () { st.recEst = b.dataset.e; listaRecibos(el, d); }; });
    $('#ipdf', el).onclick = function () { informePdf(d, l, pf, P[st.recPer][1]); };
    $$('.cvpdf', el).forEach(function (b) { b.onclick = function () { var x = C.lista.filter(function (y) { return y.v === b.dataset.v; })[0]; if (x) informeVendedor(x, P[st.recPer][1], l); }; });
    $('#ixls', el).onclick = function (ev) { informeExcel(l, P[st.recPer][1], pf, ev.currentTarget, d); };
  }
  function resumen(r) { if (r.info) return 'Recibo Tango (solo comisión)'; var o = []; r.formas.forEach(function (f) { var n = f.tipo === 'descuento' ? (f.concepto || 'Descuento') : FORMAS[f.tipo]; if (o.indexOf(n) < 0) o.push(n); }); return o.join(' + '); }

  /* Comisiones: % sobre lo que entró en plata (efectivo, transferencias, cheques y eCheqs) de los recibos aprobados,
     menos lo que el vendedor ya se quedó «a cuenta de comisiones». El % sale de Vendedores (planilla de carga), 4 por defecto. */
  function comisiones(l, d) {
    var pct = (d && d.comisionPct) || {}, o = {};
    var g = function (v) { v = v || 'SIN VENDEDOR'; return o[v] = o[v] || { v: v, n: 0, total: 0, base: 0, ret: 0, pct: pct[v] > 0 ? pct[v] : 4, recibos: [] }; };
    l.forEach(function (r) {
      if (r.estado !== 'Aprobado') return;
      var x = g(r.vend), b = 0;
      r.formas.forEach(function (f) { if (GRUPO[f.tipo] === 'ingreso') b += f.importe; if (f.tipo === 'comision') { var y = g(f.vendedor || r.vend); y.ret += f.importe; (y.retL = y.retL || []).push({ fecha: r.fecha, numero: r.numero, razon: r.razon, importe: f.importe }); } });
      x.n++; x.total += r.total; x.base += b; x.recibos.push({ r: r, base: b });
    });
    infoFiltrados(d).forEach(function (i) {
      var x = g(i.vend); x.n++; x.nInfo = (x.nInfo || 0) + 1; x.total += i.importe; x.base += i.importe;
      x.recibos.push({ r: { fecha: i.fecha, numero: i.numero, razon: i.cliente, total: i.importe, info: true, formas: [] }, base: i.importe });
    });
    var lista = Object.keys(o).map(function (k) { var x = o[k]; x.com = r2(x.base * x.pct / 100); x.pagar = r2(x.com - x.ret); x.recibos.sort(function (a, b) { return a.r.fecha.localeCompare(b.r.fecha) || a.r.numero.localeCompare(b.r.numero); }); return x; })
      .sort(function (a, b) { return a.v.localeCompare(b.v); });
    var t = lista.reduce(function (a, x) { a.n += x.n; a.total += x.total; a.base += x.base; a.com += x.com; a.ret += x.ret; a.pagar += x.pagar; return a; }, { n: 0, total: 0, base: 0, com: 0, ret: 0, pagar: 0 });
    return { lista: lista, tot: t };
  }
  var pctTxt = function (p) { return String(p).replace('.', ',') + '%'; };

  /* Informe individual de comisión (mismo formato que los PDF de comisiones de octubre y noviembre) */
  function informeVendedor(x, per, l) {
    var fechas = x.recibos.map(function (y) { return y.r.fecha; }).sort(), hasta = fechas.length ? fecha(fechas[fechas.length - 1]) : '';
    var css = '<style>:host{--ink:#1c2433;--mut:#6b7585;--line:#e4e8f0;--acc:#1f4fd8;--accbg:#e8eefc;--pos:#0f8a4f;--posbg:#e3f6ec;--neg:#c62828;--negbg:#fdeaea;--head:#f0f3f9;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:var(--ink);line-height:1.45}' +
      '.doc-raiz{max-width:760px;margin:0 auto;padding:10px 4px}h1{margin:0;font-size:22px}.sub{color:var(--mut);margin:4px 0 18px;font-size:13px}' +
      '.card{border:1px solid var(--line);border-radius:14px;overflow:hidden;break-inside:avoid}.ch{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:14px 16px;border-bottom:2px solid var(--acc)}.ch h2{margin:0;font-size:18px}' +
      '.tag{background:var(--accbg);color:var(--acc);font-weight:600;font-size:12px;padding:4px 10px;border-radius:999px;-webkit-print-color-adjust:exact;print-color-adjust:exact}' +
      'table{width:100%;border-collapse:collapse;font-size:12.5px}th{background:var(--head);color:var(--mut);font-size:10.5px;text-transform:uppercase;letter-spacing:.04em;text-align:left;padding:7px 12px;-webkit-print-color-adjust:exact;print-color-adjust:exact}td{padding:6px 12px;border-bottom:1px solid var(--line)}tr:nth-child(even) td{background:#fafbfd}.r{text-align:right;white-space:nowrap}.t{color:var(--mut);font-size:10.5px}' +
      '.tot{padding:10px 16px}.row{display:flex;justify-content:space-between;padding:3px 0;font-size:13px}.row span{color:var(--mut)}.row b.neg{color:var(--neg)}' +
      '.res{display:flex;justify-content:space-between;align-items:center;margin:4px 12px 14px;padding:12px 14px;border-radius:10px;font-weight:700;-webkit-print-color-adjust:exact;print-color-adjust:exact}.res small{display:block;font-weight:400;font-size:11px}.res .v{font-size:18px}' +
      '.pos{background:var(--posbg);color:var(--pos)}.ng{background:var(--negbg);color:var(--neg)}.pie{margin-top:16px;color:var(--mut);font-size:10.5px}</style>';
    var filas = x.recibos.map(function (y) { return '<tr><td>' + fecha(y.r.fecha).slice(0, 5) + '</td><td>' + esc(y.r.numero) + (y.r.info ? ' <span class="t">(Tango)</span>' : '') + '</td><td>' + esc(App.titulo(y.r.razon)) + '</td><td class="r">' + plata(y.base) + '</td></tr>'; }).join('');
    var ded = (x.retL || []).map(function (y) { return '<div class="row"><span>A cuenta de comisiones · ' + esc(y.numero) + ' ' + fecha(y.fecha).slice(0, 5) + ' (' + esc(App.titulo(y.razon)) + ')</span><b class="neg">− ' + plata(y.importe) + '</b></div>'; }).join('');
    var pos = x.pagar >= 0;
    var cuerpo = '<h1>Comisión de vendedor</h1><div class="sub">' + esc(per) + (hasta ? ' · recibos emitidos al ' + hasta : '') + ' · comisión del ' + pctTxt(x.pct) + ' sobre lo que entró en plata</div>' +
      '<section class="card"><div class="ch"><h2>' + esc(App.titulo(x.v)) + '</h2><span class="tag">' + x.n + ' recibo' + (x.n === 1 ? '' : 's') + '</span></div>' +
      '<table><thead><tr><th>Fecha</th><th>Recibo</th><th>Cliente</th><th class="r">Importe</th></tr></thead><tbody>' + filas + '</tbody></table>' +
      '<div class="tot"><div class="row"><span>Total de recibos</span><b>' + plata(x.base) + '</b></div><div class="row"><span>Comisión ' + pctTxt(x.pct) + '</span><b>' + plata(x.com) + '</b></div>' + ded + '</div>' +
      '<div class="res ' + (pos ? 'pos' : 'ng') + '"><div>' + (pos ? 'Comisión a cobrar' : 'Saldo pasado') + '<small>' + (ded ? 'Comisión menos lo retenido a cuenta' : 'Sin descuentos ni saldos pendientes') + '</small></div><div class="v">' + (pos ? '' : '− ') + plata(Math.abs(x.pagar)) + '</div></div></section>' +
      '<div class="pie">Importe = lo que entró en plata (efectivo, transferencias, cheques y eCheqs); no cuenta retenciones, bonificaciones ni descuentos. Emitido ' + new Date().toLocaleString('es-AR', { dateStyle: 'short', timeStyle: 'short' }) + '.</div>';
    App.imprimir('Comisión ' + App.titulo(x.v), per, '', { doc: '<html><head>' + css + '</head><body>' + cuerpo + '</body></html>' });
  }

  function informePdf(d, l, pf, per) {
    var ap = l.filter(function (r) { return r.estado === 'Aprobado'; }), C = comisiones(l, d);
    var hc = App.prSec('Comisiones por vendedor', 'sobre lo que entró en plata') + App.tablaPrint([{ t: 'Vendedor' }, { t: 'Recibos', r: 1 }, { t: 'Total cobrado', r: 1 }, { t: 'Base (entró plata)', r: 1 }, { t: '%', r: 1 }, { t: 'Comisión', r: 1 }, { t: 'Ya retenido a cuenta', r: 1 }, { t: 'A pagar', r: 1 }],
      C.lista.map(function (x) { return [esc(App.titulo(x.v)), x.n, plata(x.total), plata(x.base), pctTxt(x.pct), plata(x.com), x.ret ? plata(x.ret) : '—', '<b>' + plata(x.pagar) + '</b>']; })
        .concat([['<b>Total</b>', '<b>' + C.tot.n + '</b>', '<b>' + plata(C.tot.total) + '</b>', '<b>' + plata(C.tot.base) + '</b>', '', '<b>' + plata(C.tot.com) + '</b>', '<b>' + plata(C.tot.ret) + '</b>', '<b>' + plata(C.tot.pagar) + '</b>']]),
      C.lista.map(function () { return ''; }).concat(['tot']));
    var filas = [], cls = [];
    C.lista.forEach(function (x) {
      filas.push(['<b>' + esc(App.titulo(x.v)) + '</b>', '', '', '', '', '']); cls.push('sec');
      x.recibos.forEach(function (y) { filas.push([fecha(y.r.fecha), esc(y.r.numero), esc(y.r.razon), esc(resumen(y.r)), plata(y.base), plata(y.r.total)]); cls.push(''); });
      filas.push(['', '', '<b>Subtotal ' + esc(App.titulo(x.v)) + ' · ' + x.n + ' recibo' + (x.n === 1 ? '' : 's') + '</b>', '<b>Comisión ' + pctTxt(x.pct) + ': ' + plata(x.com) + '</b>', '<b>' + plata(x.base) + '</b>', '<b>' + plata(x.total) + '</b>']); cls.push('tot');
    });
    hc += App.prSec('Recibos aprobados por vendedor', per) + App.tablaPrint([{ t: 'Fecha' }, { t: 'Recibo' }, { t: 'Cliente' }, { t: 'Formas' }, { t: 'Entró plata', r: 1 }, { t: 'Total', r: 1 }], filas, cls);
    var h = App.prKpis([['Recibos aprobados', String(ap.length)], ['Ingresó plata', plata(pf.g.ingreso), 'g'], ['Comisiones a pagar', plata(C.tot.pagar)], ['Sin ingreso', plata(pf.g.sin), 'w']]) + hc +
      App.prSec('Por forma de cobro') + App.tablaPrint([{ t: 'Forma' }, { t: 'Cant.', r: 1 }, { t: 'Importe', r: 1 }], pf.lista.map(function (x) { return [esc(x.n), x.c, plata(x.t)]; }).concat([['<b>Total</b>', '', '<b>' + plata(pf.g.ingreso + pf.g.retencion + pf.g.sin) + '</b>']]), pf.lista.map(function () { return ''; }).concat(['tot'])) +
      App.prSec('Todos los recibos', per) + App.tablaPrint([{ t: 'Fecha' }, { t: 'Recibo' }, { t: 'Cliente' }, { t: 'Formas' }, { t: 'Estado' }, { t: 'Total', r: 1 }], l.map(function (r) { return [fecha(r.fecha), esc(r.numero), esc(r.razon), esc(resumen(r)), esc(r.estado), plata(r.total)]; }), l.map(function (r) { return r.estado === 'Aprobado' ? '' : 'old'; }));
    App.imprimir('Informe de cobranzas', per, h, { pie: 'Solo suman los recibos aprobados. Comisión = % del vendedor sobre lo que entró en plata (efectivo, transferencias, cheques y eCheqs); «ya retenido» = lo que el vendedor se quedó a cuenta de comisiones. «Sin ingreso» = a cuenta de comisiones, bonificaciones y descuentos.' });
  }

  function listaComisiones(el, d) {
    var o = {};
    d.recibos.forEach(function (r) { if (r.estado !== 'Aprobado') return; r.formas.forEach(function (f) { if (f.tipo !== 'comision') return; var v = f.vendedor || '—'; o[v] = o[v] || { v: v, t: 0, l: [] }; o[v].t += f.importe; o[v].l.push({ r: r, f: f }); }); });
    var vs = Object.keys(o).map(function (k) { return o[k]; }).sort(function (a, b) { return b.t - a.t; });
    if (!vs.length) { el.innerHTML = '<div class="card empty">Todavía no hay cobros a cuenta de comisiones en recibos aprobados.</div>'; return; }
    el.innerHTML = vs.map(function (x) {
      return '<section class="kb-v"><div class="kb-vh"><h2>' + esc(App.titulo(x.v)) + '</h2><div class="kb-vk"><span>' + x.l.length + ' cobros</span><span class="wrn">A cuenta de comisiones <b>' + plata(x.t) + '</b></span></div></div><div class="card list">' +
        x.l.map(function (y) { return '<a class="row click" style="text-decoration:none;color:inherit" href="#/cuentas/r/' + encodeURIComponent(y.r.id) + '"><div class="t">' + esc(y.r.numero) + ' · ' + esc(y.r.razon) + '</div><div class="a">' + plata(y.f.importe) + '</div><div class="m"><span>' + fecha(y.r.fecha) + '</span></div></a>'; }).join('') + '</div></section>';
    }).join('') + '<p class="stamp">Es lo que cada vendedor se quedó de las cobranzas a cuenta de sus comisiones (solo recibos aprobados). Descontalo al liquidarle.</p>';
  }

  /* ---------- cuenta de un cliente ---------- */
  function filasCuenta(d, cod) {
    var ms = d.movs.filter(function (m) { return m.cli === cod; });
    var s = 0;
    return ms.map(function (m) { var c = cuenta(m); if (c) s = r2(s + m.debe - m.haber); return { m: m, cuenta: c, saldo: s }; });
  }
  function pintarCuenta(main, d, cod) {
    var c = d.clientes[cod];
    if (!c) { main.innerHTML = '<div class="card empty">No tenés acceso a ese cliente o no existe.<br><br><a class="btn sec sm" href="#/cuentas">Volver</a></div>'; return; }
    var pen = pendientes(d, cod), ven = vencido(d, cod), fs = filasCuenta(d, cod);
    var html = '<div class="ph"><div><a class="vlink" href="#/cuentas">‹ Cuentas corrientes</a><h1>' + esc(c.razon) + '</h1><div class="sub">' + esc(c.cod) + ' · ' + (c.vend ? esc(App.titulo(c.vend)) : 'sin vendedor') + (d.puede.admin ? ' <button class="vlink" id="cvend">cambiar</button>' : '') + '</div></div>' +
      '<div class="acts">' + (d.puede.cargar ? '<a class="btn sm" href="#/cuentas/nuevo/' + encodeURIComponent(cod) + '">' + App.icono('mas2') + 'Nuevo recibo</a>' : '') +
      (d.puede.admin ? '<button class="btn sec sm" id="cajuste">Ajuste</button>' + (c.favor > 0.004 && pen.length ? '<button class="btn sec sm" id="caplic">Aplicar saldo a favor</button>' : '') : '') +
      '<button class="btn sec sm" id="cpdf">' + App.icono('imprimir') + 'Estado de cuenta</button><button class="btn sec sm" id="cxls">Excel</button></div></div>';
    html += '<div class="kpis"><div class="kpi"><div class="l">Saldo</div><div class="v">' + plata(c.saldo) + '</div></div><div class="kpi w"><div class="l">Pendiente +30 días</div><div class="v">' + plata(ven) + '</div></div><div class="kpi g"><div class="l">A favor</div><div class="v">' + plata(c.favor) + '</div></div><div class="kpi"><div class="l">Facturas pendientes</div><div class="v">' + pen.length + '</div></div></div>';
    html += '<div class="chips" id="csub">' + [['no', 'Sin subtotales'], ['mes', 'Subtotales por mes'], ['factura', 'Por factura']].map(function (x) { return '<button class="chip' + (st.sub === x[0] ? ' on' : '') + '" data-s="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>';
    html += '<div id="ctab"></div>';
    if (pen.length) html += '<h2 class="kb-h">Facturas pendientes</h2><div class="card cc-pen"><div class="cc-ph"><span>Emisión</span><span>Comprobante</span><span class="n">Días</span><span class="n hide-s">Importe</span><span class="n">Pendiente</span></div>' +
      pen.map(function (x) { var dd = App.dias(x.fecha), o = dd > 30; return '<div class="cc-pr' + (o ? ' old' : '') + '" data-k="' + esc(x.key) + '"><span>' + fecha(x.fecha) + '</span><span class="cp">' + esc(nro(x.nro)) + '</span><span class="n"><i class="pill' + (o ? ' w' : '') + '">' + dd + ' d</i></span><span class="n hide-s">' + plata(x.imp) + '</span><span class="n strong">' + plata(x.pend) + '</span></div>'; }).join('') +
      '<div class="cc-pr tot"><span>Total</span><span></span><span></span><span class="hide-s"></span><span class="n">' + plata(pen.reduce(function (a, x) { return a + x.pend; }, 0)) + '</span></div></div>';
    html += '<p class="stamp">' + (d.corte ? 'Hasta el ' + fecha(d.corte) : 'Hasta la puesta en marcha') + ' es el historial de Tango; después, los recibos, ajustes y planillas tildadas en la app. Los recibos en revisión se ven en gris y no mueven el saldo hasta que se aprueban.</p>';
    main.innerHTML = html;
    var pintarTabla = function () { $('#ctab', main).innerHTML = tablaCuenta(d, cod, fs, st.sub); enlazarFilas($('#ctab', main), d); };
    pintarTabla();
    $$('#csub .chip', main).forEach(function (b) { b.onclick = function () { st.sub = b.dataset.s; $$('#csub .chip', main).forEach(function (x) { x.classList.toggle('on', x === b); }); pintarTabla(); }; });
    $$('.cc-pr[data-k]', main).forEach(function (el) { el.onclick = function () { verDebito(d, d.deb[el.dataset.k]); }; });
    $('#cpdf', main).onclick = function () { estadoPdf(d, c, fs, pen, st.sub); };
    $('#cxls', main).onclick = function (ev) { estadoExcel(d, c, fs, pen, st.sub, ev.currentTarget); };
    var b;
    if ((b = $('#cajuste', main))) b.onclick = function () { ajuste(d, c); };
    if ((b = $('#caplic', main))) b.onclick = function () { aplicar(d, c, pen); };
    if ((b = $('#cvend', main))) b.onclick = function () { cambiarVendedor(d, c); };
  }

  function filaHtml(f) {
    var m = f.m, gris = !f.cuenta, rev = m.recibo && m.estado === 'En revisión';
    var link = m.recibo ? ' data-rec="' + esc(m.recibo) + '"' : m.key ? ' data-k="' + esc(m.key) + '"' : '';
    var monto = m.recibo && !f.cuenta ? m.monto : 0;
    return '<div class="cc-r' + (gris ? ' gris' : '') + (m.estado === 'Anulado' ? ' anul' : '') + (link ? ' click' : '') + '"' + link + '><span class="f">' + fecha(m.fecha) + '</span>' +
      '<span class="c"><b>' + esc(m.tipo) + '</b> ' + esc(nro(m.nro)) + (m.ley ? ' <small>' + esc(m.ley) + '</small>' : '') + (rev ? ' <i class="pill">en revisión, no suma</i>' : m.estado === 'Anulado' ? ' <i class="pill">anulado</i>' : m.estado === 'Rechazado' ? ' <i class="pill w">rechazado</i>' : '') + (m.origen === 'Planilla' ? ' <i class="pill">planilla tildada</i>' : '') + '</span>' +
      '<span class="n d"><small>Debe </small>' + (m.debe ? plata(m.debe) : '') + '</span><span class="n h"><small>Haber </small>' + (m.haber ? plata(m.haber) : monto ? '(' + plata(monto) + ')' : '') + '</span><span class="n s"><small>Saldo </small>' + plata(f.saldo) + '</span></div>';
  }
  function tablaCuenta(d, cod, fs, modo) {
    var head = '<div class="card cc-t"><div class="cc-h"><span>Fecha</span><span>Comprobante</span><span class="n">Debe</span><span class="n">Haber</span><span class="n">Saldo</span></div>';
    var tD = 0, tH = 0; fs.forEach(function (f) { if (f.cuenta) { tD += f.m.debe; tH += f.m.haber; } });
    var foot = '<div class="cc-r tot"><span class="f"></span><span class="c">Total de la cuenta</span><span class="n d"><small>Debe </small>' + plata(tD) + '</span><span class="n h"><small>Haber </small>' + plata(tH) + '</span><span class="n s"><small>Saldo </small>' + plata(tD - tH) + '</span></div></div>';
    var body = '';
    var vis = fs.filter(function (f) { return f.m.estado !== 'Rechazado'; });
    if (modo === 'no') body = vis.map(filaHtml).join('');
    else if (modo === 'mes') {
      var cur = null, sd = 0, sh = 0, last = 0;
      var cerrar = function () { if (cur) body += '<div class="cc-r sub"><span class="f"></span><span class="c">Subtotal ' + App.titulo(mesTxt(cur)) + '</span><span class="n d"><small>Debe </small>' + plata(sd) + '</span><span class="n h"><small>Haber </small>' + plata(sh) + '</span><span class="n s"><small>Saldo </small>' + plata(last) + '</span></div>'; };
      vis.forEach(function (f) { var m = f.m.fecha.slice(0, 7); if (m !== cur) { cerrar(); cur = m; sd = 0; sh = 0; } if (f.cuenta) { sd += f.m.debe; sh += f.m.haber; } last = f.saldo; body += filaHtml(f); });
      cerrar();
    } else {
      // por factura: cada débito con lo que se le imputó desde la app
      var imp = {};
      d.recibos.forEach(function (r) { if (r.cli !== cod || r.estado !== 'Aprobado') return; r.imput.forEach(function (x) { (imp[x.key] = imp[x.key] || []).push({ fecha: r.fecha, txt: 'REC ' + r.numero, imp: x.importe, rec: r.id }); }); });
      d.aplic.forEach(function (a) { if (a.cli === cod && a.estado === 'OK') (imp[a.factura] = imp[a.factura] || []).push({ fecha: a.fecha, txt: 'Saldo a favor aplicado', imp: a.importe }); });
      d.movs.forEach(function (m) { if (m.cli === cod && m.aplica && m.haber && m.estado !== 'Anulado') (imp[m.aplica] = imp[m.aplica] || []).push({ fecha: m.fecha, txt: m.tipo + ' ' + m.nro + ' ' + (m.ley || ''), imp: m.haber }); });
      var debs = Object.keys(d.deb).map(function (k) { return d.deb[k]; }).filter(function (x) { return x.cli === cod; }).sort(function (a, b) { return a.fecha.localeCompare(b.fecha); });
      debs.forEach(function (x) {
        body += '<div class="cc-r click" data-k="' + esc(x.key) + '"><span class="f">' + fecha(x.fecha) + '</span><span class="c"><b>' + esc(x.tipo) + '</b> ' + esc(nro(x.nro)) + '</span><span class="n d"><small>Debe </small>' + plata(x.imp) + '</span><span class="n h"></span><span class="n s"></span></div>';
        (imp[x.key] || []).forEach(function (y) { body += '<div class="cc-r' + (y.rec ? ' click' : '') + '"' + (y.rec ? ' data-rec="' + esc(y.rec) + '"' : '') + '><span class="f">' + fecha(y.fecha) + '</span><span class="c ind">' + esc(y.txt) + '</span><span class="n d"></span><span class="n h"><small>Haber </small>' + plata(y.imp) + '</span><span class="n s"></span></div>'; });
        var cob = r2(x.imp - x.pend);
        body += '<div class="cc-r sub"><span class="f"></span><span class="c">Saldo de ' + esc(nro(x.nro)) + (x.pend > 0.004 ? '' : ' · cancelada') + '</span><span class="n d"><small>Debe </small>' + plata(x.imp) + '</span><span class="n h"><small>Cobrado </small>' + plata(cob) + '</span><span class="n s"><small>Pendiente </small>' + plata(x.pend) + '</span></div>';
      });
      var c = d.clientes[cod];
      if (c.favor > 0.004) body += '<div class="cc-r sub fav"><span class="f"></span><span class="c">Saldo a favor del cliente (cobros a cuenta)</span><span class="n d"></span><span class="n h"><small>A favor </small>' + plata(c.favor) + '</span><span class="n s"></span></div>';
      body += '<div class="cc-note">Los cobros de Tango' + (d.corte ? ' anteriores al ' + fecha(d.corte) : '') + ' no traen a qué factura se imputaron: se ven en «Subtotales por mes».</div>';
    }
    return head + body + foot;
  }
  function mesTxt(m) { var M = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']; return M[+m.slice(5) - 1] + ' ' + m.slice(0, 4); }
  function enlazarFilas(el, d) {
    $$('[data-rec]', el).forEach(function (x) { x.onclick = function () { location.hash = '#/cuentas/r/' + encodeURIComponent(x.dataset.rec); }; });
    $$('.cc-r[data-k]', el).forEach(function (x) { x.onclick = function () { verDebito(d, d.deb[x.dataset.k]); }; });
  }
  function verDebito(d, x) {
    if (!x) return;
    var c = d.clientes[x.cli] || {};
    if (x.tipo === 'FAC' || x.tipo === 'PLA') {
      if (App.verFactura) return App.verFactura({ comp: x.tipo === 'PLA' ? x.nro : x.nro, key: x.key, razon: c.razon, cod: x.cli, vend: x.vend || c.vend, emi: x.fecha, imp: x.imp, pend: x.pend });
    }
    var m = d.movs.filter(function (y) { return y.key === x.key; })[0] || {};
    App.modal({ titulo: tipoTxt(x) + ' ' + nro(x.nro), cuerpo: '<p><b>' + esc(c.razon || '') + '</b><br>' + fecha(x.fecha) + (m.ley ? '<br>' + esc(m.ley) : '') + '</p><p>Importe ' + plata(x.imp) + '<br>Pendiente <b>' + plata(x.pend) + '</b></p>' + (m.origen === 'App' ? '<p class="hint">Ajuste cargado por ' + esc(m.cargo || '') + '.</p>' : ''),
      botones: (m.origen === 'App' && d.puede.admin ? [{ texto: 'Anular ajuste', clase: 'danger', accion: function (cerrar) { cerrar(); anularAjuste(m); } }] : []).concat([{ texto: 'Cerrar', clase: 'ghost' }]) });
  }

  /* ---------- exportar la cuenta (PDF y Excel con la vista elegida) ---------- */
  var MODOS = { mes: 'Subtotales por mes', factura: 'Por factura', no: 'Sin subtotales' };
  /** Filas de la cuenta según la vista: {k:'mov'|'sub'|'tot'|'nota', fecha, comp, ley, debe, haber, saldo, gris, est} */
  function modeloCuenta(d, cod, fs, modo) {
    var out = [], vis = fs.filter(function (f) { return f.m.estado !== 'Rechazado'; });
    var mov = function (f) { var m = f.m; return { k: 'mov', fecha: m.fecha, comp: m.tipo + ' ' + nro(m.nro), ley: m.ley || '', debe: m.debe || null, haber: m.haber || (m.recibo && !f.cuenta ? m.monto : null), saldo: f.saldo, gris: !f.cuenta, est: f.cuenta ? '' : (m.estado === 'En revisión' ? 'en revisión, no suma' : m.estado.toLowerCase()) }; };
    var tD = 0, tH = 0; fs.forEach(function (f) { if (f.cuenta) { tD += f.m.debe; tH += f.m.haber; } });
    if (modo === 'factura') {
      var imp = {};
      d.recibos.forEach(function (r) { if (r.cli !== cod || r.estado !== 'Aprobado') return; r.imput.forEach(function (x) { (imp[x.key] = imp[x.key] || []).push({ fecha: r.fecha, comp: 'REC ' + r.numero, imp: x.importe }); }); });
      d.aplic.forEach(function (a) { if (a.cli === cod && a.estado === 'OK') (imp[a.factura] = imp[a.factura] || []).push({ fecha: a.fecha, comp: 'Saldo a favor aplicado', imp: a.importe }); });
      d.movs.forEach(function (m) { if (m.cli === cod && m.aplica && m.haber && m.estado !== 'Anulado') (imp[m.aplica] = imp[m.aplica] || []).push({ fecha: m.fecha, comp: m.tipo + ' ' + m.nro, imp: m.haber }); });
      Object.keys(d.deb).map(function (k) { return d.deb[k]; }).filter(function (x) { return x.cli === cod; }).sort(function (a, b) { return a.fecha.localeCompare(b.fecha); }).forEach(function (x) {
        out.push({ k: 'mov', fecha: x.fecha, comp: x.tipo + ' ' + nro(x.nro), ley: '', debe: x.imp, haber: null, saldo: null });
        (imp[x.key] || []).forEach(function (y) { out.push({ k: 'mov', fecha: y.fecha, comp: '   ' + y.comp, ley: '', debe: null, haber: y.imp, saldo: null, ind: true }); });
        out.push({ k: 'sub', comp: 'Saldo de ' + nro(x.nro) + (x.pend > 0.004 ? '' : ' · cancelada'), debe: x.imp, haber: r2(x.imp - x.pend), saldo: x.pend });
      });
      var c = d.clientes[cod];
      if (c.favor > 0.004) out.push({ k: 'sub', comp: 'Saldo a favor del cliente (cobros a cuenta)', debe: null, haber: c.favor, saldo: null });
      out.push({ k: 'nota', comp: 'Los cobros de Tango' + (d.corte ? ' anteriores al ' + fecha(d.corte) : '') + ' no traen a qué factura se imputaron: se ven en la vista por mes.' });
    } else if (modo === 'mes') {
      var cur = null, sd = 0, sh = 0, last = 0;
      var cerrar = function () { if (cur) out.push({ k: 'sub', comp: 'Subtotal ' + App.titulo(mesTxt(cur)), debe: sd, haber: sh, saldo: last }); };
      vis.forEach(function (f) { var m = f.m.fecha.slice(0, 7); if (m !== cur) { cerrar(); cur = m; sd = 0; sh = 0; } if (f.cuenta) { sd += f.m.debe; sh += f.m.haber; } last = f.saldo; out.push(mov(f)); });
      cerrar();
    } else vis.forEach(function (f) { out.push(mov(f)); });
    out.push({ k: 'tot', comp: 'Total de la cuenta', debe: tD, haber: tH, saldo: r2(tD - tH) });
    return out;
  }

  function estadoPdf(d, c, fs, pen, modo) {
    var rows = modeloCuenta(d, c.cod, fs, modo), p = function (v) { return v == null ? '' : plata(v); };
    var filas = [], cls = [];
    rows.forEach(function (r) {
      if (r.k === 'nota') { filas.push(['', '<small>' + esc(r.comp) + '</small>', '', '', '']); cls.push(''); return; }
      var b = r.k === 'mov' ? function (x) { return x; } : function (x) { return '<b>' + x + '</b>'; };
      filas.push([r.k === 'mov' ? fecha(r.fecha) : '', b(esc(r.comp)) + (r.ley ? ' <small>' + esc(r.ley) + '</small>' : '') + (r.est ? ' <small>(' + esc(r.est) + ')</small>' : ''), b(p(r.debe)), b(r.gris && r.haber ? '(' + plata(r.haber) + ')' : p(r.haber)), b(p(r.saldo))]);
      cls.push(r.k === 'sub' ? 'sub' : r.k === 'tot' ? 'grand' : r.gris ? 'old' : '');
    });
    var h = App.prKpis([['Saldo', plata(c.saldo)], ['Pendiente +30 días', plata(vencido(d, c.cod)), 'w'], ['A favor', plata(c.favor), 'g'], ['Facturas pendientes', String(pen.length)]]);
    if (pen.length) h += App.prSec('Facturas pendientes') + App.tablaPrint([{ t: 'Emisión' }, { t: 'Comprobante' }, { t: 'Vence' }, { t: 'Días', r: 1 }, { t: 'Importe', r: 1 }, { t: 'Pendiente', r: 1 }],
      pen.map(function (x) { return [fecha(x.fecha), esc(nro(x.nro)), fecha(venc(x.fecha)), App.dias(x.fecha), plata(x.imp), plata(x.pend)]; }).concat([['', '<b>Total</b>', '', '', '', '<b>' + plata(pen.reduce(function (a, x) { return a + x.pend; }, 0)) + '</b>']]),
      pen.map(function (x) { return App.dias(x.fecha) > 30 ? 'old' : ''; }).concat(['tot']));
    h += App.prSec('Movimientos de la cuenta', MODOS[modo], pen.length > 8) + App.tablaPrint([{ t: 'Fecha' }, { t: 'Comprobante' }, { t: 'Debe', r: 1 }, { t: 'Haber', r: 1 }, { t: modo === 'factura' ? 'Pendiente' : 'Saldo', r: 1 }], filas, cls);
    App.imprimir('Estado de cuenta', c.razon + ' · ' + c.cod, h, { pie: 'Vencimiento = emisión + 30 días. Los recibos en revisión van entre paréntesis y no suman.' });
  }

  /* ---------- Excel con formato (ExcelJS) ---------- */
  function cargarExcelJS() {
    if (window.ExcelJS) return Promise.resolve(window.ExcelJS);
    return new Promise(function (ok, mal) { var s = document.createElement('script'); s.src = 'vendor/exceljs.min.js'; s.onload = function () { ok(window.ExcelJS); }; s.onerror = function () { mal(new Error('No se pudo cargar el generador de Excel.')); }; document.head.appendChild(s); });
  }
  var XC = { acc: '2E7D8C', accd: '1F5A66', clara: 'E1F2F4', sub: 'EEF6F7', tot: 'D6ECEF', zebra: 'F8FBFB', warn: 'FDEBDD', warnt: 'B4541A', gris: '8A949A', ok: '2E8B57', linea: 'D9E2E5' };
  var MON = '"$ "#,##0.00;[Red]-"$ "#,##0.00;"–"';
  var fill = function (c) { return { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF' + c } }; };
  var fechaX = function (iso) { if (!iso) return null; var p = iso.split('-'); return new Date(Date.UTC(+p[0], +p[1] - 1, +p[2])); };
  /** Encabezado de hoja: banda de color con título, subtítulo y tarjetas de totales. Devuelve la fila siguiente libre. */
  function encabezadoX(ws, ncol, titulo, sub, kpis) {
    ws.mergeCells(1, 1, 1, ncol);
    var t = ws.getCell(1, 1); t.value = titulo; t.font = { bold: true, size: 16, color: { argb: 'FFFFFFFF' } }; t.fill = fill(XC.acc); t.alignment = { vertical: 'middle', indent: 1 };
    ws.getRow(1).height = 30;
    ws.mergeCells(2, 1, 2, ncol);
    var s = ws.getCell(2, 1); s.value = sub; s.font = { italic: true, size: 10, color: { argb: 'FF' + XC.accd } }; s.fill = fill(XC.clara); s.alignment = { indent: 1 };
    var f = 4;
    if (kpis && kpis.length) {
      var por = Math.max(1, Math.min(kpis.length, Math.floor(ncol / 2))), span = Math.floor(ncol / por);
      kpis.forEach(function (k, i) {
        var fr = f + Math.floor(i / por) * 3, col = (i % por) * span + 1, c2 = (i % por === por - 1) ? ncol : col + span - 1;
        if (c2 > col) { ws.mergeCells(fr, col, fr, c2); ws.mergeCells(fr + 1, col, fr + 1, c2); }
        var l = ws.getCell(fr, col), v = ws.getCell(fr + 1, col);
        l.value = k[0]; l.font = { size: 9, color: { argb: 'FF' + XC.gris } }; l.fill = fill(k[2] || 'F4F7F8'); l.alignment = { indent: 1 };
        v.value = k[1]; v.font = { bold: true, size: 13, color: { argb: 'FF' + (k[3] || '2B2D42') } }; v.fill = fill(k[2] || 'F4F7F8'); v.alignment = { indent: 1, horizontal: 'left' };
        ws.getRow(fr + 1).height = 22;
        if (typeof k[1] === 'number' && !k[4]) v.numFmt = MON;
      });
      f += Math.ceil(kpis.length / por) * 3;
    }
    return f;
  }
  function cabeceraX(ws, fila, cols) {
    var r = ws.getRow(fila);
    cols.forEach(function (c, i) { var x = r.getCell(i + 1); x.value = c.t; x.font = { bold: true, size: 10, color: { argb: 'FFFFFFFF' } }; x.fill = fill(XC.accd); x.alignment = { horizontal: c.n ? 'right' : 'left', vertical: 'middle', indent: c.n ? 0 : 1 }; });
    r.height = 22;
    cols.forEach(function (c, i) { ws.getColumn(i + 1).width = c.w; });
  }
  function bajarX(wb, nombre) {
    return wb.xlsx.writeBuffer().then(function (buf) {
      var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
      a.download = App.nombreArchivo(nombre) + '.xlsx'; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
      App.toast('Excel descargado.');
    });
  }
  function filaX(ws, n, vals, estilo) {
    var r = ws.getRow(n);
    vals.forEach(function (v, i) { var c = r.getCell(i + 1); c.value = v; });
    r.eachCell({ includeEmpty: true }, function (c) { c.border = { bottom: { style: 'thin', color: { argb: 'FF' + XC.linea } } }; c.alignment = Object.assign({ vertical: 'middle' }, c.alignment || {}); });
    if (estilo) estilo(r);
    return r;
  }

  function estadoExcel(d, c, fs, pen, modo, btn) {
    var old = btn && btn.innerHTML; if (btn) { btn.disabled = true; btn.textContent = 'Generando…'; }
    cargarExcelJS().then(function (X) {
      var wb = new X.Workbook(); wb.creator = 'UNITUR'; wb.created = new Date();
      var ws = wb.addWorksheet('Cuenta corriente', { views: [{ showGridLines: false }], pageSetup: { paperSize: 9, orientation: 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: 0, margins: { left: .4, right: .4, top: .5, bottom: .5, header: .2, footer: .2 } } });
      var cols = [{ t: 'Fecha', w: 12 }, { t: 'Comprobante', w: 26 }, { t: 'Detalle', w: 30 }, { t: 'Debe', w: 17, n: 1 }, { t: 'Haber', w: 17, n: 1 }, { t: modo === 'factura' ? 'Pendiente' : 'Saldo', w: 18, n: 1 }];
      var f = encabezadoX(ws, 6, 'Estado de cuenta · ' + c.razon, c.cod + (c.vend ? ' · ' + App.titulo(c.vend) : '') + ' · ' + MODOS[modo] + ' · emitido ' + new Date().toLocaleString('es-AR', { dateStyle: 'short', timeStyle: 'short' }),
        [['Saldo', c.saldo, XC.clara, XC.accd], ['Pendiente +30 días', vencido(d, c.cod), XC.warn, XC.warnt], ['A favor', c.favor, 'E6F4EC', XC.ok], ['Facturas pendientes', pen.length, 'F4F7F8', '2B2D42', 1]]);
      cabeceraX(ws, f, cols); var h0 = f; f++;
      var z = 0;
      modeloCuenta(d, c.cod, fs, modo).forEach(function (r) {
        if (r.k === 'nota') { ws.mergeCells(f, 1, f, 6); var nc = ws.getCell(f, 1); nc.value = r.comp; nc.font = { italic: true, size: 9, color: { argb: 'FF' + XC.gris } }; f++; return; }
        var vals = [r.k === 'mov' ? fechaX(r.fecha) : null, r.comp, (r.ley || '') + (r.est ? (r.ley ? ' · ' : '') + r.est : ''), r.debe, r.haber, r.saldo];
        filaX(ws, f, vals, function (row) {
          row.getCell(1).numFmt = 'dd/mm/yyyy'; [4, 5, 6].forEach(function (i) { row.getCell(i).numFmt = MON; });
          row.getCell(2).alignment = { indent: r.ind ? 2 : 1, vertical: 'middle' };
          row.getCell(3).font = { size: 9, color: { argb: 'FF' + XC.gris } };
          if (r.k === 'mov') { if (z++ % 2) row.eachCell({ includeEmpty: true }, function (cc) { cc.fill = fill(XC.zebra); }); row.getCell(6).font = { bold: true }; if (r.ind) row.getCell(2).font = { color: { argb: 'FF' + XC.gris } }; }
          if (r.gris) row.eachCell({ includeEmpty: true }, function (cc) { cc.font = { italic: true, color: { argb: 'FF' + XC.gris } }; });
          if (r.k === 'sub') { z = 0; row.eachCell({ includeEmpty: true }, function (cc) { cc.fill = fill(XC.sub); cc.font = { bold: true, color: { argb: 'FF' + XC.accd } }; }); }
          if (r.k === 'tot') { row.height = 22; row.eachCell({ includeEmpty: true }, function (cc) { cc.fill = fill(XC.tot); cc.font = { bold: true, size: 11, color: { argb: 'FF163E47' } }; cc.border = { top: { style: 'medium', color: { argb: 'FF' + XC.acc } } }; }); }
        });
        f++;
      });
      ws.views = [{ state: 'frozen', ySplit: h0, showGridLines: false }];
      if (modo === 'no') ws.autoFilter = { from: { row: h0, column: 1 }, to: { row: f - 2, column: 6 } };
      // facturas pendientes
      var wp = wb.addWorksheet('Facturas pendientes', { views: [{ showGridLines: false }], pageSetup: { paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: 0 } });
      var g = encabezadoX(wp, 6, 'Facturas pendientes · ' + c.razon, c.cod + ' · vencimiento = emisión + 30 días · en naranja, más de 30 días', []);
      cabeceraX(wp, g, [{ t: 'Emisión', w: 12 }, { t: 'Comprobante', w: 24 }, { t: 'Vence', w: 12 }, { t: 'Días', w: 8, n: 1 }, { t: 'Importe', w: 18, n: 1 }, { t: 'Pendiente', w: 18, n: 1 }]);
      var g0 = g; g++;
      pen.forEach(function (x) {
        var dd = App.dias(x.fecha);
        filaX(wp, g++, [fechaX(x.fecha), nro(x.nro), fechaX(venc(x.fecha)), dd, x.imp, x.pend], function (row) {
          row.getCell(1).numFmt = row.getCell(3).numFmt = 'dd/mm/yyyy'; row.getCell(5).numFmt = row.getCell(6).numFmt = MON; row.getCell(6).font = { bold: true }; row.getCell(2).alignment = { indent: 1 };
          if (dd > 30) { row.eachCell({ includeEmpty: true }, function (cc) { cc.fill = fill(XC.warn); }); row.getCell(4).font = { bold: true, color: { argb: 'FF' + XC.warnt } }; }
        });
      });
      filaX(wp, g, [null, 'Total', null, null, pen.length ? { formula: 'SUM(E' + (g0 + 1) + ':E' + (g - 1) + ')' } : 0, pen.length ? { formula: 'SUM(F' + (g0 + 1) + ':F' + (g - 1) + ')' } : 0], function (row) {
        row.height = 22; row.eachCell({ includeEmpty: true }, function (cc) { cc.fill = fill(XC.tot); cc.font = { bold: true }; cc.border = { top: { style: 'medium', color: { argb: 'FF' + XC.acc } } }; });
        row.getCell(5).numFmt = row.getCell(6).numFmt = MON; row.getCell(2).alignment = { indent: 1 };
      });
      wp.views = [{ state: 'frozen', ySplit: g0, showGridLines: false }];
      return bajarX(wb, 'Cuenta corriente ' + c.razon);
    }).catch(function (e) { App.toast(e.message, true); }).then(function () { if (btn) { btn.disabled = false; btn.innerHTML = old; } });
  }

  function informeExcel(l, per, pf, btn, d) {
    var old = btn && btn.innerHTML; if (btn) { btn.disabled = true; btn.textContent = 'Generando…'; }
    cargarExcelJS().then(function (X) {
      var wb = new X.Workbook(); wb.creator = 'UNITUR';
      var ap = l.filter(function (r) { return r.estado === 'Aprobado'; }), C = comisiones(l, d);
      // Comisiones por vendedor (fórmulas: cambiando el % se recalcula)
      var wc = wb.addWorksheet('Comisiones', { views: [{ showGridLines: false }] });
      var c = encabezadoX(wc, 8, 'Comisiones por vendedor · ' + per, 'Sobre lo que entró en plata (efectivo, transferencias, cheques y eCheqs) de los recibos aprobados. El % se puede cambiar y recalcula.',
        [['Base total', C.tot.base, 'E6F4EC', XC.ok], ['Comisiones', C.tot.com, XC.clara, XC.accd], ['Ya retenido', C.tot.ret, XC.warn, XC.warnt], ['A pagar', C.tot.pagar, 'F4F7F8', '2B2D42']]);
      cabeceraX(wc, c, [{ t: 'Vendedor', w: 30 }, { t: 'Recibos', w: 10, n: 1 }, { t: 'Total cobrado', w: 18, n: 1 }, { t: 'Base (entró plata)', w: 19, n: 1 }, { t: '% comisión', w: 12, n: 1 }, { t: 'Comisión', w: 17, n: 1 }, { t: 'Ya retenido a cuenta', w: 19, n: 1 }, { t: 'A pagar', w: 18, n: 1 }]);
      var c0 = c; c++;
      C.lista.forEach(function (x, i) {
        filaX(wc, c, [App.titulo(x.v), x.n, x.total, x.base, x.pct / 100, { formula: 'ROUND(D' + c + '*E' + c + ',2)' }, x.ret, { formula: 'F' + c + '-G' + c }], function (row) {
          [3, 4, 6, 7, 8].forEach(function (k) { row.getCell(k).numFmt = MON; }); row.getCell(5).numFmt = '0.0%'; row.getCell(5).font = { color: { argb: 'FF0000FF' } }; row.getCell(8).font = { bold: true }; row.getCell(1).alignment = { indent: 1 };
          if (i % 2) row.eachCell({ includeEmpty: true }, function (cc) { cc.fill = fill(XC.zebra); });
        });
        c++;
      });
      var sm = function (L) { return C.lista.length ? { formula: 'SUM(' + L + (c0 + 1) + ':' + L + (c - 1) + ')' } : 0; };
      filaX(wc, c, ['Total', sm('B'), sm('C'), sm('D'), null, sm('F'), sm('G'), sm('H')], function (row) {
        row.height = 22; row.eachCell({ includeEmpty: true }, function (cc) { cc.fill = fill(XC.tot); cc.font = { bold: true }; cc.border = { top: { style: 'medium', color: { argb: 'FF' + XC.acc } } }; }); [3, 4, 6, 7, 8].forEach(function (k) { row.getCell(k).numFmt = MON; }); row.getCell(1).alignment = { indent: 1 };
      });
      wc.getCell(c + 2, 1).value = 'El % de cada vendedor sale de la columna «% comisión» de Vendedores en la planilla de carga (4% si está vacía). «Ya retenido» = lo que el vendedor se quedó en los recibos a cuenta de comisiones.';
      wc.getCell(c + 2, 1).font = { italic: true, size: 9, color: { argb: 'FF' + XC.gris } };
      // Recibos agrupados por vendedor
      var wv = wb.addWorksheet('Recibos por vendedor', { views: [{ showGridLines: false }] });
      var v = encabezadoX(wv, 7, 'Recibos aprobados por vendedor · ' + per, 'Ordenados por vendedor y fecha, con subtotal y comisión de cada vendedor', []);
      cabeceraX(wv, v, [{ t: 'Fecha', w: 12 }, { t: 'Recibo', w: 11 }, { t: 'Cliente', w: 34 }, { t: 'Formas', w: 30 }, { t: 'Entró plata', w: 17, n: 1 }, { t: 'Total recibo', w: 17, n: 1 }, { t: 'Comisión', w: 16, n: 1 }]);
      v++;
      C.lista.forEach(function (x) {
        wv.mergeCells(v, 1, v, 7); var hc = wv.getCell(v, 1); hc.value = App.titulo(x.v) + ' · ' + pctTxt(x.pct); hc.font = { bold: true, color: { argb: 'FF' + XC.accd } }; hc.fill = fill(XC.clara); hc.alignment = { indent: 1 }; v++;
        var v0 = v;
        x.recibos.forEach(function (y) {
          filaX(wv, v++, [fechaX(y.r.fecha), y.r.numero, y.r.razon, resumen(y.r), y.base, y.r.total, r2(y.base * x.pct / 100)], function (row) { row.getCell(1).numFmt = 'dd/mm/yyyy'; [5, 6, 7].forEach(function (k) { row.getCell(k).numFmt = MON; }); });
        });
        filaX(wv, v, ['', '', 'Subtotal ' + App.titulo(x.v) + ' · ' + x.n + ' recibo' + (x.n === 1 ? '' : 's'), x.ret ? 'Ya retenido: ' + plata(x.ret) + ' · a pagar ' + plata(x.pagar) : 'A pagar ' + plata(x.pagar),
          { formula: 'SUM(E' + v0 + ':E' + (v - 1) + ')' }, { formula: 'SUM(F' + v0 + ':F' + (v - 1) + ')' }, { formula: 'SUM(G' + v0 + ':G' + (v - 1) + ')' }], function (row) {
          row.eachCell({ includeEmpty: true }, function (cc) { cc.fill = fill(XC.tot); cc.font = { bold: true }; }); [5, 6, 7].forEach(function (k) { row.getCell(k).numFmt = MON; });
        });
        v += 2;
      });
      // Resumen
      var ws = wb.addWorksheet('Formas de cobro (resumen)', { views: [{ showGridLines: false }] });
      var f = encabezadoX(ws, 4, 'Informe de cobranzas · ' + per, ap.length + ' recibos aprobados · emitido ' + new Date().toLocaleString('es-AR', { dateStyle: 'short', timeStyle: 'short' }),
        [['Ingresó plata', pf.g.ingreso, 'E6F4EC', XC.ok], ['Retenciones', pf.g.retencion, XC.clara, XC.accd], ['Sin ingreso', pf.g.sin, XC.warn, XC.warnt], ['Recibos', ap.length, 'F4F7F8', '2B2D42', 1]]);
      cabeceraX(ws, f, [{ t: 'Forma de cobro', w: 34 }, { t: 'Grupo', w: 18 }, { t: 'Cant.', w: 10, n: 1 }, { t: 'Importe', w: 20, n: 1 }]);
      var f0 = f; f++;
      var GN = { ingreso: 'Ingresó plata', retencion: 'Retención', sin: 'Sin ingreso' };
      pf.lista.forEach(function (x) {
        filaX(ws, f++, [x.n, GN[x.g], x.c, x.t], function (row) { row.getCell(4).numFmt = MON; row.getCell(1).alignment = { indent: 1 }; row.getCell(4).font = { bold: true }; if (x.g === 'sin') row.eachCell({ includeEmpty: true }, function (cc) { cc.fill = fill('FFF8EC'); }); });
      });
      filaX(ws, f, ['Total', null, pf.lista.length ? { formula: 'SUM(C' + (f0 + 1) + ':C' + (f - 1) + ')' } : 0, pf.lista.length ? { formula: 'SUM(D' + (f0 + 1) + ':D' + (f - 1) + ')' } : 0], function (row) {
        row.height = 22; row.eachCell({ includeEmpty: true }, function (cc) { cc.fill = fill(XC.tot); cc.font = { bold: true }; cc.border = { top: { style: 'medium', color: { argb: 'FF' + XC.acc } } }; }); row.getCell(4).numFmt = MON; row.getCell(1).alignment = { indent: 1 };
      });
      // Recibos
      var wr = wb.addWorksheet('Recibos', { views: [{ showGridLines: false }] });
      var g = encabezadoX(wr, 9, 'Recibos · ' + per, 'Todos los estados; solo suman los aprobados', []);
      cabeceraX(wr, g, [{ t: 'Fecha', w: 12 }, { t: 'Recibo', w: 11 }, { t: 'Estado', w: 13 }, { t: 'Cliente', w: 34 }, { t: 'Formas', w: 30 }, { t: 'Total', w: 17, n: 1 }, { t: 'Imputado', w: 17, n: 1 }, { t: 'A cuenta', w: 15, n: 1 }, { t: 'Cargó / revisó', w: 20 }]);
      var g0 = g; g++;
      l.forEach(function (r, i) {
        filaX(wr, g++, [fechaX(r.fecha), r.numero, r.estado, r.razon, resumen(r), r.total, r2(r.total - r.aCuenta), r.aCuenta, r.cargo + (r.reviso ? ' / ' + r.reviso : '')], function (row) {
          row.getCell(1).numFmt = 'dd/mm/yyyy'; [6, 7, 8].forEach(function (k) { row.getCell(k).numFmt = MON; }); row.getCell(6).font = { bold: true };
          var col = { 'Aprobado': XC.ok, 'En revisión': XC.acc, 'Rechazado': 'C0392B', 'Anulado': 'C0392B' }[r.estado];
          row.getCell(3).font = { bold: true, color: { argb: 'FF' + col } };
          if (r.estado !== 'Aprobado') row.eachCell({ includeEmpty: true }, function (cc) { if (cc.col !== 3) cc.font = { italic: true, color: { argb: 'FF' + XC.gris } }; });
          else if (i % 2) row.eachCell({ includeEmpty: true }, function (cc) { cc.fill = fill(XC.zebra); });
        });
      });
      wr.views = [{ state: 'frozen', ySplit: g0, showGridLines: false }]; if (l.length) wr.autoFilter = { from: { row: g0, column: 1 }, to: { row: g - 1, column: 9 } };
      // Formas de cobro (detalle)
      var wf = wb.addWorksheet('Formas de cobro', { views: [{ showGridLines: false }] });
      var h = encabezadoX(wf, 7, 'Formas de cobro · ' + per, 'Una fila por cada forma de cobro de cada recibo', []);
      cabeceraX(wf, h, [{ t: 'Fecha', w: 12 }, { t: 'Recibo', w: 11 }, { t: 'Estado', w: 13 }, { t: 'Cliente', w: 30 }, { t: 'Forma', w: 22 }, { t: 'Detalle', w: 60 }, { t: 'Importe', w: 17, n: 1 }]);
      var h0 = h; h++;
      l.forEach(function (r) { r.formas.forEach(function (x) {
        filaX(wf, h++, [fechaX(r.fecha), r.numero, r.estado, r.razon, x.tipo === 'descuento' ? (x.concepto || 'Descuento') : FORMAS[x.tipo], detalleForma(x).replace(FORMAS[x.tipo], '').replace(/^\s*·\s*/, ''), x.importe], function (row) {
          row.getCell(1).numFmt = 'dd/mm/yyyy'; row.getCell(7).numFmt = MON; row.getCell(7).font = { bold: true }; row.getCell(6).font = { size: 9, color: { argb: 'FF' + XC.gris } };
          if (GRUPO[x.tipo] === 'sin') row.eachCell({ includeEmpty: true }, function (cc) { cc.fill = fill('FFF8EC'); });
        });
      }); });
      wf.views = [{ state: 'frozen', ySplit: h0, showGridLines: false }]; if (h > h0 + 1) wf.autoFilter = { from: { row: h0, column: 1 }, to: { row: h - 1, column: 7 } };
      return bajarX(wb, 'Informe de cobranzas ' + per);
    }).catch(function (e) { App.toast(e.message, true); }).then(function () { if (btn) { btn.disabled = false; btn.innerHTML = old; } });
  }

  /* ---------- acciones del administrador ---------- */
  function opcionesPend(pen, sel) { return pen.map(function (x) { return '<option value="' + esc(x.key) + '"' + (sel === x.key ? ' selected' : '') + '>' + esc(nro(x.nro)) + ' · ' + fecha(x.fecha) + ' · pendiente ' + plata(x.pend) + '</option>'; }).join(''); }
  function ajuste(d, c) {
    var pen = pendientes(d, c.cod);
    var cuerpo = '<div class="err" id="aerr" hidden></div><div class="grid2"><label class="fld">Tipo<select id="atipo"><option value="NC">Nota de crédito (baja la deuda)</option><option value="ND">Nota de débito (cheque rechazado, gastos)</option><option value="AJD">Ajuste que suma deuda</option><option value="AJH">Ajuste que baja deuda</option></select></label>' +
      '<label class="fld">Fecha<input type="date" id="afecha" value="' + App.hoyISO() + '"></label></div>' +
      '<div class="grid2"><label class="fld">Importe<input id="aimp" inputmode="decimal" placeholder="0,00"></label><label class="fld" id="aapl">Aplica a la factura<select id="aplica"><option value="">Ninguna (queda a favor)</option>' + opcionesPend(pen) + '</select></label></div>' +
      '<label class="fld">Concepto<input id="acon" placeholder="Ej: Cheque Galicia 4471 rechazado"></label>';
    App.modal({ titulo: 'Ajuste · ' + c.razon, cuerpo: cuerpo, botones: [{ texto: 'Cancelar', clase: 'ghost' }, { texto: 'Guardar ajuste', accion: function (cerrar, el, bt) {
      var t = $('#atipo', el).value, aj = { cli: c.cod, tipo: t, fecha: $('#afecha', el).value, importe: num($('#aimp', el).value), concepto: $('#acon', el).value.trim(), aplica: (t === 'NC' || t === 'AJH') ? $('#aplica', el).value : '' };
      bt.disabled = true;
      App.api('cc.ajuste', { ajuste: aj }).then(function (r) { cerrar(); recargar(); App.toast('Ajuste ' + r.numero + ' guardado.'); App.ir(true); }).catch(function (e) { var er = $('#aerr', el); er.hidden = false; er.textContent = e.message; bt.disabled = false; });
    } }], alAbrir: function (el) { var s = function () { var t = $('#atipo', el).value; $('#aapl', el).style.display = (t === 'NC' || t === 'AJH') ? '' : 'none'; }; $('#atipo', el).onchange = s; s(); } });
  }
  function anularAjuste(m) {
    pedirMotivo('Anular ajuste ' + m.nro, 'Anular', function (motivo, listo, error) {
      App.api('cc.ajuste.anular', { id: m.id, motivo: motivo }).then(function () { listo(); recargar(); App.toast('Ajuste anulado.'); App.ir(true); }).catch(error);
    });
  }
  function aplicar(d, c, pen) {
    var cuerpo = '<div class="err" id="perr" hidden></div><p class="gray" style="margin-top:0">' + esc(c.razon) + ' tiene <b>' + plata(c.favor) + '</b> a favor (cobros que quedaron a cuenta). Elegí a qué factura aplicarlo.</p>' +
      '<label class="fld">Factura<select id="pfac">' + opcionesPend(pen) + '</select></label><label class="fld">Importe<input id="pimp" inputmode="decimal"></label>';
    App.modal({ titulo: 'Aplicar saldo a favor', cuerpo: cuerpo, botones: [{ texto: 'Cancelar', clase: 'ghost' }, { texto: 'Aplicar', accion: function (cerrar, el, bt) {
      bt.disabled = true;
      App.api('cc.aplicar', { aplicacion: { cli: c.cod, factura: $('#pfac', el).value, importe: num($('#pimp', el).value) } }).then(function () { cerrar(); recargar(); App.toast('Saldo a favor aplicado.'); App.ir(true); }).catch(function (e) { var er = $('#perr', el); er.hidden = false; er.textContent = e.message; bt.disabled = false; });
    } }], alAbrir: function (el) {
      var s = function () { var x = d.deb[$('#pfac', el).value]; $('#pimp', el).value = String(r2(Math.min(c.favor, x ? x.pend : 0))).replace('.', ','); };
      $('#pfac', el).onchange = s; s();
    } });
  }
  function cambiarVendedor(d, c) {
    var cuerpo = '<div class="err" id="verr" hidden></div><label class="fld">Vendedor de ' + esc(c.razon) + '<input id="vv" list="vlist" value="' + esc(c.vend) + '"><datalist id="vlist">' + d.vendedores.map(function (v) { return '<option value="' + esc(v) + '">'; }).join('') + '</datalist></label><p class="hint">Se usa para el permiso «ver los clientes de su vendedor» y para agrupar.</p>';
    App.modal({ titulo: 'Vendedor del cliente', cuerpo: cuerpo, botones: [{ texto: 'Cancelar', clase: 'ghost' }, { texto: 'Guardar', accion: function (cerrar, el, bt) {
      bt.disabled = true;
      App.api('cc.cliente.vendedor', { cod: c.cod, vendedor: $('#vv', el).value }).then(function () { cerrar(); recargar(); App.toast('Vendedor actualizado.'); App.ir(true); }).catch(function (e) { var er = $('#verr', el); er.hidden = false; er.textContent = e.message; bt.disabled = false; });
    } }] });
  }
  function pedirMotivo(titulo, boton, fn) {
    App.modal({ titulo: titulo, cuerpo: '<div class="err" id="merr" hidden></div><label class="fld">Motivo<textarea id="mtx" rows="3" placeholder="Queda registrado con tu usuario"></textarea></label>', botones: [{ texto: 'Cancelar', clase: 'ghost' }, { texto: boton, clase: 'danger', accion: function (cerrar, el, bt) {
      var t = $('#mtx', el).value.trim(), er = $('#merr', el);
      if (!t) { er.hidden = false; er.textContent = 'Escribí el motivo.'; return; }
      bt.disabled = true;
      fn(t, cerrar, function (e) { er.hidden = false; er.textContent = e.message; bt.disabled = false; });
    } }] });
  }

  /* ---------- ver un recibo ---------- */
  function pintarRecibo(main, d, id) {
    var r = d.recibos.filter(function (x) { return x.id === id; })[0];
    if (!r) { main.innerHTML = '<div class="card empty">No existe ese recibo o no tenés acceso.<br><br><a class="btn sec sm" href="#/cuentas">Volver</a></div>'; return; }
    var yo = App.user.usuario, mio = r.cargo === yo, adm = d.puede.admin;
    var acts = '<button class="btn sec sm" id="rpdf">' + App.icono('imprimir') + 'PDF del recibo</button>';
    if (adm && r.estado === 'En revisión') acts = '<button class="btn sm" id="rapr">✓ Aprobar</button><button class="btn sec sm" id="rrech">Rechazar</button>' + acts;
    if ((mio || adm) && (r.estado === 'En revisión' || r.estado === 'Rechazado') && d.puede.cargar) acts += '<a class="btn sec sm" href="#/cuentas/editar/' + encodeURIComponent(r.id) + '">' + App.icono('lapiz') + 'Corregir</a>';
    if (d.puede.anular && r.estado === 'Aprobado') acts += '<button class="btn danger sm" id="ranul">Anular</button>';
    if (d.puede.anular && r.estado === 'Anulado' && d.puede.cargar) acts += '<a class="btn sec sm" href="#/cuentas/rehacer/' + encodeURIComponent(r.id) + '">Rehacer como nuevo</a>';
    var html = '<div class="ph"><div><a class="vlink" href="#/cuentas/c/' + encodeURIComponent(r.cli) + '">‹ ' + esc(r.razon) + '</a><h1>Recibo ' + esc(r.numero) + ' ' + estTag(r.estado) + '</h1><div class="sub">' + fecha(r.fecha) + ' · ' + esc(App.titulo(r.vend || '')) + ' · cargó ' + esc(r.cargo) + (r.reviso && r.estado !== 'En revisión' ? ' · ' + (r.estado === 'Aprobado' ? 'aprobó ' : r.estado === 'Anulado' ? 'anuló ' : 'rechazó ') + esc(r.reviso) : '') + '</div></div><div class="acts">' + acts + '</div></div>';
    if (r.motivo && (r.estado === 'Rechazado' || r.estado === 'Anulado')) html += '<div class="banner ' + (r.estado === 'Rechazado' ? 'w' : 'b') + '"><b>' + (r.estado === 'Rechazado' ? 'Rechazado' : 'Anulado') + ':</b> ' + esc(r.motivo) + '</div>';
    if (r.estado === 'En revisión') html += '<div class="banner a">Este recibo está <b>en revisión</b>: todavía no baja el saldo del cliente ni suma sus cheques a la cartera.</div>';
    html += '<div class="kpis"><div class="kpi"><div class="l">Total del recibo</div><div class="v">' + plata(r.total) + '</div></div><div class="kpi g"><div class="l">Imputado a facturas</div><div class="v">' + plata(r.total - r.aCuenta) + '</div></div><div class="kpi"><div class="l">Queda a cuenta</div><div class="v">' + plata(r.aCuenta) + '</div></div></div>';
    html += '<h2 class="kb-h">Formas de cobro</h2><div class="card list">' + r.formas.map(function (f) { var g = GRUPO[f.tipo]; return '<div class="row' + (g === 'sin' ? ' cc-sin' : '') + '"><div class="t">' + esc(FORMAS[f.tipo]) + (g === 'sin' ? ' <span class="tag w">no ingresa plata</span>' : g === 'retencion' ? ' <span class="tag">retención</span>' : '') + '</div><div class="a">' + plata(f.importe) + '</div>' + (function () { var t = detalleForma(f).replace(FORMAS[f.tipo], '').replace(/^\s*·\s*/, '').trim(); return t ? '<div class="m"><span>' + esc(t) + '</span></div>' : ''; })() + '</div>'; }).join('') + '</div>';
    html += '<h2 class="kb-h">Facturas que cancela</h2>' + (r.imput.length ? '<div class="card list">' + r.imput.map(function (x) { return '<div class="row click" data-k="' + esc(x.key) + '"><div class="t">' + esc(nro(x.nro)) + '</div><div class="a">' + plata(x.importe) + '</div></div>'; }).join('') + '</div>' : '<div class="card empty">No se imputó a ninguna factura: todo queda a cuenta.</div>');
    if (r.obs) html += '<p class="gray"><b>Observaciones:</b> ' + esc(r.obs) + '</p>';
    html += '<h2 class="kb-h">🔒 Notas y adjuntos <small class="muted" style="font-weight:600;font-size:12px">· uso interno, no sale en el PDF</small></h2><div class="card pad" id="rint">' +
      (r.notas.length ? r.notas.map(function (n) { return '<div class="cc-nota"><div>' + esc(n.txt) + '</div><small>' + esc(n.por) + ' · ' + new Date(n.fecha).toLocaleString('es-AR', { dateStyle: 'short', timeStyle: 'short' }) + '</small></div>'; }).join('') : '<p class="muted" style="margin:0 0 8px">Sin notas.</p>') +
      (r.adjuntos.length ? '<div class="cc-adjs">' + r.adjuntos.map(function (a) { return '<button class="cc-adj" data-a="' + esc(a.id) + '">' + (/^image/.test(a.tipo) ? '🖼️' : '📄') + ' ' + esc(a.nombre) + ' <small>' + a.kb + ' KB · ' + esc(a.por) + '</small></button>'; }).join('') + '</div>' : '') +
      (d.puede.cargar && r.estado !== 'Anulado' ? '<div class="cc-addnota"><textarea id="rnota" rows="2" placeholder="Escribí una nota interna"></textarea><div class="acts"><button class="btn sec sm" id="rnotab">Guardar nota</button><label class="btn sec sm">📎 Adjuntar archivo<input type="file" id="radj" accept="image/*,application/pdf" hidden multiple></label></div></div>' : '') + '</div>';
    main.innerHTML = html;
    $('#rpdf', main).onclick = function () { reciboPdf(d, r); };
    $$('.row[data-k]', main).forEach(function (x) { x.onclick = function () { verDebito(d, d.deb[x.dataset.k]); }; });
    var b;
    if ((b = $('#rapr', main))) b.onclick = function () { b.disabled = true; App.api('cc.recibo.aprobar', { id: r.id }).then(function () { recargar(); App.toast('Recibo ' + r.numero + ' aprobado.'); App.ir(true); }).catch(function (e) { b.disabled = false; App.toast(e.message, true); }); };
    if ((b = $('#rrech', main))) b.onclick = function () { pedirMotivo('Rechazar ' + r.numero, 'Rechazar', function (m, listo, error) { App.api('cc.recibo.rechazar', { id: r.id, motivo: m }).then(function () { listo(); recargar(); App.toast('Recibo rechazado: vuelve a quien lo cargó.'); App.ir(true); }).catch(error); }); };
    if ((b = $('#ranul', main))) b.onclick = function () { pedirMotivo('Anular ' + r.numero, 'Anular recibo', function (m, listo, error) { App.api('cc.recibo.anular', { id: r.id, motivo: m }).then(function () { listo(); recargar(); App.toast('Recibo anulado: sus facturas vuelven a quedar pendientes.'); App.ir(true); }).catch(error); }); };
    if ((b = $('#rnotab', main))) b.onclick = function () { var t = $('#rnota', main).value.trim(); if (!t) return; b.disabled = true; App.api('cc.recibo.nota', { id: r.id, texto: t }).then(function () { recargar(); App.ir(true); }).catch(function (e) { b.disabled = false; App.toast(e.message, true); }); };
    if ((b = $('#radj', main))) b.onchange = function () { var fs = Array.prototype.slice.call(b.files); subirVarios(r.id, fs).then(function () { recargar(); App.ir(true); }); };
    $$('[data-a]', main).forEach(function (x) { x.onclick = function () { verAdjunto(r, r.adjuntos.filter(function (a) { return a.id === x.dataset.a; })[0]); }; });
  }

  /* ---------- adjuntos ---------- */
  function leerArchivo(f) {
    return new Promise(function (ok, mal) {
      if (/^image\//.test(f.type) && !/gif$/.test(f.type)) {
        var img = new Image(), url = URL.createObjectURL(f);
        img.onload = function () {
          var max = 1700, w = img.width, h = img.height, k = Math.min(1, max / Math.max(w, h));
          var cv = document.createElement('canvas'); cv.width = Math.round(w * k); cv.height = Math.round(h * k);
          cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height); URL.revokeObjectURL(url);
          ok({ nombre: f.name.replace(/\.\w+$/, '') + '.jpg', tipo: 'image/jpeg', datos: cv.toDataURL('image/jpeg', 0.72) });
        };
        img.onerror = function () { mal(new Error('No se pudo leer la imagen ' + f.name + '.')); };
        img.src = url;
        return;
      }
      if (f.size > 2.2 * 1024 * 1024) return mal(new Error(f.name + ' pesa más de 2 MB.'));
      var fr = new FileReader(); fr.onload = function () { ok({ nombre: f.name, tipo: f.type || 'application/octet-stream', datos: fr.result }); }; fr.onerror = function () { mal(new Error('No se pudo leer ' + f.name + '.')); }; fr.readAsDataURL(f);
    });
  }
  function subirVarios(id, files) {
    var p = Promise.resolve(), n = 0;
    files.forEach(function (f) {
      p = p.then(function () { App.toast('Subiendo ' + f.name + '…'); return leerArchivo(f); }).then(function (a) { return App.api('cc.adjunto.subir', { id: id, nombre: a.nombre, tipo: a.tipo, datos: a.datos }); }).then(function () { n++; }).catch(function (e) { App.toast(e.message, true); });
    });
    return p.then(function () { if (n) App.toast(n === 1 ? 'Archivo adjuntado.' : n + ' archivos adjuntados.'); });
  }
  function verAdjunto(r, a) {
    if (!a) return;
    App.toast('Abriendo ' + a.nombre + '…');
    App.api('cc.adjunto.bajar', { id: r.id, adjunto: a.id }).then(function (res) {
      var url = res.datos, esImg = /^data:image/.test(url);
      var m = App.modal({ titulo: a.nombre, cuerpo: (esImg ? '<img src="' + url + '" style="max-width:100%;border-radius:12px;display:block;margin:0 auto">' : '<p class="gray">Es un archivo ' + esc(a.tipo) + '. Bajalo para abrirlo.</p>'),
        botones: [{ texto: 'Descargar', clase: 'sec', accion: function () { var l = document.createElement('a'); l.href = url; l.download = a.nombre; document.body.appendChild(l); l.click(); l.remove(); } }, { texto: 'Cerrar', clase: 'ghost' }] });
      if (!esImg && /pdf/.test(a.tipo)) { var b = m.el.querySelector('.body'); b.innerHTML = '<iframe src="' + url + '" style="width:100%;height:70vh;border:0;border-radius:12px"></iframe>'; }
    }).catch(function (e) { App.toast(e.message, true); });
  }

  /* ---------- PDF del recibo (para el cliente) ---------- */
  function enLetras(n) {
    var U = ['', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce', 'trece', 'catorce', 'quince', 'dieciséis', 'diecisiete', 'dieciocho', 'diecinueve', 'veinte', 'veintiuno', 'veintidós', 'veintitrés', 'veinticuatro', 'veinticinco', 'veintiséis', 'veintisiete', 'veintiocho', 'veintinueve'];
    var D = ['', '', '', 'treinta', 'cuarenta', 'cincuenta', 'sesenta', 'setenta', 'ochenta', 'noventa'];
    var C = ['', 'ciento', 'doscientos', 'trescientos', 'cuatrocientos', 'quinientos', 'seiscientos', 'setecientos', 'ochocientos', 'novecientos'];
    var cien = function (x) { if (x === 100) return 'cien'; var c = Math.floor(x / 100), r = x % 100, s = C[c]; if (r) s += (s ? ' ' : '') + (r < 30 ? U[r] : D[Math.floor(r / 10)] + (r % 10 ? ' y ' + U[r % 10] : '')); return s; };
    var mil = function (x) { var m = Math.floor(x / 1000), r = x % 1000, s = ''; if (m) s = m === 1 ? 'mil' : cien(m).replace(/uno$/, 'un') + ' mil'; if (r) s += (s ? ' ' : '') + cien(r); return s; };
    var e = Math.floor(n), cts = Math.round((n - e) * 100), M = Math.floor(e / 1e6), r = e % 1e6, s = '';
    if (M) s = M === 1 ? 'un millón' : mil(M).replace(/uno$/, 'un') + ' millones';
    if (r) s += (s ? ' ' : '') + mil(r);
    if (!s) s = 'cero';
    return s + (cts ? ' con ' + String(cts).padStart(2, '0') + '/100' : '');
  }
  function reciboPdf(d, r) {
    var c = d.clientes[r.cli] || { razon: r.razon, cod: r.cli };
    var ing = r.formas.filter(function (f) { return GRUPO[f.tipo] !== 'sin'; }), sin = r.formas.filter(function (f) { return GRUPO[f.tipo] === 'sin'; });
    var h = (r.estado !== 'Aprobado' ? '<div class="pr-marca">' + esc(r.estado.toUpperCase()) + '</div>' : '') +
      '<p class="pr-recibi">Recibimos de <b>' + esc(c.razon) + '</b> (' + esc(c.cod) + ') la suma de <b>pesos ' + esc(enLetras(r.total)) + '</b> (' + plata(r.total) + ') según el detalle:</p>' +
      App.prSec('Formas de cobro') + App.tablaPrint([{ t: 'Forma' }, { t: 'Detalle' }, { t: 'Importe', r: 1 }], ing.concat(sin).map(function (f) {
        var det = f.tipo === 'cheque' || f.tipo === 'echeq' ? esc(f.banco) + ' N° ' + esc(f.numero) + ' · cobro ' + fecha(f.cobro) + ' · ' + esc(f.librador) + ' · CUIT ' + cuitFmt(f.cuit) : f.tipo === 'transferencia' ? esc(f.cuenta) : f.tipo === 'retencion' ? esc(f.retTipo) + ' · certificado ' + esc(f.certificado) : f.tipo === 'bonificacion' ? esc(f.motivo) : f.tipo === 'descuento' ? esc(f.concepto) + (f.motivo ? ' · ' + esc(f.motivo) : '') : f.tipo === 'comision' ? 'A cuenta de comisiones del vendedor' : '';
        return [esc(f.tipo === 'descuento' ? 'Descuento' : FORMAS[f.tipo]), det, plata(f.importe)];
      }).concat([['<b>Total</b>', '', '<b>' + plata(r.total) + '</b>']]), r.formas.map(function () { return ''; }).concat(['tot'])) +
      (r.imput.length ? App.prSec('Comprobantes que cancela') + App.tablaPrint([{ t: 'Comprobante' }, { t: 'Importe aplicado', r: 1 }], r.imput.map(function (x) { return [esc(nro(x.nro)), plata(x.importe)]; }).concat(r.aCuenta > 0.004 ? [['A cuenta (saldo a favor)', plata(r.aCuenta)]] : [])) : '<p>Todo el importe queda a cuenta.</p>') +
      (r.obs ? '<p><b>Observaciones:</b> ' + esc(r.obs) + '</p>' : '') +
      '<div class="pr-firmas"><div>Firma y aclaración</div><div>Saldo actual de la cuenta: <b>' + plata(c.saldo) + '</b></div></div>';
    App.imprimir('Recibo ' + r.numero, c.razon + ' · ' + fecha(r.fecha), h, { pie: 'Los cheques se reciben salvo buen cobro.' });
  }

  /* ---------- nuevo recibo / corregir ---------- */
  function borradorKey() { return 'borrador.recibo.' + App.user.usuario; }
  function formRecibo(main, d, modo, arg) {
    if (!d.puede.cargar) { main.innerHTML = '<div class="card empty">Tu usuario no puede cargar recibos.</div>'; return; }
    var base = null;
    if (modo === 'editar' || modo === 'rehacer') base = d.recibos.filter(function (x) { return x.id === arg; })[0];
    var f = base ? { id: modo === 'editar' ? base.id : '', cli: base.cli, fecha: modo === 'rehacer' ? App.hoyISO() : base.fecha, formas: JSON.parse(JSON.stringify(base.formas)), imput: JSON.parse(JSON.stringify(base.imput)), obs: base.obs, nota: '', manual: true }
      : { id: '', cli: String(arg || '').toUpperCase(), fecha: App.hoyISO(), formas: [], imput: [], obs: '', nota: '', manual: false };
    var borr = null; try { borr = JSON.parse(localStorage.getItem('unitur.' + borradorKey()) || 'null'); } catch (e) { }
    var usarBorr = !base && borr && (borr.formas.length || borr.obs || borr.nota) && (!f.cli || borr.cli === f.cli);
    if (usarBorr) f = borr;
    var archivos = [];
    var guardarBorr = function () { if (!base) try { localStorage.setItem('unitur.' + borradorKey(), JSON.stringify(f)); } catch (e) { } };
    var clientes = Object.keys(d.clientes).map(function (k) { return d.clientes[k]; }).sort(function (a, b) { return a.razon.localeCompare(b.razon); });

    var html = '<form id="rform" autocomplete="off"><div class="ph"><div><a class="vlink" href="' + (f.cli ? '#/cuentas/c/' + encodeURIComponent(f.cli) : '#/cuentas') + '">‹ Volver</a><h1>' + (modo === 'editar' ? 'Corregir recibo ' + esc(base.numero) : 'Nuevo recibo') + '</h1><div class="sub">' + (d.puede.admin ? 'Como administrador, el recibo queda aprobado al guardarlo.' : 'Queda <b>en revisión</b> hasta que lo apruebe el administrador.') + '</div></div></div>' +
      (usarBorr ? '<div class="banner a">Recuperamos el borrador que dejaste sin guardar. <button type="button" class="vlink" id="rdesc">Descartarlo</button></div>' : '') +
      (base && base.motivo && base.estado === 'Rechazado' ? '<div class="banner w"><b>Rechazado:</b> ' + esc(base.motivo) + '</div>' : '') +
      '<div class="card pad"><div class="grid2"><label class="fld">Cliente<input id="rcli" list="rclis" placeholder="Buscá por nombre o código" value="' + esc(f.cli ? (d.clientes[f.cli] ? d.clientes[f.cli].razon + ' · ' + f.cli : f.cli) : '') + '"' + (modo === 'editar' ? ' disabled' : '') + '><datalist id="rclis">' + clientes.map(function (c) { return '<option value="' + esc(c.razon + ' · ' + c.cod) + '">'; }).join('') + '</datalist></label>' +
      '<label class="fld">Fecha<input type="date" id="rfecha" value="' + esc(f.fecha) + '"></label></div><div id="rcinfo" class="hint"></div></div>' +
      '<h2 class="kb-h">Formas de cobro</h2><div id="rformas"></div><div class="cc-addf">' + Object.keys(FORMAS).map(function (k) { return '<button type="button" class="chip' + (GRUPO[k] === 'sin' ? ' sin' : '') + '" data-add="' + k + '">+ ' + FORMAS[k] + '</button>'; }).join('') + '</div>' +
      '<h2 class="kb-h">Facturas que cancela</h2><div id="rimp"></div>' +
      '<div class="card pad cc-totbox" id="rtot"></div>' +
      '<label class="fld" style="margin-top:14px">Observaciones (salen en el PDF del recibo)<input id="robs" value="' + esc(f.obs || '') + '"></label>' +
      (modo === 'editar' ? '' : '<div class="card pad cc-int"><div class="blk">🔒 Notas y adjuntos internos <small class="muted">· no salen en el PDF</small></div><textarea id="rnota" rows="2" placeholder="Ej: el cheque lo trajo el chofer">' + esc(f.nota || '') + '</textarea><label class="btn sec sm" style="margin-top:8px">📎 Adjuntar fotos o PDF<input type="file" id="rfiles" accept="image/*,application/pdf" multiple hidden></label><div id="rfl" class="hint"></div></div>') +
      '<div class="err" id="rerr" hidden></div><div class="acts" style="margin:16px 0 30px"><button type="submit" class="btn" id="rgo">' + (d.puede.admin ? 'Guardar recibo' : 'Enviar a revisión') + '</button><a class="btn ghost" href="' + (f.cli ? '#/cuentas/c/' + encodeURIComponent(f.cli) : '#/cuentas') + '">Cancelar</a></div></form>';
    main.innerHTML = html;

    var total = function () { return r2(f.formas.reduce(function (a, x) { return a + num(x.importe); }, 0)); };
    var pens = function () {
      if (!f.cli || !d.clientes[f.cli]) return [];
      var l = pendientes(d, f.cli);
      if (base && modo === 'editar' && base.estado === 'Aprobado') l = l.map(function (x) { var y = Object.assign({}, x); base.imput.forEach(function (i) { if (i.key === x.key) y.pend = r2(y.pend + i.importe); }); return y; });
      if (base) base.imput.forEach(function (i) { if (!l.some(function (x) { return x.key === i.key; }) && d.deb[i.key] && base.estado !== 'Aprobado') l.push(Object.assign({}, d.deb[i.key])); });
      return l;
    };
    var auto = function () {
      var rest = total(); f.imput = [];
      pens().forEach(function (x) { if (rest <= 0.004) return; var a = r2(Math.min(rest, x.pend)); f.imput.push({ key: x.key, importe: a }); rest = r2(rest - a); });
    };
    var pintarCli = function () {
      var c = d.clientes[f.cli];
      $('#rcinfo', main).innerHTML = c ? 'Saldo ' + plata(c.saldo) + ' · ' + pendientes(d, f.cli).length + ' facturas pendientes' + (c.favor ? ' · a favor ' + plata(c.favor) : '') + ' · vendedor ' + esc(App.titulo(c.vend || '—')) : '';
    };
    var campo = function (i, k, lbl, val, extra) { return '<label class="fld">' + lbl + '<input data-i="' + i + '" data-k="' + k + '" value="' + esc(val == null ? '' : val) + '"' + (extra || '') + '></label>'; };
    var sel = function (i, k, lbl, opts, val) { return '<label class="fld">' + lbl + '<select data-i="' + i + '" data-k="' + k + '">' + opts.map(function (o) { return '<option' + (o === val ? ' selected' : '') + '>' + esc(o) + '</option>'; }).join('') + '</select></label>'; };
    var pintarFormas = function () {
      var c = d.clientes[f.cli] || {};
      $('#rformas', main).innerHTML = f.formas.length ? f.formas.map(function (x, i) {
        var g = GRUPO[x.tipo], h = '<div class="card pad cc-f' + (g === 'sin' ? ' sin' : '') + '"><div class="cc-fh"><b>' + esc(FORMAS[x.tipo]) + '</b>' + (g === 'sin' ? '<span class="tag w">no ingresa plata</span>' : '') + '<button type="button" class="iconbtn" data-del="' + i + '" aria-label="Quitar">' + App.icono('tacho') + '</button></div><div class="grid2">' + campo(i, 'importe', 'Importe', x.importe ? String(x.importe).replace('.', ',') : '', ' inputmode="decimal" placeholder="0,00"');
        if (x.tipo === 'transferencia') h += sel(i, 'cuenta', 'Cuenta donde entró', CUENTAS, x.cuenta || 'BBVA');
        if (x.tipo === 'cheque' || x.tipo === 'echeq') h += '<label class="fld">Tipo<select data-i="' + i + '" data-k="propio"><option value="0"' + (!x.propio ? ' selected' : '') + '>De terceros</option><option value="1"' + (x.propio ? ' selected' : '') + '>Propio del cliente</option></select></label>' +
          campo(i, 'banco', 'Banco', x.banco, ' placeholder="Ej: Galicia"') + campo(i, 'numero', 'Número de cheque', x.numero, ' inputmode="numeric"') +
          campo(i, 'emision', 'Fecha de emisión', x.emision, ' type="date"') + campo(i, 'cobro', 'Fecha de cobro', x.cobro, ' type="date"') +
          campo(i, 'librador', 'Librador (nombre)', x.librador, x.propio ? '' : '') + campo(i, 'cuit', 'CUIT del librador', x.cuit, ' inputmode="numeric" placeholder="20-12345678-9"');
        if (x.tipo === 'retencion') h += sel(i, 'retTipo', 'Retención de', RETS, x.retTipo || 'IIBB') + campo(i, 'certificado', 'N° de certificado', x.certificado);
        if (x.tipo === 'comision') h += '<label class="fld">Vendedor<input data-i="' + i + '" data-k="vendedor" list="rvends" value="' + esc(x.vendedor || c.vend || '') + '"><datalist id="rvends">' + d.vendedores.map(function (v) { return '<option value="' + esc(v) + '">'; }).join('') + '</datalist></label>';
        if (x.tipo === 'bonificacion') h += campo(i, 'motivo', 'Motivo', x.motivo, ' placeholder="Ej: acuerdo especial"');
        if (x.tipo === 'descuento') h += sel(i, 'concepto', 'Concepto', DESC, x.concepto || 'Flete') + campo(i, 'motivo', 'Detalle (opcional)', x.motivo);
        h += '</div><div class="err" data-ferr="' + i + '" hidden></div></div>';
        return h;
      }).join('') : '<div class="card empty">Agregá cómo pagó el cliente con los botones de abajo. Podés combinar varias formas en un mismo recibo.</div>';
      validarFormas();
    };
    var validarFormas = function () {
      f.formas.forEach(function (x, i) {
        var e = $('[data-ferr="' + i + '"]', main); if (!e) return;
        var msg = '';
        if ((x.tipo === 'cheque' || x.tipo === 'echeq') && x.cuit && String(x.cuit).replace(/\D/g, '').length >= 11 && !cuitOk(x.cuit)) msg = 'El CUIT no es válido (revisá el dígito verificador).';
        if ((x.tipo === 'cheque' || x.tipo === 'echeq') && x.numero) {
          var cl = function (n) { return String(n || '').replace(/\D/g, '').replace(/^0+/, ''); };
          var dup = d.recibos.some(function (r) { return r.id !== f.id && r.estado !== 'Anulado' && r.estado !== 'Rechazado' && r.formas.some(function (y) { return (y.tipo === 'cheque' || y.tipo === 'echeq') && cl(y.numero) === cl(x.numero) && y.banco.toUpperCase() === String(x.banco || '').toUpperCase(); }); });
          if (dup) msg = (msg ? msg + ' ' : '') + 'Ojo: ese cheque ya está cargado en otro recibo.';
        }
        e.hidden = !msg; e.textContent = msg;
      });
    };
    var pintarImp = function () {
      var l = pens();
      if (!f.cli || !d.clientes[f.cli]) { $('#rimp', main).innerHTML = '<div class="card empty">Elegí el cliente para ver sus facturas pendientes.</div>'; return pintarTot(); }
      if (!f.manual) auto();
      $('#rimp', main).innerHTML = l.length ? '<div class="card cc-imp"><div class="cc-ih"><span></span><span>Comprobante</span><span class="n hide-s">Pendiente</span><span class="n">Aplica</span></div>' + l.map(function (x) {
        var it = f.imput.filter(function (y) { return y.key === x.key; })[0], dd = App.dias(x.fecha);
        return '<div class="cc-ir' + (it ? ' on' : '') + '"><input type="checkbox" data-ck="' + esc(x.key) + '"' + (it ? ' checked' : '') + '><span class="cp">' + esc(nro(x.nro)) + '<small>' + fecha(x.fecha) + ' · ' + dd + ' días · pendiente ' + plata(x.pend) + '</small></span><span class="n hide-s">' + plata(x.pend) + '</span><input class="n" data-im="' + esc(x.key) + '" inputmode="decimal" value="' + (it ? String(it.importe).replace('.', ',') : '') + '" placeholder="0,00"></div>';
      }).join('') + '</div><div class="acts" style="margin-top:8px"><button type="button" class="btn ghost sm" id="rauto">Aplicar automático (a la más vieja)</button></div>' : '<div class="card empty">El cliente no tiene facturas pendientes: el recibo queda todo a cuenta.</div>';
      var b = $('#rauto', main); if (b) b.onclick = function () { f.manual = false; pintarImp(); guardarBorr(); };
      pintarTot();
    };
    var pintarTot = function () {
      var t = total(), im = r2(f.imput.reduce(function (a, x) { return a + num(x.importe); }, 0)), sinI = r2(f.formas.filter(function (x) { return GRUPO[x.tipo] === 'sin'; }).reduce(function (a, x) { return a + num(x.importe); }, 0));
      $('#rtot', main).innerHTML = '<div><span>Total del recibo</span><b>' + plata(t) + '</b></div>' + (sinI ? '<div class="w"><span>De eso, sin ingreso de plata</span><b>' + plata(sinI) + '</b></div>' : '') + '<div><span>Imputado a facturas</span><b>' + plata(im) + '</b></div><div class="' + (im > t + 0.004 ? 'bad' : '') + '"><span>' + (im > t + 0.004 ? 'Imputaste más que el total' : 'Queda a cuenta (saldo a favor)') + '</span><b>' + plata(t - im) + '</b></div>';
    };
    var setCli = function (v) {
      var m = String(v || '').match(/·\s*([A-Z]\d{5})\s*$/) || String(v || '').toUpperCase().match(/^([A-Z]\d{5})$/);
      var cod = m ? m[1] : '';
      if (cod !== f.cli) { f.cli = d.clientes[cod] ? cod : ''; f.imput = []; f.manual = false; pintarCli(); pintarFormas(); pintarImp(); guardarBorr(); }
    };
    pintarCli(); pintarFormas(); pintarImp();
    var dsc = $('#rdesc', main); if (dsc) dsc.onclick = function () { localStorage.removeItem('unitur.' + borradorKey()); App.ir(); };
    $('#rcli', main).addEventListener('change', function () { setCli(this.value); });
    $('#rcli', main).addEventListener('input', function () { if (/·\s*[A-Z]\d{5}\s*$/.test(this.value)) setCli(this.value); });
    $('#rfecha', main).onchange = function () { f.fecha = this.value; guardarBorr(); };
    $('#robs', main).oninput = function () { f.obs = this.value; guardarBorr(); };
    var rn = $('#rnota', main); if (rn) rn.oninput = function () { f.nota = this.value; guardarBorr(); };
    var rf = $('#rfiles', main); if (rf) rf.onchange = function () { archivos = Array.prototype.slice.call(rf.files); $('#rfl', main).textContent = archivos.map(function (x) { return x.name; }).join(', '); };
    $$('[data-add]', main).forEach(function (b) { b.onclick = function () { var c = d.clientes[f.cli] || {}; var x = { tipo: b.dataset.add, importe: '' }; if (x.tipo === 'comision') x.vendedor = c.vend || ''; if (x.tipo === 'cheque' || x.tipo === 'echeq') { x.librador = ''; x.propio = false; } f.formas.push(x); pintarFormas(); pintarImp(); guardarBorr(); var ins = $$('#rformas [data-k=importe]', main); if (ins.length) ins[ins.length - 1].focus(); }; });
    $('#rformas', main).addEventListener('click', function (e) { var b = e.target.closest('[data-del]'); if (!b) return; f.formas.splice(+b.dataset.del, 1); pintarFormas(); pintarImp(); guardarBorr(); });
    $('#rformas', main).addEventListener('input', function (e) {
      var t = e.target, i = t.dataset.i, k = t.dataset.k; if (i === undefined) return;
      var x = f.formas[+i]; x[k] = k === 'propio' ? t.value === '1' : t.value;
      if (k === 'propio' && x.propio && !x.librador && f.cli) { x.librador = d.clientes[f.cli].razon; pintarFormas(); }
      if (k === 'importe') { if (!f.manual) pintarImp(); else pintarTot(); }
      validarFormas(); guardarBorr();
    });
    $('#rformas', main).addEventListener('change', function (e) { if (e.target.dataset.k === 'propio') $('#rformas', main).dispatchEvent(new Event('input')); });
    $('#rimp', main).addEventListener('input', function (e) {
      var t = e.target, k = t.dataset.im || t.dataset.ck; if (!k) return;
      f.manual = true;
      var x = d.deb[k] || pens().filter(function (y) { return y.key === k; })[0];
      var it = f.imput.filter(function (y) { return y.key === k; })[0];
      if (t.dataset.ck) {
        if (t.checked && !it) { var libre = r2(total() - f.imput.reduce(function (a, y) { return a + num(y.importe); }, 0)); f.imput.push({ key: k, importe: r2(Math.max(0, Math.min(libre, x.pend))) || x.pend }); }
        if (!t.checked) f.imput = f.imput.filter(function (y) { return y.key !== k; });
        pintarImp();
      } else {
        var v = num(t.value);
        if (it) it.importe = v; else if (v) f.imput.push({ key: k, importe: v });
        f.imput = f.imput.filter(function (y) { return num(y.importe) > 0 || y === it; });
        var row = t.closest('.cc-ir'); row.classList.toggle('on', v > 0); row.querySelector('[data-ck]').checked = v > 0;
        pintarTot();
      }
      guardarBorr();
    });
    $('#rform', main).onsubmit = function (e) {
      e.preventDefault();
      var er = $('#rerr', main), bt = $('#rgo', main);
      var fail = function (m) { er.hidden = false; er.textContent = m; er.scrollIntoView({ behavior: 'smooth', block: 'center' }); };
      if (!f.cli) return fail('Elegí el cliente.');
      if (!f.formas.length) return fail('Agregá al menos una forma de cobro.');
      for (var i = 0; i < f.formas.length; i++) { var x = f.formas[i]; if (!(num(x.importe) > 0)) return fail('Falta el importe de «' + FORMAS[x.tipo] + '».'); if ((x.tipo === 'cheque' || x.tipo === 'echeq') && !cuitOk(x.cuit)) return fail('El CUIT del cheque ' + (x.numero || '') + ' no es válido.'); }
      var t = total(), im = r2(f.imput.reduce(function (a, y) { return a + num(y.importe); }, 0));
      if (im > t + 0.004) return fail('Imputaste ' + plata(im) + ' pero el recibo es de ' + plata(t) + '.');
      var payload = { id: f.id || '', cli: f.cli, fecha: f.fecha, obs: f.obs, nota: f.nota, formas: f.formas.map(function (x) { var y = Object.assign({}, x); y.importe = num(x.importe); return y; }), imput: f.imput.filter(function (y) { return num(y.importe) > 0; }).map(function (y) { return { key: y.key, importe: num(y.importe) }; }) };
      bt.disabled = true; er.hidden = true; bt.textContent = 'Guardando…';
      App.api('cc.recibo.guardar', { recibo: payload }).then(function (r) {
        try { if (!base) localStorage.removeItem('unitur.' + borradorKey()); } catch (e2) { }
        return (archivos.length ? subirVarios(r.id, archivos) : Promise.resolve()).then(function () {
          recargar();
          App.toast(r.estado === 'Aprobado' ? 'Recibo ' + r.numero + ' guardado.' : 'Recibo ' + r.numero + ' enviado a revisión.');
          location.hash = '#/cuentas/r/' + encodeURIComponent(r.id);
        });
      }).catch(function (e2) { bt.disabled = false; bt.textContent = d.puede.admin ? 'Guardar recibo' : 'Enviar a revisión'; fail(e2.message); });
    };
  }
})();
