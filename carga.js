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
      if (modo === 'ver') {
        var pl = d.planillas.filter(function (x) { return x.numero === p[1]; })[0];
        if (!pl) { if (!g) { App.toast('No encontré la planilla ' + p[1] + '.', true); location.hash = '#/carga'; } return; }
        return detalle(main, pl);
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
    var t = 0, cj = 0, pal = 0, prod = {};
    pl.clientes.forEach(function (c) {
      var x = calcCliente(c); t += x.total; cj += x.cajas;
      c.items.forEach(function (it) {
        var k = it.cod; var p = prod[k] = prod[k] || { cod: it.cod, nombre: it.nombre, cajas: 0, unidades: 0, total: 0 };
        p.cajas += Number(it.cajas) || 0; p.unidades += Number(it.unidades) || 0; p.total += (Number(it.cajas) || 0) * (Number(it.precio) || 0);
        if (it.cpp) pal += (Number(it.cajas) || 0) / it.cpp;
      });
    });
    return { total: t, cajas: cj, paletas: pal, productos: Object.keys(prod).map(function (k) { return prod[k]; }).sort(function (a, b) { return b.cajas - a.cajas; }) };
  }

  /* ---------- listado ---------- */
  function listado(main, d) {
    var ed = App.edita('carga');
    var pend = d.planillas.filter(function (p) { return !p.facturada; });
    var montoPend = pend.reduce(function (a, p) { return a + calcPlanilla(p).total; }, 0);
    var lista = d.planillas.filter(function (p) { return filtro === 'todas' || (filtro === 'pend' ? !p.facturada : p.facturada); });
    var html = '<div class="ph"><div><h1>Planilla de carga</h1><div class="sub">' + d.planillas.length + ' planillas guardadas · próxima N° ' + esc(d.siguiente) + '</div></div>' +
      (ed ? '<div class="acts"><a class="btn" href="#/carga/nueva">' + App.icono('mas2') + 'Nueva planilla</a></div>' : '') + '</div>' +
      '<div class="kpis"><div class="kpi w"><div class="l">Pendientes de factura</div><div class="v">' + pend.length + ' planilla' + (pend.length === 1 ? '' : 's') + '</div><div class="s">' + App.plata(montoPend) + '</div></div>' +
      '<div class="kpi g"><div class="l">Facturadas</div><div class="v">' + (d.planillas.length - pend.length) + '</div></div></div>' +
      '<div class="chips" id="pfil">' + [['todas', 'Todas', d.planillas.length], ['pend', 'Pendientes', pend.length], ['fact', 'Facturadas', d.planillas.length - pend.length]].map(function (x) {
        return '<button class="chip ' + (filtro === x[0] ? 'on' : '') + '" data-f="' + x[0] + '">' + x[1] + '<span class="n">' + x[2] + '</span></button>'; }).join('') + '</div>';
    if (!lista.length) html += '<div class="card empty">' + (d.planillas.length ? 'No hay planillas en este filtro.' : 'Todavía no hay planillas guardadas.') + (ed && !d.planillas.length ? '<br><br><a class="btn sm" href="#/carga/nueva">Cargar la primera</a>' : '') + '</div>';
    else html += '<div class="card list">' + lista.map(function (pl) {
      var c = calcPlanilla(pl);
      var nombres = pl.clientes.map(function (x) { return x.razon || x.cod; }).join(', ');
      return '<a class="row click ' + (pl.facturada ? '' : 'old') + '" style="text-decoration:none;color:inherit" href="#/carga/ver/' + encodeURIComponent(pl.numero) + '"><div class="t">N° ' + esc(pl.numero) + ' · ' + esc(nombres) + '</div><div class="a">' + App.plata(c.total) + '</div>' +
        '<div class="m"><span class="tag ' + (pl.facturada ? 'ok' : 'w') + '">' + (pl.facturada ? 'Facturada' : 'Pendiente') + '</span><span>' + App.fecha(pl.fecha) + '</span><span>' + esc(pl.vendedor || 'Sin vendedor') + '</span>' + (pl.transporte ? '<span>' + esc(pl.transporte) + '</span>' : '') + '<span>' + App.entero(c.cajas) + ' cajas</span></div></a>';
    }).join('') + '</div>';
    main.innerHTML = html;
    App.$$('#pfil .chip', main).forEach(function (b) { b.onclick = function () { filtro = b.dataset.f; listado(main, d); }; });
  }

  /* ---------- detalle ---------- */
  function detalle(main, pl) {
    var c = calcPlanilla(pl), ed = App.edita('carga');
    var html = '<div class="ph"><div><h1>Planilla N° ' + esc(pl.numero) + ' <span class="tag ' + (pl.facturada ? 'ok' : 'w') + '" style="font-size:12px">' + (pl.facturada ? 'Facturada' : 'Pendiente de factura') + '</span></h1><div class="sub">' + App.fecha(pl.fecha) + ' · ' + esc(pl.vendedor || 'Sin vendedor') + ' · ' + esc(pl.transporte || 'Sin transporte') + '</div></div>' +
      '<div class="acts noprint"><a class="btn ghost sm" href="#/carga">' + App.icono('atras') + 'Volver</a><button class="btn sec sm" onclick="window.print()">' + App.icono('imprimir') + 'Imprimir / PDF</button>' +
      (ed ? '<button class="btn sm ' + (pl.facturada ? 'sec' : '') + '" id="pfact">' + (pl.facturada ? 'Marcar pendiente' : '✓ Marcar facturada') + '</button><a class="btn sec sm" href="#/carga/editar/' + encodeURIComponent(pl.numero) + '">' + App.icono('lapiz') + 'Editar</a><button class="btn danger sm" id="pborrar">' + App.icono('tacho') + 'Borrar</button>' : '') + '</div></div>' +
      '<div class="kpis"><div class="kpi"><div class="l">Monto total de mercadería</div><div class="v">' + App.plata(c.total) + '</div></div><div class="kpi"><div class="l">Cajas</div><div class="v">' + App.entero(c.cajas) + '</div>' + (c.paletas ? '<div class="s">' + c.paletas.toLocaleString('es-AR', { maximumFractionDigits: 2 }) + ' paletas</div>' : '') + '</div><div class="kpi"><div class="l">Clientes</div><div class="v">' + pl.clientes.length + '</div></div></div>' +
      '<section><h2>Resumen detallado por cliente</h2>';
    pl.clientes.forEach(function (cl) {
      var x = calcCliente(cl);
      html += '<div class="card" style="margin-bottom:12px"><div class="row sub"><div class="t">' + esc(cl.nro) + '. ' + esc(cl.razon) + ' <span class="muted" style="font-weight:500">' + esc(cl.cod) + '</span></div><div class="a">' + App.plata(x.total) + '</div>' +
        '<div class="m"><span>' + esc(cl.localidad) + '</span>' + (cl.pedido ? '<span>Pedido ' + esc(cl.pedido) + '</span>' : '') + (cl.oc ? '<span>OC ' + esc(cl.oc) + '</span>' : '') + '</div></div>' +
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
    var bf = $('#pfact', main);
    if (bf) bf.onclick = function () {
      bf.disabled = true;
      App.api('carga.facturada', { numero: pl.numero, valor: !pl.facturada }).then(function () {
        pl.facturada = !pl.facturada; App.datos.resumen = null; App.LS.del('cache.' + App.user.usuario + '.planillas');
        App.toast(pl.facturada ? 'Planilla ' + pl.numero + ' marcada como facturada.' : 'Planilla ' + pl.numero + ' vuelve a pendiente.');
        detalle(main, pl);
      }).catch(function (e) { bf.disabled = false; App.toast(e.message, true); });
    };
    var bb = $('#pborrar', main);
    if (bb) bb.onclick = function () {
      App.confirmar('Borrar planilla', '¿Borrar la planilla N° ' + esc(pl.numero) + ' con sus ' + pl.clientes.length + ' clientes? No se puede deshacer.', 'Borrar', 'danger').then(function (si) {
        if (!si) return;
        App.api('carga.borrar', { numero: pl.numero }).then(function () { App.toast('Planilla borrada.'); App.datos.planillas = null; App.datos.resumen = null; location.hash = '#/carga'; App.ir(true); }).catch(function (e) { App.toast(e.message, true); });
      });
    };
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

    function conectarCliente(bl) {
      var i = +bl.dataset.i, c = st.clientes[i];
      var inp = $('.ccli', bl), dd = $('.ddl', bl), act = -1, res = [];
      var buscar = function () {
        var q = App.norm(inp.value.split(' — ')[0]);
        if (q.length < 2) { dd.hidden = true; return; }
        res = bases.clientes.filter(function (x) { return App.norm(x.cod + ' ' + x.razon + ' ' + x.fantasia).indexOf(q) >= 0; }).slice(0, 30);
        act = -1;
        dd.innerHTML = res.length ? res.map(function (x, k) { return '<div data-k="' + k + '"><b>' + esc(x.cod) + '</b> ' + esc(x.razon) + '<small>' + esc(x.localidad) + (x.fantasia && x.fantasia !== x.razon ? ' · ' + esc(x.fantasia) : '') + '</small></div>'; }).join('') : '<div class="muted">Sin resultados</div>';
        dd.hidden = false;
      };
      var elegir = function (x) { c.cod = x.cod; c.razon = x.razon; c.localidad = x.localidad; dd.hidden = true; pintarClientes(); };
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
