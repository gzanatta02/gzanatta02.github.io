/* Planilla de carga: listado, detalle imprimible y alta/edición */
(function () {
  'use strict';
  var esc = App.esc, $ = App.$;
  var MAX_CLI = 9;
  var filtro = 'todas';

  App.ruta('carga', function (main, p, forzar) {
    var modo = p[0] || '';
    if (modo === 'nueva' || modo === 'editar') {
      if (!App.edita('carga')) { location.hash = '#/carga'; return; }
      return conBases(main, function (bases) {
        App.cargar('planillas', 'carga.planillas', function (d, g, err) {
          if (!d) return App.errorEn(main, err);
          if (g) return; // esperar datos frescos para no pisar el número
          var pl = modo === 'editar' ? d.planillas.filter(function (x) { return x.numero === p[1]; })[0] : null;
          if (modo === 'editar' && !pl) { App.toast('No encontré la planilla ' + p[1] + '.', true); location.hash = '#/carga'; return; }
          formulario(main, bases, pl, d.siguiente);
        }, { forzar: true });
      }, forzar);
    }
    App.cargar('planillas', 'carga.planillas', function (d, g, err) {
      if (!d) return App.errorEn(main, err);
      if (modo === 'pendientes') return conBases(main, function (bases) { pendientes(main, d, bases); }, false);
      if (modo === 'ver') {
        var pl = d.planillas.filter(function (x) { return x.numero === p[1]; })[0];
        if (!pl) { if (!g) { App.toast('No encontré la planilla ' + p[1] + '.', true); location.hash = '#/carga'; } return; }
        return conBases(main, function (bases) { detalle(main, pl, bases); }, false);
      }
      listado(main, d);
    }, { forzar: forzar });
  });

  function conBases(main, fn, forzar) {
    App.cargar('bases', 'carga.bases', function (b, g, err) {
      if (!b) return App.errorEn(main, err);
      if (!g || !fn._hecho) { fn._hecho = true; fn(b); }
    }, { forzar: forzar });
  }

  /** Sello de cuenta corriente: las facturadas antes de arrancar ya están en Tango; las nuevas entran como cargo. */
  function sello(pl, d) {
    if (!pl.facturada || !d || !d.ccActivo) return '';
    return pl.enTango ? '<span class="tag sello-tg">✓ Pasada por Tango</span>' : '<span class="tag a">En cuenta corriente</span>';
  }

  /* ---------- cálculos ---------- */
  function calcCliente(c) {
    var sub = 0, iva = 0, bruto = 0, cajas = 0;
    (c.items || []).forEach(function (it) {
      var cj = Number(it.cajas) || 0, pr = Number(it.precio) || 0;
      var neto = it.siniva ? pr / 1.21 : pr;
      sub += neto * cj; bruto += pr * cj; cajas += cj;
      if (it.siniva) iva += (pr - neto) * cj;
    });
    var perc = (Number(c.percIva) || 0) + (Number(c.percIibb) || 0);
    return { subtotal: sub, iva: iva, total: sub + iva + perc, cajas: cajas, bruto: bruto };
  }
  function calcPlanilla(pl) {
    var t = 0, cj = 0, pal = 0, prod = {}, falta = {};
    pl.clientes.forEach(function (c) {
      var x = calcCliente(c); t += x.total; cj += x.cajas;
      c.items.forEach(function (it) {
        var k = it.cod; var p = prod[k] = prod[k] || { cod: it.cod, nombre: it.nombre, cajas: 0, unidades: 0, total: 0 };
        p.cajas += Number(it.cajas) || 0; p.unidades += Number(it.unidades) || 0; p.total += (Number(it.cajas) || 0) * (Number(it.precio) || 0);
        if (it.cpp) pal += (Number(it.cajas) || 0) / it.cpp; else if (Number(it.cajas)) falta[it.nombre || it.cod] = 1;
      });
    });
    return { total: t, cajas: cj, paletas: pal, palFaltan: Object.keys(falta), productos: Object.keys(prod).map(function (k) { return prod[k]; }).sort(function (a, b) { return b.cajas - a.cajas; }) };
  }

  /* ---------- listado ---------- */
  function listado(main, d) {
    var ed = App.edita('carga');
    var pend = d.planillas.filter(function (p) { return !p.facturada; });
    var montoPend = pend.reduce(function (a, p) { return a + calcPlanilla(p).total; }, 0);
    var lista = d.planillas.filter(function (p) { return filtro === 'todas' || (filtro === 'pend' ? !p.facturada : p.facturada); });
    var html = '<div class="ph"><div><h1>Planilla de carga</h1><div class="sub">' + d.planillas.length + ' planillas guardadas · próxima N° ' + esc(d.siguiente) + '</div></div>' +
      '<div class="acts"><a class="btn sec" href="#/carga/pendientes">Pendientes de factura</a>' + (ed ? '<a class="btn" href="#/carga/nueva">' + App.icono('mas2') + 'Nueva planilla</a>' : '') + '</div></div>' +
      '<div class="kpis"><div class="kpi w"><div class="l">Pendientes de factura</div><div class="v">' + pend.length + ' planilla' + (pend.length === 1 ? '' : 's') + '</div><div class="s">' + App.plata(montoPend) + '</div></div>' +
      '<div class="kpi g"><div class="l">Facturadas</div><div class="v">' + (d.planillas.length - pend.length) + '</div></div></div>' +
      '<div class="chips" id="pfil">' + [['todas', 'Todas', d.planillas.length], ['pend', 'Pendientes', pend.length], ['fact', 'Facturadas', d.planillas.length - pend.length]].map(function (x) {
        return '<button class="chip ' + (filtro === x[0] ? 'on' : '') + '" data-f="' + x[0] + '">' + x[1] + '<span class="n">' + x[2] + '</span></button>'; }).join('') + '</div>';
    if (!lista.length) html += '<div class="card empty">' + (d.planillas.length ? 'No hay planillas en este filtro.' : 'Todavía no hay planillas guardadas.') + (ed && !d.planillas.length ? '<br><br><a class="btn sm" href="#/carga/nueva">Cargar la primera</a>' : '') + '</div>';
    else html += '<div class="card list">' + lista.map(function (pl) {
      var c = calcPlanilla(pl);
      var nombres = pl.clientes.map(function (x) { return x.razon || x.cod; }).join(', ');
      return '<a class="row click ' + (pl.facturada ? '' : 'old') + '" style="text-decoration:none;color:inherit" href="#/carga/ver/' + encodeURIComponent(pl.numero) + '"><div class="t">N° ' + esc(pl.numero) + ' · ' + esc(nombres) + '</div><div class="a">' + App.plata(c.total) + '</div>' +
        '<div class="m"><span class="tag ' + (pl.facturada ? 'ok' : 'w') + '">' + (pl.facturada ? 'Facturada' : 'Pendiente') + '</span>' + sello(pl, d) + '<span>' + App.fecha(pl.fecha) + '</span>' + (pl.facturada && pl.fechaFact && pl.fechaFact !== pl.fecha ? '<span>Fact. ' + App.fecha(pl.fechaFact) + '</span>' : '') + '<span>' + esc(pl.vendedor || 'Sin vendedor') + '</span>' + (pl.transporte ? '<span>' + esc(pl.transporte) + '</span>' : '') + '<span>' + App.entero(c.cajas) + ' cajas</span></div></a>';
    }).join('') + '</div>';
    main.innerHTML = html;
    App.$$('#pfil .chip', main).forEach(function (b) { b.onclick = function () { filtro = b.dataset.f; listado(main, d); }; });
  }

  /* ---------- detalle ---------- */
  function detalle(main, pl, bases) {
    var c = calcPlanilla(pl), ed = App.edita('carga');
    var html = '<div class="ph"><div><h1>Planilla N° ' + esc(pl.numero) + ' <span class="tag ' + (pl.facturada ? 'ok' : 'w') + '" style="font-size:12px">' + (pl.facturada ? 'Facturada' : 'Pendiente de factura') + '</span>' + sello(pl, App.datos.planillas) + '</h1><div class="sub">' + App.fecha(pl.fecha) + ' · ' + esc(pl.vendedor || 'Sin vendedor') + ' · ' + esc(pl.transporte || 'Sin transporte') + (pl.facturada && pl.fechaFact ? ' · <b>Facturada el ' + App.fecha(pl.fechaFact) + '</b>' : '') + '</div></div>' +
      '<div class="acts noprint"><a class="btn ghost sm" href="#/carga">' + App.icono('atras') + 'Volver</a><button class="btn sec sm" id="ppdf">' + App.icono('imprimir') + 'PDF con precios</button><button class="btn sec sm" id="ppdfs">PDF sin precios</button>' +
      (ed ? '<button class="btn sm ' + (pl.facturada ? 'sec' : '') + '" id="pfact">' + (pl.facturada ? 'Marcar pendiente' : '✓ Marcar facturada') + '</button>' + (pl.facturada ? '<button class="btn sec sm" id="pffecha">Cambiar fecha de factura</button>' : '') + '<a class="btn sec sm" href="#/carga/editar/' + encodeURIComponent(pl.numero) + '">' + App.icono('lapiz') + 'Editar</a><button class="btn danger sm" id="pborrar">' + App.icono('tacho') + 'Borrar</button>' : '') + '</div></div>' +
      '<div class="kpis"><div class="kpi"><div class="l">Monto total de mercadería</div><div class="v">' + App.plata(c.total) + '</div></div><div class="kpi"><div class="l">Cajas</div><div class="v">' + App.entero(c.cajas) + '</div>' + (c.paletas || c.palFaltan.length ? '<div class="s">' + c.paletas.toLocaleString('es-AR', { maximumFractionDigits: 2 }) + ' paletas' + (c.palFaltan.length ? ' <span title="Sin dato de cajas por pallet: ' + esc(c.palFaltan.join(', ')) + '">(sin contar ' + c.palFaltan.length + ' producto' + (c.palFaltan.length > 1 ? 's' : '') + ' sin dato)</span>' : '') + '</div>' : '') + '</div><div class="kpi"><div class="l">Clientes</div><div class="v">' + pl.clientes.length + '</div></div></div>' +
      '<section><h2>Resumen detallado por cliente</h2>';
    pl.clientes.forEach(function (cl) {
      var x = calcCliente(cl);
      html += '<div class="card" style="margin-bottom:12px"><div class="row sub"><div class="t">' + esc(cl.nro) + '. ' + esc(cl.razon) + ' <span class="muted" style="font-weight:500">' + esc(cl.cod) + '</span></div><div class="a">' + App.plata(x.total) + '</div>' +
        '<div class="m"><span>' + esc(cl.localidad) + '</span>' + (cl.pedido ? '<span>Pedido ' + esc(cl.pedido) + '</span>' : '') + (cl.oc ? '<span>OC ' + esc(cl.oc) + '</span>' : '') +
        '<span class="noprint"><button class="btn ghost sm" data-pdfc="' + esc(cl.nro) + '">PDF</button><button class="btn ghost sm" data-pdfs="' + esc(cl.nro) + '">Sin precios</button></span></div></div>' +
        '<div class="list">' + cl.items.map(function (it) {
          var neto = it.siniva ? it.precio / 1.21 : it.precio;
          return '<div class="row"><div class="t">' + esc(it.nombre) + ' <span class="muted" style="font-weight:500">' + esc(it.cod) + '</span></div><div class="a">' + App.plata(neto * it.cajas) + '</div>' +
            '<div class="m"><span><b>' + App.entero(it.cajas) + '</b> cajas · ' + App.entero(it.unidades) + ' unid.</span><span>Precio ' + App.plata(it.precio) + (it.siniva ? ' <span class="tag">÷1,21 = ' + App.plata(neto) + '</span>' : '') + '</span></div></div>';
        }).join('') + '</div>' +
        '<div class="pad"><div class="totbox"><div><span>Subtotal</span><b>' + App.plata(x.subtotal) + '</b></div><div><span>IVA 21 %</span><b>' + App.plata(x.iva) + '</b></div><div><span>Percepción IVA</span><b>' + App.plata(cl.percIva) + '</b></div><div><span>Percepción IIBB</span><b>' + App.plata(cl.percIibb) + '</b></div><div class="g"><span>Total</span><b>' + App.plata(x.total) + '</b></div></div></div></div>';
    });
    var totU = c.productos.reduce(function (x, p) { return x + p.unidades; }, 0), totP = c.productos.reduce(function (x, p) { return x + p.total; }, 0);
    html += '</section><section><h2>Resumen por producto</h2><div class="card list">' +
      c.productos.map(function (p) { return '<div class="row"><div class="t">' + esc(p.nombre) + ' <span class="muted" style="font-weight:500">' + esc(p.cod) + '</span></div><div class="a">' + App.plata(p.total) + '</div><div class="m"><span><b>' + App.entero(p.cajas) + '</b> cajas · ' + App.entero(p.unidades) + ' unid.</span><span>Precio prom. ' + App.plata(p.cajas ? p.total / p.cajas : 0) + '</span></div></div>'; }).join('') +
      '<div class="row tot"><div class="t">Total · ' + App.entero(c.cajas) + ' cajas · ' + App.entero(totU) + ' unid.</div><div class="a">' + App.plata(totP) + '</div></div></div></section>' +
      '<p class="stamp">Cargada por ' + esc(pl.cargo || '—') + (pl.guardada ? ' el ' + App.fecha(pl.guardada) : '') + '. «Total» del resumen por producto = cajas × precio cargado (con IVA si corresponde).</p>';
    main.innerHTML = html;
    $('#ppdf', main).onclick = function () { pdfPlanilla(pl, pl.clientes, bases, true); };
    $('#ppdfs', main).onclick = function () { pdfPlanilla(pl, pl.clientes, bases, false); };
    App.$$('[data-pdfc]', main).forEach(function (b) { b.onclick = function () { pdfPlanilla(pl, pl.clientes.filter(function (c) { return c.nro === b.dataset.pdfc; }), bases, true); }; });
    App.$$('[data-pdfs]', main).forEach(function (b) { b.onclick = function () { pdfPlanilla(pl, pl.clientes.filter(function (c) { return c.nro === b.dataset.pdfs; }), bases, false); }; });
    var bf = $('#pfact', main);
    var marcar = function (valor, fecha, boton) {
      if (boton) boton.disabled = true;
      return App.api('carga.facturada', { numero: pl.numero, valor: valor, fecha: fecha || '' }).then(function () {
        var cambio = pl.facturada === valor;
        pl.facturada = valor; pl.fechaFact = valor ? (fecha || pl.fecha) : ''; App.datos.resumen = null; App.datos.cc = null; App.datos.cobranzas = null; App.LS.del('cache.' + App.user.usuario + '.planillas'); App.LS.del('cache.' + App.user.usuario + '.cc'); App.LS.del('cache.' + App.user.usuario + '.cobranzas'); App.datos.ventas = null; App.LS.del('cache.' + App.user.usuario + '.ventas');
        App.toast(!valor ? 'Planilla ' + pl.numero + ' vuelve a pendiente.' : cambio ? 'Fecha de factura: ' + App.fecha(pl.fechaFact) + '.' : 'Planilla ' + pl.numero + ' marcada como facturada el ' + App.fecha(pl.fechaFact) + '.');
        detalle(main, pl);
      }).catch(function (e) { if (boton) boton.disabled = false; App.toast(e.message, true); throw e; });
    };
    /* Paso extra al facturar: con qué fecha entra a la cuenta corriente y a Ventas (puede ser el día que sale, no el de la planilla). */
    var pedirFecha = function (titulo, textoOk) {
      var hoy = App.hoyISO(), ini = pl.fechaFact || (hoy >= pl.fecha ? hoy : pl.fecha);
      App.modal({
        titulo: titulo,
        cuerpo: '<p class="gray" style="margin-top:0">¿Con qué fecha va a la cuenta corriente? Es la fecha del cargo al cliente y la que se usa en Ventas › Distribución.</p>' +
          '<label class="fld"><span>Fecha de factura</span><input type="date" id="ffecha" value="' + ini + '"></label>' +
          '<div class="chips" style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px"><button type="button" class="btn ghost sm" data-ff="' + hoy + '">Hoy (' + App.fecha(hoy) + ')</button>' +
          (pl.fecha !== hoy ? '<button type="button" class="btn ghost sm" data-ff="' + pl.fecha + '">Fecha de la planilla (' + App.fecha(pl.fecha) + ')</button>' : '') + '</div>' +
          '<p class="gray" id="ffaviso" style="font-size:12px;margin-bottom:0"></p>',
        botones: [{ texto: 'Cancelar', clase: 'ghost' }, { texto: textoOk, accion: function (cerrar, m, bt) {
          var f = m.querySelector('#ffecha').value;
          if (!/^\d{4}-\d{2}-\d{2}$/.test(f)) { App.toast('Elegí una fecha.', true); return; }
          marcar(true, f, bt).then(cerrar, function () {});
        } }],
        alAbrir: function (m) {
          var inp = m.querySelector('#ffecha'), av = m.querySelector('#ffaviso');
          var aviso = function () { av.textContent = inp.value && inp.value < pl.fecha ? 'Ojo: es anterior a la fecha de la planilla (' + App.fecha(pl.fecha) + ').' : ''; };
          App.$$('[data-ff]', m).forEach(function (b) { b.onclick = function () { inp.value = b.dataset.ff; aviso(); }; });
          inp.oninput = aviso; aviso();
        }
      });
    };
    if (bf) bf.onclick = function () {
      if (pl.facturada) marcar(false, '', bf).catch(function () {});
      else pedirFecha('Marcar planilla N° ' + pl.numero + ' como facturada', '✓ Marcar facturada');
    };
    var bff = $('#pffecha', main);
    if (bff) bff.onclick = function () { pedirFecha('Fecha de factura · planilla N° ' + pl.numero, 'Guardar fecha'); };
    var bb = $('#pborrar', main);
    if (bb) bb.onclick = function () {
      App.confirmar('Borrar planilla', '¿Borrar la planilla N° ' + esc(pl.numero) + ' con sus ' + pl.clientes.length + ' clientes? No se puede deshacer.', 'Borrar', 'danger').then(function (si) {
        if (!si) return;
        App.api('carga.borrar', { numero: pl.numero }).then(function () { App.toast('Planilla borrada.'); App.datos.planillas = null; App.datos.resumen = null; location.hash = '#/carga'; App.ir(true); }).catch(function (e) { App.toast(e.message, true); });
      });
    };
  }

  /* ---------- PDF por cliente (mismo formato que los «PC» del Drive) ---------- */
  function pdfPlanilla(pl, clientes, bases, precios) {
    var cli = {}; bases.clientes.forEach(function (c) { cli[c.cod.toUpperCase()] = c; });
    var tra = bases.transportes.filter(function (t) { return t.nombre === pl.transporte; })[0] || {};
    var palDe = function (c) { return c.items.reduce(function (a, it) { return a + (it.cpp ? (Number(it.cajas) || 0) / it.cpp : 0); }, 0); };
    var faltaDe = function (c) { var f = {}; c.items.forEach(function (it) { if (!it.cpp && Number(it.cajas)) f[it.nombre || it.cod] = 1; }); return Object.keys(f); };
    var fmtPal = function (n) { return n ? n.toLocaleString('es-AR', { maximumFractionDigits: 2 }) : ''; };
    var palTot = pl.clientes.length > 1 ? pl.clientes.reduce(function (a, c) { return a + palDe(c); }, 0) : 0;
    var html = clientes.map(function (c, i) {
      var b = cli[String(c.cod).toUpperCase()] || {}, x = calcCliente(c), pal = palDe(c);
      var kv = function (rows) { return rows.filter(function (r) { return r[1]; }).map(function (r) { return '<span>' + esc(r[0]) + '</span><b>' + esc(r[1]) + '</b>'; }).join(''); };
      var filas = c.items.map(function (it) {
        var neto = it.siniva ? it.precio / 1.21 : it.precio;
        return precios ? [esc(it.cod), esc(it.nombre) + (it.siniva ? ' <span class="pc-tag">+IVA</span>' : ''), App.entero(it.cajas), App.entero(it.unidades), App.plata(neto), App.plata(it.siniva ? it.precio : neto), App.plata((it.siniva ? it.precio : neto) * it.cajas)]
          : [esc(it.cod), esc(it.nombre), App.entero(it.cajas), App.entero(it.unidades)];
      });
      var cols = precios ? [{ t: 'Código' }, { t: 'Producto' }, { t: 'Cajas', r: 1 }, { t: 'Unidades', r: 1 }, { t: 'P. unit. neto', r: 1 }, { t: 'P. unit. con IVA', r: 1 }, { t: 'Total con IVA', r: 1 }] : [{ t: 'Código' }, { t: 'Producto' }, { t: 'Cajas', r: 1 }, { t: 'Unidades', r: 1 }];
      var tot = precios ? ['', 'Total', App.entero(x.cajas), App.entero(c.items.reduce(function (a, it) { return a + it.unidades; }, 0)), '', '', App.plata(x.subtotal + x.iva)] : ['', 'Total', App.entero(x.cajas), App.entero(c.items.reduce(function (a, it) { return a + it.unidades; }, 0))];
      return '<div class="pc-doc' + (i ? ' pr-break' : '') + '"><div class="pc-top"><div><h1>Planilla de carga</h1><div>UNITUR · resumen detallado del cliente</div></div><div class="pc-n">PC ' + esc(pl.numero) + '-' + esc(c.nro) + '<small>' + App.fecha(pl.fecha) + '</small></div></div>' +
        '<div class="pc-grid"><div class="pc-box"><h3>Cliente</h3><div class="pc-big">' + esc(c.razon || b.razon || c.cod) + '</div><div class="pc-kv">' + kv([['Código', c.cod], ['Nombre comercial', b.fantasia !== b.razon ? b.fantasia : ''], ['Domicilio', b.domicilio], ['Localidad', c.localidad || b.localidad], ['CUIT', b.cuit], ['Teléfono', b.telefono]]) + '</div></div>' +
        '<div class="pc-box"><h3>Despacho</h3><div class="pc-kv">' + kv([['N° de pedido', c.pedido || '—'], ['Orden de compra', c.oc], ['Fecha', App.fecha(pl.fecha)], ['Vendedor', pl.vendedor], ['Transporte', pl.transporte], ['Chofer', tra.chofer], ['Tractor / Semi', [tra.tractor, tra.semi].filter(Boolean).join(' / ')], ['Pallets', (fmtPal(pal) || (faltaDe(c).length ? '0' : '')) + (faltaDe(c).length ? ' (sin contar ' + faltaDe(c).join(', ') + ': falta el dato de cajas por pallet)' : '')], ['Pallets de toda la planilla', palTot && Math.abs(palTot - pal) > 0.001 ? fmtPal(palTot) : '']]) + '</div></div></div>' +
        App.tablaPrint(cols, filas.concat([tot]), filas.map(function () { return ''; }).concat(['sub'])) +
        (precios ? '<div class="pc-tot"><div><span>Subtotal</span><b>' + App.plata(x.subtotal) + '</b></div><div><span>IVA 21 %</span><b>' + App.plata(x.iva) + '</b></div><div><span>Percepción IVA</span><b>' + App.plata(c.percIva) + '</b></div><div><span>Percepción IIBB</span><b>' + App.plata(c.percIibb) + '</b></div><div class="g"><span>Total</span><b>' + App.plata(x.total) + '</b></div></div>' : '') +
        '</div>';
    }).join('');
    var t = clientes.length === 1 ? 'PC ' + pl.numero + '-' + clientes[0].nro + ' ' + (clientes[0].razon || clientes[0].cod) : 'Planilla de carga N° ' + pl.numero;
    App.imprimir(t, precios ? '' : 'sin precios', html, { sinCabecera: true });
  }

  /* ---------- pendientes de factura ---------- */
  function pendientes(main, d, bases) {
    var prodPor = {}; bases.productos.forEach(function (p) { prodPor[p.cod] = p; });
    var lista = d.planillas.filter(function (p) { return !p.facturada; }).sort(function (a, b) { return Number(a.numero) - Number(b.numero); });
    var prods = {}, clis = {}, cj = 0, u = 0, monto = 0;
    lista.forEach(function (pl) {
      pl.clientes.forEach(function (c) {
        var x = calcCliente(c); monto += x.total;
        var k = String(c.cod).toUpperCase() || '__sin';
        var a = clis[k] = clis[k] || { cod: c.cod, razon: c.razon || c.cod, localidad: c.localidad, vendedor: pl.vendedor, refs: [], prods: {}, total: 0, cajas: 0, unid: 0, neto: 0 };
        a.refs.push('PC ' + pl.numero + '-' + c.nro + (c.pedido ? ' (pedido ' + c.pedido + ')' : '') + (c.oc ? ' · OC ' + c.oc : ''));
        a.total += x.total; a.neto += x.subtotal;
        c.items.forEach(function (it) {
          var neto = it.siniva ? it.precio / 1.21 : it.precio, cf = (prodPor[it.cod] || {}).codFact || it.codFact || '';
          var p = prods[it.cod] = prods[it.cod] || { cod: it.cod, nombre: it.nombre, codFact: cf, cajas: 0, unid: 0 };
          p.cajas += it.cajas; p.unid += it.unidades; cj += it.cajas; u += it.unidades;
          var r = a.prods[it.cod] = a.prods[it.cod] || { cod: it.cod, nombre: it.nombre, codFact: cf, cajas: 0, unid: 0, neto: 0, precios: {} };
          r.cajas += it.cajas; r.unid += it.unidades; r.neto += neto * it.cajas; r.precios[Math.round(neto * 100)] = 1;
          a.cajas += it.cajas; a.unid += it.unidades;
        });
      });
    });
    var lp = Object.keys(prods).map(function (k) { return prods[k]; }).sort(function (a, b) { return Number(a.cod) - Number(b.cod); });
    var lc = Object.keys(clis).map(function (k) { return clis[k]; }).sort(function (a, b) { return a.razon.localeCompare(b.razon, 'es'); });
    var html = '<div class="ph"><div><h1>Pendientes de factura</h1><div class="sub">Planillas de carga que todavía no se facturaron</div></div><div class="acts"><a class="btn ghost sm" href="#/carga">' + App.icono('atras') + 'Volver</a><button class="btn sec sm" id="pxls">Excel por vendedor</button><button class="btn sec sm" id="ppdf">' + App.icono('imprimir') + 'PDF</button></div></div>' +
      '<div class="kpis"><div class="kpi w"><div class="l">Planillas pendientes</div><div class="v">' + lista.length + '</div><div class="s">' + lista.map(function (p) { return 'N° ' + p.numero; }).join(', ') + '</div></div><div class="kpi"><div class="l">Unidades</div><div class="v">' + App.entero(u) + '</div></div><div class="kpi"><div class="l">Cajas</div><div class="v">' + App.entero(cj) + '</div></div><div class="kpi"><div class="l">Monto pendiente</div><div class="v">' + App.plata(monto) + '</div></div></div>';
    if (!lista.length) { main.innerHTML = html + '<div class="card empty">No hay planillas pendientes de factura.</div>'; return; }
    html += '<section><h2>Por producto (para facturar)</h2><div class="card list">' + lp.map(function (p) {
      return '<div class="row"><div class="t">' + esc(p.nombre) + '</div><div class="a">' + App.entero(p.unid) + ' u.</div><div class="m"><span class="tag ' + (p.codFact ? 'a' : '') + '">' + esc(p.codFact || 'Sin cód. facturador') + '</span><span>Cód. ' + esc(p.cod) + '</span><span>' + App.entero(p.cajas) + ' cajas</span></div></div>';
    }).join('') + '<div class="row tot"><div class="t">Total</div><div class="a">' + App.entero(u) + ' u. · ' + App.entero(cj) + ' cajas</div></div></div></section>';
    html += '<section><h2>Por cliente</h2>' + lc.map(function (a) {
      var rows = Object.keys(a.prods).map(function (k) { return a.prods[k]; }).sort(function (x, y) { return Number(x.cod) - Number(y.cod); });
      return '<div class="card" style="margin-bottom:12px"><div class="row sub"><div class="t">' + esc(a.razon) + ' <span class="muted" style="font-weight:500">' + esc(a.cod) + '</span></div><div class="a">' + App.plata(a.total) + '</div><div class="m"><span>' + esc(a.localidad || '') + '</span><span>' + esc(a.refs.join(' · ')) + '</span><span>Total con IVA y percep.</span></div></div>' +
        '<div class="list">' + rows.map(function (r) {
          return '<div class="row"><div class="t">' + esc(r.nombre) + '</div><div class="a">' + App.plata(r.neto) + '</div><div class="m"><span class="tag ' + (r.codFact ? 'a' : '') + '">' + esc(r.codFact || 'Sin cód.') + '</span><span>' + App.entero(r.unid) + ' u. · ' + App.entero(r.cajas) + ' cajas</span><span>Neto ' + App.plata(r.cajas ? r.neto / r.cajas : 0) + (Object.keys(r.precios).length > 1 ? ' (prom.)' : '') + '</span></div></div>';
        }).join('') + '</div></div>';
    }).join('') + '</section>';
    main.innerHTML = html;
    $('#pxls', main).onclick = function () { excelPendientes(lista, lc, lp); };
    $('#ppdf', main).onclick = function () {
      var h = '<div class="pr-kpis"><div><span>Planillas</span><b>' + lista.length + '</b></div><div><span>Unidades</span><b>' + App.entero(u) + '</b></div><div><span>Cajas</span><b>' + App.entero(cj) + '</b></div><div><span>Monto</span><b>' + App.plata(monto) + '</b></div></div>' +
        '<div class="pr-h2">Por producto</div>' + App.tablaPrint([{ t: 'Cód. facturador' }, { t: 'Código' }, { t: 'Producto' }, { t: 'Unidades', r: 1 }, { t: 'Cajas', r: 1 }], lp.map(function (p) { return [esc(p.codFact || '—'), esc(p.cod), esc(p.nombre), App.entero(p.unid), App.entero(p.cajas)]; }).concat([['', '', 'Total', App.entero(u), App.entero(cj)]]), lp.map(function () { return ''; }).concat(['tot'])) +
        '<div class="pr-h2 pr-break">Por cliente</div>' + lc.map(function (a) {
          var rows = Object.keys(a.prods).map(function (k) { return a.prods[k]; });
          return '<div class="pr-h2">' + esc(a.razon) + ' (' + esc(a.cod) + ') — ' + App.plata(a.total) + '<br><small>' + esc(a.refs.join(' · ')) + '</small></div>' + App.tablaPrint([{ t: 'Cód. fact.' }, { t: 'Producto' }, { t: 'Unidades', r: 1 }, { t: 'Cajas', r: 1 }, { t: 'Precio neto', r: 1 }, { t: 'Total neto', r: 1 }],
            rows.map(function (r) { return [esc(r.codFact || '—'), esc(r.nombre), App.entero(r.unid), App.entero(r.cajas), App.plata(r.cajas ? r.neto / r.cajas : 0), App.plata(r.neto)]; }));
        }).join('');
      App.imprimir('Planillas pendientes de factura', 'Al ' + App.fecha(App.hoyISO()), h);
    };
  }

  function excelPendientes(lista, lc, lp) {
    var res = [['Vendedor', 'Cliente', 'Código', 'Planillas', 'Cajas', 'Unidades', 'Monto neto', 'Total con IVA y percep.']];
    var porV = {}; lc.forEach(function (a) { (porV[a.vendedor || 'Sin vendedor'] = porV[a.vendedor || 'Sin vendedor'] || []).push(a); });
    var vends = Object.keys(porV).sort();
    vends.forEach(function (v) { porV[v].forEach(function (a) { res.push([v, a.razon, a.cod, a.refs.join(' · '), a.cajas, a.unid, a.neto, a.total]); }); });
    res.push(['TOTAL', '', '', lista.length + ' planillas', lc.reduce(function (s, a) { return s + a.cajas; }, 0), lc.reduce(function (s, a) { return s + a.unid; }, 0), lc.reduce(function (s, a) { return s + a.neto; }, 0), lc.reduce(function (s, a) { return s + a.total; }, 0)]);
    var hojas = [{ nombre: 'Resumen', filas: res }, { nombre: 'Por producto', filas: [['Cód. facturador', 'Código', 'Producto', 'Unidades', 'Cajas']].concat(lp.map(function (p) { return [p.codFact, p.cod, p.nombre, p.unid, p.cajas]; })) }];
    vends.forEach(function (v) {
      var f = [['Cliente', 'Código', 'Planillas', 'Cód. facturador', 'Cód. producto', 'Producto', 'Unidades', 'Cajas', 'Precio neto', 'Total neto']];
      porV[v].forEach(function (a) {
        Object.keys(a.prods).forEach(function (k) { var r = a.prods[k]; f.push([a.razon, a.cod, a.refs.join(' · '), r.codFact, r.cod, r.nombre, r.unid, r.cajas, r.cajas ? Math.round(r.neto / r.cajas * 100) / 100 : 0, Math.round(r.neto * 100) / 100]); });
        f.push(['Total ' + a.razon, '', '', '', '', '', a.unid, a.cajas, '', Math.round(a.neto * 100) / 100]);
      });
      hojas.push({ nombre: v, filas: f });
    });
    App.excel('Planillas pendientes de factura ' + App.fecha(App.hoyISO()).replace(/\//g, '-'), hojas);
  }

  /* ---------- formulario ---------- */
  function formulario(main, bases, pl, siguiente) {
    var prodPor = {}; bases.productos.forEach(function (p) { prodPor[p.cod] = p; });
    var cliPor = {}; bases.clientes.forEach(function (c) { cliPor[c.cod.toUpperCase()] = c; });
    var st = pl ? JSON.parse(JSON.stringify(pl)) : { numero: String(siguiente), fecha: App.hoyISO(), vendedor: '', transporte: '', clientes: [] };
    if (!st.clientes.length) st.clientes.push(nuevoCliente());
    var editando = !!pl;

    function nuevoCliente() { return { cod: '', razon: '', localidad: '', pedido: '', oc: '', percIva: 0, percIibb: 0, items: [{ cod: '', cajas: '', precio: '', siniva: 1 }] }; }

    function render() {
      var html = '<div class="ph"><div><h1>' + (editando ? 'Editar planilla N° ' + esc(st.numero) : 'Nueva planilla de carga') + '</h1><div class="sub">Hasta ' + MAX_CLI + ' clientes por planilla</div></div>' +
        '<div class="acts"><a class="btn ghost sm" href="' + (editando ? '#/carga/ver/' + encodeURIComponent(st.numero) : '#/carga') + '">Cancelar</a></div></div>' +
        '<div class="card pad" style="margin-bottom:14px"><div class="grid2">' +
        '<label class="fld">N° de planilla<input id="pnum" inputmode="numeric" value="' + esc(st.numero) + '"' + (editando ? ' disabled' : '') + '></label>' +
        '<label class="fld">Fecha<input id="pfecha" type="date" value="' + esc(st.fecha) + '"></label>' +
        '<label class="fld">Vendedor<select id="pvend"><option value="">—</option>' + bases.vendedores.map(function (v) { return '<option' + (st.vendedor === v.nombre ? ' selected' : '') + '>' + esc(v.nombre) + '</option>'; }).join('') + '</select></label>' +
        '<label class="fld">Transporte<select id="ptra"><option value="">—</option>' + bases.transportes.filter(function (t) { return t.nombre && !/^\d+$/.test(t.nombre); }).map(function (t) { return '<option' + (st.transporte === t.nombre ? ' selected' : '') + '>' + esc(t.nombre) + '</option>'; }).join('') + '</select></label>' +
        '</div></div><div id="pclis"></div>' +
        (st.clientes.length < MAX_CLI ? '<button class="btn sec" id="paddcli" style="margin-bottom:16px">' + App.icono('mas2') + 'Agregar cliente ' + (st.clientes.length + 1) + '</button>' : '<p class="hint">Llegaste al máximo de ' + MAX_CLI + ' clientes.</p>') +
        '<div class="card pad" style="position:sticky;bottom:calc(var(--nav-h) + 10px + var(--safe-b));z-index:5;display:flex;align-items:center;gap:12px;justify-content:space-between;flex-wrap:wrap">' +
        '<div><div class="hint">Monto total de mercadería</div><div style="font-size:20px;font-weight:800" class="num" id="ptot"></div></div><button class="btn" id="pguardar">Guardar planilla</button></div>';
      main.innerHTML = html;
      $('#pnum', main).oninput = function (e) { st.numero = e.target.value.replace(/\D/g, ''); };
      $('#pfecha', main).onchange = function (e) { st.fecha = e.target.value; };
      $('#pvend', main).onchange = function (e) { st.vendedor = e.target.value; };
      $('#ptra', main).onchange = function (e) { st.transporte = e.target.value; };
      var add = $('#paddcli', main); if (add) add.onclick = function () { st.clientes.push(nuevoCliente()); render(); setTimeout(function () { var bl = App.$$('.pcli', main); var u = bl[bl.length - 1]; if (u) { u.scrollIntoView({ behavior: 'smooth', block: 'center' }); var i = u.querySelector('.ccli'); if (i) i.focus(); } }, 50); };
      $('#pguardar', main).onclick = guardar;
      pintarClientes();
    }

    function pintarClientes() {
      var cont = $('#pclis', main);
      cont.innerHTML = st.clientes.map(function (c, i) {
        return '<div class="pcli" data-i="' + i + '"><div class="ph2"><b>Cliente ' + (i + 1) + (c.razon ? ' — ' + esc(c.razon) : '') + '</b><span class="num" data-tot></span>' +
          (st.clientes.length > 1 ? '<button class="iconbtn" data-delcli title="Quitar cliente">' + App.icono('tacho') + '</button>' : '') + '</div><div class="body2">' +
          '<div class="dd"><label class="fld">Cliente (código o nombre)<input class="ccli" autocomplete="off" value="' + esc(c.cod ? c.cod + ' — ' + c.razon : '') + '" placeholder="Ej: M00347 o Alberti"></label><div class="ddl" hidden></div></div>' +
          (c.localidad ? '<p class="hint" style="margin:-8px 0 12px">' + esc(c.localidad) + '</p>' : '') +
          '<div class="grid2"><label class="fld">N° de pedido<input data-k="pedido" value="' + esc(c.pedido) + '"></label><label class="fld">Orden de compra (opcional)<input data-k="oc" value="' + esc(c.oc) + '"></label></div>' +
          '<div class="it-head"><span>Producto</span><span>Cajas</span><span>Precio</span><span title="1 = el precio incluye IVA y se divide por 1,21">IVA</span><span></span></div>' +
          c.items.map(function (it, j) {
            return '<div class="it-row" data-j="' + j + '"><select data-ik="cod"><option value="">Elegí producto…</option>' + bases.productos.map(function (p) { return '<option value="' + esc(p.cod) + '"' + (it.cod === p.cod ? ' selected' : '') + '>' + esc(p.cod + ' · ' + p.nombre) + '</option>'; }).join('') + '</select>' +
              '<input class="r" data-ik="cajas" inputmode="decimal" placeholder="0" value="' + esc(it.cajas) + '"><input class="r" data-ik="precio" inputmode="decimal" placeholder="$" value="' + esc(it.precio) + '">' +
              '<button type="button" class="ivatg ' + (it.siniva ? 'on' : '') + '" data-iva title="1: divide el precio por 1,21 · 0: lo deja igual">' + (it.siniva ? '1' : '0') + '</button>' +
              '<button type="button" class="iconbtn" data-delit title="Quitar">' + App.icono('cerrar') + '</button></div>';
          }).join('') +
          '<button type="button" class="btn ghost sm" data-addit>' + App.icono('mas2') + 'Agregar producto</button>' +
          '<div class="grid2" style="margin-top:10px"><label class="fld">Percepción IVA<input data-k="percIva" inputmode="decimal" value="' + esc(c.percIva || '') + '"></label><label class="fld">Percepción IIBB<input data-k="percIibb" inputmode="decimal" value="' + esc(c.percIibb || '') + '"></label></div>' +
          '<div class="totbox" data-box></div></div></div>';
      }).join('');
      App.$$('.pcli', cont).forEach(conectarCliente);
      totales();
    }

    function numero(v) { v = String(v || '').trim(); if (v.indexOf(',') >= 0) v = v.replace(/\./g, '').replace(',', '.'); var n = Number(v); return isFinite(n) ? n : 0; }

    function totales() {
      var t = 0;
      App.$$('.pcli', main).forEach(function (bl) {
        var c = st.clientes[+bl.dataset.i];
        var x = calcCliente({ items: c.items.map(function (it) { return { cajas: numero(it.cajas), precio: numero(it.precio), siniva: it.siniva }; }), percIva: numero(c.percIva), percIibb: numero(c.percIibb) });
        t += x.total;
        $('[data-tot]', bl).textContent = App.plata(x.total);
        $('[data-box]', bl).innerHTML = '<div><span>Subtotal</span><b>' + App.plata(x.subtotal) + '</b></div><div><span>IVA 21 %</span><b>' + App.plata(x.iva) + '</b></div><div class="g"><span>Total cliente</span><b>' + App.plata(x.total) + '</b></div>';
      });
      $('#ptot', main).textContent = App.plata(t);
    }

    /* Vendedor automático: al elegir el primer cliente (o si todavía no hay vendedor) se pone el vendedor del maestro de clientes.
     * Si después se agrega un cliente de otro vendedor, solo avisa (no cambia el vendedor de la planilla). */
    function vendedorDe(x, i) {
      var cod = String(x.vendedor == null ? '' : x.vendedor).trim(); if (!cod) return;
      var v = bases.vendedores.filter(function (vv) { return String(vv.cod).trim() === cod || (+vv.cod && +vv.cod === +cod); })[0];
      if (!v || !v.nombre) return;
      var sel = $('#pvend', main);
      if (!st.vendedor || i === 0) {
        if (st.vendedor !== v.nombre) { st.vendedor = v.nombre; if (sel) sel.value = v.nombre; App.toast('Vendedor: ' + v.nombre + ' (del maestro de clientes).'); }
      } else if (st.vendedor !== v.nombre) {
        App.toast('Ojo: ' + (x.razon || x.cod) + ' es de ' + v.nombre + ' y la planilla está a nombre de ' + st.vendedor + '.');
      }
    }

    function conectarCliente(bl) {
      var i = +bl.dataset.i, c = st.clientes[i];
      var inp = $('.ccli', bl), dd = $('.ddl', bl), act = -1, res = [];
      var buscar = function () {
        var q = App.norm(inp.value.split(' — ')[0]);
        if (q.length < 2) { dd.hidden = true; return; }
        if (!bases._idx) bases._idx = bases.clientes.map(function (x) { return App.norm(x.cod + ' ' + x.razon + ' ' + x.fantasia); });
        res = []; for (var j = 0; j < bases.clientes.length && res.length < 30; j++) if (bases._idx[j].indexOf(q) >= 0) res.push(bases.clientes[j]);
        act = -1;
        dd.innerHTML = res.length ? res.map(function (x, k) { return '<div data-k="' + k + '"><b>' + esc(x.cod) + '</b> ' + esc(x.razon) + '<small>' + esc(x.localidad) + (x.fantasia && x.fantasia !== x.razon ? ' · ' + esc(x.fantasia) : '') + '</small></div>'; }).join('') : '<div class="muted">Sin resultados</div>';
        dd.hidden = false;
      };
      var elegir = function (x) { c.cod = x.cod; c.razon = x.razon; c.localidad = x.localidad; dd.hidden = true; vendedorDe(x, i); pintarClientes(); };
      inp.oninput = buscar;
      inp.onfocus = function () { if (inp.value && !c.cod) buscar(); };
      inp.onkeydown = function (e) {
        if (dd.hidden) return;
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); act = Math.max(0, Math.min(res.length - 1, act + (e.key === 'ArrowDown' ? 1 : -1))); App.$$('div[data-k]', dd).forEach(function (d, k) { d.classList.toggle('act', k === act); }); }
        if (e.key === 'Enter') { e.preventDefault(); var x = res[act >= 0 ? act : 0]; if (x) elegir(x); }
        if (e.key === 'Escape') dd.hidden = true;
      };
      inp.onblur = function () {
        setTimeout(function () {
          dd.hidden = true;
          var cod = inp.value.split(' — ')[0].trim().toUpperCase();
          if (cod && cliPor[cod] && cliPor[cod].cod !== c.cod) elegir(cliPor[cod]);
          else if (!inp.value.trim() && c.cod) { c.cod = ''; c.razon = ''; c.localidad = ''; pintarClientes(); }
        }, 180);
      };
      dd.onmousedown = function (e) { var d = e.target.closest('div[data-k]'); if (d) { e.preventDefault(); elegir(res[+d.dataset.k]); } };
      App.$$('input[data-k]', bl).forEach(function (x) { x.oninput = function () { c[x.dataset.k] = x.value; totales(); }; });
      App.$$('.it-row', bl).forEach(function (r) {
        var it = c.items[+r.dataset.j];
        App.$$('[data-ik]', r).forEach(function (x) { x.oninput = x.onchange = function () { it[x.dataset.ik] = x.value; totales(); }; });
        $('[data-iva]', r).onclick = function (e) { it.siniva = it.siniva ? 0 : 1; e.currentTarget.classList.toggle('on', !!it.siniva); e.currentTarget.textContent = it.siniva ? '1' : '0'; totales(); };
        $('[data-delit]', r).onclick = function () { c.items.splice(+r.dataset.j, 1); if (!c.items.length) c.items.push({ cod: '', cajas: '', precio: '', siniva: 1 }); pintarClientes(); };
      });
      $('[data-addit]', bl).onclick = function () { var u = c.items[c.items.length - 1]; c.items.push({ cod: '', cajas: '', precio: '', siniva: u ? u.siniva : 1 }); pintarClientes(); };
      var del = $('[data-delcli]', bl);
      if (del) del.onclick = function () { st.clientes.splice(i, 1); render(); };
    }

    function guardar(e, reemplazar) {
      var b = $('#pguardar', main);
      var clientes = st.clientes.filter(function (c) { return c.cod; }).map(function (c) {
        return { cod: c.cod, razon: c.razon, localidad: c.localidad, pedido: c.pedido, oc: c.oc, percIva: numero(c.percIva), percIibb: numero(c.percIibb),
          items: c.items.filter(function (it) { return it.cod && numero(it.cajas); }).map(function (it) { return { cod: it.cod, cajas: numero(it.cajas), precio: numero(it.precio), siniva: it.siniva ? 1 : 0 }; }) };
      });
      var falta = st.clientes.filter(function (c) { return !c.cod && c.items.some(function (it) { return it.cod; }); }).length;
      if (falta) { App.toast('Hay productos cargados en un cliente sin elegir. Elegí el cliente o quitá el bloque.', true); return; }
      var sinItems = clientes.filter(function (c) { return !c.items.length; })[0];
      if (sinItems) { App.toast('El cliente ' + sinItems.cod + ' no tiene productos con cajas.', true); return; }
      var sinPrecio = clientes.some(function (c) { return c.items.some(function (it) { return !it.precio; }); });
      var seguir = function () {
        b.disabled = true; b.textContent = 'Guardando…';
        App.api('carga.guardar', { planilla: { numero: st.numero, fecha: st.fecha, vendedor: st.vendedor, transporte: st.transporte, clientes: clientes, reemplazar: editando || !!reemplazar } })
          .then(function (r) { App.toast('Planilla N° ' + r.numero + ' guardada.'); App.datos.planillas = null; App.datos.resumen = null; location.hash = '#/carga/ver/' + encodeURIComponent(r.numero); })
          .catch(function (err) {
            b.disabled = false; b.textContent = 'Guardar planilla';
            if (err.code === 'existe') {
              App.confirmar('Ya existe la planilla ' + esc(st.numero), 'Ya hay una planilla con ese número. ¿Querés reemplazarla por esta?', 'Reemplazar', 'danger').then(function (si) { if (si) guardar(null, true); });
            } else App.toast(err.message, true);
          });
      };
      if (sinPrecio) App.confirmar('Productos sin precio', 'Hay productos sin precio cargado. ¿Guardar igual?', 'Guardar').then(function (si) { if (si) seguir(); });
      else seguir();
    }

    render();
  }
})();
