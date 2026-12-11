/* Cobranzas a realizar */
(function () {
  'use strict';
  var esperar = App.demorar(function (f) { f(); }, 250);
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

  function grupos(l) {
    var porCli = {};
    l.forEach(function (r) { var k = r.cod + '|' + r.razon; (porCli[k] = porCli[k] || []).push(r); });
    return Object.keys(porCli).map(function (k) { return porCli[k].sort(function (a, b) { return a.emi.localeCompare(b.emi); }); })
      .sort(function (a, b) { return a[0].emi.localeCompare(b[0].emi); });
  }
  function venc(r) { if (r.venc) return r.venc; var d = new Date(r.emi + 'T00:00:00'); d.setDate(d.getDate() + 30); return d.toISOString().slice(0, 10); }

  function excel(filas, vends) {
    var res = [['Vendedor', 'Comprobantes', 'Importe facturado', 'Saldo pendiente', 'Saldo +30 días', '% +30 días']];
    vends.forEach(function (v) { var x = filas.filter(function (r) { return r.vend === v; }), sal = suma(x, 'pend'), sv = suma(x.filter(viejo), 'pend'); res.push([v, x.length, suma(x, 'imp'), sal, sv, sal ? Math.round(sv / sal * 100) / 100 : 0]); });
    res.push(['TOTAL', filas.length, suma(filas, 'imp'), suma(filas, 'pend'), suma(filas.filter(viejo), 'pend'), '']);
    var hojas = [{ nombre: 'Resumen', filas: res }];
    vends.forEach(function (v) {
      var f = [['Cliente', 'Código', 'Comprobante', 'Emisión', 'Vencimiento', 'Días', 'Importe facturado', 'Saldo pendiente']];
      grupos(filas.filter(function (r) { return r.vend === v; })).forEach(function (g) {
        g.forEach(function (r) { f.push([r.razon, r.cod, r.comp, App.fecha(r.emi), App.fecha(venc(r)), App.dias(r.emi), r.imp, r.pend]); });
        f.push(['Subtotal ' + g[0].razon, '', '', '', '', '', suma(g, 'imp'), suma(g, 'pend')]);
      });
      hojas.push({ nombre: v, filas: f });
    });
    App.excel('Cobranzas ' + App.fecha(App.hoyISO()).replace(/\//g, '-'), hojas);
  }

  function pdf(sel, vend) {
    var vends = []; sel.forEach(function (r) { if (vends.indexOf(r.vend) < 0) vends.push(r.vend); }); vends.sort();
    var old = sel.filter(viejo);
    var html = '<div class="pr-kpis"><div><span>Comprobantes</span><b>' + sel.length + '</b></div><div><span>Saldo a cobrar</span><b>' + App.plata(suma(sel, 'pend')) + '</b></div><div class="w"><span>Saldo +30 días (' + old.length + ')</span><b>' + App.plata(suma(old, 'pend')) + '</b></div></div>';
    if (!vend) {
      html += '<div class="pr-h2">Resumen por vendedor</div>' + App.tablaPrint([{ t: 'Vendedor' }, { t: 'Comprob.', r: 1 }, { t: 'Facturado', r: 1 }, { t: 'Pendiente', r: 1 }, { t: '+30 días', r: 1 }],
        vends.map(function (v) { var x = sel.filter(function (r) { return r.vend === v; }); return [esc(v), x.length, App.plata(suma(x, 'imp')), App.plata(suma(x, 'pend')), App.plata(suma(x.filter(viejo), 'pend'))]; })
          .concat([['TOTAL', sel.length, App.plata(suma(sel, 'imp')), App.plata(suma(sel, 'pend')), App.plata(suma(old, 'pend'))]]), vends.map(function () { return ''; }).concat(['tot']));
    }
    vends.forEach(function (v, i) {
      var filas = [], cls = [];
      var x = sel.filter(function (r) { return r.vend === v; });
      grupos(x).forEach(function (g) {
        g.forEach(function (r) { filas.push([App.fecha(r.emi), App.fecha(venc(r)), App.dias(r.emi), esc(r.razon) + '<br><small>' + esc(r.cod + ' · ' + r.comp) + '</small>', App.plata(r.imp), App.plata(r.pend)]); cls.push(viejo(r) ? 'old' : ''); });
        filas.push(['', '', '', 'Subtotal ' + esc(g[0].razon), App.plata(suma(g, 'imp')), App.plata(suma(g, 'pend'))]); cls.push('sub');
      });
      filas.push(['', '', '', 'TOTAL ' + esc(v), App.plata(suma(x, 'imp')), App.plata(suma(x, 'pend'))]); cls.push('tot');
      html += '<div class="pr-h2' + (i || !vend ? ' pr-break' : '') + '">Vendedor: ' + esc(v) + '</div>' + App.tablaPrint([{ t: 'Emisión' }, { t: 'Vence' }, { t: 'Días', r: 1 }, { t: 'Cliente' }, { t: 'Facturado', r: 1 }, { t: 'Pendiente', r: 1 }], filas, cls);
    });
    html += '<p class="pr-note">Vencimiento = emisión + 30 días. Días = desde la emisión hasta hoy. Marcado en naranja: más de 30 días desde la emisión.</p>';
    App.imprimir('Cobranzas a realizar', vend ? 'Vendedor: ' + vend : 'Todos los vendedores', html);
  }

  /* ---------- ventanita con el detalle de la factura ---------- */
  function claveComp(c) { var s = String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, ''), m = s.match(/^([A-Z]*)(\d+)$/); if (!m) return s; var d = m[2]; return m[1] + '-' + (+d.slice(0, -8) || 0) + '-' + (+d.slice(-8)); }
  function detalleDeVentas(v, comp) {
    var k = claveComp(comp), f = v.fact || {};
    var cab = (f.comps || []).filter(function (c) { return claveComp(c[5]) === k; })[0];
    return { cab: cab ? { fecha: cab[0], cod: cab[1], razon: cab[2], vend: cab[3], tipo: cab[4], total: +cab[6] || 0 } : null, hasta: f.hasta || '',
      lineas: (f.lines || []).filter(function (l) { return claveComp(l[5]) === k; }).map(function (l) { return { art: l[2], cant: +l[3] || 0, imp: +l[4] || 0 }; }) };
  }
  function buscarDetalle(comp, key) {
    var pl = /^PL-/.test(key || '');
    if (!pl && App.datos.ventas && App.datos.ventas.fact) return Promise.resolve(detalleDeVentas(App.datos.ventas, comp));
    return App.api('cobranzas.factura', { comp: comp, key: key || '' }).then(function (r) { return r.datos; }, function (e) {
      if (!App.puede('ventas')) throw e;
      return App.api('ventas').then(function (r) { return detalleDeVentas(r.datos, comp); });
    });
  }
  function detalle(r) {
    if (!r) return;
    var o = viejo(r), dd = App.dias(r.emi);
    var cab = '<div class="fd-cab"><div class="fd-cli"><b>' + esc(r.razon) + '</b><span>' + esc(r.cod) + ' · ' + esc(App.titulo(r.vend)) + '</span></div>' +
      '<div class="fd-kp"><div><span>Emisión</span><b>' + App.fecha(r.emi) + '</b></div><div><span>Vence</span><b>' + App.fecha(venc(r)) + '</b></div><div class="' + (o ? 'w' : '') + '"><span>Días</span><b>' + dd + '</b></div></div>' +
      '<div class="fd-kp dos"><div><span>Facturado</span><b>' + App.plata(r.imp) + '</b></div><div class="pe"><span>Pendiente</span><b>' + App.plata(r.pend) + '</b></div></div></div>';
    var m = App.modal({ titulo: (/^PL-/.test(r.key || '') ? '' : 'Factura ') + r.comp, cuerpo: cab + '<div class="fd-det"><div class="spin"></div></div>', botones: [{ texto: 'Cerrar', clase: 'ghost' }] });
    m.el.classList.add('fd');
    buscarDetalle(r.comp, r.key).then(function (d) {
      var box = m.el.querySelector('.fd-det'); if (!box) return;
      if (!d || !d.lineas.length) {
        box.innerHTML = '<div class="fd-vacio">' + (d && d.cab ? 'Este comprobante no tiene artículos cargados en el detalle de facturación.' : 'Todavía no está el detalle de esta factura' + (d && d.hasta ? ' (el detalle de facturación llega hasta el ' + esc(d.hasta) + ')' : '') + '. Aparece cuando se actualicen los datos de ventas.') + '</div>';
        return;
      }
      var sum = d.lineas.reduce(function (a, l) { return a + l.imp; }, 0), u = d.lineas.reduce(function (a, l) { return a + l.cant; }, 0);
      var tot = d.cab ? d.cab.total : sum, dif = Math.round((tot - sum) * 100) / 100;
      box.innerHTML = '<div class="fd-h">Detalle <span>' + d.lineas.length + ' artículo' + (d.lineas.length > 1 ? 's' : '') + ' · ' + App.entero(u) + ' u.</span></div>' +
        d.lineas.map(function (l) {
          return '<div class="fd-l"><div class="a">' + esc(l.art) + (l.cant ? '<small>' + App.entero(l.cant) + (l.u ? ' ' + l.u : ' u.') + ' × ' + App.plata(l.imp / l.cant) + '</small>' : '') + '</div><div class="n">' + App.plata(l.imp) + '</div></div>';
        }).join('') +
        (Math.abs(dif) >= 1 ? '<div class="fd-l x"><div class="a">Impuestos y otros</div><div class="n">' + App.plata(dif) + '</div></div>' : '') +
        '<div class="fd-t"><span>Total del comprobante</span><b>' + App.plata(tot) + '</b></div>';
    }, function (e) {
      var box = m.el.querySelector('.fd-det'); if (box) box.innerHTML = '<div class="fd-vacio">No se pudo traer el detalle: ' + esc(e.message) + '</div>';
    });
  }

  App.verFactura = function (r) { detalle(r); };

  function pintar(main, d) {
    var filas = d.filas || [];
    var vends = []; filas.forEach(function (r) { if (vends.indexOf(r.vend) < 0) vends.push(r.vend); }); vends.sort();
    if (st.vend && vends.indexOf(st.vend) < 0) st.vend = '';
    var sel = filas.filter(function (r) { return !st.vend || r.vend === st.vend; });
    var q = App.norm(st.q);
    if (q) sel = sel.filter(function (r) { return App.norm(r.razon + ' ' + r.cod + ' ' + r.comp).indexOf(q) >= 0; });
    var old = sel.filter(viejo);
    var html = '<div class="ph"><div><h1>Cobranzas</h1><div class="sub">Facturas pendientes de cobro</div></div><div class="acts"><button class="btn sec sm" id="kxls">Excel</button><button class="btn sec sm" id="kpdf">' + App.icono('imprimir') + 'PDF' + (st.vend ? ' de ' + esc(App.titulo(st.vend)) : '') + '</button></div></div>' +
      '<div class="chips" id="vtabs"><button class="chip ' + (!st.vend ? 'on' : '') + '" data-v="">Todos</button>' + vends.map(function (v) { return '<button class="chip ' + (st.vend === v ? 'on' : '') + '" data-v="' + esc(v) + '">' + esc(App.titulo(v)) + '</button>'; }).join('') + '</div>' +
      '<div class="tools"><input class="search" id="kq" type="search" placeholder="Buscar cliente, código o comprobante" value="' + esc(st.q) + '"></div>' +
      '<div class="kpis"><div class="kpi"><div class="l">Saldo a cobrar</div><div class="v">' + App.plata(suma(sel, 'pend')) + '</div><div class="s">' + sel.length + ' comprobantes</div></div>' +
      '<div class="kpi w"><div class="l">Con más de 30 días</div><div class="v">' + App.plata(suma(old, 'pend')) + '</div><div class="s">' + old.length + ' comprobantes</div></div>' +
      '<div class="kpi"><div class="l">Facturado original</div><div class="v">' + App.plata(suma(sel, 'imp')) + '</div></div></div>';

    var pct = function (a, b) { return b ? Math.round(a / b * 100) : 0; };
    if (!st.vend && !q) {
      var totP = suma(filas, 'pend');
      html += '<section><h2 class="kb-h">Resumen por vendedor</h2><div class="card kb-res">' +
        '<div class="kb-rh"><span>Vendedor</span><span class="n">Comprob.</span><span class="n hide-s">Facturado</span><span class="n">Pendiente</span><span class="n">+30 días</span></div>' +
        vends.map(function (v, i) {
          var x = filas.filter(function (r) { return r.vend === v; }), sal = suma(x, 'pend'), sv = suma(x.filter(viejo), 'pend');
          return '<div class="kb-rr click" data-v="' + esc(v) + '"><span class="vn"><i class="dot c' + (i % 6) + '"></i>' + esc(App.titulo(v)) + '<em class="bar"><b style="width:' + pct(sal, totP) + '%"></b></em></span><span class="n">' + x.length + '</span><span class="n hide-s">' + App.plata(suma(x, 'imp')) + '</span><span class="n strong">' + App.plata(sal) + '</span><span class="n wrn">' + App.plata(sv) + '<small>' + pct(sv, sal) + ' %</small></span></div>';
        }).join('') +
        '<div class="kb-rr tot"><span class="vn">Total</span><span class="n">' + filas.length + '</span><span class="n hide-s">' + App.plata(suma(filas, 'imp')) + '</span><span class="n">' + App.plata(totP) + '</span><span class="n">' + App.plata(suma(filas.filter(viejo), 'pend')) + '</span></div></div></section>';
    }

    // detalle: por vendedor y, dentro, por cliente (igual que el reporte)
    var vSel = []; sel.forEach(function (r) { if (vSel.indexOf(r.vend) < 0) vSel.push(r.vend); }); vSel.sort();
    if (!sel.length) html += '<div class="card empty">No hay comprobantes para mostrar.</div>';
    vSel.forEach(function (v) {
      var x = sel.filter(function (r) { return r.vend === v; }), xo = x.filter(viejo);
      html += '<section class="kb-v"><div class="kb-vh"><h2>Vendedor: ' + esc(App.titulo(v)) + '</h2><div class="kb-vk"><span>' + x.length + ' comprob.</span><span>Pendiente <b>' + App.plata(suma(x, 'pend')) + '</b></span>' + (xo.length ? '<span class="wrn">+30 días <b>' + App.plata(suma(xo, 'pend')) + '</b></span>' : '') + '</div></div>' +
        '<div class="card kb-t"><div class="kb-th"><span>Emisión</span><span>Vence</span><span class="n">Días</span><span>Comprobante</span><span class="n">Facturado</span><span class="n">Pendiente</span></div>';
      grupos(x).forEach(function (g) {
        var sp = suma(g, 'pend'), si = suma(g, 'imp');
        html += '<div class="kb-cli"><div class="kb-ch"><span class="nm">' + esc(g[0].razon) + '</span><span class="cd">' + esc(g[0].cod) + ' · ' + g.length + ' comprobante' + (g.length > 1 ? 's' : '') + '</span></div>' +
          g.map(function (r) {
            var dd = App.dias(r.emi), o = viejo(r);
            return '<div class="kb-r' + (o ? ' old' : '') + '" data-comp="' + esc(r.key || r.comp) + '" title="Ver detalle de la factura"><span class="e">' + App.fecha(r.emi) + '</span><span class="vc"><small>vence </small>' + App.fecha(venc(r)) + '</span><span class="n d"><i class="pill' + (o ? ' w' : '') + '">' + dd + ' d</i></span><span class="cp">' + esc(r.comp) + '</span><span class="n fa"><small>de </small>' + App.plata(r.imp) + '</span><span class="n pe">' + App.plata(r.pend) + '</span></div>';
          }).join('') +
          '<div class="kb-sub"><span class="lb">Subtotal ' + esc(g[0].razon) + '</span><span class="n fa"><small>Facturado </small>' + App.plata(si) + '</span><span class="n pe"><small>Pendiente </small>' + App.plata(sp) + '</span></div></div>';
      });
      html += '<div class="kb-tot"><span class="lb">TOTAL ' + esc(v) + '</span><span class="n fa"><small>Facturado </small>' + App.plata(suma(x, 'imp')) + '</span><span class="n pe"><small>Pendiente </small>' + App.plata(suma(x, 'pend')) + '</span></div></div></section>';
    });
    html += '<p class="kb-note">Vencimiento = emisión + 30 días. Días = desde la emisión hasta hoy. Marcado en naranja: más de 30 días desde la emisión.</p>';
    html += '<p class="stamp">Datos de «Cobranzas a realizar - Datos». Actualizado ' + new Date(d.actualizado).toLocaleString('es-AR') + '.</p>';
    main.innerHTML = html;

    $('#kxls', main).onclick = function () { excel(filas, vends); };
    $('#kpdf', main).onclick = function () { pdf(sel, st.vend); };
    App.$$('#vtabs .chip, .kb-rr[data-v]', main).forEach(function (b) { b.onclick = function () { st.vend = b.dataset.v; pintar(main, d); window.scrollTo(0, 0); }; });
    App.$$('.kb-r[data-comp]', main).forEach(function (el) { el.onclick = function () { detalle(filas.filter(function (r) { return String(r.key || r.comp) === el.dataset.comp; })[0]); }; });
    var qi = $('#kq', main);
    qi.oninput = function () { st.q = qi.value; esperar(function () { var pos = qi.selectionStart; pintar(main, d); var n = $('#kq', main); n.focus(); n.setSelectionRange(pos, pos); }); };
  }
})();
