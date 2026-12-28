/*!
 * pestana-docente.js · CONTROL DOCENTE en la App del Tutor · v1.3 (28-dic-2026) · Faustino Pre
 * Módulo 04 Docentes (Control y pago de docentes M5-M6). Contrato de pestañas del chat Asistencia por QR (M1):
 *   - Este archivo va en el repositorio GitHub "asistencia", junto a index.html (index.html ya lo carga).
 *   - Se registra con AppTutor.registrarPestana('docente', { montar, alMostrar, alSalir }).
 *   - Llama SOLO al motor CONTROL DOCENTE (POST con body JSON, sin encabezados) con el PIN de la sesión.
 *   - No guarda nada en el navegador (ni PIN ni datos personales). No toca index.html.
 *
 *   - v1.3: al tocar FINAL se elige el TEMA DICTADO (obligatorio). Si el tutor tiene GRABA = SI y el bloque no es del
 *     ciclo escolar, aparece "Link de la grabación (YouTube)" y la clase se envía al motor de NOTAS v12
 *     (acción guardarClase; URL = sesion.apiNotas). Vacío = "Pendientes de link" (acción pendientesClase).
 *     YA_REGISTRADA: se muestra el aviso tal cual, sin guardar ni pedir PIN. NECESITA_GERENTE: se pide un PIN
 *     (Gerente u Oliver) y se reenvía en pinGerente. Este archivo NO escribe en CLASES_GRABADAS.
 *
 * ÚNICO CAMBIO ANTES DE SUBIR: pegar abajo, en URL_MOTOR_DOCENTE, la URL /exec del motor CONTROL DOCENTE.
 */
var URL_MOTOR_DOCENTE = 'https://script.google.com/macros/s/AKfycby4ckPJ17M-kKG774ws6ByySUDzjIvNRE98kdIy2aJRbDEekCrFFNuoePpGCiu79_o/exec';

