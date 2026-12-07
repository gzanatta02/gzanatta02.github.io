/* Cajas: saldos, movimientos, cheques en cartera (con BCRA) y reportes */
(function () {
  'use strict';
  var esperar = App.demorar(function (f) { f(); }, 250);
  var esc = App.esc, $ = App.$;
  var st = { caja: null, per: 'mes', desde: '', hasta: '', q: '', n: 150 };
  var NOMBRES = { 'EFECTIVO': 'Efectivo', 'EFECTIVO TURISMO': 'Efectivo Turismo', 'MERCADO PAGO': 'Mercado Pago', 'MP EN VIVO': 'MP en vivo' };
  var nom = function (h) { return NOMBRES[h] || h; };

  App.ruta('cajas', function (main, p, forzar) {
    App.cargar('cajas', 'cajas', function (d, guardado, err) {
      if (!d) return App.errorEn(main, err);
      pintar(main, d);
    }, { forzar: forzar });
  });

  function mesDe(off) { var h = new Date(); var d = new Date(h.getFullYear(), h.getMonth() + off, 1); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); }
  function rangoPer() {
    var per = st.per;
    if (per === 'mes') return [mesDe(0) + '-01', '9999'];
    if (per === 'mesant') return [mesDe(-1) + '-01', mesDe(-1) + '-31'];
    if (per === '30') { var x = new Date(Date.now() - 30 * 86400000); return [x.toISOString().slice(0, 10), '9999']; }
    if (per === 'rango') return [st.desde || '0000', st.hasta || '9999'];
    if (/^\d{4}-\d{2}$/.test(per)) return [per + '-01', per + '-31'];
    return ['0000', '9999'];
  }
  function textoPer() {
    var r = rangoPer();
    if (st.per === 'todo') return 'Todos los movimientos';
    if (/^\d{4}-\d{2}$/.test(st.per)) return App.titulo(App.nombreMes(st.per));
    if (st.per === 'mes') return App.titulo(App.nombreMes(mesDe(0)));
    if (st.per === 'mesant') return App.titulo(App.nombreMes(mesDe(-1)));
    return 'Del ' + (r[0] !== '0000' ? App.fecha(r[0]) : 'inicio') + ' al ' + (r[1] !== '9999' ? App.fecha(r[1]) : App.fecha(App.hoyISO()));
  }

  function pintar(main, d) {
    var cajas = d.cajas || [];
    if (!st.caja || (st.caja !== '__cheques' && !cajas.some(function (c) { return c.hoja === st.caja; }))) st.caja = cajas.length ? cajas[0].hoja : '__cheques';
    var tabs = cajas.map(function (c) {
      var s = c.movs.length ? c.movs[c.movs.length - 1][6] : 0;
      return '<button class="chip ' + (st.caja === c.hoja ? 'on' : '') + '" data-c="' + esc(c.hoja) + '">' + esc(nom(c.hoja)) + '<span class="n num">' + App.plataCorta(s) + '</span></button>';
    }).join('') + '<button class="chip ' + (st.caja === '__cheques' ? 'on' : '') + '" data-c="__cheques">Cheques<span class="n">' + (d.cheques || []).length + '</span></button>';
    var tot = cajas.filter(function (c) { return c.hoja !== 'MP EN VIVO'; }).reduce(function (a, c) { return a + (c.movs.length ? c.movs[c.movs.length - 1][6] : 0); }, 0);
    main.innerHTML = '<div class="ph"><div><h1>Cajas</h1><div class="sub">Saldo total en cajas: <b class="num">' + App.plata(tot) + '</b></div></div>' +
      '<div class="acts"><button class="btn sec sm" id="cxls">Excel</button><button class="btn sec sm" id="cpdf">' + App.icono('imprimir') + 'PDF</button></div></div>' +
      '<div class="chips" id="ctabs">' + tabs + '</div><div id="cbody"></div>' +
      '<p class="stamp">Datos de «UNITUR - Cajas» (Efectivo Turismo, de «UNITUR App - Datos»). Estado BCRA según la última consulta automática. Actualizado ' + new Date(d.actualizado).toLocaleString('es-AR') + '.</p>';
    App.$$('#ctabs .chip', main).forEach(function (b) { b.onclick = function () { st.caja = b.dataset.c; st.n = 150; pintar(main, d); }; });
    var caja = cajas.filter(function (c) { return c.hoja === st.caja; })[0];
    if (st.caja === '__cheques') pintarCheques($('#cbody', main), d.cheques || [], d.bcra || {});
    else pintarCaja($('#cbody', main), caja);
    $('#cxls', main).onclick = function () { st.caja === '__cheques' ? excelCheques(d.cheques || [], d.bcra || {}) : excelCajas(cajas); };
    $('#cpdf', main).onclick = function () { st.caja === '__cheques' ? pdfCheques(d.cheques || [], d.bcra || {}) : pdfCaja(caja); };
  }

  function filtrar(caja) {
    var r = rangoPer(), q = App.norm(st.q);
    var sel = caja.movs.filter(function (m) { return m[0] >= r[0] && m[0] <= r[1]; });
    if (q) sel = sel.filter(function (m) { return App.norm(m[3] + ' ' + m[2] + ' ' + m[1]).indexOf(q) >= 0; });
    var primero = caja.movs.indexOf(sel[0]);
    var inicial = primero > 0 ? caja.movs[primero - 1][6] : (sel[0] ? sel[0][6] - (sel[0][4] - sel[0][5]) : 0);
    return { sel: sel, inicial: inicial };
  }

  function pintarCaja(el, caja) {
    var movs = caja.movs;
    var meses = {}; movs.forEach(function (m) { meses[m[0].slice(0, 7)] = 1; });
    var listaMeses = Object.keys(meses).sort().reverse();
    var per = [['mes', 'Este mes'], ['mesant', 'Mes anterior'], ['30', 'Últimos 30 días'], ['rango', 'Entre fechas…'], ['todo', 'Todo']];
    var f = filtrar(caja), sel = f.sel;
    var ing = sel.reduce(function (a, m) { return a + Math.max(0, m[4] - m[5]); }, 0);
    var egr = sel.reduce(function (a, m) { return a + Math.max(0, m[5] - m[4]); }, 0);
    var saldo = movs.length ? movs[movs.length - 1][6] : 0;
    var html = '<div class="tools"><input class="search" id="cq" type="search" placeholder="Buscar leyenda o comprobante" value="' + esc(st.q) + '">' +
      '<select class="sel" id="cper">' + per.map(function (p) { return '<option value="' + p[0] + '"' + (st.per === p[0] ? ' selected' : '') + '>' + p[1] + '</option>'; }).join('') +
      listaMeses.map(function (m) { return '<option value="' + m + '"' + (st.per === m ? ' selected' : '') + '>' + App.titulo(App.nombreMes(m)) + '</option>'; }).join('') + '</select></div>' +
      (st.per === 'rango' ? '<div class="tools"><label class="hint">Desde <input type="date" class="sel" id="cdesde" value="' + esc(st.desde) + '"></label><label class="hint">Hasta <input type="date" class="sel" id="chasta" value="' + esc(st.hasta) + '"></label></div>' : '') +
      '<div class="kpis"><div class="kpi"><div class="l">Saldo actual</div><div class="v">' + App.plata(saldo) + '</div><div class="s">al ' + App.fecha(movs.length ? movs[movs.length - 1][0] : '') + '</div></div>' +
      '<div class="kpi"><div class="l">Saldo al inicio del período</div><div class="v">' + App.plata(f.inicial) + '</div></div>' +
      '<div class="kpi g"><div class="l">Ingresos</div><div class="v">' + App.plata(ing) + '</div></div>' +
      '<div class="kpi w"><div class="l">Egresos</div><div class="v">' + App.plata(egr) + '</div><div class="s">' + sel.length + ' movimientos</div></div></div>';
    var lista = sel.slice().reverse();
    if (!lista.length) html += '<div class="card empty">No hay movimientos en este período.</div>';
    else {
      html += '<div class="card list">' + lista.slice(0, st.n).map(function (m) {
        var mv = m[4] - m[5];
        return '<div class="row"><div class="t">' + esc(m[3] || '(sin leyenda)') + '</div><div class="a ' + (mv >= 0 ? 'pos' : 'neg') + '">' + (mv >= 0 ? '+' : '−') + App.plata(Math.abs(mv)) + '</div>' +
          '<div class="m"><span>' + App.fecha(m[0]) + '</span><span>' + esc(m[1]) + ' ' + esc(m[2]) + '</span><span>Saldo ' + App.plata(m[6]) + '</span></div></div>';
      }).join('') + '</div>';
      if (lista.length > st.n) html += '<div class="more"><button class="btn sec sm" id="cmas">Ver ' + Math.min(300, lista.length - st.n) + ' más (de ' + lista.length + ')</button></div>';
    }
    el.innerHTML = html;
    if (caja.hoja === 'MP EN VIVO') avisoMp(el, caja);
    var qi = $('#cq', el);
    qi.oninput = function () { st.q = qi.value; st.n = 150; esperar(function () { var pos = qi.selectionStart; pintarCaja(el, caja); var n = $('#cq', el); n.focus(); n.setSelectionRange(pos, pos); }); };
    $('#cper', el).onchange = function (e) {
      st.per = e.target.value; st.n = 150;
      if (st.per === 'rango' && !st.desde) { st.desde = mesDe(0) + '-01'; st.hasta = App.hoyISO(); }
      pintarCaja(el, caja);
    };
    if ($('#cdesde', el)) { $('#cdesde', el).onchange = function (e) { st.desde = e.target.value; pintarCaja(el, caja); }; $('#chasta', el).onchange = function (e) { st.hasta = e.target.value; pintarCaja(el, caja); }; }
    var bm = $('#cmas', el); if (bm) bm.onclick = function () { st.n += 300; pintarCaja(el, caja); };
  }

  /* ---------- Mercado Pago automático ---------- */
  function avisoMp(el, caja) {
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

  function pintarCheques(el, cheques, bcra) {
    var l = cheques.slice().sort(function (a, b) { return (a.depositar || a.fecha).localeCompare(b.depositar || b.fecha); });
    var sum = function (f) { return l.filter(f).reduce(function (a, c) { return a + c.importe; }, 0); };
    var cnt = function (f) { return l.filter(f).length; };
    var esE = function (k) { return function (c) { return estadoCheque(c)[0] === k; }; };
    var revisar = l.filter(function (c) { var b = bcraDe(c, bcra); return b && (/revisar/i.test(b.estado) || (parseInt(b.situacion, 10) || 0) >= 2); });
    var html = '<div class="kpis"><div class="kpi"><div class="l">Total en cartera</div><div class="v">' + App.plata(sum(function () { return true; })) + '</div><div class="s">' + l.length + ' cheques</div></div>' +
      '<div class="kpi g"><div class="l">Para depositar</div><div class="v">' + App.plata(sum(esE('ok'))) + '</div><div class="s">' + cnt(esE('ok')) + ' cheques</div></div>' +
      '<div class="kpi w"><div class="l">Urgentes (7 días o menos)</div><div class="v">' + App.plata(sum(esE('urg')) + sum(esE('venc'))) + '</div><div class="s">' + (cnt(esE('urg')) + cnt(esE('venc'))) + ' cheques</div></div>' +
      '<div class="kpi"><div class="l">Diferidos</div><div class="v">' + App.plata(sum(esE('dif'))) + '</div><div class="s">' + cnt(esE('dif')) + ' cheques</div></div></div>';
    if (revisar.length) html += '<div class="card pad" style="margin-bottom:14px;background:var(--warnbg)"><b>Revisar en el BCRA:</b> ' + revisar.map(function (c) { return esc(bcraDe(c, bcra).librador || c.cliente); }).filter(function (v, i, a) { return a.indexOf(v) === i; }).join(', ') + '. Tocá el cheque para ver el detalle.</div>';
    if (!l.length) html += '<div class="card empty">No hay cheques en cartera.</div>';
    else html += '<div class="card list">' + l.map(function (c, i) {
      var e = estadoCheque(c), b = bcraDe(c, bcra);
      return '<div class="row click ' + (e[0] === 'urg' || e[0] === 'venc' ? 'old' : '') + '" data-i="' + i + '"><div class="t">' + esc(c.cliente) + ' <span class="tag ' + e[2] + '">' + e[1] + '</span></div><div class="a">' + App.plata(c.importe) + '</div>' +
        '<div class="m"><span>' + esc(c.banco) + ' N° ' + esc(c.numero) + '</span><span>Fecha ' + App.fecha(c.fecha) + '</span><span>Depositar antes del ' + App.fecha(c.depositar) + '</span>' + tagBcra(b) + '</div></div>';
    }).join('') + '</div>';
    el.innerHTML = html;
    App.$$('.row[data-i]', el).forEach(function (r) { r.onclick = function () { detalleBcra(l[+r.dataset.i], bcra); }; });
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
  function excelCajas(cajas) {
    var r = rangoPer();
    var hojas = [{ nombre: 'Saldos', filas: [['Caja', 'Saldo actual', 'Último movimiento']].concat(cajas.map(function (c) { var m = c.movs[c.movs.length - 1] || []; return [nom(c.hoja), m[6] || 0, App.fecha(m[0])]; })) }];
    cajas.forEach(function (c) {
      var f = filtrar(c);
      hojas.push({ nombre: nom(c.hoja), filas: [['Fecha', 'Tipo', 'Comprobante', 'Leyenda', 'Debe', 'Haber', 'Saldo'], ['', '', '', 'Saldo inicial', '', '', f.inicial]].concat(f.sel.map(function (m) { return [App.fecha(m[0]), m[1], m[2], m[3], m[4], m[5], m[6]]; })) });
    });
    App.excel('Cajas ' + textoPer().replace(/\//g, '-'), hojas);
  }
  function pdfCaja(caja) {
    var f = filtrar(caja);
    var ing = f.sel.reduce(function (a, m) { return a + Math.max(0, m[4] - m[5]); }, 0), egr = f.sel.reduce(function (a, m) { return a + Math.max(0, m[5] - m[4]); }, 0);
    var fin = f.sel.length ? f.sel[f.sel.length - 1][6] : f.inicial;
    var html = '<div class="pr-kpis"><div><span>Saldo inicial</span><b>' + App.plata(f.inicial) + '</b></div><div><span>Ingresos</span><b>' + App.plata(ing) + '</b></div><div><span>Egresos</span><b>' + App.plata(egr) + '</b></div><div><span>Saldo final</span><b>' + App.plata(fin) + '</b></div></div>' +
      App.tablaPrint([{ t: 'Fecha' }, { t: 'Comprobante' }, { t: 'Leyenda' }, { t: 'Debe', r: 1 }, { t: 'Haber', r: 1 }, { t: 'Saldo', r: 1 }],
        [['', '', '<b>Saldo inicial</b>', '', '', App.plata(f.inicial)]].concat(f.sel.map(function (m) { return [App.fecha(m[0]), esc(m[1] + ' ' + m[2]), esc(m[3]), m[4] ? App.plata(m[4]) : '', m[5] ? App.plata(m[5]) : '', App.plata(m[6])]; })), ['sub']);
    App.imprimir('Caja ' + nom(caja.hoja), textoPer() + (st.q ? ' · búsqueda «' + st.q + '»' : ''), html);
  }
  function excelCheques(cheques, bcra) {
    App.excel('Cheques en cartera ' + App.fecha(App.hoyISO()).replace(/\//g, '-'), [{ nombre: 'Cheques', filas: [['N° interno', 'N° cheque', 'Fecha', 'Depositar antes de', 'Banco', 'Cliente', 'CUIT', 'Importe', 'Estado', 'BCRA situación', 'BCRA estado', 'Rechazos']]
      .concat(cheques.map(function (c) { var b = bcraDe(c, bcra) || {}; return [c.interno, c.numero, App.fecha(c.fecha), App.fecha(c.depositar), c.banco, c.cliente, c.cuit, c.importe, estadoCheque(c)[1], b.situacion || '', b.estado || '', (b.rechazos || []).length]; })) }]);
  }
  function pdfCheques(cheques, bcra) {
    var l = cheques.slice().sort(function (a, b) { return (a.depositar || a.fecha).localeCompare(b.depositar || b.fecha); });
    var tot = l.reduce(function (a, c) { return a + c.importe; }, 0);
    var filas = l.map(function (c) { var b = bcraDe(c, bcra) || {}; return [App.fecha(c.depositar), App.fecha(c.fecha), esc(c.banco + ' ' + c.numero), esc(c.cliente), esc(estadoCheque(c)[1]), esc((b.situacion || '—') + ((b.rechazos || []).length ? ' · ' + b.rechazos.length + ' rech.' : '')), App.plata(c.importe)]; });
    filas.push(['', '', '', '<b>Total</b>', '', '', '<b>' + App.plata(tot) + '</b>']);
    var clases = l.map(function (c) { var e = estadoCheque(c)[0]; return e === 'urg' || e === 'venc' ? 'old' : ''; }); clases.push('tot');
    App.imprimir('Cheques en cartera', l.length + ' cheques al ' + App.fecha(App.hoyISO()), App.tablaPrint([{ t: 'Depositar antes' }, { t: 'Fecha' }, { t: 'Banco y N°' }, { t: 'Cliente' }, { t: 'Estado' }, { t: 'BCRA' }, { t: 'Importe', r: 1 }], filas, clases));
  }
})();
