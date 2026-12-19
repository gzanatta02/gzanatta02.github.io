/* Pantallas de Ventas y Acuerdo Totals: arma cada vista del artefacto UNITUR (ventas.js) dentro de la app.
 * Rutas: #/ventas (consolidado), #/ventas/distribucion, #/ventas/internos, #/ventas/salon y #/totals. */
(function () {
  'use strict';
  var V = App.VENTAS, esc = App.esc;
  var REPORTES = 'https://drive.google.com/drive/folders/1eKiSH7r-1P3dJcrad_A_vYul6UvMuFEp';
  var SUB = { '': 'consolidado', distribucion: 'facturacion', internos: 'internos', salon: 'salon' };
  var RUTA = { consolidado: '#/ventas', facturacion: '#/ventas/distribucion', internos: '#/ventas/internos', salon: '#/ventas/salon', cobranzas: '#/cobranzas', totals: '#/totals', cajas: '#/cajas', ventas: '#/ventas' };
  var m = { ventas: null, vDatos: null, totals: null, tDatos: null };
  var VISTA = 'completa';
  try { VISTA = localStorage.getItem('unitur_vista') || 'completa'; } catch (e) { }

  /** Crea el contenedor aislado (Shadow DOM) con los estilos del artefacto y el html de la vista. */
  function montar(main, id, sec) {
    main.innerHTML = '';
    var h = document.createElement('div');
    h.className = 'arthost'; h.dataset.sec = sec;
    h.classList.toggle('resumida', VISTA === 'resumida');
    main.appendChild(h);
    var r = h.attachShadow({ mode: 'open' });
    var html = V.HTML[id].replace(/href="#(\w+)"/g, function (x, k) { return 'href="' + (RUTA[k] || '#/' + k) + '"'; });
    r.innerHTML = '<style>' + V.CSS + '</style>' + html;
    var vw = r.querySelector('.view'); vw.classList.add('on');
    return { host: h, root: r, view: vw };
  }

  /** Botones de la cabecera: vista resumida/completa, Excel y carpeta de reportes PDF (como en el artefacto). */
  function cabecera(t, xls, motor) {
    var ph = t.root.querySelector('.pagehead');
    var acts = document.createElement('div'); acts.className = 'phacts';
    acts.innerHTML = '<div class="vista"><button data-v="resumida">Resumida</button><button data-v="completa">Completa</button></div>' +
      '<button class="pdfbtn xlsbtn" data-x>Descargar Excel</button>' +
      '<a class="pdfbtn sm" href="' + REPORTES + '" target="_blank" rel="noopener">Reportes PDF</a>';
    ph.appendChild(acts);
    var pintarV = function () { App.$$('.vista button', acts).forEach(function (b) { b.classList.toggle('on', b.dataset.v === VISTA); }); };
    pintarV();
    App.$$('.vista button', acts).forEach(function (b) {
      b.onclick = function () { VISTA = b.dataset.v; try { localStorage.setItem('unitur_vista', VISTA); } catch (e) { } t.host.classList.toggle('resumida', VISTA === 'resumida'); pintarV(); };
    });
    acts.querySelector('[data-x]').onclick = function (e) { V.excel(function () { return motor.xls[xls](false); }, e.currentTarget); };
  }

  /** Navegación de Ventas en dos niveles, igual que el artefacto (Facturación / Cobranzas a realizar). */
  function subnav(t, id) {
    var sn = t.root.querySelector('.subnav'); if (!sn) return;
    sn.innerHTML = '<a href="#/ventas" class="on">Facturación</a>' + (App.puede('cobranzas') ? '<a href="#/cobranzas">Cobranzas a realizar</a>' : '');
    var s2 = document.createElement('div'); s2.className = 'subnav2';
    var cur = id === 'internos' ? 'facturacion' : id;
    s2.innerHTML = [['consolidado', 'Consolidado'], ['facturacion', 'Distribución'], ['salon', 'Salón']].map(function (x) { return '<a href="' + RUTA[x[0]] + '" class="' + (cur === x[0] ? 'on' : '') + '">' + x[1] + '</a>'; }).join('');
    sn.after(s2);
  }

  function sello(t, d) {
    var p = document.createElement('p'); p.className = 'stamp';
    var f = d.actualizado ? new Date(d.actualizado) : null, cuando = f && !isNaN(f) ? f.toLocaleString('es-AR', { dateStyle: 'short', timeStyle: 'short' }) : '';
    p.textContent = (d.fact ? (d.fact.planillas ? 'Facturación de distribución al ' + d.fact.hasta + ' (Tango hasta el ' + d.fact.hastaTango + ' + ' + d.fact.planillas + ' planillas de carga tildadas como facturadas)' : 'Facturación de Tango al ' + d.fact.hasta) + ', salón al ' + d.sal.hasta + '. ' : '') + (cuando ? 'Datos actualizados el ' + cuando + ' ' : 'Datos ') + '(los actualiza la tarea automática de cada noche).';
    t.view.appendChild(p);
  }

  App.ruta('ventas', function (main, params, forzar) {
    var id = SUB[params[0] || ''] || 'consolidado';
    App.cargar('ventas', 'ventas', function (d, guardado, err) {
      if (!d) return App.errorEn(main, err);
      if (m.vDatos !== d) { m.ventas = V.motorVentas(d.fact, d.sal); m.vDatos = d; }
      var t = montar(main, id, 'fact');
      m.ventas.raiz(t.root);
      subnav(t, id);
      cabecera(t, id, m.ventas);
      if (id === 'internos' && d.internosPend) {
        var b = t.root.querySelector('.banner.pv');
        if (b) b.innerHTML = b.innerHTML.replace(/En Tango figura con .*? sin cobrar en \d+ facturas?(, que no se van a cobrar\.)?/, function (x, cola) {
          return d.internosPend.total > 0 ? 'En Tango figura con ' + esc(App.plata(d.internosPend.total)) + ' sin cobrar en ' + d.internosPend.n + ' factura' + (d.internosPend.n === 1 ? '' : 's') + (cola || '') : 'En Tango no tiene facturas sin cobrar.';
        });
      }
      try {
        if (id === 'facturacion') { m.ventas.renderFact(); m.ventas.renderArt('ventas'); }
        else if (id === 'internos') m.ventas.renderInternos();
        else if (id === 'salon') { m.ventas.renderSalon(); m.ventas.renderArt('salon'); }
        else { m.ventas.renderConsol(); m.ventas.renderCProd(); }
      } catch (e) { console.error(e); main.innerHTML = '<div class="card empty">No se pudo mostrar esta pantalla.<br><small>' + esc(e.message) + '</small></div>'; return; }
      sello(t, d);
    }, { forzar: forzar });
  });

  /* Lista de Totals «Px de venta por caja» ÷ unidades por caja (PX_VENTA.pdf, 19/12/2026), por código de producto de la planilla de carga.
   * Se usa si los datos de Totals todavía no traen la lista (la arma el generador). Productos sin precio: $ 2.250. */
  var LISTA_TOTALS = {"155":1550.0,"156":1550.0,"157":1550.0,"180":1866.67,"184":2200.0,"186":2200.0,"191":1630.0,"192":1630.0,"193":1630.0,"194":1630.0,"195":1630.0,"196":1630.0,"198":2100.0,"199":2700.0,"200":1750.0,"201":1630.0,"202":2371.67,"203":1800.0,"204":1800.0,"205":1800.0,"207":1800.0,"208":10800.0,"228":1630.0,"229":1630.0,"230":4000.0,"231":4000.0,"232":1866.67,"233":1550.0,"234":2200.0,"235":1866.67,"237":4900.0,"450":2200.0,"451":2200.0,"452":1800.0,"453":1800.0,"454":1550.0,"455":1800.0,"456":1800.0,"460":3000.0,"461":3000.0,"462":3000.0};
  // Unidades e importe (a lista Totals) de las planillas de carga sin marcar como facturadas
  App.pendTotals = function (pl, prev) {
    prev = prev || {}; var precios = prev.precios || LISTA_TOTALS, u = 0, cj = 0, imp = 0;
    var ps = (pl && pl.planillas || []).filter(function (x) { return !x.facturada; });
    ps.forEach(function (x) { (x.clientes || []).forEach(function (c) { (c.items || []).forEach(function (it) { var n = Number(it.unidades) || 0; u += n; cj += Number(it.cajas) || 0; imp += n * (precios[String(it.cod)] || 2250); }); }); });
    return { unid: u, cajas: cj, n: ps.length, url: '#/carga/pendientes', al: App.fecha(App.hoyISO()), listaNombre: prev.listaNombre || 'lista Totals (Px de venta por caja)', precios: precios, importe: Math.round(imp * 100) / 100 };
  };
  App.ruta('totals', function (main, params, forzar) {
    App.cargar('totals', 'totals', function (d, guardado, err) {
      if (!d) return App.errorEn(main, err);
      if (m.tDatos !== d) { m.totals = V.motorTotals(d.tot, d.tdet); m.tDatos = d; }
      var t = montar(main, 'totals', 'tot');
      m.totals.raiz(t.root);
      cabecera(t, 'totals', m.totals);
      try { m.totals.renderTotals(); } catch (e) { console.error(e); main.innerHTML = '<div class="card empty">No se pudo mostrar esta pantalla.<br><small>' + esc(e.message) + '</small></div>'; return; }
      sello(t, d);
      // Planillas de carga pendientes de despacho (sin marcar como facturadas), en vivo, para el mes en curso
      if (App.puede('carga') && d.tot && !d.tot._pdVivo) {
        var aplicar = function (pl) {
          var ps = (pl.planillas || []).filter(function (x) { return !x.facturada; }), u = 0, cj = 0;
          ps.forEach(function (x) { (x.clientes || []).forEach(function (c) { (c.items || []).forEach(function (it) { u += Number(it.unidades) || 0; cj += Number(it.cajas) || 0; }); }); });
          var prev = d.tot.pendDespacho || {}, precios = prev.precios || LISTA_TOTALS, imp = 0;
          ps.forEach(function (x) { (x.clientes || []).forEach(function (c) { (c.items || []).forEach(function (it) { imp += (Number(it.unidades) || 0) * (precios[String(it.cod)] || 2250); }); }); });
          d.tot.pendDespacho = { unid: u, cajas: cj, n: ps.length, url: '#/carga/pendientes', al: App.fecha(App.hoyISO()), listaNombre: prev.listaNombre || 'lista Totals (Px de venta por caja)', precios: precios, importe: Math.round(imp * 100) / 100 };
          d.tot._pdVivo = true;
          if (location.hash.indexOf('#/totals') === 0) { try { m.totals.renderTotals(); sello(t, d); } catch (e) { console.error(e); } }
        };
        if (App.datos.planillas) aplicar(App.datos.planillas);
        else App.api('carga.planillas').then(function (r) { App.datos.planillas = r.datos; aplicar(r.datos); }).catch(function () {});
      }
    }, { forzar: forzar });
  });
})();