(function (global) {
  'use strict';

  var CSS = '' +
    '.cd{font-family:inherit;color:#1d1d1f;max-width:560px;margin:0 auto;padding:0 0 24px;-webkit-tap-highlight-color:transparent}' +
    '.cd *,.cd-modal *,.cd-toast{box-sizing:border-box}' +
    '.cd-cab{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:2px 0 10px}' +
    '.cd-cab h2{font-size:18px;margin:0;color:#0b3d91;letter-spacing:.2px}' +
    '.cd-cab small{display:block;color:#555;font-size:13px;font-weight:500;margin-top:2px}' +
    '.cd-ref{border:1px solid #c9cfdf;background:#fff;border-radius:10px;padding:8px 12px;font-size:14px;color:#0b3d91;font-weight:600}' +
    '.cd-aulas{display:flex;gap:6px;overflow-x:auto;padding-bottom:6px;margin-bottom:6px}' +
    '.cd-aulas button{flex:0 0 auto;border:1px solid #c9cfdf;background:#fff;border-radius:999px;padding:7px 13px;font-size:14px;color:#0b3d91}' +
    '.cd-aulas button.on{background:#0b3d91;border-color:#0b3d91;color:#fff;font-weight:600}' +
    '.cd-vacio{border:1px dashed #c9cfdf;border-radius:12px;padding:22px 14px;text-align:center;color:#555;font-size:15px;background:#fafbfd}' +
    '.cd-card{border:1px solid #dde2ee;border-radius:14px;padding:12px;margin-bottom:10px;background:#fff;box-shadow:0 1px 2px rgba(11,61,145,.06)}' +
    '.cd-card.encl{border-color:#0b3d91;box-shadow:0 0 0 2px rgba(11,61,145,.15)}' +
    '.cd-fila{display:flex;align-items:center;justify-content:space-between;gap:8px}' +
    '.cd-hora{font-weight:700;font-size:15px;color:#0b3d91;font-variant-numeric:tabular-nums}' +
    '.cd-hora span{font-weight:500;color:#666;font-size:13px;margin-left:6px}' +
    '.cd-pill{font-size:12px;font-weight:700;border-radius:999px;padding:3px 9px;white-space:nowrap}' +
    '.cd-p-PENDIENTE{background:#eef0f5;color:#444}.cd-p-EN_CLASE{background:#0b3d91;color:#fff}' +
    '.cd-p-DICTADO{background:#e3f4e7;color:#1d6b33}.cd-p-NO_DICTADO,.cd-p-SIN_REGISTRO{background:#fde8ea;color:#a3172a}' +
    '.cd-curso{font-size:17px;font-weight:700;margin:8px 0 2px}' +
    '.cd-doc{font-size:14px;color:#333}.cd-doc b{font-weight:600}' +
    '.cd-rz{display:inline-block;margin-top:3px;font-size:13px;background:#fff4d6;color:#6b4e00;border-radius:6px;padding:2px 7px}' +
    '.cd-tema{font-size:13px;color:#555;margin-top:4px}' +
    '.cd-real{display:flex;gap:14px;margin-top:8px;font-size:14px;font-variant-numeric:tabular-nums;flex-wrap:wrap}' +
    '.cd-real b{font-weight:700}.cd-min{color:#a3172a;font-weight:600}.cd-min0{color:#1d6b33;font-weight:600}' +
    '.cd-aviso{font-size:12px;color:#a3172a;margin-top:6px}' +
    '.cd-btns{display:flex;gap:8px;margin-top:10px}' +
    '.cd-big{flex:1;border:0;border-radius:12px;padding:14px 10px;font-size:17px;font-weight:800;letter-spacing:.5px;color:#fff;min-height:52px}' +
    '.cd-ini{background:#1e8e3e}.cd-fin{background:#c5221f}.cd-big:disabled{opacity:.55}' +
    '.cd-sec{border:1px solid #c9cfdf;background:#fff;border-radius:12px;padding:10px;font-size:14px;color:#0b3d91;font-weight:600}' +
    '.cd-links{display:flex;gap:16px;margin-top:8px}.cd-links button{background:none;border:0;padding:4px 0;color:#0b3d91;font-size:14px;text-decoration:underline}' +
    '.cd-modal{position:fixed;inset:0;background:rgba(10,16,40,.45);display:flex;align-items:flex-end;justify-content:center;z-index:9999}' +
    '.cd-hoja{background:#fff;width:100%;max-width:560px;border-radius:18px 18px 0 0;padding:16px 16px 22px;max-height:92vh;overflow:auto}' +
    '.cd-hoja h3{margin:0 0 4px;font-size:17px;color:#0b3d91}.cd-hoja p{margin:0 0 12px;color:#555;font-size:14px}' +
    '.cd-hoja label{display:block;font-size:13px;font-weight:600;color:#333;margin:10px 0 4px}' +
    '.cd-hoja input,.cd-hoja select,.cd-hoja textarea{width:100%;border:1px solid #c9cfdf;border-radius:10px;padding:11px;font-size:16px;font-family:inherit;background:#fff}' +
    '.cd-hoja .cd-2{display:flex;gap:10px}.cd-hoja .cd-2>div{flex:1;min-width:0}.cd-hoja .cd-2 span{display:block;font-size:12px;color:#555;margin-bottom:3px}.cd-hoja input[type=time]{min-width:0;-webkit-appearance:none;appearance:none}' +
    '.cd-paso{margin-top:10px;font-size:13px;color:#a3172a;background:#fde8ea;border-radius:10px;padding:9px 10px}' +
    '.cd-hoja .cd-btns{margin-top:16px}.cd-ok{flex:1;border:0;border-radius:12px;padding:13px;font-size:16px;font-weight:700;background:#0b3d91;color:#fff}' +
    '.cd-cancel{flex:1;border:1px solid #c9cfdf;border-radius:12px;padding:13px;font-size:16px;background:#fff;color:#333}' +
    '.cd-peligro{background:#c5221f}' +
    '.cd-toast{position:fixed;left:50%;bottom:22px;transform:translateX(-50%);background:#111;color:#fff;padding:11px 16px;border-radius:12px;font-size:14px;z-index:10000;max-width:92%;text-align:center;box-shadow:0 4px 18px rgba(0,0,0,.25)}' +
    '.cd-toast.err{background:#a3172a}' +
    '.cd-carga{color:#666;font-size:14px;padding:14px 0;text-align:center}' +
    '.cd-tot{margin:2px 0 10px;font-size:13px;color:#555}' +
    '.cd-pend{border:1px solid #e8c46b;background:#fff8e6;border-radius:12px;padding:10px 12px;margin-bottom:10px}' +
    '.cd-pend summary{font-weight:700;color:#6b4e00;font-size:15px;cursor:pointer}' +
    '.cd-pend .cd-pi{border-top:1px solid #f0dfb0;padding-top:9px;margin-top:9px;font-size:14px}' +
    '.cd-pend .cd-pi small{display:block;color:#6b5a2a;margin-bottom:5px}' +
    '.cd-pend .cd-pf{display:flex;gap:6px}.cd-pend input{flex:1;min-width:0;border:1px solid #d9c58e;border-radius:9px;padding:9px;font-size:15px}' +
    '.cd-pend button{border:0;border-radius:9px;background:#0b3d91;color:#fff;font-weight:700;padding:0 12px;font-size:14px}' +
    '.cd-noenv{margin-top:8px;font-size:13px;color:#a3172a;background:#fde8ea;border-radius:10px;padding:8px 10px;display:flex;justify-content:space-between;gap:8px;align-items:center}' +
    '.cd-noenv button{border:0;background:#c5221f;color:#fff;border-radius:8px;padding:6px 10px;font-size:13px;font-weight:700}' +
    '.cd-yareg{margin-top:8px;font-size:13px;color:#6b4e00;background:#fff4d6;border-radius:10px;padding:8px 10px}' +
    '.cd-grab{margin-top:6px;font-size:13px;color:#1d6b33}' +
    '.cd-hoja .cd-ayuda{font-size:12px;color:#666;margin-top:4px}' +
    '.cd-tema b{color:#1d1d1f}';

  var S = { el: null, opt: null, aula: '', datos: null, docentes: null, timer: null, ocupado: false, pend: null, sinEnviar: {}, yaReg: {}, enviado: {} };

  function css_() {
    if (document.getElementById('cd-estilos')) return;
    var s = document.createElement('style'); s.id = 'cd-estilos'; s.textContent = CSS; document.head.appendChild(s);
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  function llamar(accion, d) {
    d = d || {}; d.accion = accion; d.pin = S.opt.pin;
    if (S.opt.demo) return Promise.resolve(DEMO.llamar(accion, JSON.parse(JSON.stringify(d))));
    return fetch(S.opt.url, { method: 'POST', body: JSON.stringify(d), redirect: 'follow', cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .catch(function () { return { ok: false, codigo: 'RED', mensaje: 'Sin conexión con el control docente. Revisa el internet e intenta de nuevo.' }; });
  }

  // ---------------- NOTAS v12: grabaciones ----------------
  function llamarNotas(accion, d) {
    d = d || {}; d.accion = accion; d.pin = S.opt.pin;
    if (S.opt.demo) return Promise.resolve(DEMO_NOTAS.llamar(accion, JSON.parse(JSON.stringify(d))));
    return fetch(S.opt.urlNotas, { method: 'POST', body: JSON.stringify(d), redirect: 'follow', cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .catch(function () { return { ok: false, codigo: 'RED', msg: 'Sin conexión con NOTAS.' }; });
  }
  function txt(r, def) { return (r && (r.msg || r.mensaje)) || def; }
  /** Graba el tutor con GRABA = SI (o el Gerente); el ciclo escolar no se graba. */
  function puedeLink(b) { return !!(S.datos && S.datos.graba && (S.opt.urlNotas || S.opt.demo) && (!b || !b.esEscolar)); }
  var RX_YT = /^(https?:\/\/)?(www\.|m\.)?(youtube\.com\/(watch\?(.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)[\w-]{11}/i;
  function linkValido(s) { return RX_YT.test(String(s || '').trim()); }
  function dmy(iso) { var p = String(iso || '').split('-'); return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : String(iso || ''); }

  function cargarPendientes() {
    if (!puedeLink()) { S.pend = null; return Promise.resolve(); }
    return llamarNotas('pendientesClase', {}).then(function (r) {
      S.pend = r.ok ? (r.pendientes || r.clases || r.lista || []) : null;
      S.pendError = r.ok ? '' : txt(r, 'No se pudo leer');
      if (S.el && S.datos) pintar();
    });
  }

  /** Contrato guardarClase (NOTAS v12): {pin, fecha dd/mm/aaaa, bloque, curso, tema 1-11, tipo, link, nombreTema, pinGerente?}.
   *  No se manda aula: el motor usa TRANSMITIDA. */
  function datosClase(b, link) {
    var p = { fecha: dmy(S.datos.fecha), bloque: b.bloque, curso: b.curso, tema: b.nTema, tipo: b.tipoClase || 'CLASE', link: String(link || '').trim() };
    if (b.tema && b.tema !== 'Tema ' + b.nTema) p.nombreTema = b.tema;
    return p;
  }
  function enviarClase(p, idBloque) {
    return llamarNotas('guardarClase', p).then(function (r) {
      if (r.ok) {
        if (idBloque) delete S.sinEnviar[idBloque];
        toast(p.link ? 'Link de la grabación guardado' : 'Clase registrada. Queda en «Pendientes de link»');
        cargarPendientes();
      } else if (r.codigo === 'YA_REGISTRADA') {
        var x = r.extra || r.existente || {};
        var m = txt(r, 'Ya la registró ' + (x.tutor || 'otro tutor') + (x.hora ? ' a las ' + x.hora : ''));
        if (idBloque) { delete S.sinEnviar[idBloque]; S.yaReg[idBloque] = m; }
        toast(m, true);
        if (S.el && S.datos) pintar();
      } else if (r.codigo === 'NECESITA_GERENTE') {
        pedirPinGerente(p, idBloque, txt(r, 'Esta clase ya tiene video. Para reemplazarlo se necesita el PIN del Gerente u Oliver.'));
      } else {
        if (idBloque && (r.codigo === 'RED' || r.codigo === 'ERROR' || !r.codigo)) S.sinEnviar[idBloque] = p;
        toast(txt(r, 'No se pudo enviar a NOTAS'), true);
        if (S.el && S.datos) pintar();
      }
      return r;
    });
  }
  function pedirPinGerente(p, idBloque, aviso) {
    var m = document.createElement('div'); m.className = 'cd-modal';
    m.innerHTML = '<div class="cd-hoja"><h3>Reemplazar video</h3><p>' + esc(aviso) + '</p>' +
      '<label>PIN del Gerente u Oliver</label><input id="cd-pg" type="password" inputmode="numeric" maxlength="8" autocomplete="off">' +
      '<div class="cd-btns"><button class="cd-cancel">Cancelar</button><button class="cd-ok">Reemplazar</button></div></div>';
    document.body.appendChild(m);
    var q = function (s) { return m.querySelector(s); };
    q('.cd-cancel').onclick = function () { m.remove(); };
    q('.cd-ok').onclick = function () {
      var pg = q('#cd-pg').value.trim();
      if (pg.length < 4) { toast('Escribe el PIN', true); return; }
      var p2 = {}; for (var k in p) p2[k] = p[k]; p2.pinGerente = pg;
      m.remove(); enviarClase(p2, idBloque);
    };
    setTimeout(function () { var i = q('#cd-pg'); if (i) i.focus(); }, 50);
  }

  function toast(msg, err) {
    if (global.AppTutor && typeof global.AppTutor.avisar === 'function') { global.AppTutor.avisar(msg, err ? 4000 : 2500); return; }
    var t = document.createElement('div'); t.className = 'cd-toast' + (err ? ' err' : ''); t.textContent = msg;
    document.body.appendChild(t); setTimeout(function () { t.remove(); }, err ? 4200 : 2600);
  }

  // ---------------- pantalla ----------------
  function cargar(silencioso) {
    if (S.cargando) return S.cargando;
    if (!silencioso) S.el.innerHTML = '<div class="cd"><div class="cd-carga">Cargando bloques de hoy…</div></div>';
    var mio = S.seq = (S.seq || 0) + 1;
    S.cargando = llamar('bloquesHoy', { aula: S.aula }).then(function (r) {
      if (mio !== S.seq) return;          // llegó tarde una respuesta vieja (se cambió de aula)
      S.cargando = null;
      if (!S.el) return;
      if (!r.ok) {
        if (silencioso && S.datos && r.codigo === 'RED') return;   // sin internet un momento: se deja la pantalla como está
        S.el.innerHTML = '<div class="cd"><div class="cd-vacio">' + esc(r.mensaje || 'Error') +
          (r.codigo === 'RED' || r.codigo === 'ERROR' ? '<br><br><button class="cd-ref" data-a="ref">Intentar de nuevo</button>' : '') + '</div></div>';
        return;
      }
      S.datos = r; S.aula = r.aula; pintar();
      cargarPendientes();
    });
    return S.cargando;
  }

  function pintar() {
    var r = S.datos, h = [];
    h.push('<div class="cd"><div class="cd-cab"><div><h2>Control docente</h2><small>' + esc(diaSemana(r.fecha)) + ' ' + esc(r.fechaTexto) + ' · ' + esc(r.nombre) + '</small></div>' +
      '<button class="cd-ref" data-a="ref">↻ Actualizar</button></div>');
    if (r.aulas.length > 1 || !r.aula) {
      h.push('<div class="cd-aulas">');
      r.aulas.forEach(function (a) { h.push('<button class="' + (a === r.aula ? 'on' : '') + '" data-a="aula" data-v="' + esc(a) + '">' + esc(a) + '</button>'); });
      h.push('</div>');
    }
    if (S.pend && S.pend.length) {
      h.push('<details class="cd-pend"' + (S.pendAbierto ? ' open' : '') + '><summary>🎬 Pendientes de link (' + S.pend.length + ')</summary>');
      S.pend.forEach(function (x, i) {
        var tema = x.tema ? 'Tema ' + x.tema : '', nom = x.nombreTema && x.nombreTema !== tema ? ': ' + x.nombreTema : '';
        h.push('<div class="cd-pi"><b>' + esc(x.curso || '') + '</b> · ' + esc(tema + nom) +
          '<small>' + esc(String(x.fecha || '').slice(0, 5)) + ' · ' + esc(x.bloque || '') + (x.aula ? ' · ' + esc(x.aula) : '') + (x.tipo ? ' · ' + esc(x.tipo) : '') +
          (x.registrado ? ' · registró ' + esc(x.registrado) : (x.tutor ? ' · ' + esc(x.tutor) : '')) + '</small>' +
          '<div class="cd-pf"><input data-pl="' + i + '" inputmode="url" placeholder="https://youtu.be/…"><button data-a="guardarlink" data-i="' + i + '">Guardar</button></div></div>');
      });
      h.push('</details>');
    } else if (S.pendError) h.push('<div class="cd-aviso">⚠ Pendientes de link: ' + esc(S.pendError) + '</div>');
    if (!r.aulas.length) h.push('<div class="cd-vacio">Hoy no hay bloques programados en el cronograma.</div>');
    else if (!r.aula) h.push('<div class="cd-vacio">Elige el aula que estás acompañando.</div>');
    else if (!r.bloques.length) h.push('<div class="cd-vacio">No hay bloques en ' + esc(r.aula) + ' hoy.</div>');
    else {
      var hechos = r.bloques.filter(function (b) { return b.estado === 'DICTADO'; }).length;
      h.push('<div class="cd-tot">' + esc(r.aula) + ' · ' + hechos + ' de ' + r.bloques.length + ' bloques dictados</div>');
      r.bloques.forEach(function (b) { h.push(tarjeta(b, r.puedeEditar)); });
    }
    h.push('</div>');
    S.el.innerHTML = h.join('');
  }

  function tarjeta(b, edit) {
    var est = b.estado.replace(' ', '_');
    var h = '<div class="cd-card' + (b.estado === 'EN CLASE' ? ' encl' : '') + '">';
    h += '<div class="cd-fila"><div class="cd-hora">' + esc(b.hProgIni) + ' – ' + esc(b.hProgFin) + '<span>' + esc(b.bloque) + '</span></div>' +
      '<span class="cd-pill cd-p-' + est + '">' + esc(b.estado) + '</span></div>';
    h += '<div class="cd-curso">' + esc(b.curso || 'Sin curso') + '</div>';
    h += '<div class="cd-doc">' + (b.reemplazo ? 'Programado: ' : '') + '<b>' + esc(b.docenteNombre) + '</b></div>';
    if (b.reemplazo) h += '<div class="cd-rz">Reemplazo: ' + esc(b.reemplazoNombre || b.reemplazo) + '</div>';
    if (b.nTema) h += '<div class="cd-tema">Tema dictado: <b>' + esc(b.tema) + '</b></div>';
    else if (b.tema) h += '<div class="cd-tema">' + (b.estado === 'DICTADO' ? 'Tema dictado: <b>' + esc(b.tema) + '</b>' : 'Tema programado: ' + esc(b.tema)) + '</div>';
    if (b.estado !== 'PENDIENTE') {
      h += '<div class="cd-real"><span>Inicio <b>' + esc(b.hRealIni || '—') + '</b></span><span>Final <b>' + esc(b.hRealFin || '—') + '</b></span>';
      if (b.minNoDictados != null) h += '<span class="' + (b.minNoDictados ? 'cd-min' : 'cd-min0') + '">' + (b.minNoDictados ? b.minNoDictados + ' min no dictados' : 'Completo') + '</span>';
      h += '</div>';
    }
    if (b.avisoCambio) h += '<div class="cd-aviso">⚠ ' + esc(b.avisoCambio) + '</div>';
    if (S.yaReg[b.id]) h += '<div class="cd-yareg">📹 ' + esc(S.yaReg[b.id]) + '</div>';
    if (S.sinEnviar[b.id]) h += '<div class="cd-noenv"><span>Grabación sin enviar a NOTAS</span><button data-a="reenviar" data-id="' + esc(b.id) + '">Reintentar</button></div>';
    if (b.estado === 'DICTADO' && puedeLink(b) && b.nTema && !S.sinEnviar[b.id] && !S.yaReg[b.id] && !S.enviado[b.id]) h += '<div class="cd-links"><button data-a="grabacion" data-id="' + esc(b.id) + '">Registrar grabación</button></div>';
    if (edit) {
      var paso = b.estado === 'PENDIENTE' && S.datos.rol !== 'GERENTE' && S.datos.hora && b.hProgFin && S.datos.hora >= b.hProgFin;
      if (paso) h += '<div class="cd-paso">Este bloque ya terminó sin INICIO. Si se dictó, toca «Corregir» y escribe las horas reales; si no, «No se dictó».</div>';
      else if (b.estado === 'PENDIENTE') h += '<div class="cd-btns"><button class="cd-big cd-ini" data-a="inicio" data-id="' + esc(b.id) + '">INICIO</button></div>';
      if (b.estado === 'EN CLASE') h += '<div class="cd-btns"><button class="cd-big cd-fin" data-a="final" data-id="' + esc(b.id) + '">FINAL</button></div>';
      h += '<div class="cd-links"><button data-a="corregir" data-id="' + esc(b.id) + '">Corregir / reemplazo</button>';
      if (b.estado === 'PENDIENTE' || S.datos.rol === 'GERENTE') h += '<button data-a="nodictado" data-id="' + esc(b.id) + '">No se dictó</button>';
      h += '</div>';
    }
    return h + '</div>';
  }

  function opcionesTema(actual) {
    var r = S.datos, n = r.nTemas || 11, sug = r.temaSugerido || 0, o = '<option value="">— Elige el tema dictado —</option>';
    if (sug) o += '<option value="' + sug + '"' + (actual === sug ? ' selected' : '') + '>★ Tema ' + sug + ' (semana actual)</option>';
    for (var i = 1; i <= n; i++) if (i !== sug) o += '<option value="' + i + '"' + (actual === i ? ' selected' : '') + '>Tema ' + i + '</option>';
    return o;
  }

  function diaSemana(iso) {
    var p = iso.split('-'); var d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
    return ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'][d.getDay()];
  }
  function bloque(id) { var l = S.datos.bloques; for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i]; return null; }
  function reemplazarBloque(b) {
    var l = S.datos.bloques; for (var i = 0; i < l.length; i++) if (l[i].id === b.id) l[i] = b; pintar();
  }

  // ---------------- acciones ----------------
  function accion(nombre, d, btn) {
    if (S.ocupado) return Promise.resolve();
    S.ocupado = true; if (btn) { btn.disabled = true; btn.textContent = 'Guardando…'; }
    return llamar(nombre, d).then(function (r) {
      S.ocupado = false;
      if (r.ok) { if (r.bloque) reemplazarBloque(r.bloque); toast(r.mensaje || 'Listo'); }
      else { toast(r.mensaje || 'No se pudo guardar', true); pintar(); }
      return r;
    });
  }

  function confirmar(titulo, texto, okTxt, peligro) {
    return new Promise(function (res) {
      var m = document.createElement('div'); m.className = 'cd-modal';
      m.innerHTML = '<div class="cd-hoja"><h3>' + esc(titulo) + '</h3><p>' + esc(texto) + '</p><div class="cd-btns">' +
        '<button class="cd-cancel">Cancelar</button><button class="cd-ok' + (peligro ? ' cd-peligro' : '') + '">' + esc(okTxt) + '</button></div></div>';
      document.body.appendChild(m);
      m.querySelector('.cd-cancel').onclick = function () { m.remove(); res(false); };
      m.querySelector('.cd-ok').onclick = function () { m.remove(); res(true); };
      m.onclick = function (e) { if (e.target === m) { m.remove(); res(false); } };
    });
  }

  function docentes() {
    if (S.docentes) return Promise.resolve(S.docentes);
    return llamar('docentes', {}).then(function (r) { S.docentes = r.ok ? r.docentes : []; return S.docentes; });
  }

  function abrirCorregir(b) {
    docentes().then(function (ds) {
      var m = document.createElement('div'); m.className = 'cd-modal';
      var opts = '<option value="">— Sin reemplazo (dictó ' + esc(b.docenteNombre) + ') —</option>';
      ds.forEach(function (d) { if (d.codigo !== b.docente) opts += '<option value="' + esc(d.codigo) + '"' + (d.codigo === b.reemplazo ? ' selected' : '') + '>' + esc(d.nombre) + ' · ' + esc(d.curso) + '</option>'; });
      m.innerHTML = '<div class="cd-hoja"><h3>Corregir bloque</h3><p>' + esc(b.hProgIni + ' – ' + b.hProgFin + ' · ' + b.curso) + '</p>' +
        (b.esEscolar ? '<label>Tema dictado</label><input id="cd-tema" value="' + esc(b.tema) + '">'
          : '<label>Tema dictado</label><select id="cd-nt">' + opcionesTema(b.nTema) + '</select>') +
        '<label>¿Dictó otro docente? (reemplazo)</label><select id="cd-rz">' + opts + '</select>' +
        '<label>Horas reales (solo si olvidaste tocar INICIO o FINAL)</label>' +
        '<div class="cd-2"><div><span>Inicio real</span><input id="cd-hi" type="time" value="' + esc(b.hRealIni) + '"></div><div><span>Final real</span><input id="cd-hf" type="time" value="' + esc(b.hRealFin) + '"></div></div>' +
        '<label>Motivo (obligatorio)</label><textarea id="cd-mot" rows="2" placeholder="Ej.: el docente avisó que no llegaba"></textarea>' +
        '<div class="cd-btns"><button class="cd-cancel">Cancelar</button><button class="cd-ok">Guardar</button></div></div>';
      document.body.appendChild(m);
      var q = function (s) { return m.querySelector(s); };
      q('.cd-cancel').onclick = function () { m.remove(); };
      q('.cd-ok').onclick = function () {
        var d = { id: b.id, motivo: q('#cd-mot').value.trim() };
        if (d.motivo.length < 3) { toast('Escribe el motivo', true); return; }
        if (b.esEscolar) { if (q('#cd-tema').value.trim() !== (b.tema || '')) d.tema = q('#cd-tema').value.trim(); }
        else if (q('#cd-nt').value && Number(q('#cd-nt').value) !== b.nTema) d.nTema = Number(q('#cd-nt').value);
        if (!b.esEscolar && !b.nTema && !d.nTema && q('#cd-hf').value) { toast('Elige el tema dictado', true); return; }
        if (q('#cd-rz').value !== (b.reemplazo || '')) d.reemplazo = q('#cd-rz').value;
        if (q('#cd-hi').value && q('#cd-hi').value !== b.hRealIni) d.hRealIni = q('#cd-hi').value;
        if (q('#cd-hf').value && q('#cd-hf').value !== b.hRealFin) d.hRealFin = q('#cd-hf').value;
        if (Object.keys(d).length === 2) { toast('No cambiaste nada', true); return; }
        var btn = q('.cd-ok');
        accion('corregir', d, btn).then(function (r) { if (r && r.ok) m.remove(); else { btn.disabled = false; btn.textContent = 'Guardar'; } });
      };
    });
  }

  function abrirFinal(b) {
    var conLink = puedeLink(b);
    var m = document.createElement('div'); m.className = 'cd-modal';
    m.innerHTML = '<div class="cd-hoja"><h3>FINAL de clase</h3><p>' + esc(b.curso + ' · ' + (b.reemplazo ? b.reemplazoNombre + ' (reemplazo)' : b.docenteNombre)) + '. Se guarda la hora de ahora.</p>' +
      (b.esEscolar ? '<label>Tema dictado (obligatorio)</label><input id="cd-tema" placeholder="Ej.: Segmentos">'
        : '<label>Tema dictado (obligatorio)</label><select id="cd-nt">' + opcionesTema(null) + '</select>') +
      (conLink ? '<label>Link de la grabación (YouTube)</label><input id="cd-link" inputmode="url" placeholder="https://youtu.be/…">' +
        '<div class="cd-ayuda">Video en «No listado». Si aún no lo tienes, déjalo vacío: quedará en «Pendientes de link».</div>' : '') +
      '<div class="cd-btns"><button class="cd-cancel">Cancelar</button><button class="cd-ok cd-peligro">Guardar FINAL</button></div></div>';
    document.body.appendChild(m);
    var q = function (s) { return m.querySelector(s); };
    q('.cd-cancel').onclick = function () { m.remove(); };
    q('.cd-ok').onclick = function () {
      var d = { id: b.id };
      if (b.esEscolar) { d.tema = q('#cd-tema').value.trim(); if (d.tema.length < 3) { toast('Escribe el tema dictado', true); return; } }
      else { d.nTema = Number(q('#cd-nt').value); if (!d.nTema) { toast('Elige el tema dictado', true); return; } }
      var link = conLink ? q('#cd-link').value.trim() : '';
      if (link && !linkValido(link)) { toast('Ese link no es de YouTube. Revísalo o déjalo vacío.', true); return; }
      var btn = q('.cd-ok');
      accion('final', d, btn).then(function (r) {
        if (!r) return;
        if (!r.ok) { btn.disabled = false; btn.textContent = 'Guardar FINAL'; return; }
        m.remove();
        if (conLink && r.bloque && r.bloque.estado === 'DICTADO' && !r.yaRegistrado) { S.enviado[b.id] = true; enviarClase(datosClase(r.bloque, link), b.id); }
      });
    };
  }

  /** Para un bloque ya dictado cuya grabación no se registró (ej. FINAL marcado sin casilla). */
  function abrirGrabacion(b) {
    var m = document.createElement('div'); m.className = 'cd-modal';
    m.innerHTML = '<div class="cd-hoja"><h3>Registrar grabación</h3><p>' + esc(b.curso + ' · ' + b.tema + ' · ' + b.hProgIni + '–' + b.hProgFin) + '</p>' +
      '<label>Link de la grabación (YouTube)</label><input id="cd-link" inputmode="url" placeholder="https://youtu.be/…">' +
      '<div class="cd-ayuda">Si aún no lo tienes, déjalo vacío: quedará en «Pendientes de link».</div>' +
      '<div class="cd-btns"><button class="cd-cancel">Cancelar</button><button class="cd-ok">Registrar</button></div></div>';
    document.body.appendChild(m);
    m.querySelector('.cd-cancel').onclick = function () { m.remove(); };
    m.querySelector('.cd-ok').onclick = function () {
      var link = m.querySelector('#cd-link').value.trim();
      if (link && !linkValido(link)) { toast('Ese link no es de YouTube', true); return; }
      m.remove(); S.enviado[b.id] = true; enviarClase(datosClase(b, link), b.id);
    };
  }

  function abrirNoDictado(b) {
    var m = document.createElement('div'); m.className = 'cd-modal';
    m.innerHTML = '<div class="cd-hoja"><h3>¿No se dictó este bloque?</h3><p>' + esc(b.hProgIni + ' – ' + b.hProgFin + ' · ' + b.curso + ' · ' + b.docenteNombre) + '. No se paga.</p>' +
      '<label>Motivo (obligatorio)</label><textarea id="cd-mot" rows="2" placeholder="Ej.: el docente no llegó y no hubo reemplazo"></textarea>' +
      '<div class="cd-btns"><button class="cd-cancel">Cancelar</button><button class="cd-ok cd-peligro">Marcar NO DICTADO</button></div></div>';
    document.body.appendChild(m);
    m.querySelector('.cd-cancel').onclick = function () { m.remove(); };
    m.querySelector('.cd-ok').onclick = function () {
      var mot = m.querySelector('#cd-mot').value.trim();
      if (mot.length < 3) { toast('Escribe el motivo', true); return; }
      accion('noDictado', { id: b.id, motivo: mot }, m.querySelector('.cd-ok')).then(function (r) { if (r && r.ok) m.remove(); });
    };
  }

  function clic(e) {
    var t = e.target.closest('[data-a]'); if (!t || !S.el.contains(t)) return;
    var a = t.getAttribute('data-a'), id = t.getAttribute('data-id'), b = id ? bloque(id) : null;
    if (a === 'ref') { S.cargando = null; cargar(); }
    else if (a === 'aula') { S.aula = t.getAttribute('data-v'); S.cargando = null; cargar(); }
    else if (a === 'inicio') confirmar('INICIO de clase', b.curso + ' · ' + b.docenteNombre + (b.reemplazo ? ' (reemplazo: ' + b.reemplazoNombre + ')' : '') + '. Se guarda la hora de ahora.', 'Sí, INICIO').then(function (ok) { if (ok) accion('inicio', { id: id }, t); });
    else if (a === 'final') abrirFinal(b);
    else if (a === 'grabacion') abrirGrabacion(b);
    else if (a === 'reenviar') { var p = S.sinEnviar[id]; if (p) { t.disabled = true; enviarClase(p, id); } }
    else if (a === 'guardarlink') {
      var i = Number(t.getAttribute('data-i')), x = S.pend[i], inp = S.el.querySelector('[data-pl="' + i + '"]');
      var lk = inp ? inp.value.trim() : '';
      if (!linkValido(lk)) { toast('Pega un link de YouTube válido', true); return; }
      S.pendAbierto = true; t.disabled = true; t.textContent = '…';
      var pp = { fecha: x.fecha, bloque: x.bloque, curso: x.curso, tema: x.tema, tipo: x.tipo, link: lk };
      if (x.aula && x.aula !== 'TRANSMITIDA') pp.aula = x.aula;
      if (x.nombreTema) pp.nombreTema = x.nombreTema;
      enviarClase(pp, null);
    }
    else if (a === 'corregir') abrirCorregir(b);
    else if (a === 'nodictado') abrirNoDictado(b);
  }

  // ---------------- API pública ----------------
  var ControlDocente = {
    version: 'v1.3',
    montar: function (el, opt) {
      css_(); ControlDocente.desmontar();
      S.el = el; S.opt = opt || {}; S.aula = S.opt.aula || ''; S.docentes = null; S.pend = null; S.pendError = ''; S.sinEnviar = {}; S.yaReg = {}; S.enviado = {}; S.pendAbierto = false;
      if (!S.opt.demo && !S.opt.url) { el.innerHTML = '<div class="cd"><div class="cd-vacio">Falta la URL del motor de CONTROL DOCENTE.</div></div>'; return; }
      el.addEventListener('click', clic);
      cargar();
      el.addEventListener('toggle', function (e) { if (e.target.classList && e.target.classList.contains('cd-pend')) S.pendAbierto = e.target.open; }, true);
      S.timer = setInterval(function () {
        var ae = document.activeElement, escribiendo = ae && S.el && S.el.contains(ae) && /INPUT|SELECT|TEXTAREA/.test(ae.tagName);
        if (!S.ocupado && !escribiendo && !document.querySelector('.cd-modal')) cargar(true);
      }, 60000);
    },
    refrescar: function () { if (S.el) return cargar(true); },
    desmontar: function () { if (S.timer) clearInterval(S.timer); if (S.el) S.el.removeEventListener('click', clic); S.timer = null; },
    /** Al salir de la App del Tutor: borra la pantalla y lo que quedó en memoria. */
    limpiar: function () {
      ControlDocente.desmontar();
      document.querySelectorAll('.cd-modal').forEach(function (m) { m.remove(); });
      if (S.el) S.el.innerHTML = '';
      S.el = null; S.opt = null; S.datos = null; S.docentes = null; S.aula = ''; S.pend = null; S.sinEnviar = {}; S.yaReg = {}; S.enviado = {};
    }
  };

  // ---------------- DEMO (datos inventados, no guarda nada) ----------------
  var DEMO = (function () {
    function hoy() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
    function hm() { var d = new Date(); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }
    function m(s) { var p = s.split(':'); return +p[0] * 60 + +p[1]; }
    var docs = [{ codigo: 'DOC-01', nombre: 'Docente Uno (demo)', curso: 'Aritmética' }, { codigo: 'DOC-02', nombre: 'Docente Dos (demo)', curso: 'Álgebra' }, { codigo: 'DOC-03', nombre: 'Docente Tres (demo)', curso: 'Geometría' },
      { codigo: 'DOC-08', nombre: 'Docente Ocho (demo)', curso: 'Lenguaje' }, { codigo: 'DOC-09', nombre: 'Docente Nueve (demo)', curso: 'Literatura' }];
    var nom = function (c) { for (var i = 0; i < docs.length; i++) if (docs[i].codigo === c) return docs[i].nombre; return c; };
    var f = hoy();
    var B = [
      ['Aula 1', 'M1', '08:00', '09:30', 'Aritmética', 'Números naturales', 'DOC-01', 'DICTADO', '08:06', '09:30'],
      ['Aula 1', 'M2', '10:00', '11:30', 'Lenguaje', 'Fonética y fonología', 'DOC-08', 'EN CLASE', '10:02', ''],
      ['Aula 1', 'M3', '12:00', '13:30', 'Álgebra', 'Leyes de exponentes', 'DOC-02', 'PENDIENTE', '', ''],
      ['Aula 4', 'E1', '09:00', '10:30', 'Geometría', 'Segmentos', 'DOC-03', 'PENDIENTE', '', ''],
      ['Salón 1', 'T1', '16:00', '17:00', 'Aritmética', 'Refuerzo', 'DOC-01', 'PENDIENTE', '', ''],
      ['Salón 2', 'T2', '17:15', '18:15', 'Álgebra', 'Refuerzo', 'DOC-02', 'PENDIENTE', '', ''],
      ['Aula 360', 'T3', '18:30', '19:30', 'Física', 'Cinemática', 'DOC-02', 'PENDIENTE', '', '']
    ].map(function (x) {
      return { id: f + '|' + x[0] + '|' + x[1], aula: x[0], bloque: x[1], hProgIni: x[2], hProgFin: x[3], curso: x[4], tema: x[5], docente: x[6], docenteNombre: nom(x[6]),
        estado: x[7], hRealIni: x[8], hRealFin: x[9], reemplazo: '', reemplazoNombre: '', minNoDictados: null,
        esEscolar: x[1] === 'E1', tipoClase: x[1] === 'T3' ? '360' : /^T/.test(x[1]) ? 'REFUERZO' : 'CLASE', nTema: x[7] === 'DICTADO' ? 1 : null };
    });
    function calc(b) {
      if (b.estado === 'NO DICTADO') { b.minNoDictados = m(b.hProgFin) - m(b.hProgIni); return; }
      if (b.hRealIni && b.hRealFin) { b.estado = 'DICTADO'; b.minNoDictados = Math.max(0, m(b.hRealIni) - m(b.hProgIni)) + Math.max(0, m(b.hProgFin) - m(b.hRealFin)); }
      else if (b.hRealIni) b.estado = 'EN CLASE';
    }
    B.forEach(calc);
    function find(id) { for (var i = 0; i < B.length; i++) if (B[i].id === id) return B[i]; }
    return {
      llamar: function (a, d) {
        if (a === 'docentes') return { ok: true, docentes: docs };
        if (a === 'bloquesHoy') {
          var aulas = []; B.forEach(function (b) { if (aulas.indexOf(b.aula) < 0) aulas.push(b.aula); });
          var aula = d.aula && aulas.indexOf(d.aula) >= 0 ? d.aula : 'Aula 1';
          return { ok: true, graba: true, temaSugerido: 2, nTemas: 11, fecha: f, hora: hm(), fechaTexto: f.split('-').reverse().join('/'), nombre: 'Tutora (demo)', rol: 'TUTORA', aula: aula, aulas: aulas, puedeEditar: true,
            bloques: B.filter(function (b) { return b.aula === aula; }) };
        }
        var b = find(d.id); if (!b) return { ok: false, mensaje: 'No existe' };
        if (a === 'inicio') { if (b.hRealIni) return { ok: true, bloque: b, mensaje: 'Ya estaba registrado' }; b.hRealIni = hm(); calc(b); return { ok: true, bloque: b, mensaje: 'INICIO registrado a las ' + b.hRealIni + ' (demo)' }; }
        if (a === 'final') {
          if (!b.hRealIni) return { ok: false, mensaje: 'Primero toca INICIO' };
          if (b.esEscolar) { if (!d.tema) return { ok: false, mensaje: 'Escribe el tema dictado' }; b.tema = d.tema; }
          else { if (!d.nTema) return { ok: false, mensaje: 'Elige el tema dictado' }; b.nTema = d.nTema; b.tema = 'Tema ' + d.nTema; }
          b.hRealFin = hm(); calc(b); return { ok: true, bloque: b, mensaje: 'FINAL registrado a las ' + b.hRealFin + ' (demo)' };
        }
        if (a === 'noDictado') { b.estado = 'NO DICTADO'; b.hRealIni = b.hRealFin = ''; calc(b); return { ok: true, bloque: b, mensaje: 'Marcado como NO DICTADO (demo)' }; }
        if (a === 'corregir') {
          if (d.tema !== undefined) b.tema = d.tema;
          if (d.nTema) { b.nTema = d.nTema; b.tema = 'Tema ' + d.nTema; }
          if (d.reemplazo !== undefined) { b.reemplazo = d.reemplazo; b.reemplazoNombre = d.reemplazo ? nom(d.reemplazo) : ''; }
          if (d.hRealIni) b.hRealIni = d.hRealIni; if (d.hRealFin) b.hRealFin = d.hRealFin;
          if (b.estado === 'NO DICTADO' && b.hRealIni) b.estado = 'PENDIENTE';
          calc(b); return { ok: true, bloque: b, mensaje: 'Corregido (demo)' };
        }
        return { ok: false, mensaje: 'Acción desconocida' };
      }
    };
  })();

  // DEMO de NOTAS v12 (guardarClase / pendientesClase) con datos inventados
  var DEMO_NOTAS = (function () {
    var clases = [{ fecha: '09/01/2027', bloque: 'M2', aula: 'TRANSMITIDA', curso: 'Literatura', tema: 1, tipo: 'CLASE', link: '', registrado: 'Tutor demo 11:35' }];
    return {
      llamar: function (a, d) {
        if (a === 'pendientesClase') return { ok: true, pendientes: clases.filter(function (c) { return !c.link; }) };
        if (a === 'guardarClase') {
          var c = null; clases.forEach(function (x) { if (x.fecha === d.fecha && x.bloque === d.bloque) c = x; });
          if (c && !c.link && d.link) { c.link = d.link; return { ok: true, estado: 'CON LINK' }; }
          if (c) return { ok: false, codigo: 'YA_REGISTRADA', msg: 'Ya la registró Tutor demo a las 11:35: ' + c.curso + ' · Tema ' + c.tema };
          clases.push({ fecha: d.fecha, bloque: d.bloque, aula: 'TRANSMITIDA', curso: d.curso, tema: d.tema, tipo: d.tipo, link: d.link || '', registrado: 'Tú, ahora' });
          return { ok: true, estado: d.link ? 'CON LINK' : 'PENDIENTE DE LINK' };
        }
        return { ok: false, msg: 'Acción desconocida (demo NOTAS)' };
      }
    };
  })();

  global.ControlDocente = ControlDocente;
  // ---------------- Registro en la App del Tutor (contrato del Chat 1) ----------------
  if (global.AppTutor && typeof global.AppTutor.registrarPestana === 'function') {
    global.AppTutor.registrarPestana('docente', {
      montar: function (contenedor, sesion) {
        var url = global.URL_MOTOR_DOCENTE;
        if (!url || url.indexOf('/exec') < 0) {
          contenedor.innerHTML = '<div class="proximamente"><b>Control docente</b>Falta pegar la URL del motor CONTROL DOCENTE en pestana-docente.js.</div>';
          return;
        }
        var un = (sesion && sesion.apiNotas) || '';
        ControlDocente.montar(contenedor, { url: url, urlNotas: un.indexOf('/exec') >= 0 ? un : '', pin: sesion && sesion.pin, aula: sesion && sesion.aula });
      },
      alMostrar: function () { ControlDocente.refrescar(); },
      alSalir: function () { ControlDocente.limpiar(); }
    });
  }
})(window);
