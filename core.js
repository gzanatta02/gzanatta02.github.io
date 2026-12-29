/* UNITUR App — núcleo: acceso, navegación, utilidades */
(function () {
  'use strict';
  var CFG = window.UNITUR_CONFIG || {};
  var LS = {
    get: function (k) { try { return JSON.parse(localStorage.getItem('unitur.' + k)); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem('unitur.' + k, JSON.stringify(v)); } catch (e) { /* lleno o bloqueado */ } },
    del: function (k) { try { localStorage.removeItem('unitur.' + k); } catch (e) { } }
  };

  var App = window.App = {
    token: LS.get('token'),
    user: LS.get('user'),
    meta: LS.get('meta'),
    rutas: {},
    datos: {},
    datosTxt: {},
    LS: LS
  };

  /* ---------- utilidades ---------- */
  var $ = App.$ = function (sel, el) { return (el || document).querySelector(sel); };
  App.$$ = function (sel, el) { return Array.prototype.slice.call((el || document).querySelectorAll(sel)); };
  var esc = App.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  App.plata = function (n, dec) {
    n = Number(n) || 0;
    var d = dec === undefined ? 2 : dec;
    return '$ ' + n.toLocaleString('es-AR', { minimumFractionDigits: d, maximumFractionDigits: d });
  };
  App.plataCorta = function (n) {
    n = Number(n) || 0; var a = Math.abs(n);
    if (a >= 1e9) return '$ ' + (n / 1e9).toLocaleString('es-AR', { maximumFractionDigits: 2 }) + ' mil M';
    if (a >= 1e6) return '$ ' + (n / 1e6).toLocaleString('es-AR', { maximumFractionDigits: 2 }) + ' M';
    return App.plata(n, 0);
  };
  App.entero = function (n) { return (Number(n) || 0).toLocaleString('es-AR', { maximumFractionDigits: 2 }); };
  App.fecha = function (iso) { if (!iso) return ''; var p = String(iso).slice(0, 10).split('-'); return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : iso; };
  App.hoyISO = function () { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  App.dias = function (iso) { return Math.round((new Date(App.hoyISO() + 'T00:00:00') - new Date(String(iso).slice(0, 10) + 'T00:00:00')) / 86400000); };
  var MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  App.nombreMes = function (ym) { if (!ym) return ''; var p = ym.split('-'); return MESES[+p[1] - 1] + ' ' + p[0]; };
  App.nombreMesCorto = function (ym) { var p = ym.split('-'); return MESES[+p[1] - 1].slice(0, 3) + ' ' + p[0].slice(2); };
  App.norm = function (s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); };
  App.titulo = function (s) { return String(s || '').toLowerCase().replace(/(^|\s)\S/g, function (c) { return c.toUpperCase(); }); };

  var ICONOS = {
    inicio: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/>',
    cajas: '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18"/><path d="M7 15h3"/>',
    cobranzas: '<path d="M4 4h16v16H4z"/><path d="M8 9h8M8 13h8M8 17h5"/>',
    gastos: '<path d="M12 3v18"/><path d="M17 7.5c0-1.9-2.2-3-5-3s-5 1.1-5 3 2.2 2.7 5 3.5 5 1.6 5 3.5-2.2 3-5 3-5-1.1-5-3"/>',
    carga: '<path d="M3 7h11v10H3z"/><path d="M14 10h4l3 3v4h-7"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>',
    admin: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6 8-6s8 2 8 6"/>',
    mas: '<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>',
    refrescar: '<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>',
    salir: '<path d="M15 4h4v16h-4"/><path d="M10 16l-4-4 4-4"/><path d="M6 12h11"/>',
    cerrar: '<path d="M6 6l12 12M18 6 6 18"/>',
    mas2: '<path d="M12 5v14M5 12h14"/>',
    lapiz: '<path d="M4 20h4L20 8l-4-4L4 16z"/>',
    tacho: '<path d="M4 7h16"/><path d="M9 7V4h6v3"/><path d="M6 7l1 13h10l1-13"/>',
    subir: '<path d="M12 16V4"/><path d="M7 9l5-5 5 5"/><path d="M4 20h16"/>',
    imprimir: '<path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M6 14h12v7H6z"/>',
    atras: '<path d="M15 5l-7 7 7 7"/>',
    llave: '<circle cx="8" cy="15" r="4"/><path d="M11 12 20 3M16 7l3 3"/>',
    lista: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
    consultas: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.4-4.6A8 8 0 1 1 21 12z"/><path d="M9 10h.01M12 10h.01M15 10h.01"/>',
    ventas: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    totals: '<path d="M7 7h11l-3-3M17 17H6l3 3"/>',
    cuentas: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5"/><path d="M9 12h7M9 16h7"/>'
  };
  App.icono = function (n) { return '<svg class="i" viewBox="0 0 24 24" aria-hidden="true">' + (ICONOS[n] || '') + '</svg>'; };

  var toastT;
  App.toast = function (msg, err) {
    var t = $('#toast'); t.textContent = msg; t.className = 'toast show' + (err ? ' err' : '');
    clearTimeout(toastT); toastT = setTimeout(function () { t.className = 'toast'; }, err ? 4500 : 2800);
  };

  /** Ventana modal. opts: {titulo, cuerpo (html), botones:[{texto, clase, accion(cerrar, el) }], alAbrir(el)} */
  App.modal = function (opts) {
    var m = document.createElement('div');
    m.className = 'modal';
    m.innerHTML = '<div class="sheet" role="dialog" aria-modal="true"><header><h3>' + esc(opts.titulo || '') + '</h3><button class="iconbtn" data-x aria-label="Cerrar">' + App.icono('cerrar') + '</button></header><div class="body">' + (opts.cuerpo || '') + '</div>' +
      (opts.botones && opts.botones.length ? '<footer></footer>' : '') + '</div>';
    var cerrar = function () { m.remove(); document.removeEventListener('keydown', onKey); };
    var onKey = function (e) { if (e.key === 'Escape') cerrar(); };
    document.addEventListener('keydown', onKey);
    m.addEventListener('click', function (e) { if (e.target === m || e.target.closest('[data-x]')) cerrar(); });
    var foot = m.querySelector('footer');
    (opts.botones || []).forEach(function (b) {
      var bt = document.createElement('button');
      bt.className = 'btn ' + (b.clase || '');
      bt.textContent = b.texto;
      bt.onclick = function () { if (b.accion) b.accion(cerrar, m, bt); else cerrar(); };
      foot.appendChild(bt);
    });
    document.body.appendChild(m);
    if (opts.alAbrir) opts.alAbrir(m, cerrar);
    return { el: m, cerrar: cerrar };
  };

  App.confirmar = function (titulo, texto, si, claseSi) {
    return new Promise(function (ok) {
      App.modal({
        titulo: titulo, cuerpo: '<p class="gray">' + texto + '</p>',
        botones: [{ texto: 'Cancelar', clase: 'ghost', accion: function (c) { c(); ok(false); } },
          { texto: si || 'Confirmar', clase: claseSi || '', accion: function (c) { c(); ok(true); } }]
      });
    });
  };

  /* ---------- API ---------- */
  App.api = function (accion, datos) {
    if (!CFG.API_URL || /PEGAR_ACA/.test(CFG.API_URL)) {
      return Promise.reject(new Error('Falta configurar la dirección del backend en config.js (paso 3 de la guía).'));
    }
    var cuerpo = Object.assign({ accion: accion, token: App.token }, datos || {});
    return fetch(CFG.API_URL, { method: 'POST', body: JSON.stringify(cuerpo), redirect: 'follow' })
      .then(function (r) {
        if (!r.ok) throw new Error('El servidor respondió con error ' + r.status + '.');
        return r.json();
      }, function () { throw Object.assign(new Error('Sin conexión. Revisá internet e intentá de nuevo.'), { offline: true }); })
      .then(function (res) {
        if (res && res.ok) return res;
        var e = new Error((res && res.error) || 'Error desconocido.');
        e.code = res && res.code;
        if (e.code === 'auth') { App.salir(true); }
        if (e.code === 'cambiar_clave') { App.user && (App.user.cambiarClave = true); App.pantallaCambiarClave(true); }
        throw e;
      });
  };

  /** Lee datos de una sección: muestra lo guardado al instante y actualiza en segundo plano. */
  App.cargar = function (clave, accion, alTener, opts) {
    opts = opts || {};
    var lsKey = 'cache.' + (App.user && App.user.usuario) + '.' + clave;
    var guardado = App.datos[clave] || LS.get(lsKey);
    if (guardado && !opts.forzar) { App.datos[clave] = guardado; alTener(guardado, true); }
    var params = Object.assign({}, opts.params || {}, opts.forzar ? { fresco: true } : {});
    return App.api(accion, params).then(function (res) {
      // Si llegó exactamente lo mismo que ya se ve en pantalla, no se vuelve a dibujar (evita saltos y trabas).
      var txt = JSON.stringify(res.datos);
      var igual = guardado && !opts.forzar && (App.datosTxt[clave] || JSON.stringify(guardado)) === txt;
      App.datos[clave] = res.datos; App.datosTxt[clave] = txt;
      if (igual) return res.datos;
      try { localStorage.setItem('unitur.' + lsKey, txt); } catch (e) { /* lleno o bloqueado */ }
      alTener(res.datos, false);
      return res.datos;
    }).catch(function (e) {
      if (e.code === 'auth' || e.code === 'cambiar_clave') return;
      if (guardado) App.toast(e.offline ? 'Sin conexión: mostrando los últimos datos guardados.' : e.message, !e.offline);
      else alTener(null, false, e);
    });
  };

  /** Espera a que se deje de tipear antes de redibujar (búsquedas en listas largas). */
  App.demorar = function (fn, ms) {
    var t; return function () { var a = arguments, self = this; clearTimeout(t); t = setTimeout(function () { fn.apply(self, a); }, ms || 250); };
  };

  App.puede = function (sec) { return !!(App.user && App.user.secciones.indexOf(sec) >= 0); };
  App.edita = function (sec) { return !!(App.user && App.user.edita.indexOf(sec) >= 0); };
  App.esAdmin = function () { return !!(App.user && App.user.rol === 'admin'); };

  /* ---------- acceso ---------- */
  App.pantallaLogin = function (msg) {
    document.body.dataset.sec = '';
    $('#app').innerHTML =
      '<div class="login"><form id="flogin" autocomplete="on">' +
      '<div class="logo">U</div><h1>UNITUR</h1><p class="sub">Ingresá con tu usuario y contraseña.</p>' +
      (msg ? '<div class="err">' + esc(msg) + '</div>' : '') + '<div class="err" id="lerr" hidden></div>' +
      '<label class="fld">Usuario<input name="usuario" autocomplete="username" autocapitalize="none" spellcheck="false" required></label>' +
      '<label class="fld">Contraseña<input name="clave" type="password" autocomplete="current-password" required></label>' +
      '<button class="btn full" type="submit">Ingresar</button>' +
      '<p class="hint" style="margin-top:16px">¿Olvidaste la contraseña? Pedile al administrador que te la blanquee.</p>' +
      '</form></div>';
    var f = $('#flogin');
    f.usuario.value = LS.get('ultimoUsuario') || '';
    (f.usuario.value ? f.clave : f.usuario).focus();
    f.onsubmit = function (e) {
      e.preventDefault();
      var b = f.querySelector('button'); b.disabled = true; b.textContent = 'Ingresando…';
      App.api('login', { usuario: f.usuario.value, clave: f.clave.value }).then(function (res) {
        App.token = res.token; App.user = res.usuario; App.meta = res.meta;
        LS.set('token', res.token); LS.set('user', res.usuario); LS.set('meta', res.meta); LS.set('ultimoUsuario', res.usuario.usuario);
        if (res.usuario.cambiarClave) App.pantallaCambiarClave(true);
        else { location.hash = '#/inicio'; App.armar(); }
      }).catch(function (err) {
        var le = $('#lerr'); le.hidden = false; le.textContent = err.message;
        b.disabled = false; b.textContent = 'Ingresar';
      });
    };
  };

  App.pantallaCambiarClave = function (obligatorio) {
    var html = '<form id="fclave">' +
      (obligatorio ? '<p class="gray" style="margin-top:0">Por seguridad, elegí una contraseña nueva antes de seguir. Tiene que tener al menos 8 caracteres, con letras y números.</p>' : '') +
      '<div class="err" id="cerr" hidden></div>' +
      '<label class="fld">Contraseña actual' + (obligatorio ? ' (la temporal)' : '') + '<input name="actual" type="password" autocomplete="current-password" required></label>' +
      '<label class="fld">Contraseña nueva<input name="nueva" type="password" autocomplete="new-password" minlength="8" required></label>' +
      '<label class="fld">Repetí la nueva<input name="rep" type="password" autocomplete="new-password" required></label></form>';
    var m = App.modal({
      titulo: 'Cambiar contraseña', cuerpo: html,
      botones: (obligatorio ? [{ texto: 'Salir', clase: 'ghost', accion: function (c) { c(); App.salir(); } }] : [{ texto: 'Cancelar', clase: 'ghost' }]).concat([{
        texto: 'Guardar', accion: function (cerrar, el, bt) {
          var f = $('#fclave', el), ce = $('#cerr', el);
          ce.hidden = true;
          if (f.nueva.value !== f.rep.value) { ce.hidden = false; ce.textContent = 'Las dos contraseñas nuevas no coinciden.'; return; }
          bt.disabled = true;
          App.api('cambiarClave', { actual: f.actual.value, nueva: f.nueva.value }).then(function (res) {
            App.user = res.usuario; App.meta = res.meta; LS.set('user', res.usuario); LS.set('meta', res.meta);
            cerrar(); App.toast('Contraseña actualizada.');
            if (obligatorio) { location.hash = '#/inicio'; App.armar(); }
          }).catch(function (e) { ce.hidden = false; ce.textContent = e.message; bt.disabled = false; });
        }
      }])
    });
    if (obligatorio) { m.el.onclick = null; var x = m.el.querySelector('[data-x]'); if (x) x.remove(); }
    setTimeout(function () { var i = m.el.querySelector('input'); if (i) i.focus(); }, 50);
  };

  App.salir = function (vencida) {
    var t = App.token;
    if (t && !vencida) App.api('logout').catch(function () { });
    App.token = null; App.user = null; App.datos = {}; App.datosTxt = {};
    LS.del('token'); LS.del('user');
    try { Object.keys(localStorage).forEach(function (k) { if (k.indexOf('unitur.cache.') === 0) localStorage.removeItem(k); }); } catch (e) { }
    App.$$('.modal').forEach(function (m) { m.remove(); });
    App.pantallaLogin(vencida ? 'Tu sesión venció. Volvé a ingresar.' : '');
  };

  /* ---------- estructura y navegación ---------- */
  var NAV = [
    { r: 'inicio', t: 'Inicio', i: 'inicio' },
    { r: 'cajas', t: 'Cajas', i: 'cajas', sec: 'cajas' },
    { r: 'ventas', t: 'Ventas', i: 'ventas', sec: 'ventas' },
    { r: 'cobranzas', t: 'Cobranzas', i: 'cobranzas', sec: 'cobranzas' },
    { r: 'cuentas', t: 'Cuentas', i: 'cuentas', sec: 'cuentas', largo: 'Cuentas corrientes' },
    { r: 'gastos', t: 'Gastos', i: 'gastos', sec: 'gastos', largo: 'Gastos por socio y sociedad' },
    { r: 'carga', t: 'Carga', i: 'carga', sec: 'carga', largo: 'Planilla de carga' },
    { r: 'totals', t: 'Totals', i: 'totals', sec: 'totals', largo: 'Acuerdo Totals' },
    { r: 'consultas', t: 'Consultas', i: 'consultas' }
  ];
  var NAV_ADMIN = [
    { r: 'admin/usuarios', t: 'Usuarios', i: 'admin' },
    { r: 'admin/importar', t: 'Cargar datos', i: 'subir' },
    { r: 'admin/actividad', t: 'Actividad', i: 'lista' }
  ];

  App.navPermitida = function () { return NAV.filter(function (n) { return !n.sec || App.puede(n.sec); }); };

  App.armar = function () {
    if (!App.token || !App.user) return App.pantallaLogin();
    var items = App.navPermitida();
    var side = items.map(function (n) { return '<a href="#/' + n.r + '" data-r="' + n.r + '">' + App.icono(n.i) + (n.largo || n.t) + '</a>'; }).join('');
    if (App.esAdmin()) side += '<div class="sep"></div><div class="lbl">Administración</div>' + NAV_ADMIN.map(function (n) { return '<a href="#/' + n.r + '" data-r="' + n.r + '">' + App.icono(n.i) + n.t + '</a>'; }).join('');
    side += '<div class="sep"></div><a href="#/perfil" data-r="perfil">' + App.icono('llave') + 'Mi cuenta</a>';
    // botonera: Cobranzas (izq.) · cajoncito con todos los accesos (centro) · Cajas (der.)
    var lado = function (r) { var n = items.filter(function (x) { return x.r === r; })[0] || items.filter(function (x) { return x.r === 'inicio'; })[0]; return '<a class="bn-l" href="#/' + n.r + '" data-r="' + n.r + '" data-sec="' + n.r + '"><span class="bn-ic">' + App.icono(n.i) + '</span>' + n.t + '</a>'; };
    var bot = lado('cobranzas') + '<button class="bn-c" id="bcajon" aria-label="Todos los accesos" aria-expanded="false"><span class="bn-dots">' + '<i></i>'.repeat(9) + '</span></button>' + lado(App.puede('cajas') ? 'cajas' : 'inicio');
    $('#app').innerHTML =
      '<header class="top"><div class="toprow"><a href="#/inicio" style="text-decoration:none;color:inherit;display:flex;align-items:center;gap:10px"><div class="logo">U</div></a>' +
      '<div class="ttl"><div class="brand">UNITUR</div><small id="subttl"></small></div>' +
      '<a class="iconbtn" href="#/consultas" title="Consultas" aria-label="Consultas">' + App.icono('consultas') + '</a>' +
      '<button class="iconbtn" id="brefresh" title="Actualizar datos" aria-label="Actualizar datos">' + App.icono('refrescar') + '</button>' +
      '<button class="iconbtn" id="bsalir" title="Salir" aria-label="Salir">' + App.icono('salir') + '</button></div></header>' +
      '<div id="offline" class="offline" hidden>Sin conexión — se muestran los últimos datos guardados</div>' +
      '<div class="layout"><nav class="sidenav">' + side + '</nav><main id="main"></main></div>' +
      '<nav class="botnav">' + bot + '</nav><div class="cajon" id="cajon" hidden><div class="cajon-bg" data-cerrar></div><div class="cajon-panel" role="dialog" aria-label="Todos los accesos"><div class="cajon-asa" data-cerrar></div><div class="cajon-tit">Todos los accesos</div><div class="cajon-grid" id="cajonGrid"></div></div></div>';
    $('#bsalir').onclick = function () { App.confirmar('Salir', '¿Cerrar la sesión en este dispositivo?', 'Salir').then(function (s) { if (s) App.salir(); }); };
    $('#bcajon').onclick = function () { App.cajon(true); };
    App.$$('#cajon [data-cerrar]').forEach(function (x) { x.onclick = function () { App.cajon(false); }; });
    $('#brefresh').onclick = function () { App.datos = {}; App.datosTxt = {}; App.ir(true); };
    App.ir();
  };

  /** Tarjetitas con todos los accesos (las usa el cajón y la pantalla «Más»). */
  App.accesos = function () {
    var t = function (r, txt, ic, sec, tag) { return '<a class="acc-t" href="#/' + r + '" data-r="' + r + '" data-sec="' + sec + '"><span class="acc-ic">' + App.icono(ic) + '</span><span class="acc-n">' + txt + '</span>' + (tag ? '<span class="acc-tag">' + tag + '</span>' : '') + '</a>'; };
    var h = App.navPermitida().map(function (n) { return t(n.r, n.largo && n.largo.length < 20 ? n.largo : n.t, n.i, n.r); }).join('');
    if (App.esAdmin()) h += NAV_ADMIN.map(function (n) { return t(n.r, n.t, n.i, 'admin', 'admin'); }).join('');
    return h + t('perfil', 'Mi cuenta', 'llave', 'perfil');
  };
  App.cajon = function (abrir) {
    var c = $('#cajon'); if (!c) return;
    var b = $('#bcajon');
    if (abrir) {
      var actual = (location.hash || '#/inicio').replace(/^#\//, '').split('/')[0];
      $('#cajonGrid').innerHTML = App.accesos();
      App.$$('#cajonGrid .acc-t').forEach(function (a) { if (a.dataset.r.split('/')[0] === actual) a.classList.add('on'); a.addEventListener('click', function () { App.cajon(false); }); });
      c.hidden = false; requestAnimationFrame(function () { c.classList.add('abierto'); });
    } else { c.classList.remove('abierto'); setTimeout(function () { if (!c.classList.contains('abierto')) c.hidden = true; }, 260); }
    if (b) { b.setAttribute('aria-expanded', abrir ? 'true' : 'false'); b.classList.toggle('abierto', !!abrir); }
  };
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') App.cajon(false); });

  App.ruta = function (nombre, fn) { App.rutas[nombre] = fn; };

  App.ir = function (forzar) {
    if (!App.token || !App.user) return App.pantallaLogin();
    var h = (location.hash || '#/inicio').replace(/^#\//, '');
    var partes = h.split('/');
    var nombre = partes[0], params = partes.slice(1).map(decodeURIComponent);
    if (nombre === 'admin') { nombre = 'admin/' + (params.shift() || 'usuarios'); }
    var fn = App.rutas[nombre];
    var sec = { cajas: 'cajas', cobranzas: 'cobranzas', gastos: 'gastos', carga: 'carga', ventas: 'ventas', totals: 'totals', cuentas: 'cuentas' }[nombre];
    if (!fn || (sec && !App.puede(sec)) || (nombre.indexOf('admin/') === 0 && !App.esAdmin())) { location.hash = '#/inicio'; return; }
    document.body.dataset.sec = sec || (nombre.indexOf('admin') === 0 ? 'admin' : '');
    App.cajon(false);
    App.$$('.sidenav a').forEach(function (a) { a.classList.toggle('on', a.dataset.r === nombre); });
    var enLado = false;
    App.$$('.botnav a').forEach(function (a) { var on = a.dataset.r === nombre; if (on) enLado = true; a.classList.toggle('on', on); });
    var bc = $('#bcajon'); if (bc) bc.classList.toggle('on', !enLado);
    var sub = $('#subttl'); if (sub) sub.textContent = App.user.nombre;
    var main = $('#main');
    main.innerHTML = '<div class="spin"></div>';
    window.scrollTo(0, 0);
    try { fn(main, params, !!forzar); } catch (e) { console.error(e); main.innerHTML = '<div class="card empty">Algo salió mal al mostrar esta pantalla.<br><small>' + esc(e.message) + '</small></div>'; }
  };

  App.errorEn = function (main, e) {
    main.innerHTML = '<div class="card empty"><b>No se pudieron leer los datos.</b><br>' + esc(e && e.message || '') + '<br><br><button class="btn sec sm" onclick="App.ir(true)">Reintentar</button></div>';
  };

  /* ---------- Inicio ---------- */
  App.ruta('inicio', function (main, p, forzar) {
    var u = App.user;
    var hora = new Date().getHours();
    var saludo = hora < 12 ? 'Buen día' : hora < 20 ? 'Buenas tardes' : 'Buenas noches';
    var pintar = function (d) {
      d = d || {};
      var html = '<div class="hero"><div class="hello">' + saludo + ', ' + esc(u.nombre.split(' ')[0]) + '</div><h1>UNITUR</h1><p>Panel de gestión — elegí una sección.</p></div><div class="mods">';
      var num = function (l, v, cls) { return '<div><div class="nl">' + l + '</div><div class="nv ' + (cls || '') + '">' + v + '</div></div>'; };
      var err = function (x) { return x && x.error ? '<div class="hint">No se pudo leer: ' + esc(x.error) + '</div>' : ''; };
      if (App.puede('cajas')) {
        var c = d.cajas || {}, s = (c.saldos || []);
        var tot = s.reduce(function (a, x) { return a + x.saldo; }, 0);
        html += '<a class="mod cajas" href="#/cajas"><h3><i></i>Cajas</h3><div class="d">Saldos y movimientos de efectivo, Mercado Pago, BBVA y cheques.</div>' + err(c) +
          '<div class="nums">' + num('Saldo en cajas', c.saldos ? App.plataCorta(tot) : '—') + num('Cheques en cartera', c.saldos ? App.plataCorta(c.cheques) + ' <span class="hint">(' + c.nCheques + ')</span>' : '—') + '</div><div class="go">Ver cajas →</div></a>';
      }
      if (App.puede('ventas')) {
        var vt = d.ventas || {};
        html += '<a class="mod ventas" href="#/ventas"><h3><i></i>Ventas</h3><div class="d">Facturación de distribución y del salón' + (vt.mes ? ' — ' + App.nombreMes(vt.mes) + (vt.hasta ? ' al ' + esc(vt.hasta.slice(0, 5)) : '') : '') + '.</div>' + err(vt) +
          '<div class="nums">' + num('Distribución', vt.dist != null ? App.plataCorta(vt.dist) : '—') + num('Salón', vt.salon != null ? App.plataCorta(vt.salon) : '—') + '</div><div class="go">Ver ventas →</div></a>';
      }
      if (App.puede('totals')) {
        var tt = d.totals || {};
        html += '<a class="mod totals" href="#/totals"><h3><i></i>Acuerdo Totals</h3><div class="d">Conciliación mensual del acuerdo entre Totals S.A. y UNITUR.</div>' + err(tt) +
          '<div class="nums">' + num('Totals le debe a UNITUR', tt.pendiente != null ? App.plataCorta(tt.pendiente) : '—', 'pos') + num(tt.curso ? esc(tt.curso.label) + ' en curso' : 'Mes en curso', tt.curso ? App.plataCorta(tt.curso.saldo) : '—') + '</div><div class="go">Ver acuerdo →</div></a>';
      }
      if (App.puede('cobranzas')) {
        var k = d.cobranzas || {};
        html += '<a class="mod cobranzas" href="#/cobranzas"><h3><i></i>Cobranzas</h3><div class="d">Facturas pendientes de cobro por vendedor.</div>' + err(k) +
          '<div class="nums">' + num('Saldo a cobrar', k.total != null ? App.plataCorta(k.total) : '—') + num('Con más de 30 días', k.mas30 != null ? App.plataCorta(k.mas30) : '—', 'wrn') + '</div><div class="go">Ver cobranzas →</div></a>';
      }
      if (App.puede('cuentas')) {
        var q = d.cuentas || {};
        html += '<a class="mod cuentas" href="#/cuentas"><h3><i></i>Cuentas corrientes</h3><div class="d">Saldos de clientes, recibos y cobros.</div>' + err(q) +
          '<div class="nums">' + num('Saldo de las cuentas', q.saldo != null ? App.plataCorta(q.saldo) : '—') + num(q.admin ? 'Recibos a revisar' : 'Recibos en revisión', q.revisar != null ? String(q.revisar) : '—', q.revisar ? 'wrn' : '') + '</div><div class="go">Ver cuentas →</div></a>';
      }
      if (App.puede('gastos')) {
        var g = d.gastos || {};
        html += '<a class="mod gastos" href="#/gastos"><h3><i></i>Gastos por socio y sociedad</h3><div class="d">Retiros de socios y gastos de cada sociedad' + (g.mes ? ' — ' + App.nombreMes(g.mes) : '') + '.</div>' + err(g) +
          '<div class="nums">' + num('Total del mes', g.total != null ? App.plataCorta(g.total) : '—') + num('Retiros de socios', g.socios != null ? App.plataCorta(g.socios) : '—') + '</div><div class="go">Ver gastos →</div></a>';
      }
      if (App.puede('carga')) {
        var pc = d.carga || {};
        html += '<a class="mod carga" href="#/carga"><h3><i></i>Planilla de carga</h3><div class="d">Despachos: pedidos por cliente, transporte y resumen por producto.</div>' + err(pc) +
          '<div class="nums">' + num('Pendientes de factura', pc.pendientes != null ? pc.pendientes : '—', pc.pendientes ? 'wrn' : '') + num('Última', pc.ultima ? 'N° ' + esc(pc.ultima) : '—') + '</div><div class="go">' + (App.edita('carga') ? 'Ver o cargar planillas →' : 'Ver planillas →') + '</div></a>';
      }
      if (App.esAdmin()) {
        html += '<a class="mod admin" href="#/admin/usuarios"><h3><i></i>Administración</h3><div class="d">Usuarios y permisos, subir Excel de Tango y registro de actividad.</div><div class="go">Administrar →</div></a>';
      }
      html += '</div>';
      if (!u.secciones.length && !App.esAdmin()) html += '<div class="card empty" style="margin-top:14px">Tu usuario todavía no tiene secciones asignadas. Pedile acceso al administrador.</div>';
      main.innerHTML = html;
    };
    pintar(App.datos.resumen);
    App.cargar('resumen', 'resumen', function (d) { if (location.hash.replace(/^#\//, '') === 'inicio' || !location.hash || location.hash === '#/') pintar(d); }, { forzar: forzar });
  });

  /* ---------- Más (celular) ---------- */
  App.ruta('mas', function (main) {
    main.innerHTML = '<div class="ph"><div><h1>Todos los accesos</h1></div></div><div class="cajon-grid suelto">' + App.accesos() + '</div>';
  });

  /* ---------- Mi cuenta ---------- */
  App.ruta('perfil', function (main) {
    var u = App.user, m = App.meta || { secciones: {} };
    var secs = u.secciones.map(function (s) { return '<span class="tag a">' + esc(m.secciones[s] || s) + (u.edita.indexOf(s) >= 0 ? ' · edita' : '') + '</span>'; }).join(' ');
    main.innerHTML = '<div class="ph"><div><h1>Mi cuenta</h1><div class="sub">' + esc(u.nombre) + ' · usuario <b>' + esc(u.usuario) + '</b>' + (u.rol === 'admin' ? ' · administrador' : '') + '</div></div></div>' +
      '<div class="card pad"><div class="blk">Secciones a las que tenés acceso</div><div style="display:flex;gap:6px;flex-wrap:wrap">' + (secs || '<span class="gray">Ninguna</span>') + '</div>' +
      (u.secciones.indexOf('gastos') >= 0 ? '<div class="blk" style="margin-top:14px">Socios y sociedades que ves en Gastos</div><div style="display:flex;gap:6px;flex-wrap:wrap">' + u.entidades.map(function (e) { return '<span class="tag">' + esc(e) + '</span>'; }).join(' ') + '</div>' : '') +
      '</div><div style="display:flex;gap:10px;margin-top:16px;flex-wrap:wrap"><button class="btn sec" id="bcl">Cambiar contraseña</button><button class="btn danger" id="bout">Cerrar sesión</button></div>' +
      '<p class="stamp">Versión de la app: ' + esc(App.VERSION) + '</p>';
    $('#bcl').onclick = function () { App.pantallaCambiarClave(false); };
    $('#bout').onclick = function () { App.salir(); };
  });

  /* ---------- Excel y PDF ---------- */
  App.cargarXLSX = function () {
    if (window.XLSX) return Promise.resolve(window.XLSX);
    return new Promise(function (ok, no) {
      var sc = document.createElement('script'); sc.src = 'vendor/xlsx.full.min.js';
      sc.onload = function () { ok(window.XLSX); }; sc.onerror = function () { no(new Error('No se pudo cargar el generador de Excel.')); };
      document.head.appendChild(sc);
    });
  };
  App.nombreArchivo = function (s) { return String(s).replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim(); };
  /** hojas: [{nombre, filas: [[...], ...], anchos: [..]}] — la primera fila de cada hoja es el encabezado. */
  App.excel = function (archivo, hojas) {
    return App.cargarXLSX().then(function (X) {
      var wb = X.utils.book_new();
      hojas.forEach(function (h) {
        var ws = X.utils.aoa_to_sheet(h.filas);
        ws['!cols'] = (h.anchos || h.filas[0].map(function (_, i) {
          return { wch: Math.min(48, Math.max(8, h.filas.slice(0, 200).reduce(function (m, r) { return Math.max(m, String(r[i] == null ? '' : r[i]).length); }, 0) + 2)) };
        })).map(function (w) { return typeof w === 'number' ? { wch: w } : w; });
        X.utils.book_append_sheet(wb, ws, App.nombreArchivo(h.nombre).slice(0, 31) || 'Hoja');
      });
      X.writeFile(wb, App.nombreArchivo(archivo) + '.xlsx');
      App.toast('Excel descargado.');
    }).catch(function (e) { App.toast(e.message, true); });
  };
  /** Muestra un documento listo para imprimir o «Guardar como PDF». */
  var SEC_PR = { ventas: 'Ventas', totals: 'Acuerdo Totals', cajas: 'Cajas', cobranzas: 'Cobranzas', gastos: 'Gastos por socio y sociedad', carga: 'Planilla de carga', cuentas: 'Cuentas corrientes', admin: 'Administración' };
  /** Arma el documento y abre «Imprimir / Guardar como PDF». opts.sinCabecera: el html trae su propio encabezado. */
  App.imprimir = function (titulo, sub, html, opts) {
    opts = opts || {};
    if (App._finImpresion) App._finImpresion();
    var viejo = document.getElementById('print'); if (viejo) viejo.remove();
    var d = document.createElement('div'); d.id = 'print';
    var sec = SEC_PR[document.body.dataset.sec] || '';
    if (opts.doc) {
      // documento HTML completo (informes con su propio estilo): va en un shadow root para que su CSS no toque la app
      var css = (opts.doc.match(/<style[^>]*>[\s\S]*?<\/style>/gi) || []).join('').replace(/(^|[\s,{}])(html|body)(?=[\s,{.:#\[])/g, '$1:host');
      var cuerpo = (opts.doc.match(/<body[^>]*>([\s\S]*)<\/body>/i) || [0, opts.doc])[1].replace(/<script[\s\S]*?<\/script>/gi, '');
      var sr = d.attachShadow({ mode: 'open' }); sr.innerHTML = css + '<div class="doc-raiz">' + cuerpo + '</div>';
    } else d.innerHTML = (opts.sinCabecera ? '' : '<div class="pr-head"><div><div class="pr-brand"><i>U</i>UNITUR' + (sec ? ' · ' + esc(sec) : '') + '</div><h1>' + esc(titulo) + '</h1>' + (sub ? '<div class="pr-sub">' + esc(sub) + '</div>' : '') + '</div>' +
      '<div class="pr-date"><b>Fecha de corte: ' + App.fecha(App.hoyISO()) + '</b>Emitido ' + new Date().toLocaleString('es-AR', { dateStyle: 'short', timeStyle: 'short' }) + (App.user ? '<br>por ' + esc(App.user.nombre) : '') + '</div></div>') + html +
      (opts.pie ? '<div class="pr-note">' + opts.pie + '</div>' : '');
    document.body.appendChild(d);
    document.body.classList.add('imprimiendo');
    // En el celular (app y navegador) la impresión arranca después de que window.print() vuelve, así que el documento
    // se deja armado (en pantalla no se ve) hasta que se cambia de pantalla o se imprime otra cosa.
    var t0 = App._tituloApp || document.title; App._tituloApp = t0;
    var listo = false;
    var fin = function () { if (listo) return; listo = true; document.body.classList.remove('imprimiendo'); d.remove(); document.title = t0; App._finImpresion = null; window.removeEventListener('hashchange', fin); };
    App._finImpresion = fin;
    var celular = matchMedia('(pointer: coarse)').matches || /Android|iPhone|iPad|; wv\)/i.test(navigator.userAgent);
    if (!celular) window.addEventListener('afterprint', function () { setTimeout(fin, 300); }, { once: true });
    window.addEventListener('hashchange', fin);
    document.title = App.nombreArchivo(titulo + (sub ? ' - ' + sub : ''));
    setTimeout(function () { window.print(); }, 80);
  };
  /** Tarjetas de totales para documentos: [[etiqueta, valor, clase(g|w|d)]] */
  App.prKpis = function (l) { return '<div class="pr-kpis">' + l.map(function (k) { return '<div class="' + (k[2] || '') + '"><span>' + esc(k[0]) + '</span><b>' + k[1] + '</b></div>'; }).join('') + '</div>'; };
  /** Título de sección para documentos. */
  App.prSec = function (t, sub, salto, der) { return '<div class="pr-h2' + (salto ? ' pr-break' : '') + '">' + esc(t) + (der ? '<small>' + der + '</small>' : '') + '</div>' + (sub ? '<div class="pr-h2s">' + esc(sub) + '</div>' : ''); };
  /** Tabla simple para documentos impresos. cols: [{t, r (derecha)}], filas: [[...]], clases opcionales por fila. */
  App.tablaPrint = function (cols, filas, clases) {
    return '<table class="pr-tbl"><thead><tr>' + cols.map(function (c) { return '<th' + (c.r ? ' class="r"' : '') + '>' + esc(c.t) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      filas.map(function (f, i) { return '<tr class="' + ((clases && clases[i]) || '') + '">' + f.map(function (v, j) { return '<td' + (cols[j] && cols[j].r ? ' class="r"' : '') + '>' + (v == null ? '' : v) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>';
  };

  /* ---------- arranque ---------- */
  App.VERSION = '1.11.12';
  App.iniciar = function () {
    window.addEventListener('hashchange', function () { App.ir(); });
    window.addEventListener('online', function () { var o = $('#offline'); if (o) o.hidden = true; });
    window.addEventListener('offline', function () { var o = $('#offline'); if (o) o.hidden = false; });
    if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').then(function (reg) { reg.update(); }).catch(function () { });
    // cuando se instala una versión nueva de la app, recargar una vez para usarla
    if ('serviceWorker' in navigator && navigator.serviceWorker.controller) { var recargada = false; navigator.serviceWorker.addEventListener('controllerchange', function () { if (recargada) return; recargada = true; location.reload(); }); }
    if (!App.token) return App.pantallaLogin();
    App.armar();
    // Validar sesión y traer permisos actualizados
    App.api('yo').then(function (res) {
      var antes = JSON.stringify(App.user);
      App.user = res.usuario; App.meta = res.meta; LS.set('user', res.usuario); LS.set('meta', res.meta);
      if (res.usuario.cambiarClave) App.pantallaCambiarClave(true);
      else if (antes !== JSON.stringify(res.usuario)) App.armar();
    }).catch(function () { });
  };
})();
