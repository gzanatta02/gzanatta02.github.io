/* Cajas: saldos, movimientos y cheques en cartera */
(function () {
  'use strict';
  var esc = App.esc, $ = App.$;
  var st = { caja: null, per: 'mes', q: '', n: 150 };
  var NOMBRES = { 'EFECTIVO': 'Efectivo', 'MERCADO PAGO': 'Mercado Pago' };

  App.ruta('cajas', function (main, p, forzar) {
    App.cargar('cajas', 'cajas', function (d, guardado, err) {
      if (!d) return App.errorEn(main, err);
      pintar(main, d);
    }, { forzar: forzar });
  });

  function rangoPer(per) {
    var hoy = App.hoyISO(), ym = hoy.slice(0, 7);
    if (per === 'mes') return [ym + '-01', '9999'];
    if (per === 'mesant') { var d = new Date(+ym.slice(0, 4), +ym.slice(5) - 2, 1); var a = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); return [a + '-01', a + '-31']; }
    if (per === '30') { var x = new Date(Date.now() - 30 * 86400000); return [x.toISOString().slice(0, 10), '9999']; }
    if (/^\d{4}-\d{2}$/.test(per)) return [per + '-01', per + '-31'];
    return ['0000', '9999'];
  }

  function pintar(main, d) {
    var cajas = d.cajas || [];
    if (!st.caja || (st.caja !== '__cheques' && !cajas.some(function (c) { return c.hoja === st.caja; }))) st.caja = cajas.length ? cajas[0].hoja : '__cheques';
    var tabs = cajas.map(function (c) {
      var s = c.movs.length ? c.movs[c.movs.length - 1][6] : 0;
      return '<button class="chip ' + (st.caja === c.hoja ? 'on' : '') + '" data-c="' + esc(c.hoja) + '">' + esc(NOMBRES[c.hoja] || c.hoja) + '<span class="n num">' + App.plataCorta(s) + '</span></button>';
    }).join('') + '<button class="chip ' + (st.caja === '__cheques' ? 'on' : '') + '" data-c="__cheques">Cheques<span class="n">' + (d.cheques || []).length + '</span></button>';
    var tot = cajas.reduce(function (a, c) { return a + (c.movs.length ? c.movs[c.movs.length - 1][6] : 0); }, 0);
    main.innerHTML = '<div class="ph"><div><h1>Cajas</h1><div class="sub">Saldo total en cajas: <b class="num">' + App.plata(tot) + '</b></div></div></div>' +
      '<div class="chips" id="ctabs">' + tabs + '</div><div id="cbody"></div>' +
      '<p class="stamp">Datos de la planilla «UNITUR - Cajas». Actualizado ' + new Date(d.actualizado).toLocaleString('es-AR') + '.</p>';
    App.$$('#ctabs .chip', main).forEach(function (b) { b.onclick = function () { st.caja = b.dataset.c; st.n = 150; pintar(main, d); }; });
    if (st.caja === '__cheques') pintarCheques($('#cbody', main), d.cheques || []);
    else pintarCaja($('#cbody', main), cajas.filter(function (c) { return c.hoja === st.caja; })[0]);
  }

  function pintarCaja(el, caja) {
    var movs = caja.movs;
    var meses = {}; movs.forEach(function (m) { meses[m[0].slice(0, 7)] = 1; });
    var listaMeses = Object.keys(meses).sort().reverse();
    var per = [['mes', 'Este mes'], ['mesant', 'Mes anterior'], ['30', 'Últimos 30 días'], ['todo', 'Todo']];
    var r = rangoPer(st.per);
    var q = App.norm(st.q);
    var sel = movs.filter(function (m) { return m[0] >= r[0] && m[0] <= r[1]; });
    if (q) sel = sel.filter(function (m) { return App.norm(m[3] + ' ' + m[2] + ' ' + m[1]).indexOf(q) >= 0; });
    var ing = sel.reduce(function (a, m) { return a + (m[4] - m[5] > 0 ? m[4] - m[5] : 0); }, 0);
    var egr = sel.reduce(function (a, m) { return a + (m[4] - m[5] < 0 ? m[5] - m[4] : 0); }, 0);
    var saldo = movs.length ? movs[movs.length - 1][6] : 0;
    var html = '<div class="tools"><input class="search" id="cq" type="search" placeholder="Buscar leyenda o comprobante" value="' + esc(st.q) + '">' +
      '<select class="sel" id="cper">' + per.map(function (p) { return '<option value="' + p[0] + '"' + (st.per === p[0] ? ' selected' : '') + '>' + p[1] + '</option>'; }).join('') +
      listaMeses.map(function (m) { return '<option value="' + m + '"' + (st.per === m ? ' selected' : '') + '>' + App.titulo(App.nombreMes(m)) + '</option>'; }).join('') + '</select></div>' +
      '<div class="kpis"><div class="kpi"><div class="l">Saldo actual</div><div class="v">' + App.plata(saldo) + '</div><div class="s">al ' + App.fecha(movs.length ? movs[movs.length - 1][0] : '') + '</div></div>' +
      '<div class="kpi g"><div class="l">Ingresos del período</div><div class="v">' + App.plata(ing) + '</div></div>' +
      '<div class="kpi w"><div class="l">Egresos del período</div><div class="v">' + App.plata(egr) + '</div></div>' +
      '<div class="kpi"><div class="l">Movimientos</div><div class="v">' + sel.length + '</div></div></div>';
    var lista = sel.slice().reverse();
    if (!lista.length) html += '<div class="card empty">No hay movimientos en este período.</div>';
    else {
      html += '<div class="card list">' + lista.slice(0, st.n).map(function (m) {
        var mv = m[4] - m[5];
        return '<div class="row"><div class="t">' + esc(m[3] || '(sin leyenda)') + '</div><div class="a ' + (mv >= 0 ? 'pos' : 'neg') + '">' + (mv >= 0 ? '+' : '−') + App.plata(Math.abs(mv)).replace('$ ', '$ ') + '</div>' +
          '<div class="m"><span>' + App.fecha(m[0]) + '</span><span>' + esc(m[1]) + ' ' + esc(m[2]) + '</span><span>Saldo ' + App.plata(m[6]) + '</span></div></div>';
      }).join('') + '</div>';
      if (lista.length > st.n) html += '<div class="more"><button class="btn sec sm" id="cmas">Ver ' + Math.min(300, lista.length - st.n) + ' más (de ' + lista.length + ')</button></div>';
    }
    el.innerHTML = html;
    var qi = $('#cq', el);
    qi.oninput = function () { st.q = qi.value; st.n = 150; var pos = qi.selectionStart; pintarCaja(el, caja); var n = $('#cq', el); n.focus(); n.setSelectionRange(pos, pos); };
    $('#cper', el).onchange = function (e) { st.per = e.target.value; st.n = 150; pintarCaja(el, caja); };
    var bm = $('#cmas', el); if (bm) bm.onclick = function () { st.n += 300; pintarCaja(el, caja); };
  }

  function estadoCheque(c) {
    var hoy = App.hoyISO();
    if (c.depositar && c.depositar < hoy) return ['venc', 'Venció el plazo', 'b'];
    if (c.depositar && App.dias(c.depositar) >= -7) return ['urg', 'Urgente', 'w'];
    if (c.fecha && c.fecha <= hoy) return ['ok', 'Para depositar', 'ok'];
    return ['dif', 'Diferido', ''];
  }

  function pintarCheques(el, cheques) {
    var l = cheques.slice().sort(function (a, b) { return (a.depositar || a.fecha).localeCompare(b.depositar || b.fecha); });
    var sum = function (f) { return l.filter(f).reduce(function (a, c) { return a + c.importe; }, 0); };
    var cnt = function (f) { return l.filter(f).length; };
    var esE = function (k) { return function (c) { return estadoCheque(c)[0] === k; }; };
    var html = '<div class="kpis"><div class="kpi"><div class="l">Total en cartera</div><div class="v">' + App.plata(sum(function () { return true; })) + '</div><div class="s">' + l.length + ' cheques</div></div>' +
      '<div class="kpi g"><div class="l">Para depositar</div><div class="v">' + App.plata(sum(esE('ok'))) + '</div><div class="s">' + cnt(esE('ok')) + ' cheques</div></div>' +
      '<div class="kpi w"><div class="l">Urgentes (7 días o menos)</div><div class="v">' + App.plata(sum(esE('urg')) + sum(esE('venc'))) + '</div><div class="s">' + (cnt(esE('urg')) + cnt(esE('venc'))) + ' cheques</div></div>' +
      '<div class="kpi"><div class="l">Diferidos</div><div class="v">' + App.plata(sum(esE('dif'))) + '</div><div class="s">' + cnt(esE('dif')) + ' cheques</div></div></div>';
    if (!l.length) html += '<div class="card empty">No hay cheques en cartera.</div>';
    else html += '<div class="card list">' + l.map(function (c) {
      var e = estadoCheque(c);
      return '<div class="row ' + (e[0] === 'urg' || e[0] === 'venc' ? 'old' : '') + '"><div class="t">' + esc(c.cliente) + ' <span class="tag ' + e[2] + '">' + e[1] + '</span></div><div class="a">' + App.plata(c.importe) + '</div>' +
        '<div class="m"><span>' + esc(c.banco) + ' N° ' + esc(c.numero) + '</span><span>Fecha ' + App.fecha(c.fecha) + '</span><span>Depositar antes del ' + App.fecha(c.depositar) + '</span>' + (c.cuit ? '<span>CUIT ' + esc(c.cuit) + '</span>' : '') + '</div></div>';
    }).join('') + '</div>';
    el.innerHTML = html;
  }
})();
