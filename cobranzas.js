/* Cobranzas a realizar */
(function () {
  'use strict';
  var esc = App.esc, $ = App.$;
  var st = { vend: '', q: '' };

  App.ruta('cobranzas', function (main, p, forzar) {
    App.cargar('cobranzas', 'cobranzas', function (d, g, err) {
      if (!d) return App.errorEn(main, err);
      pintar(main, d);
    }, { forzar: forzar });
  });

  var viejo = function (r) { return App.dias(r.emi) > 30; };
  var suma = function (l, k) { return l.reduce(function (a, r) { return a + r[k]; }, 0); };

  function pintar(main, d) {
    var filas = d.filas || [];
    var vends = []; filas.forEach(function (r) { if (vends.indexOf(r.vend) < 0) vends.push(r.vend); }); vends.sort();
    if (st.vend && vends.indexOf(st.vend) < 0) st.vend = '';
    var sel = filas.filter(function (r) { return !st.vend || r.vend === st.vend; });
    var q = App.norm(st.q);
    if (q) sel = sel.filter(function (r) { return App.norm(r.razon + ' ' + r.cod + ' ' + r.comp).indexOf(q) >= 0; });
    var old = sel.filter(viejo);
    var html = '<div class="ph"><div><h1>Cobranzas</h1><div class="sub">Facturas pendientes de cobro</div></div></div>' +
      '<div class="chips" id="vtabs"><button class="chip ' + (!st.vend ? 'on' : '') + '" data-v="">Todos</button>' + vends.map(function (v) { return '<button class="chip ' + (st.vend === v ? 'on' : '') + '" data-v="' + esc(v) + '">' + esc(App.titulo(v)) + '</button>'; }).join('') + '</div>' +
      '<div class="tools"><input class="search" id="kq" type="search" placeholder="Buscar cliente, código o comprobante" value="' + esc(st.q) + '"></div>' +
      '<div class="kpis"><div class="kpi"><div class="l">Saldo a cobrar</div><div class="v">' + App.plata(suma(sel, 'pend')) + '</div><div class="s">' + sel.length + ' comprobantes</div></div>' +
      '<div class="kpi w"><div class="l">Con más de 30 días</div><div class="v">' + App.plata(suma(old, 'pend')) + '</div><div class="s">' + old.length + ' comprobantes</div></div>' +
      '<div class="kpi"><div class="l">Facturado original</div><div class="v">' + App.plata(suma(sel, 'imp')) + '</div></div></div>';

    if (!st.vend && !q) {
      html += '<section><h2>Resumen por vendedor</h2><div class="card list">' + vends.map(function (v) {
        var x = filas.filter(function (r) { return r.vend === v; }), sal = suma(x, 'pend'), sv = suma(x.filter(viejo), 'pend');
        return '<div class="row click" data-v="' + esc(v) + '"><div class="t">' + esc(App.titulo(v)) + '</div><div class="a">' + App.plata(sal) + '</div><div class="m"><span>' + x.length + ' comprobantes</span><span class="wrn">+30 días: ' + App.plata(sv) + (sal ? ' (' + Math.round(sv / sal * 100) + ' %)' : '') + '</span></div></div>';
      }).join('') + '<div class="row tot"><div class="t">Total</div><div class="a">' + App.plata(suma(filas, 'pend')) + '</div></div></div></section>';
    }

    // detalle agrupado por cliente
    var porCli = {};
    sel.forEach(function (r) { var k = r.cod + '|' + r.razon; (porCli[k] = porCli[k] || []).push(r); });
    var grupos = Object.keys(porCli).map(function (k) { return porCli[k].sort(function (a, b) { return a.emi.localeCompare(b.emi); }); })
      .sort(function (a, b) { return suma(b, 'pend') - suma(a, 'pend'); });
    html += '<section><h2>Detalle por cliente</h2>';
    if (!grupos.length) html += '<div class="card empty">No hay comprobantes para mostrar.</div>';
    else html += '<div class="card list">' + grupos.map(function (g) {
      var s = '<div class="row sub"><div class="t">' + esc(g[0].razon) + ' <span class="muted" style="font-weight:500">' + esc(g[0].cod) + '</span></div><div class="a">' + App.plata(suma(g, 'pend')) + '</div>' +
        '<div class="m"><span>' + esc(App.titulo(g[0].vend)) + '</span><span>' + g.length + ' comprobante' + (g.length > 1 ? 's' : '') + '</span></div></div>';
      return s + g.map(function (r) {
        var dd = App.dias(r.emi);
        return '<div class="row ' + (viejo(r) ? 'old' : '') + '"><div class="t" style="font-weight:500">' + esc(r.comp) + '</div><div class="a">' + App.plata(r.pend) + '</div>' +
          '<div class="m"><span>Emitida ' + App.fecha(r.emi) + '</span><span class="' + (viejo(r) ? 'wrn' : '') + '"><b>' + dd + ' días</b></span>' + (r.imp !== r.pend ? '<span>de ' + App.plata(r.imp) + '</span>' : '') + '</div></div>';
      }).join('');
    }).join('') + '</div>';
    html += '</section><p class="stamp">Datos de «Cobranzas a realizar - Datos». Días = desde la emisión hasta hoy. Actualizado ' + new Date(d.actualizado).toLocaleString('es-AR') + '.</p>';
    main.innerHTML = html;

    App.$$('#vtabs .chip, .row[data-v]', main).forEach(function (b) { b.onclick = function () { st.vend = b.dataset.v; pintar(main, d); window.scrollTo(0, 0); }; });
    var qi = $('#kq', main);
    qi.oninput = function () { st.q = qi.value; var pos = qi.selectionStart; pintar(main, d); var n = $('#kq', main); n.focus(); n.setSelectionRange(pos, pos); };
  }
})();
