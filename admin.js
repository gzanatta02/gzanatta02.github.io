/* Administración: usuarios y permisos, carga de Excel y actividad */
(function () {
  'use strict';
  var esc = App.esc, $ = App.$;
  var SEC_EDITABLES = ['gastos', 'carga', 'cuentas'];
  var EDI_TXT = { cuentas: 'Cuentas corrientes (cargar recibos)' };

  /* ---------- Usuarios ---------- */
  App.ruta('admin/usuarios', function (main, p, forzar) {
    App.api('admin.usuarios').then(function (r) { lista(main, r.datos); }).catch(function (e) { App.errorEn(main, e); });
  });

  function expand(v, todos) { v = String(v || ''); if (v.trim() === '*') return todos.slice(); return v.split(',').map(function (x) { return x.trim(); }).filter(function (x) { return todos.indexOf(x) >= 0 || todos.indexOf(x.toUpperCase()) >= 0; }).map(function (x) { return todos.indexOf(x) >= 0 ? x : x.toUpperCase(); }); }

  function lista(main, us) {
    var m = App.meta;
    var html = '<div class="ph"><div><h1>Usuarios</h1><div class="sub">Quién entra a la app y qué puede ver o modificar</div></div><div class="acts"><button class="btn" id="unuevo">' + App.icono('mas2') + 'Nuevo usuario</button></div></div><div class="card list">';
    html += us.map(function (u, i) {
      var secs = u.rol === 'admin' ? 'Todo (administrador)' : expand(u.secciones, Object.keys(m.secciones)).map(function (s) { return m.secciones[s] + (expand(u.edita, SEC_EDITABLES).indexOf(s) >= 0 ? ' ✎' : ''); }).join(' · ') || 'Sin secciones';
      return '<div class="row click" data-i="' + i + '"><div class="t">' + esc(u.nombre) + ' <span class="muted" style="font-weight:500">@' + esc(u.usuario) + '</span></div><div class="a">' +
        (u.activo ? (u.rol === 'admin' ? '<span class="tag a">admin</span>' : '<span class="tag ok">activo</span>') : '<span class="tag b">bloqueado</span>') + '</div>' +
        '<div class="m"><span>' + esc(secs) + '</span>' + (u.cambiarClave ? '<span class="tag w">clave temporal</span>' : '') + '<span>' + (u.ultimoAcceso ? 'Último ingreso ' + new Date(u.ultimoAcceso).toLocaleString('es-AR', { dateStyle: 'short', timeStyle: 'short' }) : 'Nunca ingresó') + '</span></div></div>';
    }).join('') + '</div><p class="stamp">✎ = puede modificar esa sección. Los usuarios se guardan en la pestaña «Usuarios» de «UNITUR App - Datos» (las contraseñas van cifradas).</p>';
    main.innerHTML = html;
    $('#unuevo', main).onclick = function () { form(null, main); };
    App.$$('.row[data-i]', main).forEach(function (r) { r.onclick = function () { form(us[+r.dataset.i], main); }; });
  }

  function checks(nombre, opciones, marcados) {
    return '<div class="checks">' + opciones.map(function (o) {
      var v = o[0], t = o[1], on = marcados.indexOf(v) >= 0;
      return '<label class="ck' + (on ? ' on' : '') + '"><input type="checkbox" name="' + nombre + '" value="' + esc(v) + '"' + (on ? ' checked' : '') + '>' + esc(t) + '</label>';
    }).join('') + '</div>';
  }

  function form(u, main) {
    var m = App.meta, secKeys = Object.keys(m.secciones), ents = m.socios.concat(m.sociedades);
    var v = u || { usuario: '', nombre: '', rol: 'usuario', activo: true, secciones: '', entidades: '*', edita: '' };
    var esYo = u && u.usuario === App.user.usuario;
    var cuerpo = '<form id="uf"><div class="err" id="uerr" hidden></div>' +
      '<div class="grid2"><label class="fld">Usuario (para ingresar)<input name="usuario" autocapitalize="none" spellcheck="false" required pattern="[a-zA-Z0-9._\\-]{3,30}" value="' + esc(v.usuario) + '"' + (u ? ' disabled' : '') + ' placeholder="ej: jose.pena"></label>' +
      '<label class="fld">Nombre<input name="nombre" required value="' + esc(v.nombre) + '" placeholder="ej: José Peña"></label></div>' +
      '<div class="grid2"><label class="fld">Rol<select name="rol"' + (esYo ? ' disabled' : '') + '><option value="usuario"' + (v.rol !== 'admin' ? ' selected' : '') + '>Usuario</option><option value="admin"' + (v.rol === 'admin' ? ' selected' : '') + '>Administrador (ve y modifica todo)</option></select></label>' +
      '<label class="fld">Estado<select name="activo"' + (esYo ? ' disabled' : '') + '><option value="1"' + (v.activo ? ' selected' : '') + '>Activo</option><option value="0"' + (!v.activo ? ' selected' : '') + '>Bloqueado</option></select></label></div>' +
      '<div id="uperm"><div class="blk">Secciones que puede ver</div>' + checks('sec', secKeys.map(function (k) { return [k, m.secciones[k]]; }), expand(v.secciones, secKeys)) +
      '<div class="blk">Puede modificar</div>' + checks('edi', SEC_EDITABLES.map(function (k) { return [k, EDI_TXT[k] || m.secciones[k]]; }), expand(v.edita, SEC_EDITABLES)) +
      '<div id="ucc" class="cc-perm" hidden><div class="blk">En «Cuentas corrientes» ve a</div>' +
      '<div class="checks"><label class="ck"><input type="radio" name="ccal" value="todos">Todos los clientes</label><label class="ck"><input type="radio" name="ccal" value="V">Los de uno o más vendedores</label><label class="ck"><input type="radio" name="ccal" value="C">Clientes elegidos</label></div>' +
      '<div id="uccv" class="cc-sub"></div><div id="uccc" class="cc-sub"></div>' +
      '<div class="checks" style="margin-top:6px"><label class="ck"><input type="checkbox" name="anula" value="1"' + (v.anula ? ' checked' : '') + '>Puede anular recibos</label></div>' +
      '<p class="hint" style="margin:4px 0 10px">Si carga recibos, quedan en revisión hasta que los apruebe un administrador.</p></div>' +
      '<div class="blk">En «Gastos por socio y sociedad» ve a</div>' +
      '<div class="checks"><label class="ck"><input type="checkbox" id="ctodos">Todos</label></div>' +
      '<div class="hint" style="margin:-4px 0 6px">Socios</div>' + checks('ent', m.socios.map(function (e) { return [e, App.titulo(e)]; }), expand(v.entidades, ents)) +
      '<div class="hint" style="margin:-4px 0 6px">Sociedades</div>' + checks('ent', m.sociedades.map(function (e) { return [e, e]; }), expand(v.entidades, ents)) + '</div>' +
      (u ? '' : '<p class="hint">Al guardar se genera una contraseña temporal para pasarle a la persona. La app le va a pedir que la cambie la primera vez que entre.</p>') + '</form>';
    var botones = [];
    if (u) {
      botones.push({ texto: 'Blanquear clave', clase: 'sec', accion: function (cerrar) {
        App.confirmar('Blanquear contraseña', 'Se genera una contraseña temporal nueva para ' + esc(u.nombre) + ' y se cierran sus sesiones abiertas. ¿Seguir?', 'Blanquear').then(function (si) {
          if (!si) return;
          App.api('admin.resetClave', { usuario: u.usuario }).then(function (r) { cerrar(); mostrarClave(u, r.claveTemporal, main); }).catch(function (e) { App.toast(e.message, true); });
        });
      } });
    }
    botones.push({ texto: 'Cancelar', clase: 'ghost' });
    botones.push({ texto: 'Guardar', accion: function (cerrar, el, bt) {
      var f = $('#uf', el), er = $('#uerr', el);
      if (!f.reportValidity()) return;
      var vals = function (n) { return App.$$('input[name=' + n + ']:checked', el).map(function (x) { return x.value; }); };
      var datos = { usuario: u ? u.usuario : f.usuario.value.trim().toLowerCase(), nombre: f.nombre.value.trim(), rol: f.rol.value, activo: f.activo.value === '1',
        secciones: vals('sec'), edita: vals('edi'), entidades: vals('ent'), anula: !!$('input[name=anula]:checked', el), clientes: alcance(el) };
      if (datos.rol !== 'admin' && datos.secciones.indexOf('cuentas') >= 0 && datos.clientes === null) { er.hidden = false; er.textContent = 'Elegí qué clientes ve en Cuentas corrientes.'; return; }
      if (datos.clientes === null) datos.clientes = '';
      if (datos.rol !== 'admin' && !datos.secciones.length) { er.hidden = false; er.textContent = 'Elegí al menos una sección.'; return; }
      if (datos.rol !== 'admin' && datos.secciones.indexOf('gastos') >= 0 && !datos.entidades.length) { er.hidden = false; er.textContent = 'Elegí qué socios o sociedades ve en Gastos.'; return; }
      datos.edita = datos.edita.filter(function (s) { return datos.secciones.indexOf(s) >= 0; });
      bt.disabled = true;
      App.api('admin.guardarUsuario', { datos: datos }).then(function (r) {
        cerrar();
        if (r.claveTemporal) mostrarClave(datos, r.claveTemporal, main);
        else { App.toast('Usuario guardado.'); App.ir(); }
      }).catch(function (e) { er.hidden = false; er.textContent = e.message; bt.disabled = false; });
    } });
    App.modal({ titulo: u ? 'Editar usuario' : 'Nuevo usuario', cuerpo: cuerpo, botones: botones, alAbrir: function (el) {
      $('#ucc', el).dataset.ini = v.clientes || '';
      var sync = function () {
        App.$$('.ck', el).forEach(function (l) { var i = l.querySelector('input'); if (i) l.classList.toggle('on', i.checked); });
        var adm = $('select[name=rol]', el).value === 'admin';
        $('#uperm', el).style.opacity = adm ? .45 : 1; $('#uperm', el).style.pointerEvents = adm ? 'none' : '';
        var ent = App.$$('input[name=ent]', el); $('#ctodos', el).checked = ent.every(function (x) { return x.checked; });
        $('#ctodos', el).parentNode.classList.toggle('on', $('#ctodos', el).checked);
        var vecc = !!$('input[name=sec][value=cuentas]:checked', el);
        $('#ucc', el).hidden = !vecc;
        if (vecc) pintarAlcance(el);
      };
      el.addEventListener('change', function (e) {
        if (e.target.id === 'ctodos') App.$$('input[name=ent]', el).forEach(function (x) { x.checked = e.target.checked; });
        if (e.target.name === 'edi' && e.target.checked) { var s = $('input[name=sec][value=' + e.target.value + ']', el); if (s) s.checked = true; }
        if (e.target.name === 'sec' && !e.target.checked) { var d = $('input[name=edi][value=' + e.target.value + ']', el); if (d) d.checked = false; }
        if (e.target.name === 'ccal') mostrarModo(el);
        sync();
      });
      sync();
    } });
  }

  /* alcance de clientes en Cuentas corrientes: '' (todos), V:VEND1|VEND2, C:COD1,COD2 */
  var CC = null, ccPend = null;
  function datosCC() {
    if (CC) return Promise.resolve(CC);
    if (!ccPend) ccPend = App.api('cc').then(function (r) { CC = r.datos; return CC; });
    return ccPend;
  }
  function pintarAlcance(el) {
    var box = $('#ucc', el);
    if (!box.dataset.listo) {
      box.dataset.listo = '1';
      var ini = String(box.dataset.ini || '');
      var modo = ini.indexOf('V:') === 0 ? 'V' : ini.indexOf('C:') === 0 ? 'C' : 'todos';
      $('input[name=ccal][value=' + modo + ']', el).checked = true;
      var selV = modo === 'V' ? ini.slice(2).split('|') : [], selC = modo === 'C' ? ini.slice(2).split(',') : [];
      $('#uccv', el).innerHTML = $('#uccc', el).innerHTML = '<div class="hint">Cargando clientes…</div>';
      datosCC().then(function (d) {
        $('#uccv', el).innerHTML = checks('ccv', d.vendedores.map(function (v) { return [v, App.titulo(v)]; }), selV);
        var cl = Object.keys(d.clientes).map(function (k) { return d.clientes[k]; }).sort(function (a, b) { return a.razon.localeCompare(b.razon); });
        $('#uccc', el).innerHTML = '<input class="search" id="uccq" placeholder="Buscar cliente" style="margin:4px 0 8px;width:100%"><div class="cc-cks">' + checks('ccc', cl.map(function (c) { return [c.cod, c.razon + ' · ' + c.cod]; }), selC) + '</div>';
        $('#uccq', el).oninput = function () { var q = this.value.toLowerCase(); App.$$('#uccc .ck', el).forEach(function (l) { l.style.display = l.textContent.toLowerCase().indexOf(q) >= 0 ? '' : 'none'; }); };
        App.$$('#ucc .ck', el).forEach(function (l) { l.classList.toggle('on', l.querySelector('input').checked); });
        mostrarModo(el);
      }).catch(function (e) { $('#uccv', el).innerHTML = '<div class="err">' + esc(e.message) + '</div>'; $('#uccc', el).innerHTML = ''; });
    }
    mostrarModo(el);
  }
  function mostrarModo(el) {
    var m = ($('input[name=ccal]:checked', el) || {}).value || 'todos';
    $('#uccv', el).hidden = m !== 'V'; $('#uccc', el).hidden = m !== 'C';
  }
  function alcance(el) {
    if ($('#ucc', el).hidden || !$('#ucc', el).dataset.listo) return $('#ucc', el).dataset.ini || '';
    var m = ($('input[name=ccal]:checked', el) || {}).value || 'todos';
    if (m === 'todos') return '';
    var l = App.$$('input[name=' + (m === 'V' ? 'ccv' : 'ccc') + ']:checked', el).map(function (x) { return x.value; });
    if (!l.length) return null;
    return m + ':' + l.join(m === 'V' ? '|' : ',');
  }

  function mostrarClave(u, clave, main) {
    var link = location.origin + location.pathname;
    var texto = 'Hola ' + (u.nombre || '').split(' ')[0] + ', ya tenés acceso a la app de UNITUR.\n\nEntrá en: ' + link + '\nUsuario: ' + u.usuario + '\nContraseña temporal: ' + clave + '\n\nAl entrar te va a pedir que la cambies.';
    App.modal({
      titulo: 'Contraseña temporal',
      cuerpo: '<p class="gray" style="margin-top:0">Pasale estos datos a <b>' + esc(u.nombre) + '</b>. No se vuelven a mostrar: si se pierden, blanqueá la clave de nuevo.</p>' +
        '<div class="pwbox"><span class="hint">Usuario</span><b>' + esc(u.usuario) + '</b><span class="hint">Contraseña temporal</span><b class="num">' + esc(clave) + '</b></div>',
      botones: [
        { texto: 'Copiar', clase: 'sec', accion: function () { (navigator.clipboard ? navigator.clipboard.writeText(texto) : Promise.reject()).then(function () { App.toast('Copiado.'); }, function () { App.toast('No se pudo copiar; anotala a mano.', true); }); } },
        { texto: 'Enviar por WhatsApp', accion: function () { window.open('https://wa.me/?text=' + encodeURIComponent(texto), '_blank', 'noopener'); } },
        { texto: 'Listo', clase: 'ghost', accion: function (c) { c(); App.ir(); } }
      ]
    });
  }

  /* ---------- Cargar datos (Excel de Tango) ---------- */
  var XLSX_URL = 'vendor/xlsx.full.min.js';
  function cargarXLSX() {
    if (window.XLSX) return Promise.resolve(window.XLSX);
    return new Promise(function (ok, no) {
      var s = document.createElement('script'); s.src = XLSX_URL;
      s.onload = function () { ok(window.XLSX); }; s.onerror = function () { no(new Error('No se pudo cargar el lector de Excel. Revisá la conexión.')); };
      document.head.appendChild(s);
    });
  }

  App.ruta('admin/importar', function (main) {
    App.api('admin.destinos').then(function (r) { importar(main, r.datos); }).catch(function (e) { App.errorEn(main, e); });
  });

  function normH(s) { return App.norm(s).replace(/[^a-z0-9]/g, ''); }

  function importar(main, destinos) {
    var st = { destino: '', filas: null, archivo: '', modo: 'reemplazar' };
    main.innerHTML = '<div class="ph"><div><h1>Cargar datos</h1><div class="sub">Subí un Excel de Tango y la app actualiza la planilla correspondiente</div></div></div>' +
      '<div class="card pad"><label class="fld">¿Qué vas a actualizar?<select id="idest"><option value="">Elegí…</option>' + destinos.map(function (d) { return '<option value="' + esc(d.clave) + '">' + esc(d.nombre) + '</option>'; }).join('') + '</select></label>' +
      '<p class="hint" id="ireq"></p>' +
      '<label class="fld">Archivo (.xlsx, .xls o .csv)<input id="ifile" type="file" accept=".xlsx,.xls,.csv,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv"></label>' +
      '<div class="checks"><label class="ck on"><input type="radio" name="imodo" value="reemplazar" checked>Reemplazar todo</label><label class="ck"><input type="radio" name="imodo" value="agregar">Agregar al final</label></div>' +
      '<p class="hint">«Reemplazar» borra lo que hay en esa pestaña y pone el contenido del archivo (es lo que conviene con los reportes completos de Tango). «Agregar» suma las filas debajo.</p>' +
      '<div id="iprev"></div><button class="btn" id="isubir" disabled>' + App.icono('subir') + 'Subir y actualizar</button></div>' +
      '<p class="stamp">Cada carga queda registrada en Actividad. También podés seguir pasándole los archivos a Claude como hasta ahora: actualiza las mismas planillas.</p>';
    var dest = $('#idest', main), file = $('#ifile', main), prev = $('#iprev', main), bt = $('#isubir', main);
    var analizar = function () {
      prev.innerHTML = ''; bt.disabled = true; st.filas = null;
      var d = destinos.filter(function (x) { return x.clave === dest.value; })[0];
      $('#ireq', main).textContent = d ? 'Columnas que tiene que traer: ' + d.requeridas.join(', ') + '.' : '';
      if (!d || !file.files[0]) return;
      prev.innerHTML = '<div class="spin"></div>';
      cargarXLSX().then(function (X) {
        return file.files[0].arrayBuffer().then(function (buf) {
          var wb = X.read(buf, { type: 'array', cellDates: true });
          var mejor = null;
          wb.SheetNames.forEach(function (n) {
            if (mejor) return;
            var filas = X.utils.sheet_to_json(wb.Sheets[n], { header: 1, raw: true, defval: '' });
            for (var i = 0; i < Math.min(25, filas.length); i++) {
              var h = filas[i].map(normH);
              var ok = d.requeridas.every(function (c) { return h.some(function (x) { return x.indexOf(c) === 0; }); });
              if (ok) { mejor = { hoja: n, filas: filas.slice(i) }; break; }
            }
          });
          if (!mejor) throw new Error('No encontré en el archivo las columnas esperadas para «' + d.nombre + '». ¿Es el reporte correcto?');
          var filas = mejor.filas.map(function (r) {
            return r.map(function (v) {
              if (v instanceof Date) return String(v.getDate()).padStart(2, '0') + '/' + String(v.getMonth() + 1).padStart(2, '0') + '/' + v.getFullYear();
              return typeof v === 'string' ? v.trim() : v;
            });
          });
          var ancho = filas[0].reduce(function (m, x, i) { return String(x).trim() ? i + 1 : m; }, 0);
          filas = filas.map(function (r) { return r.slice(0, ancho); }).filter(function (r, i) { return i === 0 || r.some(function (x) { return String(x).trim() !== ''; }); });
          st.filas = filas;
          var muestra = filas.slice(0, 6);
          prev.innerHTML = '<div class="blk">Vista previa — hoja «' + esc(mejor.hoja) + '», ' + (filas.length - 1) + ' filas</div><div class="card scrollx" style="margin-bottom:14px;box-shadow:none;border:1px solid var(--line)"><table class="tbl"><thead><tr>' +
            muestra[0].map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' +
            muestra.slice(1).map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + esc(c) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
          bt.disabled = false;
        });
      }).catch(function (e) { prev.innerHTML = '<div class="err">' + esc(e.message) + '</div>'; });
    };
    dest.onchange = analizar; file.onchange = analizar;
    App.$$('input[name=imodo]', main).forEach(function (r) { r.onchange = function () { st.modo = r.value; App.$$('input[name=imodo]', main).forEach(function (x) { x.parentNode.classList.toggle('on', x.checked); }); }; });
    bt.onclick = function () {
      var d = destinos.filter(function (x) { return x.clave === dest.value; })[0];
      App.confirmar('Actualizar ' + esc(d.nombre), (st.modo === 'agregar' ? 'Se van a agregar ' : 'Se va a reemplazar todo el contenido por ') + (st.filas.length - 1) + ' filas. ¿Seguir?', 'Actualizar').then(function (si) {
        if (!si) return;
        bt.disabled = true; bt.textContent = 'Subiendo…';
        App.api('admin.importar', { destino: d.clave, filas: st.filas, modo: st.modo }).then(function (r) {
          App.toast(d.nombre + ': ' + r.filas + ' filas actualizadas.');
          App.datos = {}; try { Object.keys(localStorage).forEach(function (k) { if (k.indexOf('unitur.cache.') === 0) localStorage.removeItem(k); }); } catch (e) { }
          importar(main, destinos);
        }).catch(function (e) { App.toast(e.message, true); bt.disabled = false; bt.innerHTML = App.icono('subir') + 'Subir y actualizar'; });
      });
    };
  }

  /* ---------- Actividad ---------- */
  App.ruta('admin/actividad', function (main) {
    App.api('admin.actividad', { limite: 400 }).then(function (r) {
      var l = r.datos;
      main.innerHTML = '<div class="ph"><div><h1>Actividad</h1><div class="sub">Ingresos y cambios hechos desde la app (últimos ' + l.length + ')</div></div></div>' +
        (l.length ? '<div class="card list">' + l.map(function (a) {
          return '<div class="row"><div class="t">' + esc(a.accion) + (a.detalle ? ' <span class="gray" style="font-weight:500">— ' + esc(a.detalle) + '</span>' : '') + '</div><div class="a"><span class="tag ' + (/fallido/.test(a.accion) ? 'b' : '') + '">' + esc(a.usuario) + '</span></div>' +
            '<div class="m">' + (a.fecha ? new Date(a.fecha).toLocaleString('es-AR') : '') + '</div></div>';
        }).join('') + '</div>' : '<div class="card empty">Todavía no hay actividad.</div>');
    }).catch(function (e) { App.errorEn(main, e); });
  });
})();
