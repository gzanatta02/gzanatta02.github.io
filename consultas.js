/* Consultas: un buscador tipo chat que responde preguntas simples con los datos de la app, sin inteligencia artificial.
 * Entiende palabras clave (saldo, debe, cheques, caja, ventas, Totals, gastos, recibos, planillas) + nombres de clientes,
 * sociedades y períodos (hoy, esta semana, este mes, mes pasado, nombres de meses). Cada respuesta usa solo las secciones
 * que el usuario tiene permitidas y los mismos datos que ve en esas pantallas. */
(function () {
  'use strict';
  var esc = App.esc, $ = App.$, $$ = App.$$, plata = App.plata, fecha = App.fecha;
  var historial = [];
  var MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  var r2 = function (n) { return Math.round((Number(n) || 0) * 100) / 100; };
  var iso = function (d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  var dmy2iso = function (s) { s = String(s || ''); return s.length >= 10 ? s.slice(6, 10) + '-' + s.slice(3, 5) + '-' + s.slice(0, 2) : s; };
  var n0 = function (n) { return App.entero(Math.round(Number(n) || 0)); };
  var usd = function (n) { return 'US$ ' + (Number(n) || 0).toLocaleString('es-AR', { maximumFractionDigits: 0 }); };

  /* ---------- datos (usa lo que ya está en memoria o lo pide al servidor) ---------- */
  var ACC = { cc: 'cc', cobranzas: 'cobranzas', cajas: 'cajas', ventas: 'ventas', totals: 'totals', gastos: 'gastos', planillas: 'carga.planillas', bases: 'carga.bases' };
  function traer(clave) {
    if (App.datos[clave]) return Promise.resolve(App.datos[clave]);
    var guardado = App.LS.get('cache.' + App.user.usuario + '.' + clave);
    return App.api(ACC[clave]).then(function (r) { App.datos[clave] = r.datos; return r.datos; })
      .catch(function (e) { if (guardado) return guardado; throw e; });
  }

  /* ---------- texto ---------- */
  var VACIAS = ('cuanto cuantos cuanta cuantas debe deben debo debemos adeuda adeudan me nos te le les lo la los las el de del al a que quien quienes ' +
    'saldo saldos cuenta cuentas corriente cliente clientes tiene tienen tengo tenemos cual cuales es son esta estan este esto en por para con y o u un una unos unas ' +
    'mostrame muestrame decime dime dame ver info informacion datos sobre como va van hay hubo fue total totales plata pesos ' +
    'deuda deudas pendiente pendientes factura facturas facturado facturada facturo facturamos venta ventas vendio vendimos vendido compro compraron ' +
    'ultimo ultima ultimos ultimas pago pagos pago pagaron mes meses ano semana hoy ayer pasado pasada proximo proxima actual curso sr sra srl sa sas ' +
    'cobrar cobranza cobranzas resumen estado consulta necesito quiero saber podes podrias favor porfa gracias hola che').split(' ');
  var vacia = {}; VACIAS.concat(MESES).forEach(function (w) { vacia[w] = 1; });
  function palabras(q) { return App.norm(q).replace(/[^a-z0-9ñ ]/g, ' ').split(/\s+/).filter(Boolean); }
  function resto(q) { return palabras(q).filter(function (w) { return !vacia[w] && w.length >= 2 && !/^\d{1,2}$/.test(w) && !/^20\d\d$/.test(w); }); }

  /* Período pedido en la pregunta: {d, h, label} (fechas ISO) o null. */
  function periodo(q) {
    var t = App.norm(q), hoy = new Date(App.hoyISO() + 'T00:00:00'), d, h;
    var ini = function (y, m) { return new Date(y, m, 1); }, fin = function (y, m) { return new Date(y, m + 1, 0); };
    if (/\bhoy\b/.test(t)) return { d: iso(hoy), h: iso(hoy), label: 'hoy' };
    if (/\bmanana\b/.test(t)) { d = new Date(hoy); d.setDate(d.getDate() + 1); return { d: iso(d), h: iso(d), label: 'mañana' }; }
    if (/\bayer\b/.test(t)) { d = new Date(hoy); d.setDate(d.getDate() - 1); return { d: iso(d), h: iso(d), label: 'ayer' }; }
    if (/(proxima|que viene|siguiente) semana|semana (que viene|proxima)/.test(t)) { d = new Date(hoy); d.setDate(d.getDate() + (8 - (d.getDay() || 7))); h = new Date(d); h.setDate(h.getDate() + 6); return { d: iso(d), h: iso(h), label: 'la semana que viene' }; }
    if (/(esta|la) semana/.test(t)) { d = new Date(hoy); d.setDate(d.getDate() - ((d.getDay() || 7) - 1)); h = new Date(d); h.setDate(h.getDate() + 6); return { d: iso(d), h: iso(h), label: 'esta semana' }; }
    if (/mes pasado|mes anterior|ultimo mes/.test(t)) { var mp = hoy.getMonth() - 1, yp = hoy.getFullYear(); if (mp < 0) { mp = 11; yp--; } return { d: iso(ini(yp, mp)), h: iso(fin(yp, mp)), label: MESES[mp] + ' ' + yp }; }
    if (/(este|el) mes|mes (actual|en curso)/.test(t)) return { d: iso(ini(hoy.getFullYear(), hoy.getMonth())), h: iso(fin(hoy.getFullYear(), hoy.getMonth())), label: MESES[hoy.getMonth()] + ' ' + hoy.getFullYear() };
    if (/(este|el) ano|en el ano/.test(t)) return { d: hoy.getFullYear() + '-01-01', h: hoy.getFullYear() + '-12-31', label: 'el año ' + hoy.getFullYear() };
    var ms = [], ws = palabras(q), anio = (t.match(/\b(20\d\d)\b/) || [])[1];
    ws.forEach(function (w) { var i = MESES.indexOf(w === 'setiembre' ? 'septiembre' : w); if (i >= 0) ms.push(i); });
    if (ms.length) {
      var y = anio ? +anio : (ms[0] > hoy.getMonth() ? hoy.getFullYear() - 1 : hoy.getFullYear());
      var a = Math.min.apply(null, ms), b = Math.max.apply(null, ms);
      return { d: iso(ini(y, a)), h: iso(fin(y, b)), label: a === b ? MESES[a] + ' ' + y : MESES[a] + ' a ' + MESES[b] + ' ' + y };
    }
    return null;
  }
  var dentro = function (f, p) { return !p || (f >= p.d && f <= p.h); };

  /* Busca clientes cuyo nombre/código contenga todas las palabras que quedan de la pregunta. */
  function buscarClientes(lista, q) {
    var ws = resto(q); if (!ws.length) return [];
    var res = lista.filter(function (c) { var t = App.norm(c.cod + ' ' + c.razon + ' ' + (c.fantasia || '')); return ws.every(function (w) { return t.indexOf(w) >= 0; }); });
    if (!res.length && ws.length > 1) res = lista.filter(function (c) { var t = App.norm(c.cod + ' ' + c.razon + ' ' + (c.fantasia || '')); return ws.filter(function (w) { return w.length >= 3 && t.indexOf(w) >= 0; }).length >= ws.length - 1; });
    var exacto = res.filter(function (c) { return App.norm(c.cod) === ws.join(' ') || App.norm(c.razon) === ws.join(' '); });
    return exacto.length ? exacto : res;
  }

  /* ---------- respuestas ---------- */
  var kv = function (filas) { return '<table class="cq-t">' + filas.filter(Boolean).map(function (f) { return '<tr><td>' + f[0] + '</td><td class="num">' + f[1] + '</td></tr>'; }).join('') + '</table>'; };
  var link = function (href, txt) { return '<a class="btn ghost sm" href="' + href + '">' + txt + '</a>'; };
  var opciones = function (titulo, lista) { return '<p>' + titulo + '</p><div class="cq-ops">' + lista.map(function (o) { return '<button class="chip" data-q="' + esc(o[1]) + '">' + esc(o[0]) + '</button>'; }).join('') + '</div>'; };
  var no = function (sec) { return '<p>No tenés acceso a <b>' + sec + '</b>. Pedile al administrador que te lo habilite.</p>'; };

  /* Lista de clientes para buscar: cuentas corrientes (si tiene acceso), si no cobranzas, si no el maestro. */
  function clientesBase() {
    if (App.puede('cuentas')) return traer('cc').then(function (d) { return { src: 'cc', d: d, lista: Object.keys(d.clientes).map(function (k) { return d.clientes[k]; }) }; });
    if (App.puede('cobranzas')) return traer('cobranzas').then(function (d) {
      var m = {}; d.filas.forEach(function (f) { var c = m[f.cod] = m[f.cod] || { cod: f.cod, razon: f.razon, saldo: 0, filas: [] }; c.saldo += f.pend; c.filas.push(f); });
      return { src: 'cob', d: d, lista: Object.keys(m).map(function (k) { return m[k]; }) };
    });
    return Promise.resolve({ src: '', lista: [] });
  }

  function respCliente(c, base, q) {
    var p = periodo(q), html = '<p><b>' + esc(App.titulo(c.razon)) + '</b> <span class="muted">(' + esc(c.cod) + ')</span></p>', pend = [];
    if (base.src === 'cc') {
      var d = base.d;
      pend = Object.keys(d.deb).map(function (k) { return d.deb[k]; }).filter(function (x) { return x.cli === c.cod && x.pend > 0.004; }).sort(function (a, b) { return a.fecha < b.fecha ? -1 : 1; });
      var venc = r2(pend.filter(function (x) { return App.dias(x.fecha) > 30; }).reduce(function (a, x) { return a + x.pend; }, 0));
      var pagos = (d.movs || []).filter(function (m) { return m.cli === c.cod && (m.tipo === 'REC' || m.recibo) && !(m.estado === 'Anulado' || (m.recibo && m.estado !== 'Aprobado')); }).sort(function (a, b) { return a.fecha < b.fecha ? 1 : -1; });
      html += kv([['Saldo', '<b>' + plata(c.saldo) + '</b>'], venc ? ['Con más de 30 días', plata(venc)] : null, c.favor ? ['Saldo a favor', plata(c.favor)] : null,
        ['Comprobantes pendientes', pend.length], pend.length ? ['El más viejo', fecha(pend[0].fecha) + ' · ' + App.dias(pend[0].fecha) + ' días'] : null,
        pagos.length ? ['Último pago', fecha(pagos[0].fecha) + ' · ' + plata(pagos[0].haber)] : ['Último pago', '—'], c.vend ? ['Vendedor', esc(App.titulo(c.vend))] : null]);
      if (pend.length) html += '<table class="cq-t sm"><tr><th>Fecha</th><th>Comprobante</th><th class="num">Pendiente</th></tr>' + pend.slice(0, 8).map(function (x) { return '<tr><td>' + fecha(x.fecha) + '</td><td>' + esc(x.nro || x.key) + '</td><td class="num">' + plata(x.pend) + '</td></tr>'; }).join('') + '</table>' + (pend.length > 8 ? '<p class="muted">… y ' + (pend.length - 8) + ' más.</p>' : '');
      html += '<div class="cq-acts">' + link('#/cuentas/c/' + encodeURIComponent(c.cod), 'Ver cuenta corriente') + '</div>';
    } else if (base.src === 'cob') {
      pend = c.filas.slice().sort(function (a, b) { return a.emi < b.emi ? -1 : 1; });
      html += kv([['Pendiente de cobro', '<b>' + plata(c.saldo) + '</b>'], ['Facturas pendientes', pend.length], pend.length ? ['La más vieja', fecha(pend[0].emi) + ' · ' + App.dias(pend[0].emi) + ' días'] : null]);
    }
    // ventas del cliente, si tiene acceso a Ventas
    if (!App.puede('ventas')) return Promise.resolve(html);
    return traer('ventas').then(function (v) {
      var cs = v.fact.comps.filter(function (x) { return x[1] === c.cod && dentro(dmy2iso(x[0]), p); });
      if (!cs.length) return html + '<p class="muted">Sin facturas de distribución' + (p ? ' en ' + p.label : '') + '.</p>';
      var tot = cs.reduce(function (a, x) { return a + x[6]; }, 0), facs = cs.filter(function (x) { return x[4] === 'FAC'; });
      var ult = facs.map(function (x) { return dmy2iso(x[0]); }).sort().pop();
      return html + '<p class="cq-sub">Compras' + (p ? ' (' + p.label + ')' : ' (abril a hoy)') + '</p>' + kv([['Facturado', plata(tot)], ['Facturas', facs.length], ult ? ['Última compra', fecha(ult) + ' · hace ' + App.dias(ult) + ' días'] : null]);
    });
  }

  function respDeudores(q, base) {
    if (!base.lista.length) return no('Cuentas corrientes ni Cobranzas');
    var t = App.norm(q), soloVenc = /vencid|atrasad|mas de 30|\+ ?30|moros/.test(t), d = base.d;
    var conV = base.lista.map(function (c) {
      var v = base.src === 'cc' ? Object.keys(d.deb).map(function (k) { return d.deb[k]; }).filter(function (x) { return x.cli === c.cod && x.pend > 0.004 && App.dias(x.fecha) > 30; }).reduce(function (a, x) { return a + x.pend; }, 0)
        : c.filas.filter(function (x) { return App.dias(x.emi) > 30; }).reduce(function (a, x) { return a + x.pend; }, 0);
      return { c: c, v: r2(v) };
    }).filter(function (x) { return (soloVenc ? x.v : x.c.saldo) > 0.004; }).sort(function (a, b) { return soloVenc ? b.v - a.v : b.c.saldo - a.c.saldo; });
    var tot = conV.reduce(function (a, x) { return a + (soloVenc ? x.v : x.c.saldo); }, 0);
    return '<p>' + (soloVenc ? 'Clientes con deuda de más de 30 días' : 'Clientes que más deben') + ': <b>' + plata(tot) + '</b> entre ' + conV.length + ' clientes.</p>' +
      '<table class="cq-t sm"><tr><th>Cliente</th><th class="num">Saldo</th><th class="num">+30 días</th></tr>' + conV.slice(0, 10).map(function (x) {
        return '<tr class="cq-cli" data-q="saldo ' + esc(x.c.cod) + '"><td>' + esc(App.titulo(x.c.razon)) + '</td><td class="num">' + plata(x.c.saldo) + '</td><td class="num">' + (x.v ? plata(x.v) : '—') + '</td></tr>';
      }).join('') + '</table>' + (conV.length > 10 ? '<p class="muted">Tocá un cliente para ver su detalle. Hay ' + (conV.length - 10) + ' más en Cuentas corrientes.</p>' : '');
  }

  function respCheques(q) {
    if (!App.puede('cajas')) return Promise.resolve(no('Cajas'));
    return traer('cajas').then(function (c) {
      var p = periodo(q), t = App.norm(q), lista = (c.cheques || []).slice();
      if (/vencid|ya se pueden|para depositar ya|atrasad/.test(t)) { p = { d: '2000-01-01', h: App.hoyISO(), label: 'que ya se pueden depositar' }; }
      if (p) lista = lista.filter(function (x) { return dentro(x.depositar || x.fecha, p); });
      var ws = resto(q).filter(function (w) { return !/^(cheque|cheques|echeq|echeqs|cartera|vence|vencen|vencimiento|depositar|deposito|banco)$/.test(w); });
      if (ws.length) { var f = lista.filter(function (x) { var s = App.norm(x.cliente + ' ' + x.banco + ' ' + x.numero + ' ' + ((c.bcra || {})[String(x.cuit).replace(/\D/g, '')] || {}).librador); return ws.every(function (w) { return s.indexOf(w) >= 0; }); }); if (f.length) lista = f; }
      lista.sort(function (a, b) { return (a.depositar || a.fecha) < (b.depositar || b.fecha) ? -1 : 1; });
      var tot = lista.reduce(function (a, x) { return a + x.importe; }, 0);
      if (!lista.length) return '<p>No hay cheques en cartera' + (p ? ' ' + (p.label.indexOf('que') === 0 ? p.label : 'para ' + p.label) : '') + '.</p>';
      var alerta = lista.filter(function (x) { var b = (c.bcra || {})[String(x.cuit).replace(/\D/g, '')]; return b && b.estado && b.estado !== 'Normal'; });
      return '<p>Cheques en cartera' + (p ? ' ' + (p.label.indexOf('que') === 0 ? p.label : 'a depositar ' + p.label) : '') + ': <b>' + lista.length + '</b> por <b>' + plata(tot) + '</b>.</p>' +
        '<table class="cq-t sm"><tr><th>Depositar</th><th>Cliente</th><th>Banco · N°</th><th class="num">Importe</th></tr>' + lista.slice(0, 15).map(function (x) {
          var b = (c.bcra || {})[String(x.cuit).replace(/\D/g, '')];
          return '<tr><td>' + fecha(x.depositar || x.fecha) + '</td><td>' + esc(App.titulo(x.cliente || '')) + (b && b.estado && b.estado !== 'Normal' ? ' <span class="tag a">BCRA: ' + esc(b.estado) + '</span>' : '') + '</td><td>' + esc(App.titulo(x.banco || '')) + ' · ' + esc(x.numero) + '</td><td class="num">' + plata(x.importe) + '</td></tr>';
        }).join('') + '</table>' + (lista.length > 15 ? '<p class="muted">… y ' + (lista.length - 15) + ' más.</p>' : '') +
        (alerta.length ? '<p>⚠️ ' + alerta.length + ' cheque(s) con librador para revisar en la Central de Deudores del BCRA.</p>' : '') + '<div class="cq-acts">' + link('#/cajas', 'Ver Cajas') + '</div>';
    });
  }

  function respCajas(q) {
    if (!App.puede('cajas')) return Promise.resolve(no('Cajas'));
    return traer('cajas').then(function (c) {
      var t = App.norm(q), cajas = c.cajas.slice();
      var f = cajas.filter(function (k) { var s = App.norm(k.hoja + ' ' + k.cuenta); return (/efectivo|caja chica/.test(t) && /efectivo/.test(s)) || (/mercado ?pago|\bmp\b/.test(t) && /mercado|\bmp\b/.test(s)) || (/bbva|frances/.test(t) && /bbva|frances/.test(s)) || (/macro/.test(t) && /macro/.test(s)) || (/nacion/.test(t) && /nacion/.test(s)); });
      if (f.length) cajas = f;
      var saldo = function (k) { var m = k.movs; return m.length ? m[m.length - 1][6] : 0; }, ult = function (k) { var m = k.movs; return m.length ? m[m.length - 1][0] : ''; };
      var tot = cajas.reduce(function (a, k) { return a + saldo(k); }, 0), chq = (c.cheques || []).reduce(function (a, x) { return a + x.importe; }, 0);
      return '<p>' + (f.length ? 'Saldo' : 'Saldos de las cajas') + ':</p>' + kv(cajas.map(function (k) { return [esc(App.titulo(k.cuenta || k.hoja)) + ' <span class="muted">al ' + fecha(ult(k)) + '</span>', plata(saldo(k))]; })
        .concat(f.length ? [] : [['<b>Total cajas</b>', '<b>' + plata(tot) + '</b>'], ['Cheques en cartera (' + (c.cheques || []).length + ')', plata(chq)]])) + '<div class="cq-acts">' + link('#/cajas', 'Ver Cajas') + '</div>';
    });
  }

  function respTotals(q) {
    if (!App.puede('totals')) return Promise.resolve(no('Acuerdo Totals'));
    return traer('totals').then(function (d) {
      var M = d.tot.meses, p = periodo(q), m = null;
      if (p) m = M.filter(function (x) { return x.id === p.d.slice(0, 7) || x.id === p.h.slice(0, 7); }).pop();
      if (!m) m = M.filter(function (x) { return x.enCurso; })[0] || M[M.length - 1];
      var tc = m.tc || 0, dol = tc ? m.usdPesos / tc : 0, pend = M.filter(function (x) { return x.pendiente > 0.004; });
      var totPend = pend.reduce(function (a, x) { return a + x.pendiente; }, 0);
      var porU = m.botSaldo > 0 && m.aEntregar && m.retiradas && m.aEntregar > m.retiradas;
      var html = '<p><b>Acuerdo Totals · ' + esc(m.label) + (m.enCurso ? ' (en curso, al ' + esc(m.hasta || '') + ')' : '') + '</b></p>' + kv([
        ['Dólares del mes', usd(dol) + ' × $ ' + App.entero(tc) + ' = ' + plata(m.usdPesos)],
        m.retiros ? ['Menos retiros de los socios', '− ' + plata(m.retiros)] : null,
        ['<b>Saldo en pesos (dólares − retiros)</b>', '<b>' + plata(m.saldo) + '</b>'],
        ['Crédito en botellas', n0(m.aEntregar) + ' botellas · ' + plata(m.credito)],
        ['Retiradas', n0(m.retiradas) + ' botellas'],
        m.botSaldo >= 0 ? ['<b>Quedan por retirar</b>', '<b>' + (porU ? n0(m.aEntregar - m.retiradas) : '≈ ' + n0(m.botSaldo / 2250)) + ' botellas</b> · ' + plata(m.botSaldo)]
          : ['<b>Excedente (se paga)</b>', '<b>' + plata(-m.botSaldo) + '</b>'],
        m.enCurso && m.totalPlanilla ? ['Total de la planilla (saldo + botellas)', plata(m.totalPlanilla)] : null,
        !m.enCurso ? ['Pendiente de cobro del mes', plata(m.pendiente)] : null]);
      html += '<p class="cq-sub">Deuda total de Totals (meses cerrados)</p>' + kv([['<b>Pendiente</b>', '<b>' + plata(totPend) + '</b>']].concat(pend.map(function (x) { return [esc(x.label), plata(x.pendiente)]; })));
      return html + '<div class="cq-acts">' + link('#/totals', 'Ver Acuerdo Totals') + '</div>';
    });
  }

  function respVentas(q, cli) {
    if (!App.puede('ventas')) return Promise.resolve(no('Ventas'));
    return traer('ventas').then(function (v) {
      var hasta = dmy2iso(v.fact.hasta), p = periodo(q) || { d: hasta.slice(0, 8) + '01', h: hasta, label: MESES[+hasta.slice(5, 7) - 1] + ' ' + hasta.slice(0, 4) };
      var internos = v.fact.internos || [];
      var cs = v.fact.comps.filter(function (x) { return internos.indexOf(x[1]) < 0 && dentro(dmy2iso(x[0]), p); });
      var dist = cs.reduce(function (a, x) { return a + x[6]; }, 0);
      var sal = (v.sal && v.sal.dias || []).filter(function (x) { return dentro(dmy2iso(x[0]), p); }).reduce(function (a, x) { return a + x[2]; }, 0);
      var porC = {}; cs.forEach(function (x) { var k = x[1]; (porC[k] = porC[k] || { razon: x[2], tot: 0 }).tot += x[6]; });
      var top = Object.keys(porC).map(function (k) { return { cod: k, razon: porC[k].razon, tot: porC[k].tot }; }).sort(function (a, b) { return b.tot - a.tot; });
      return '<p>Ventas de <b>' + esc(p.label) + '</b>' + (p.h > hasta ? ' <span class="muted">(facturación cargada hasta el ' + fecha(hasta) + ')</span>' : '') + ':</p>' +
        kv([['Distribución', plata(dist) + ' · ' + cs.filter(function (x) { return x[4] === 'FAC'; }).length + ' facturas'], ['Salón', plata(sal)], ['<b>Total</b>', '<b>' + plata(dist + sal) + '</b>']]) +
        (top.length ? '<p class="cq-sub">Clientes que más compraron</p><table class="cq-t sm">' + top.slice(0, 5).map(function (x) { return '<tr class="cq-cli" data-q="saldo ' + esc(x.cod) + '"><td>' + esc(App.titulo(x.razon)) + '</td><td class="num">' + plata(x.tot) + '</td></tr>'; }).join('') + '</table>' : '') +
        '<div class="cq-acts">' + link('#/ventas', 'Ver Ventas') + '</div>';
    });
  }

  function respGastos(q) {
    if (!App.puede('gastos')) return Promise.resolve(no('Gastos'));
    return traer('gastos').then(function (g) {
      var p = periodo(q), filas = g.filas;
      if (!p) { var ult = filas.reduce(function (m, x) { return x.fecha.slice(0, 7) > m ? x.fecha.slice(0, 7) : m; }, ''); p = { d: ult + '-01', h: ult + '-31', label: MESES[+ult.slice(5, 7) - 1] + ' ' + ult.slice(0, 4) }; }
      var ws = resto(q).filter(function (w) { return !/^(gasto|gastos|retiro|retiros|retiro|socio|socios|sociedad|sociedades|gasto)$/.test(w); });
      var ent = ws.length ? (g.entidades || []).filter(function (e) { var s = App.norm(e); return ws.every(function (w) { return s.indexOf(w) >= 0; }); }) : [];
      var f = filas.filter(function (x) { return dentro(x.fecha, p) && (!ent.length || ent.indexOf(x.asignado) >= 0); });
      var porE = {}; f.forEach(function (x) { porE[x.asignado] = (porE[x.asignado] || 0) + x.importe; });
      var tot = f.reduce(function (a, x) { return a + x.importe; }, 0);
      return '<p>Gastos y retiros de <b>' + esc(p.label) + '</b>' + (ent.length ? ' · ' + esc(ent.map(App.titulo).join(', ')) : '') + ': <b>' + plata(tot) + '</b> (' + f.length + ' movimientos).</p>' +
        kv(Object.keys(porE).sort(function (a, b) { return porE[b] - porE[a]; }).map(function (k) { return [esc(App.titulo(k)), plata(porE[k])]; })) + '<div class="cq-acts">' + link('#/gastos', 'Ver Gastos') + '</div>';
    });
  }

  function respRecibos() {
    if (!App.puede('cuentas')) return Promise.resolve(no('Cuentas corrientes'));
    return traer('cc').then(function (d) {
      var rev = d.recibos.filter(function (r) { return r.estado === 'En revisión'; });
      if (!rev.length) return '<p>No hay recibos en revisión. ✅</p>';
      return '<p>Recibos en revisión: <b>' + rev.length + '</b> por <b>' + plata(rev.reduce(function (a, r) { return a + r.total; }, 0)) + '</b>.</p><table class="cq-t sm">' +
        rev.map(function (r) { return '<tr><td><a href="#/cuentas/r/' + encodeURIComponent(r.id) + '">' + esc(r.numero) + '</a></td><td>' + fecha(r.fecha) + '</td><td>' + esc(App.titulo(r.razon)) + '</td><td class="num">' + plata(r.total) + '</td></tr>'; }).join('') + '</table>';
    });
  }

  function respPlanillas(q) {
    if (!App.puede('carga')) return Promise.resolve(no('Planilla de carga'));
    return traer('planillas').then(function (d) {
      var t = App.norm(q || ''), pp = periodo(q);
      var p = d.planillas.filter(function (x) { return !x.facturada && dentro(x.fecha, pp); }).sort(function (a, b) { return a.fecha < b.fecha ? -1 : 1; });
      if (!p.length) return '<p>No hay planillas de carga pendientes de factura' + (pp ? ' de ' + esc(pp.label) : '') + '. ✅</p>';
      var clis = function (x) { return Array.isArray(x.clientes) ? x.clientes : Object.keys(x.clientes || {}).map(function (k) { return x.clientes[k]; }); };
      var tot = { cajas: 0, unid: 0 }, prods = {};
      var filas = p.map(function (x) {
        var cj = 0, un = 0;
        clis(x).forEach(function (c) { (c.items || []).forEach(function (it) {
          cj += it.cajas || 0; un += it.unidades || 0;
          var k = it.nombre || it.cod, pr = prods[k] = prods[k] || { cajas: 0, unid: 0 }; pr.cajas += it.cajas || 0; pr.unid += it.unidades || 0;
        }); });
        tot.cajas += cj; tot.unid += un;
        var nombres = clis(x).map(function (c) { return App.titulo(c.razon || c.cod || ''); }).filter(Boolean).join(', ');
        return '<tr><td><a href="#/carga/ver/' + encodeURIComponent(x.numero) + '">N° ' + esc(x.numero) + '</a><br><span class="muted">' + fecha(x.fecha) + '</span></td><td>' + esc(nombres) + '</td><td class="num">' + n0(cj) + '</td><td class="num">' + n0(un) + '</td></tr>';
      });
      var html = '<p>Planillas pendientes de factura' + (pp ? ' de ' + esc(pp.label) : '') + ': <b>' + p.length + '</b> · <b>' + n0(tot.cajas) + ' cajas</b> · <b>' + n0(tot.unid) + ' unidades</b>.</p>' +
        '<table class="cq-t sm"><tr><th>Planilla</th><th>Clientes</th><th class="num">Cajas</th><th class="num">Unidades</th></tr>' + filas.join('') +
        '<tr><td colspan="2"><b>Total</b></td><td class="num"><b>' + n0(tot.cajas) + '</b></td><td class="num"><b>' + n0(tot.unid) + '</b></td></tr></table>';
      var lp = Object.keys(prods).sort(function (a, b) { return prods[b].unid - prods[a].unid; });
      var todos = /unidad|botella|producto|articulo|detalle/.test(t);
      html += '<p class="cq-sub">Por producto</p><table class="cq-t sm"><tr><th>Producto</th><th class="num">Cajas</th><th class="num">Unidades</th></tr>' +
        (todos ? lp : lp.slice(0, 8)).map(function (k) { return '<tr><td>' + esc(App.titulo(k)) + '</td><td class="num">' + n0(prods[k].cajas) + '</td><td class="num">' + n0(prods[k].unid) + '</td></tr>'; }).join('') + '</table>' +
        (!todos && lp.length > 8 ? '<p class="muted">… y ' + (lp.length - 8) + ' productos más (preguntá «unidades pendientes por producto» para verlos todos).</p>' : '');
      return html + '<div class="cq-acts">' + link('#/carga/pendientes', 'Ver pendientes') + '</div>';
    });
  }

  function ayuda() {
    var ej = [];
    if (App.puede('cuentas') || App.puede('cobranzas')) ej.push(['¿Cuánto debe López?', 'cuanto debe lopez'], ['¿Quién debe más?', 'quien debe mas'], ['Deudas de más de 30 días', 'deudores vencidos']);
    if (App.puede('totals')) ej.push(['¿Cuánto me debe Totals?', 'cuanto me debe totals']);
    if (App.puede('cajas')) ej.push(['Cheques que vencen esta semana', 'cheques esta semana'], ['¿Cuánto hay en las cajas?', 'saldo de cajas']);
    if (App.puede('ventas')) ej.push(['Ventas de este mes', 'ventas de este mes'], ['Ventas de noviembre', 'ventas de noviembre']);
    if (App.puede('gastos')) ej.push(['Gastos del mes pasado', 'gastos del mes pasado']);
    if (App.puede('cuentas')) ej.push(['Recibos a revisar', 'recibos en revision']);
    if (App.puede('carga')) ej.push(['Planillas sin facturar', 'planillas pendientes'], ['Unidades pendientes', 'cuantas unidades hay pendientes en las planillas de carga']);
    return opciones('Preguntame con palabras simples. Por ejemplo:', ej);
  }

  /* ---------- interpretar la pregunta ---------- */
  function responder(q) {
    var t = App.norm(q);
    if (!t.trim() || /^(ayuda|help|\?|que (podes|puedo|sabes)|hola|buen(os|as))/.test(t.trim())) return Promise.resolve(ayuda());
    if (!/totals|acuerdo/.test(t) && /planilla|sin factur|por factur|a factur|pendientes? de factur|(unidades|botellas|cajas)( que)?( hay)? (pendiente|sin |por |a )|pendientes? de (cargar|despach|entreg)|sin despach/.test(t)) return respPlanillas(q);
    if (/totals|acuerdo|botella/.test(t)) return respTotals(q);
    if (/recibo/.test(t)) return respRecibos();
    if (/cheque|echeq/.test(t)) return respCheques(q);
    if (/\bcajas?\b|efectivo|mercado ?pago|\bmp\b|bbva|\bbancos?\b|disponible|cuanta plata hay|cuanto hay/.test(t)) return respCajas(q);
    if (/gasto|retiro/.test(t)) return respGastos(q);
    var esVenta = /\bvent|vendi|vendim|factur(o|amos|acion|ado)|compr(o|aron|as)/.test(t);
    var esRanking = /quien(es)? (me |nos )?debe|mayor(es)? deud|deudor|moros|ranking|vencid|atrasad|mas de 30|top/.test(t);
    return clientesBase().then(function (base) {
      var cands = base.lista.length ? buscarClientes(base.lista, q) : [];
      if (esRanking && (cands.length !== 1)) return respDeudores(q, base);
      if (cands.length === 1) return respCliente(cands[0], base, q);
      if (cands.length > 1 && cands.length <= 12) return opciones('Encontré ' + cands.length + ' clientes. ¿Cuál?', cands.map(function (c) { return [App.titulo(c.razon) + ' (' + c.cod + ')', (esVenta ? 'ventas ' : 'saldo ') + c.cod]; }));
      if (esVenta) return respVentas(q);
      if (cands.length > 12) return '<p>Hay ' + cands.length + ' clientes que coinciden. Escribí un poco más del nombre.</p>';
      if (/debe|deuda|saldo|cobr/.test(t)) {
        if (!resto(q).length) return respDeudores(q, base);
        return '<p>No encontré un cliente con «' + esc(resto(q).join(' ')) + '»' + (base.src ? '' : ' (no tenés acceso a Cuentas corrientes ni Cobranzas)') + '. Probá con otra parte del nombre o con el código (por ej. M00525).</p>';
      }
      return '<p>No entendí la pregunta. 🤔</p>' + ayuda();
    });
  }

  /* ---------- pantalla ---------- */
  App.ruta('consultas', function (main) {
    main.innerHTML = '<div class="ph"><div><h1>Consultas</h1><div class="sub">Preguntá por saldos, cheques, cajas, ventas, Totals… Responde con los datos de la app.</div></div></div>' +
      '<div class="cq-log" id="cqlog"></div>' +
      '<form class="cq-in" id="cqf" autocomplete="off"><input id="cqq" placeholder="Ej.: ¿cuánto debe López?" enterkeyhint="send"><button class="btn" aria-label="Preguntar">Preguntar</button></form>';
    var log = $('#cqlog', main), inp = $('#cqq', main);
    var pintar = function () {
      log.innerHTML = historial.map(function (h) { return '<div class="cq-msg ' + h.de + '">' + (h.de === 'yo' ? esc(h.txt) : h.html) + '</div>'; }).join('');
      $$('[data-q]', log).forEach(function (b) { b.onclick = function () { preguntar(b.dataset.q); }; });
      var u = log.lastElementChild; if (u) u.scrollIntoView({ block: 'start', behavior: 'smooth' });
    };
    var preguntar = function (q) {
      q = String(q || '').trim(); if (!q) return;
      historial.push({ de: 'yo', txt: q }); var r = { de: 'bot', html: '<p class="muted">Buscando…</p>' }; historial.push(r); pintar();
      responder(q).then(function (h) { r.html = h; }, function (e) { r.html = '<p>No pude traer los datos: ' + esc(e.message || e) + '</p>'; }).then(function () { if (historial.length > 40) historial.splice(0, historial.length - 40); pintar(); });
    };
    $('#cqf', main).onsubmit = function (e) { e.preventDefault(); var q = inp.value; inp.value = ''; preguntar(q); };
    if (!historial.length) historial.push({ de: 'bot', html: '<p>¡Hola ' + esc(App.titulo((App.user.nombre || App.user.usuario).split(' ')[0])) + '! ¿Qué querés saber?</p>' + ayuda() });
    pintar();
    if (matchMedia('(min-width: 900px)').matches) inp.focus();
  });
  App.consultas = { responder: responder, periodo: periodo };
})();
