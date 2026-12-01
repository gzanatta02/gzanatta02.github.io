/* Gastos por socio y sociedad */
(function () {
  'use strict';
  var esc = App.esc, $ = App.$;
  var st = { mes: null, ent: '', q: '', n: 120 };

  App.ruta('gastos', function (main, p, forzar) {
    App.cargar('gastos', 'gastos', function (d, g, err) {
      if (!d) return App.errorEn(main, err);
      pintar(main, d);
    }, { forzar: forzar });
  });

  var suma = function (l) { return l.reduce(function (a, r) { return a + r.importe; }, 0); };

  function filtroEnt(r) {
    if (!st.ent) return true;
    if (st.ent === '__socios') return r.tipo === 'Socio';
    if (st.ent === '__soc') return r.tipo === 'Sociedad';
    return r.asignado === st.ent;
  }

  function pintar(main, d) {
    var filas = d.filas || [];
    var meses = {}; filas.forEach(function (r) { meses[r.fecha.slice(0, 7)] = 1; });
    var lm = Object.keys(meses).sort().reverse();
    if (st.mes === null || (st.mes !== 'todo' && lm.indexOf(st.mes) < 0)) st.mes = lm[0] || 'todo';
    var ents = d.entidades || [];
    var socios = (App.meta.socios || []).filter(function (e) { return ents.indexOf(e) >= 0; });
    var socs = (App.meta.sociedades || []).filter(function (e) { return ents.indexOf(e) >= 0; });
    if (st.ent && st.ent.indexOf('__') !== 0 && ents.indexOf(st.ent) < 0) st.ent = '';

    var delMes = filas.filter(function (r) { return st.mes === 'todo' || r.fecha.slice(0, 7) === st.mes; });
    var sel = delMes.filter(filtroEnt);
    var q = App.norm(st.q);
    var lista = q ? sel.filter(function (r) { return App.norm(r.descripcion + ' ' + r.comprobante + ' ' + r.asignado + ' ' + r.caja).indexOf(q) >= 0; }) : sel;
    var edita = App.edita('gastos');

    var chips = '<button class="chip ' + (!st.ent ? 'on' : '') + '" data-e="">Todos</button>';
    if (socios.length && socs.length) chips += '<button class="chip ' + (st.ent === '__socios' ? 'on' : '') + '" data-e="__socios">Socios</button><button class="chip ' + (st.ent === '__soc' ? 'on' : '') + '" data-e="__soc">Sociedades</button>';
    if (ents.length > 1) chips += socios.concat(socs).map(function (e) { return '<button class="chip ' + (st.ent === e ? 'on' : '') + '" data-e="' + esc(e) + '">' + esc(App.titulo(e)) + '</button>'; }).join('');

    var html = '<div class="ph"><div><h1>Gastos</h1><div class="sub">Retiros de socios y gastos de cada sociedad</div></div>' +
      (edita ? '<div class="acts"><button class="btn" id="gnuevo">' + App.icono('mas2') + 'Nuevo gasto</button></div>' : '') + '</div>' +
      '<div class="tools"><select class="sel" id="gmes">' + lm.map(function (m) { return '<option value="' + m + '"' + (st.mes === m ? ' selected' : '') + '>' + App.titulo(App.nombreMes(m)) + '</option>'; }).join('') +
      '<option value="todo"' + (st.mes === 'todo' ? ' selected' : '') + '>Todos los meses</option></select>' +
      '<input class="search" id="gq" type="search" placeholder="Buscar descripción o comprobante" value="' + esc(st.q) + '"></div>' +
      '<div class="chips" id="gents">' + chips + '</div>';

    var tS = suma(sel.filter(function (r) { return r.tipo === 'Socio'; })), tC = suma(sel.filter(function (r) { return r.tipo === 'Sociedad'; }));
    html += '<div class="kpis"><div class="kpi"><div class="l">Total ' + (st.mes === 'todo' ? 'acumulado' : App.nombreMes(st.mes)) + '</div><div class="v">' + App.plata(suma(sel)) + '</div><div class="s">' + sel.length + ' movimientos</div></div>' +
      (socios.length ? '<div class="kpi"><div class="l">Retiros de socios</div><div class="v">' + App.plata(tS) + '</div></div>' : '') +
      (socs.length ? '<div class="kpi"><div class="l">Gastos de sociedades</div><div class="v">' + App.plata(tC) + '</div></div>' : '') + '</div>';

    // Totales por socio / sociedad
    var porEnt = {}; delMes.forEach(function (r) { porEnt[r.asignado] = (porEnt[r.asignado] || 0) + r.importe; });
    var orden = socios.concat(socs).filter(function (e) { return porEnt[e]; }).sort(function (a, b) { return porEnt[b] - porEnt[a]; });
    var max = orden.reduce(function (m, e) { return Math.max(m, Math.abs(porEnt[e])); }, 0) || 1;
    if (orden.length > 1) {
      html += '<section><h2>Por socio y sociedad</h2><div class="card bars">' + orden.map(function (e) {
        var esSocio = socios.indexOf(e) >= 0;
        return '<div class="bar click ' + (esSocio ? 'socio' : '') + (st.ent === e ? ' sel' : '') + '" data-e="' + esc(e) + '"><div class="bl"><span>' + esc(App.titulo(e)) + ' <span class="tag">' + (esSocio ? 'socio' : 'sociedad') + '</span></span><b>' + App.plata(porEnt[e], 0) + '</b></div><div class="bt"><span style="width:' + Math.max(2, Math.abs(porEnt[e]) / max * 100) + '%"></span></div></div>';
      }).join('') + '</div></section>';
    }

    // Evolución mensual del filtro elegido
    var mm = lm.slice(0, 8).reverse();
    if (mm.length > 1) {
      var porMes = mm.map(function (m) { return suma(filas.filter(function (r) { return r.fecha.slice(0, 7) === m && filtroEnt(r); })); });
      var mx = porMes.reduce(function (a, v) { return Math.max(a, Math.abs(v)); }, 0) || 1;
      html += '<section><h2>Evolución mensual' + (st.ent ? ' — ' + esc(st.ent === '__socios' ? 'socios' : st.ent === '__soc' ? 'sociedades' : App.titulo(st.ent)) : '') + '</h2><div class="card bars">' + mm.map(function (m, i) {
        return '<div class="bar click' + (st.mes === m ? ' sel' : '') + '" data-m="' + m + '"><div class="bl"><span>' + App.titulo(App.nombreMes(m)) + '</span><b>' + App.plata(porMes[i], 0) + '</b></div><div class="bt"><span style="width:' + Math.max(2, Math.abs(porMes[i]) / mx * 100) + '%"></span></div></div>';
      }).join('') + '</div></section>';
    }

    // Movimientos
    var ord = lista.slice().sort(function (a, b) { return b.fecha.localeCompare(a.fecha) || Number(b.id) - Number(a.id); });
    html += '<section><h2>Movimientos</h2>';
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
    App.$$('[data-e]', main).forEach(function (b) { b.onclick = function () { st.ent = st.ent === b.dataset.e && b.classList.contains('bar') ? '' : b.dataset.e; st.n = 120; pintar(main, d); }; });
    App.$$('.bar[data-m]', main).forEach(function (b) { b.onclick = function () { st.mes = b.dataset.m; pintar(main, d); }; });
    var qi = $('#gq', main);
    qi.oninput = function () { st.q = qi.value; var pos = qi.selectionStart; pintar(main, d); var n = $('#gq', main); n.focus(); n.setSelectionRange(pos, pos); };
    var bm = $('#gmas', main); if (bm) bm.onclick = function () { st.n += 200; pintar(main, d); };
    if (edita) {
      $('#gnuevo', main).onclick = function () { form(null, d, main); };
      App.$$('.row[data-id]', main).forEach(function (r) {
        r.onclick = function () { form(filas.filter(function (x) { return x.id === r.dataset.id; })[0], d, main); };
      });
    }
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
