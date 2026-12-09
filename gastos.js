/* Gastos por socio y sociedad: gráficos, ficha por socio/sociedad, informe PDF y Excel */
(function () {
  'use strict';
  var esperar = App.demorar(function (f) { f(); }, 250);
  var esc = App.esc, $ = App.$;
  var st = { mes: null, ent: '', q: '', n: 120 };
  var COL = ['#5cae84', '#7fb1d6', '#e39d7c', '#a593d4', '#d4b65a', '#58b1aa', '#9aaa86', '#d98aa6', '#8fa3bf', '#c9a27e'];
  var C_SOCIO = '#1d4e89', C_SOC = '#1b9aaa';

  App.ruta('gastos', function (main, p, forzar) {
    App.cargar('gastos', 'gastos', function (d, g, err) {
      if (!d) return App.errorEn(main, err);
      pintar(main, d);
    }, { forzar: forzar });
  });

  var suma = function (l) { return l.reduce(function (a, r) { return a + r.importe; }, 0); };
  var iniciales = function (e) { return e.replace(/^PEÑA\s+/, '').slice(0, 2); };
  var pct = function (a, b) { return b ? (a / b * 100).toLocaleString('es-AR', { maximumFractionDigits: 1 }) + ' %' : '—'; };

  function filtroEnt(r) {
    if (!st.ent) return true;
    if (st.ent === '__socios') return r.tipo === 'Socio';
    if (st.ent === '__soc') return r.tipo === 'Sociedad';
    return r.asignado === st.ent;
  }
  function etiquetaPer() { return st.mes === 'todo' ? 'todos los meses' : App.nombreMes(st.mes); }

  /* ---------- gráficos SVG ---------- */
  function dona(partes, total, centro) {
    var R = 90, r = 58, cx = 100, cy = 100, a0 = -Math.PI / 2, svg = '';
    var pos = partes.filter(function (p) { return p.v > 0; }), tot = pos.reduce(function (a, p) { return a + p.v; }, 0) || 1;
    if (pos.length === 1) svg = '<circle cx="100" cy="100" r="' + (R + r) / 2 + '" fill="none" stroke="' + pos[0].c + '" stroke-width="' + (R - r) + '"/>';
    else pos.forEach(function (p) {
      var a1 = a0 + p.v / tot * Math.PI * 2, big = a1 - a0 > Math.PI ? 1 : 0;
      var P = function (rad, a) { return (cx + rad * Math.cos(a)).toFixed(2) + ' ' + (cy + rad * Math.sin(a)).toFixed(2); };
      svg += '<path d="M' + P(R, a0) + ' A' + R + ' ' + R + ' 0 ' + big + ' 1 ' + P(R, a1) + ' L' + P(r, a1) + ' A' + r + ' ' + r + ' 0 ' + big + ' 0 ' + P(r, a0) + 'Z" fill="' + p.c + '" stroke="#fff" stroke-width="1.5"><title>' + esc(p.n) + ': ' + App.plata(p.v, 0) + '</title></path>';
      a0 = a1;
    });
    return '<div class="donawrap"><svg viewBox="0 0 200 200" class="dona">' + svg + '</svg><div class="donac"><span>' + esc(centro || 'Total') + '</span><b>' + App.plataCorta(total) + '</b></div></div>';
  }

  function barrasMes(meses, series) {
    // series: [{n, c, v:[...]}] apiladas
    var W = 640, H = 220, pl = 8, pb = 26, pt = 18, n = meses.length;
    var tot = meses.map(function (_, i) { return series.reduce(function (a, s) { return a + Math.max(0, s.v[i]); }, 0); });
    var max = Math.max.apply(null, tot.concat([1]));
    var bw = (W - pl * 2) / n, g = '';
    meses.forEach(function (m, i) {
      var x = pl + i * bw + bw * 0.18, w = bw * 0.64, y = H - pb;
      series.forEach(function (s) {
        var h = Math.max(0, s.v[i]) / max * (H - pb - pt);
        if (h > 0) g += '<rect x="' + x.toFixed(1) + '" y="' + (y - h).toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + h.toFixed(1) + '" rx="3" fill="' + s.c + '"><title>' + esc(App.titulo(App.nombreMes(m))) + ' · ' + esc(s.n) + ': ' + App.plata(s.v[i], 0) + '</title></rect>';
        y -= h;
      });
      g += '<text x="' + (x + w / 2).toFixed(1) + '" y="' + (y - 5).toFixed(1) + '" text-anchor="middle" class="gv">' + App.plataCorta(tot[i]).replace('$ ', '') + '</text>';
      g += '<text x="' + (x + w / 2).toFixed(1) + '" y="' + (H - 8) + '" text-anchor="middle" class="gl' + (m === st.mes ? ' sel' : '') + '">' + App.nombreMesCorto(m) + '</text>';
      g += '<rect x="' + (pl + i * bw).toFixed(1) + '" y="0" width="' + bw.toFixed(1) + '" height="' + H + '" fill="transparent" class="hit" data-m="' + m + '"/>';
    });
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" class="gbar">' + g + '</svg>';
  }

  function calor(ents, meses, filas) {
    var val = {}, max = 0;
    filas.forEach(function (r) { var k = r.asignado + '|' + r.fecha.slice(0, 7); val[k] = (val[k] || 0) + r.importe; });
    ents.forEach(function (e) { meses.forEach(function (m) { max = Math.max(max, Math.abs(val[e + '|' + m] || 0)); }); });
    var html = '<div class="scrollx"><table class="heat"><thead><tr><th></th>' + meses.map(function (m) { return '<th>' + App.nombreMesCorto(m) + '</th>'; }).join('') + '<th>Total</th></tr></thead><tbody>';
    ents.forEach(function (e) {
      var t = 0, socio = e.indexOf('PEÑA') === 0;
      html += '<tr data-e="' + esc(e) + '"><td class="hn"><span class="av ' + (socio ? 's' : 'c') + '">' + esc(iniciales(e)) + '</span>' + esc(App.titulo(e)) + '</td>' + meses.map(function (m) {
        var v = val[e + '|' + m] || 0; t += v;
        var a = max ? Math.min(1, Math.abs(v) / max) : 0;
        return '<td class="' + (v ? '' : 'z') + (m === st.mes ? ' on' : '') + '" style="background:rgba(' + (socio ? '29,78,137' : '27,154,170') + ',' + (0.06 + a * 0.55).toFixed(2) + ')">' + (v ? App.plataCorta(v).replace('$ ', '') : '–') + '</td>';
      }).join('') + '<td class="tt">' + App.plataCorta(t).replace('$ ', '') + '</td></tr>';
    });
    return html + '</tbody></table></div>';
  }

  /* ---------- pantalla ---------- */
  function pintar(main, d) {
    var filas = d.filas || [];
    var meses = {}; filas.forEach(function (r) { meses[r.fecha.slice(0, 7)] = 1; });
    var lm = Object.keys(meses).sort().reverse();
    if (st.mes === null || (st.mes !== 'todo' && lm.indexOf(st.mes) < 0)) st.mes = lm[0] || 'todo';
    var ents = d.entidades || [];
    var socios = (App.meta.socios || []).filter(function (e) { return ents.indexOf(e) >= 0; });
    var socs = (App.meta.sociedades || []).filter(function (e) { return ents.indexOf(e) >= 0; });
    if (st.ent && st.ent.indexOf('__') !== 0 && ents.indexOf(st.ent) < 0) st.ent = '';
    var esFicha = st.ent && st.ent.indexOf('__') !== 0;

    var delMes = filas.filter(function (r) { return st.mes === 'todo' || r.fecha.slice(0, 7) === st.mes; });
    var sel = delMes.filter(filtroEnt);
    var q = App.norm(st.q);
    var lista = q ? sel.filter(function (r) { return App.norm(r.descripcion + ' ' + r.comprobante + ' ' + r.asignado + ' ' + r.caja).indexOf(q) >= 0; }) : sel;
    var edita = App.edita('gastos');
    var totMes = suma(delMes);

    var chips = '<button class="chip ' + (!st.ent ? 'on' : '') + '" data-e="">Todos</button>';
    if (socios.length && socs.length) chips += '<button class="chip ' + (st.ent === '__socios' ? 'on' : '') + '" data-e="__socios">Socios</button><button class="chip ' + (st.ent === '__soc' ? 'on' : '') + '" data-e="__soc">Sociedades</button>';
    if (ents.length > 1) chips += socios.concat(socs).map(function (e) { return '<button class="chip ' + (st.ent === e ? 'on' : '') + '" data-e="' + esc(e) + '">' + esc(App.titulo(e)) + '</button>'; }).join('');

    var html = '<div class="ph"><div><h1>Gastos</h1><div class="sub">Retiros de socios y gastos de cada sociedad</div></div><div class="acts">' +
      '<button class="btn sec sm" id="ginf">' + App.icono('imprimir') + 'Informe</button><button class="btn sec sm" id="gxls">Excel</button>' +
      (edita ? '<button class="btn sm" id="gnuevo">' + App.icono('mas2') + 'Nuevo gasto</button>' : '') + '</div></div>' +
      '<div class="tools"><select class="sel" id="gmes">' + lm.map(function (m) { return '<option value="' + m + '"' + (st.mes === m ? ' selected' : '') + '>' + App.titulo(App.nombreMes(m)) + '</option>'; }).join('') +
      '<option value="todo"' + (st.mes === 'todo' ? ' selected' : '') + '>Todos los meses</option></select>' +
      '<input class="search" id="gq" type="search" placeholder="Buscar descripción o comprobante" value="' + esc(st.q) + '"></div>' +
      '<div class="chips" id="gents">' + chips + '</div>';

    if (esFicha) html += ficha(st.ent, delMes, filas, lm, totMes, socios.indexOf(st.ent) >= 0);
    else {
      var tS = suma(sel.filter(function (r) { return r.tipo === 'Socio'; })), tC = suma(sel.filter(function (r) { return r.tipo === 'Sociedad'; }));
      var t = suma(sel);
      html += '<div class="kpis"><div class="kpi"><div class="l">Total ' + esc(etiquetaPer()) + '</div><div class="v">' + App.plata(t) + '</div><div class="s">' + sel.length + ' movimientos</div></div>' +
        (socios.length ? '<div class="kpi"><div class="l">Socios (Peña)</div><div class="v">' + App.plata(tS) + '</div><div class="meter"><i style="width:' + (t ? tS / t * 100 : 0) + '%;background:' + C_SOCIO + '"></i></div><div class="s">' + pct(tS, t) + ' del total</div></div>' : '') +
        (socs.length ? '<div class="kpi"><div class="l">Sociedades</div><div class="v">' + App.plata(tC) + '</div><div class="meter"><i style="width:' + (t ? tC / t * 100 : 0) + '%;background:' + C_SOC + '"></i></div><div class="s">' + pct(tC, t) + ' del total</div></div>' : '') + '</div>';

      // Dona + ranking
      var porEnt = {}; delMes.filter(filtroEnt).forEach(function (r) { porEnt[r.asignado] = (porEnt[r.asignado] || 0) + r.importe; });
      var orden = socios.concat(socs).filter(function (e) { return porEnt[e]; }).sort(function (a, b) { return porEnt[b] - porEnt[a]; });
      if (orden.length > 1) {
        var partes = orden.map(function (e, i) { return { n: App.titulo(e), v: porEnt[e], c: COL[i % COL.length] }; });
        html += '<section><h2>Quién se llevó qué</h2><div class="card pad reparto">' + dona(partes, t, etiquetaPer()) + '<div class="rank">' + orden.map(function (e, i) {
          var socio = socios.indexOf(e) >= 0;
          return '<button class="ri" data-e="' + esc(e) + '"><i style="background:' + COL[i % COL.length] + '"></i><span class="av ' + (socio ? 's' : 'c') + '">' + esc(iniciales(e)) + '</span><span class="nm">' + esc(App.titulo(e)) + '<small>' + (socio ? 'socio' : 'sociedad') + '</small></span><span class="pc">' + pct(porEnt[e], t) + '</span><span class="am">' + App.plata(porEnt[e], 0) + '</span></button>';
        }).join('') + '</div></div></section>';
      }

      // Barras por mes apiladas
      var mm = lm.slice(0, 10).reverse();
      if (mm.length > 1) {
        var ser = [];
        if (socios.length && st.ent !== '__soc') ser.push({ n: 'Socios', c: C_SOCIO, v: mm.map(function (m) { return suma(filas.filter(function (r) { return r.fecha.slice(0, 7) === m && r.tipo === 'Socio' && filtroEnt(r); })); }) });
        if (socs.length && st.ent !== '__socios') ser.push({ n: 'Sociedades', c: C_SOC, v: mm.map(function (m) { return suma(filas.filter(function (r) { return r.fecha.slice(0, 7) === m && r.tipo === 'Sociedad' && filtroEnt(r); })); }) });
        html += '<section><h2>Mes a mes</h2><div class="card pad"><div class="leg">' + ser.map(function (s) { return '<span><i style="background:' + s.c + '"></i>' + s.n + '</span>'; }).join('') + '<span class="hint">Tocá un mes para verlo</span></div>' + barrasMes(mm, ser) + '</div></section>';
      }

      // Mapa de calor
      var entsH = socios.concat(socs).filter(function (e) { return filas.some(function (r) { return r.asignado === e && filtroEnt(r); }); });
      if (entsH.length > 1 && mm.length > 1) html += '<section><h2>Mapa por mes</h2><div class="card pad">' + calor(entsH, mm, filas.filter(filtroEnt)) + '<p class="hint">Más intenso = más gasto ese mes. Tocá un nombre para ver su ficha.</p></div></section>';
    }

    // Movimientos
    var ord = lista.slice().sort(function (a, b) { return b.fecha.localeCompare(a.fecha) || Number(b.id) - Number(a.id); });
    html += '<section><h2>Movimientos' + (esFicha ? ' de ' + esc(App.titulo(st.ent)) : '') + '</h2>';
    if (!ord.length) html += '<div class="card empty">No hay movimientos para este filtro.</div>';
    else {
      html += '<div class="card list">' + ord.slice(0, st.n).map(function (r) {
        return '<div class="row' + (edita ? ' click' : '') + '" data-id="' + esc(r.id) + '"><div class="t">' + esc(r.descripcion) + '</div><div class="a ' + (r.importe < 0 ? 'pos' : '') + '">' + App.plata(r.importe) + '</div>' +
          '<div class="m"><span>' + App.fecha(r.fecha) + '</span><span class="tag ' + (r.tipo === 'Socio' ? 'a' : '') + '">' + esc(App.titulo(r.asignado)) + '</span><span>' + esc(r.caja) + '</span>' + (r.comprobante ? '<span>' + esc(r.comprobante) + '</span>' : '') + '</div></div>';
      }).join('') + '</div>';
      if (ord.length > st.n) html += '<div class="more"><button class="btn sec sm" id="gmas">Ver más (' + (ord.length - st.n) + ')</button></div>';
    }
    html += '</section><p class="stamp">Datos de «UNITUR App - Datos», pestaña Gastos. Los importes negativos son anulaciones. Actualizado ' + new Date(d.actualizado).toLocaleString('es-AR') + '.</p>';
    main.innerHTML = html;

    $('#gmes', main).onchange = function (e) { st.mes = e.target.value; st.n = 120; pintar(main, d); };
    App.$$('[data-e]', main).forEach(function (b) { b.onclick = function () { st.ent = b.dataset.e; st.n = 120; pintar(main, d); window.scrollTo(0, 0); }; });
    App.$$('[data-m]', main).forEach(function (b) { b.onclick = function () { st.mes = b.dataset.m; pintar(main, d); }; });
    var qi = $('#gq', main);
    qi.oninput = function () { st.q = qi.value; esperar(function () { var pos = qi.selectionStart; pintar(main, d); var n = $('#gq', main); n.focus(); n.setSelectionRange(pos, pos); }); };
    var bm = $('#gmas', main); if (bm) bm.onclick = function () { st.n += 200; pintar(main, d); };
    // Informes con el mismo formato que el artefacto «Gastos por socio y sociedad» (gastos-informes.js)
    var paraInforme = function () { return filas.filter(function (r) { return st.ent === '__socios' ? r.tipo === 'Socio' : st.ent === '__soc' ? r.tipo === 'Sociedad' : true; }); };
    var perInf = st.mes === 'todo' ? '' : st.mes, entInf = st.ent && st.ent.indexOf('__') !== 0 ? st.ent : '';
    $('#ginf', main).onclick = function (ev) { App.GastosInformes.pdf(paraInforme(), perInf, entInf, ev.currentTarget); };
    $('#gxls', main).onclick = function (ev) { App.GastosInformes.excel(paraInforme(), perInf, ev.currentTarget); };
    if (edita) {
      $('#gnuevo', main).onclick = function () { form(null, d, main); };
      App.$$('.row[data-id]', main).forEach(function (r) {
        r.onclick = function () { form(filas.filter(function (x) { return x.id === r.dataset.id; })[0], d, main); };
      });
    }
  }

  function ficha(e, delMes, filas, lm, totMes, socio) {
    var mios = delMes.filter(function (r) { return r.asignado === e; });
    var t = suma(mios);
    var porCaja = {}; mios.forEach(function (r) { porCaja[r.caja || 'Sin caja'] = (porCaja[r.caja || 'Sin caja'] || 0) + r.importe; });
    var cajas = Object.keys(porCaja).sort(function (a, b) { return porCaja[b] - porCaja[a]; });
    var maxC = cajas.reduce(function (m, c) { return Math.max(m, Math.abs(porCaja[c])); }, 0) || 1;
    var mm = lm.slice(0, 10).reverse();
    var serie = [{ n: App.titulo(e), c: socio ? C_SOCIO : C_SOC, v: mm.map(function (m) { return suma(filas.filter(function (r) { return r.asignado === e && r.fecha.slice(0, 7) === m; })); }) }];
    var prom = mm.length ? serie[0].v.reduce(function (a, v) { return a + v; }, 0) / mm.length : 0;
    return '<div class="card pad ficha"><span class="av big ' + (socio ? 's' : 'c') + '">' + esc(iniciales(e)) + '</span><div><h2 style="margin:0">' + esc(App.titulo(e)) + '</h2><div class="hint">' + (socio ? 'Socio' : 'Sociedad') + ' · ' + esc(etiquetaPer()) + '</div></div></div>' +
      '<div class="kpis"><div class="kpi"><div class="l">Gastos ' + esc(etiquetaPer()) + '</div><div class="v">' + App.plata(t) + '</div><div class="s">' + mios.length + ' movimientos</div></div>' +
      '<div class="kpi"><div class="l">Parte del total del período</div><div class="v">' + pct(t, totMes) + '</div><div class="s">de ' + App.plata(totMes, 0) + '</div></div>' +
      '<div class="kpi"><div class="l">Promedio mensual</div><div class="v">' + App.plata(prom, 0) + '</div><div class="s">últimos ' + mm.length + ' meses</div></div></div>' +
      (cajas.length ? '<section><h2>De qué caja salió</h2><div class="card bars">' + cajas.map(function (c) {
        return '<div class="bar"><div class="bl"><span>' + esc(c) + '</span><b>' + App.plata(porCaja[c], 0) + ' <small class="muted">' + pct(porCaja[c], t) + '</small></b></div><div class="bt"><span style="width:' + Math.max(2, Math.abs(porCaja[c]) / maxC * 100) + '%"></span></div></div>';
      }).join('') + '</div></section>' : '') +
      (mm.length > 1 ? '<section><h2>Mes a mes</h2><div class="card pad">' + barrasMes(mm, serie) + '</div></section>' : '');
  }

  /* ---------- informe PDF y Excel ---------- */
  function informe(delMes, socios, socs) {
    var t = suma(delMes);
    var ents = socios.concat(socs).filter(function (e) { return delMes.some(function (r) { return r.asignado === e; }); });
    var tS = suma(delMes.filter(function (r) { return r.tipo === 'Socio'; })), tC = t - tS;
    var html = '<div class="pr-kpis"><div class="d"><span>Total</span><b>' + App.plata(t) + '</b></div><div><span>Socios</span><b>' + App.plata(tS) + '</b></div><div><span>Sociedades</span><b>' + App.plata(tC) + '</b></div><div><span>Movimientos</span><b>' + delMes.length + '</b></div></div>' +
      '<div class="pr-h2">Resumen por socio y sociedad</div>' + App.tablaPrint([{ t: 'Socio / sociedad' }, { t: 'Tipo' }, { t: 'Movim.', r: 1 }, { t: '% del total', r: 1 }, { t: 'Importe', r: 1 }],
        ents.map(function (e) { var x = delMes.filter(function (r) { return r.asignado === e; }); return [esc(App.titulo(e)), socios.indexOf(e) >= 0 ? 'Socio' : 'Sociedad', x.length, pct(suma(x), t), App.plata(suma(x))]; })
          .concat([['TOTAL', '', delMes.length, '100 %', App.plata(t)]]), ents.map(function () { return ''; }).concat(['tot']));
    ents.forEach(function (e) {
      var x = delMes.filter(function (r) { return r.asignado === e; }).sort(function (a, b) { return a.fecha.localeCompare(b.fecha); });
      html += '<div class="pr-h2 pr-break">' + esc(App.titulo(e)) + ' — ' + App.plata(suma(x)) + '</div>' + App.tablaPrint([{ t: 'Fecha' }, { t: 'Descripción' }, { t: 'Caja' }, { t: 'Comprobante' }, { t: 'Importe', r: 1 }],
        x.map(function (r) { return [App.fecha(r.fecha), esc(r.descripcion), esc(r.caja), esc(r.comprobante), App.plata(r.importe)]; }).concat([['', 'Total', '', '', App.plata(suma(x))]]), x.map(function () { return ''; }).concat(['tot']));
    });
    App.imprimir('Gastos por socio y sociedad', App.titulo(etiquetaPer()), html);
  }
  function excel(delMes, socios, socs) {
    var t = suma(delMes);
    var ents = socios.concat(socs).filter(function (e) { return delMes.some(function (r) { return r.asignado === e; }); });
    var hojas = [{ nombre: 'Resumen', filas: [['Socio / sociedad', 'Tipo', 'Movimientos', '% del total', 'Importe']].concat(ents.map(function (e) {
      var x = delMes.filter(function (r) { return r.asignado === e; }); return [App.titulo(e), socios.indexOf(e) >= 0 ? 'Socio' : 'Sociedad', x.length, t ? Math.round(suma(x) / t * 10000) / 10000 : 0, suma(x)];
    })).concat([['TOTAL', '', delMes.length, 1, t]]) }];
    ents.forEach(function (e) {
      var x = delMes.filter(function (r) { return r.asignado === e; }).sort(function (a, b) { return a.fecha.localeCompare(b.fecha); });
      hojas.push({ nombre: App.titulo(e), filas: [['Fecha', 'Descripción', 'Caja', 'Comprobante', 'Importe']].concat(x.map(function (r) { return [App.fecha(r.fecha), r.descripcion, r.caja, r.comprobante, r.importe]; })).concat([['', 'Total', '', '', suma(x)]]) });
    });
    App.excel('Gastos ' + etiquetaPer(), hojas);
  }

  function form(g, d, main) {
    var ents = d.entidades || [];
    var cajas = App.meta.cajasGasto || [];
    var v = g || { fecha: App.hoyISO(), asignado: st.ent && st.ent.indexOf('__') !== 0 ? st.ent : '', descripcion: '', importe: '', caja: 'Mercado Pago', comprobante: '' };
    var cuerpo = '<form id="gf"><div class="err" id="gerr" hidden></div>' +
      '<div class="grid2"><label class="fld">Fecha<input name="fecha" type="date" required value="' + esc(v.fecha) + '"></label>' +
      '<label class="fld">Importe<input name="importe" inputmode="decimal" required placeholder="Ej: 150000,50" value="' + (v.importe !== '' ? esc(String(v.importe).replace('.', ',')) : '') + '"></label></div>' +
      '<label class="fld">Socio o sociedad<select name="asignado" required><option value="">Elegí…</option>' +
      '<optgroup label="Socios">' + (App.meta.socios || []).filter(function (e) { return ents.indexOf(e) >= 0; }).map(function (e) { return '<option' + (v.asignado === e ? ' selected' : '') + '>' + esc(e) + '</option>'; }).join('') + '</optgroup>' +
      '<optgroup label="Sociedades">' + (App.meta.sociedades || []).filter(function (e) { return ents.indexOf(e) >= 0; }).map(function (e) { return '<option' + (v.asignado === e ? ' selected' : '') + '>' + esc(e) + '</option>'; }).join('') + '</optgroup></select></label>' +
      '<label class="fld">Descripción<input name="descripcion" required maxlength="120" value="' + esc(v.descripcion) + '"></label>' +
      '<div class="grid2"><label class="fld">Caja<select name="caja">' + cajas.map(function (c) { return '<option' + (v.caja === c ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join('') + '</select></label>' +
      '<label class="fld">Comprobante<input name="comprobante" value="' + esc(v.comprobante) + '"></label></div>' +
      '<p class="hint">Para anular un movimiento cargá el mismo importe en negativo, o borralo.</p></form>';
    var botones = [];
    if (g) botones.push({ texto: 'Borrar', clase: 'danger', accion: function (cerrar) {
      App.confirmar('Borrar gasto', '¿Borrar «' + esc(g.descripcion) + '» por ' + App.plata(g.importe) + '? No se puede deshacer.', 'Borrar', 'danger').then(function (si) {
        if (!si) return;
        App.api('gastos.borrar', { id: g.id }).then(function () { cerrar(); App.toast('Gasto borrado.'); App.datos.gastos = null; App.datos.resumen = null; App.ir(true); }).catch(function (e) { App.toast(e.message, true); });
      });
    } });
    botones.push({ texto: 'Cancelar', clase: 'ghost' });
    botones.push({ texto: 'Guardar', accion: function (cerrar, el, bt) {
      var f = $('#gf', el), er = $('#gerr', el);
      if (!f.reportValidity()) return;
      var imp = String(f.importe.value).trim();
      imp = imp.indexOf(',') >= 0 ? imp.replace(/\./g, '').replace(',', '.') : imp;
      if (!isFinite(Number(imp)) || Number(imp) === 0) { er.hidden = false; er.textContent = 'El importe no es válido.'; return; }
      bt.disabled = true;
      App.api('gastos.guardar', { gasto: { id: g ? g.id : '', fecha: f.fecha.value, importe: Number(imp), asignado: f.asignado.value, descripcion: f.descripcion.value, caja: f.caja.value, comprobante: f.comprobante.value } })
        .then(function () { cerrar(); st.mes = f.fecha.value.slice(0, 7); st.q = ''; App.toast(g ? 'Gasto actualizado.' : 'Gasto cargado.'); App.datos.gastos = null; App.datos.resumen = null; App.ir(true); })
        .catch(function (e) { er.hidden = false; er.textContent = e.message; bt.disabled = false; });
    } });
    App.modal({ titulo: g ? 'Editar gasto' : 'Nuevo gasto', cuerpo: cuerpo, botones: botones });
  }
})();
