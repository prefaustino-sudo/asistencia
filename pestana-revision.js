/*
 * PESTAÑA "REVISIÓN DE EXÁMENES" – App del Tutor · pestana-revision.js v1.1 (01-dic-2026; acepta INTRODUCTORIO)
 * Módulo 07 Notas y portal. Contrato del ingeniero (01-dic):
 *     AppTutor.registrarPestana('revision', { montar(contenedor, sesion), alMostrar, alSalir })
 * - No toca index.html ni monta páginas sueltas: solo se incluye <script src="pestana-revision.js">.
 * - sesion.pin = PIN de la tutora (NOTAS > CONFIG). sesion.apiNotas = URL /exec de NOTAS
 *   (o se escribe una vez en URL_NOTAS, abajo). sesion.demo = true → datos simulados.
 * - Escribe SOLO a través del motor de NOTAS (examenes, alumnos, calificar, guardar, revisadas).
 * - Incluye la lectora (lector.js, OpenCV.js). opencv.js se carga solo al usar la cámara:
 *   primero 'opencv.js' del mismo repositorio y, si no está, docs.opencv.org.
 */
/*
 * LECTORA DE FICHAS – Faustino Pre · lector.js v1 (28-nov-2026)
 * Port a JavaScript (OpenCV.js) del prototipo 'LECTORA DE FICHAS – lector.py' con 'spec.json'.
 * Funciona en el navegador (App del Tutor) y en Node (pruebas).
 *
 * Uso:   const r = LectorFichas.leer(cv, mat, 'diario' | 'semanal');
 *   (4.º parámetro opcional exacto = true: idéntico al prototipo, más lento)
 *   mat = cv.Mat de la foto (RGBA, RGB o gris; p. ej. cv.imread(canvas)).
 *   r = { error } si no encuentra los 4 cuadrados negros, o
 *   r = { codigo: [[valor, estado]x8], codigo_marcado: '2701????', preguntas: [[valor, estado]...],
 *         tipo | area: [[valor, estado]], burbujas: {grupo: [[{x,y,v,nivel}]]} (para pintar), warp: cv.Mat (se borra con r.warp.delete()) }
 *   estado: 'ok' | 'dudosa' | 'doble' | 'blanco'   (valor '' = en blanco, '*' = doble marca)
 */
(function (root) {
  var SPEC = {"semanal":{"w":210,"h":148,"groups":{"codigo":{"d":3.2,"rows":[]},"tipo":{"d":3.4,"rows":[[[94.7,20.6,"SEMANAL"],[112.7,20.6,"SIMULACRO"]]]},"preguntas":{"d":3.3,"rows":[]}},"anchors":[[9,9],[201,9],[9,139],[201,139]]},
              "diario":{"w":148,"h":105,"groups":{"codigo":{"d":2.9,"rows":[]},"area":{"d":3.2,"rows":[[[79.6,17.6,"COM"],[93.9,17.6,"MAT"],[108.2,17.6,"CTA"],[122.5,17.6,"CCSS"]]]},"preguntas":{"d":3.9,"rows":[]}},"anchors":[[8,8],[140,8],[8,97],[140,97]]}};
  // Las filas regulares se generan igual que en spec.json (mismas posiciones en mm)
  (function () {
    var r2 = function (v) { return Math.round(v * 100) / 100; }, i, d, q, j;
    var S = SPEC.semanal.groups, D = SPEC.diario.groups;
    for (i = 0; i < 8; i++) { var c = []; for (d = 0; d < 10; d++) c.push([r2(24.3 + 5.2 * i), r2(42.5 + 4.1 * d), String(d)]); S.codigo.rows.push(c); }
    [81.6, 112.8, 144.0, 175.2].forEach(function (x0) { for (q = 0; q < 20; q++) { var f = []; for (j = 0; j < 5; j++) f.push([r2(x0 + 5 * j), r2(33.2 + 5.05 * q), 'ABCDE'[j]]); S.preguntas.rows.push(f); } });
    for (i = 0; i < 8; i++) { var c2 = []; for (d = 0; d < 10; d++) c2.push([r2(22.9 + 4.6 * i), r2(33.75 + 3.55 * d), String(d)]); D.codigo.rows.push(c2); }
    [76.9, 110.4].forEach(function (x0) { for (q = 0; q < 5; q++) { var f2 = []; for (j = 0; j < 5; j++) f2.push([r2(x0 + 5.35 * j), r2(25.7 + 8.6 * q), 'ABCDE'[j]]); D.preguntas.rows.push(f2); } });
  })();
  var PX = 8; // px por mm en la imagen enderezada


  function anclas(cv, gray) {
    var h = gray.rows, w = gray.cols, k = Math.max(31, (Math.floor(Math.max(h, w) / 18)) | 1);
    var ker = cv.getStructuringElement(cv.MORPH_RECT, new cv.Size(k, k));
    var bg = new cv.Mat(), nrm = new cv.Mat(), bl = new cv.Mat(), th = new cv.Mat();
    var cnts = new cv.MatVector(), hier = new cv.Mat(), cand = [];
    try {
      cv.morphologyEx(gray, bg, cv.MORPH_CLOSE, ker);
      cv.divide(gray, bg, nrm, 255);
      cv.GaussianBlur(nrm, bl, new cv.Size(5, 5), 0);
      cv.threshold(bl, th, 110, 255, cv.THRESH_BINARY_INV);
      cv.findContours(th, cnts, hier, cv.RETR_LIST, cv.CHAIN_APPROX_SIMPLE);
      for (var i = 0; i < cnts.size(); i++) {
        var c = cnts.get(i), a = cv.contourArea(c);
        if (a >= h * w * 0.00005) {
          var r = cv.minAreaRect(c), rw = r.size.width, rh = r.size.height;
          if (Math.min(rw, rh) > 0 && rw / rh > 0.75 && rw / rh < 1.33 && a / (rw * rh) >= 0.85) cand.push([a, r.center.x, r.center.y]);
        }
        c.delete();
      }
    } finally { ker.delete(); bg.delete(); nrm.delete(); bl.delete(); th.delete(); cnts.delete(); hier.delete(); }
    if (cand.length < 4) return null;
    var amax = Math.max.apply(null, cand.map(function (x) { return x[0]; }));
    cand = cand.filter(function (x) { return x[0] > 0.35 * amax; });
    var pts = [[0, 0], [w, 0], [0, h], [w, h]].map(function (e) {
      var best = null, bd = Infinity;
      cand.forEach(function (p) { var dd = (p[1] - e[0]) * (p[1] - e[0]) + (p[2] - e[1]) * (p[2] - e[1]); if (dd < bd) { bd = dd; best = p; } });
      return [best[1], best[2]];
    });
    var uniq = {}; pts.forEach(function (p) { uniq[Math.floor(p[0]) + ',' + Math.floor(p[1])] = 1; });
    if (Object.keys(uniq).length < 4) return null;
    return pts;
  }


  // píxeles del círculo relleno que dibuja OpenCV (mismo conjunto que cv2.circle del prototipo)
  var _discos = {};
  function discos(cv, rad) {
    if (_discos[rad]) return _discos[rad];
    var s = 2 * rad + 3, m = cv.Mat.zeros(s, s, cv.CV_8UC1), o = [];
    cv.circle(m, new cv.Point(rad + 1, rad + 1), rad, new cv.Scalar(255), -1);
    for (var y = 0; y < s; y++) for (var x = 0; x < s; x++) if (m.ucharAt(y, x)) o.push(x - rad - 1, y - rad - 1);
    m.delete(); _discos[rad] = o; return o;
  }
  // mediana igual que numpy (promedio de los dos centrales si es par)
  function mediana(a) { var s = a.slice().sort(function (x, y) { return x - y; }), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; }


  function leer(cv, img, tipo, exacto) {
    var sp = SPEC[tipo]; if (!sp) throw new Error('tipo debe ser diario o semanal');
    var gray = new cv.Mat();
    if (img.channels() === 4) cv.cvtColor(img, gray, cv.COLOR_RGBA2GRAY);
    else if (img.channels() === 3) cv.cvtColor(img, gray, cv.COLOR_RGB2GRAY);
    else img.copyTo(gray);
    var src = anclas(cv, gray);
    if (!src) { gray.delete(); return { error: 'No encuentro los 4 cuadrados negros. Toma la foto de nuevo con la hoja completa, de frente y con buena luz.' }; }
    var W = Math.floor(sp.w * PX), Hh = Math.floor(sp.h * PX);
    var sm = cv.matFromArray(4, 1, cv.CV_32FC2, [].concat.apply([], src));
    var dm = cv.matFromArray(4, 1, cv.CV_32FC2, [].concat.apply([], sp.anchors.map(function (p) { return [p[0] * PX, p[1] * PX]; })));
    var H = cv.getPerspectiveTransform(sm, dm), war = new cv.Mat(), bg = new cv.Mat(), norm = new cv.Mat();
    var ker = exacto ? cv.getStructuringElement(cv.MORPH_ELLIPSE, new cv.Size(41, 41)) : new cv.Mat();
    var out = { burbujas: {} };
    try {
      cv.warpPerspective(gray, war, H, new cv.Size(W, Hh));
      if (exacto) cv.morphologyEx(war, bg, cv.MORPH_CLOSE, ker);
      else {
        // rápido (celular): el fondo del papel se estima a 1/4 de tamaño y se vuelve a ampliar.
        // Con 'exacto' = true da lo mismo que el prototipo en Python, pero tarda ~10 veces más.
        var chico = new cv.Mat(), cerr = new cv.Mat(), k4 = cv.getStructuringElement(cv.MORPH_ELLIPSE, new cv.Size(11, 11));
        cv.resize(war, chico, new cv.Size(Math.round(W / 4), Math.round(Hh / 4)), 0, 0, cv.INTER_AREA);
        cv.morphologyEx(chico, cerr, cv.MORPH_CLOSE, k4);
        cv.resize(cerr, bg, new cv.Size(W, Hh), 0, 0, cv.INTER_LINEAR);
        chico.delete(); cerr.delete(); k4.delete();
      }
      cv.divide(war, bg, norm, 255);
      var data = norm.data;
      Object.keys(sp.groups).forEach(function (name) {
        var g = sp.groups[name], rad = Math.floor(g.d / 2 * 0.62 * PX), res = [], burb = [], offs = discos(cv, rad);
        g.rows.forEach(function (row) {
          var vals = row.map(function (b) {
            var cx = Math.floor(b[0] * PX), cy = Math.floor(b[1] * PX), sum = 0, n = 0;
            for (var t = 0; t < offs.length; t += 2) {
              var x = cx + offs[t], y = cy + offs[t + 1];
              if (x < 0 || y < 0 || x >= W || y >= Hh) continue;
              sum += data[y * W + x]; n++;
            }
            return (255 - (n ? sum / n : 255)) / 255;
          });
          var labs = row.map(function (b) { return b[2]; });
          var o = vals.map(function (v, i) { return i; }).sort(function (a, b) { return vals[b] - vals[a] || b - a; });
          var top = vals[o[0]], seg = vals[o[1]], base = mediana(vals);
          var r;
          if (top - base < 0.18) r = ['', 'blanco'];
          else if (seg - base > 0.18 && seg > 0.6 * top) r = ['*', 'doble'];
          else if (top - base < 0.30) r = [labs[o[0]], 'dudosa'];
          else r = [labs[o[0]], 'ok'];
          res.push(r);
          burb.push(row.map(function (b, i) { return { x: b[0], y: b[1], v: b[2], nivel: Math.round(vals[i] * 100) / 100 }; }));
        });
        out[name] = res; out.burbujas[name] = burb;
      });
      out.codigo_marcado = out.codigo.map(function (x) { return x[0] === '' || x[0] === '*' ? '?' : x[0]; }).join('');
      out.warp = war; war = null;
      out.tamano = { w: W, h: Hh, px: PX, spec: { w: sp.w, h: sp.h } };
    } finally {
      gray.delete(); sm.delete(); dm.delete(); H.delete(); bg.delete(); norm.delete(); ker.delete(); if (war) war.delete();
    }
    return out;
  }


  var api = { leer: leer, SPEC: SPEC, PX: PX, version: 'v1' };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.LectorFichas = api;
})(typeof window !== 'undefined' ? window : this);


(function (root) {
  var CSS = '\n.rvx{--v:#0f7a55;--am:#f4c21a;--tx:#17212b;--su:#6b7785;--bo:#d8dfdc;--ok:#1d8a4e;--du:#d9a400;--do:#c62828;--bl:#9aa3ab;\n font-family:Inter,Roboto,system-ui,Arial,sans-serif;color:var(--tx);font-size:15px;max-width:520px;margin:0 auto;background:#f3f6f5;min-height:100vh}\n.rvx *{box-sizing:border-box}\n.rvx .top{background:var(--v);color:#fff;padding:14px 16px}\n.rvx .top b{font-size:17px}.rvx .top small{display:block;opacity:.85;font-size:12px;margin-top:2px}\n.rvx .demo{background:var(--am);font-size:12px;font-weight:700;text-align:center;padding:5px}\n.rvx .pad{padding:12px}\n.rvx .card{background:#fff;border-radius:14px;padding:14px;margin-bottom:12px;box-shadow:0 1px 3px rgba(0,0,0,.06)}\n.rvx h3{margin:0 0 8px;font-size:12px;color:var(--su);text-transform:uppercase;letter-spacing:.05em}\n.rvx .btn{display:flex;align-items:center;justify-content:center;gap:6px;width:100%;min-height:50px;border:0;border-radius:12px;background:var(--v);color:#fff;font-weight:800;font-size:15px;cursor:pointer}\n.rvx .btn.sec{background:#fff;color:var(--v);border:1px solid var(--bo)}\n.rvx .btn:disabled{opacity:.45}\n.rvx .fila{display:flex;gap:10px}.rvx .fila>*{flex:1}\n.rvx label{display:block;font-size:12px;font-weight:700;color:var(--su);margin:12px 0 5px}\n.rvx input,.rvx select{width:100%;height:48px;border:1px solid var(--bo);border-radius:12px;padding:0 12px;font-size:17px;background:#fff}\n.rvx .ex{display:flex;justify-content:space-between;align-items:center;padding:12px;border:1px solid var(--bo);border-radius:12px;margin-bottom:8px;background:#fff;cursor:pointer;width:100%;text-align:left;font:inherit}\n.rvx .ex.sel{border:2px solid var(--v);background:#eef8f3}\n.rvx .pill{font-size:11px;font-weight:800;padding:3px 8px;border-radius:20px;background:#eef1f0;color:var(--su)}\n.rvx .p-ok{background:#e3f4ec;color:var(--ok)}.rvx .p-du{background:#fff4d6;color:#8a6a00}.rvx .p-do{background:#fde4e4;color:var(--do)}\n.rvx .err{background:#fde4e4;border:1px solid #f1a9a9;border-radius:12px;padding:12px;margin-bottom:12px;font-size:14px}\n.rvx .ok{background:#e3f4ec;border:1px solid #9fd3bb;border-radius:12px;padding:12px;margin-bottom:12px;font-size:14px}\n.rvx .aviso{background:#fff8e1;border:1px solid #f0d27a;border-radius:12px;padding:12px;margin-bottom:12px;font-size:14px}\n.rvx .oculto{display:none!important}\n.rvx canvas.ficha{width:100%;border-radius:10px;border:1px solid var(--bo);background:#fff;touch-action:manipulation}\n.rvx .grid{display:grid;grid-template-columns:repeat(5,1fr);gap:6px}\n.rvx .q{border:1px solid var(--bo);border-radius:10px;padding:6px 2px;text-align:center;font-size:12px;background:#fff;cursor:pointer}\n.rvx .q b{display:block;font-size:17px}\n.rvx .q.ok{border-color:#9fd3bb}.rvx .q.dudosa{background:#fff4d6;border-color:var(--du)}.rvx .q.doble{background:#fde4e4;border-color:var(--do)}.rvx .q.blanco{background:#f1f3f3;color:var(--bl)}\n.rvx .q.revisada{outline:2px solid var(--v)}\n.rvx .area{font-size:12px;font-weight:800;color:var(--su);margin:10px 0 6px}\n.rvx .ley{display:flex;gap:10px;flex-wrap:wrap;font-size:12px;color:var(--su);margin-top:8px}\n.rvx .ley i{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:4px;vertical-align:middle}\n.rvx .nota{font-size:44px;font-weight:900;line-height:1}\n.rvx .sem{display:inline-block;padding:4px 10px;border-radius:20px;font-weight:800;font-size:13px}\n.rvx .sem.VERDE{background:#e3f4ec;color:var(--ok)}.rvx .sem.AMARILLO{background:#fff4d6;color:#8a6a00}.rvx .sem.ROJO{background:#fde4e4;color:var(--do)}\n.rvx .mini{font-size:12px;color:var(--su);line-height:1.45}\n.rvx .tabs{display:flex;gap:8px;margin-bottom:12px}.rvx .tabs button{flex:1;height:44px;border-radius:22px;border:1px solid var(--bo);background:#fff;font-weight:800;color:var(--su);font-size:14px}\n.rvx .tabs button.on{background:var(--v);color:#fff;border-color:var(--v)}\n.rvx .pop{position:fixed;inset:0;background:rgba(0,0,0,.45);display:flex;align-items:flex-end;justify-content:center;z-index:50}\n.rvx .pop>div{background:#fff;width:100%;max-width:520px;border-radius:18px 18px 0 0;padding:16px}\n.rvx .letras{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:10px}\n.rvx .letras button{height:54px;border-radius:12px;border:1px solid var(--bo);background:#fff;font-size:20px;font-weight:800}\n.rvx .carga{position:fixed;inset:0;background:rgba(255,255,255,.85);display:flex;align-items:center;justify-content:center;font-weight:800;z-index:60;text-align:center;padding:20px}\n.rvx table{width:100%;border-collapse:collapse;font-size:13px}.rvx td{padding:6px 4px;border-top:1px solid #eef1f0}\n';
  var AREAS = ['COM', 'MAT', 'CTA', 'CCSS'], NOM_AREA = { COM: 'Comunicación', MAT: 'Matemática', CTA: 'CTA', CCSS: 'CC. Sociales' };
  var OPENCV_URLS = ['opencv.js', 'https://docs.opencv.org/4.10.0/opencv.js'];
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };


  function montar(cont, cfg) {
    var el = document.createElement('div'); el.className = 'rvx'; cont.innerHTML = ''; cont.appendChild(el);
    var E = { api: cfg.api, pin: cfg.pin, demo: !!cfg.demo, ex: null, examenes: [], alumnos: [], lectura: null, modo: 'foto', previa: null, idRev: '' };
    var $ = function (id) { return el.querySelector('#' + id); };


    function llamar(p) {
      if (E.demo) return DEMO.api(p);
      p.pin = E.pin;
      return fetch(E.api, { method: 'POST', body: JSON.stringify(p) }).then(function (r) { return r.json(); });
    }
    function carga(t) { var c = $('rvCarga'); c.textContent = t || ''; c.classList.toggle('oculto', !t); }
    function msg(id, html, tipo) { var m = $(id); m.className = html ? tipo : 'oculto'; m.innerHTML = html || ''; }
    function nuevoId() { return 'R' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }


    el.innerHTML =
      (E.demo ? '<div class="demo">DEMOSTRACIÓN · datos simulados · no se guarda nada</div>' : '') +
      '<div class="top"><b>Revisión de exámenes</b><small id="rvSub">Elige el examen</small></div>' +
      '<div class="pad">' +
      '<div id="rvMsg" class="oculto"></div>' +
      // 1. exámenes
      '<div class="card" id="rvPaso1"><h3>1 · Examen</h3><div id="rvExams">Cargando…</div></div>' +
      // 2. modo
      '<div id="rvPaso2" class="oculto">' +
      '<div class="tabs"><button id="rvTFoto" class="on">📷 Foto de la ficha</button><button id="rvTMan">✍️ A mano</button></div>' +
      // foto
      '<div id="rvFoto" class="card"><h3>2 · Foto de la ficha</h3>' +
      '<p class="mini">Pon la ficha sobre una mesa, con luz pareja, y que se vean los <b>4 cuadrados negros</b> de las esquinas.</p>' +
      '<input type="file" id="rvFile" accept="image/*" capture="environment" class="oculto">' +
      '<button class="btn" id="rvCam">📷 Tomar foto</button>' +
      '<div id="rvLeida" class="oculto" style="margin-top:12px">' +
      '<canvas class="ficha" id="rvCanvas"></canvas>' +
      '<div class="ley"><span><i style="background:var(--ok)"></i>bien</span><span><i style="background:var(--du)"></i>dudosa (tócala)</span><span><i style="background:var(--do)"></i>doble marca</span><span><i style="background:var(--bl)"></i>en blanco</span></div>' +
      '<label>Código del alumno (leído de la ficha)</label><input id="rvCod" inputmode="numeric" maxlength="8">' +
      '<div id="rvTipoAviso"></div>' +
      '<div id="rvPreg"></div>' +
      '</div></div>' +
      // manual
      '<div id="rvMan" class="card oculto"><h3>2 · Ingreso a mano</h3>' +
      '<label>Código del alumno</label><input id="rvCodM" inputmode="numeric" maxlength="8" list="rvLista"><datalist id="rvLista"></datalist>' +
      '<div id="rvManAreas"></div></div>' +
      '<button class="btn" id="rvCalif">Ver nota</button>' +
      '</div>' +
      // 3. resultado
      '<div id="rvPaso3" class="card oculto"></div>' +
      // progreso
      '<div class="card oculto" id="rvProg"></div>' +
      '</div>' +
      '<div id="rvPop" class="pop oculto"><div><b id="rvPopT"></b><div class="letras" id="rvPopL"></div><button class="btn sec" style="margin-top:10px" id="rvPopC">Cancelar</button></div></div>' +
      '<div id="rvCarga" class="carga oculto"></div>';


    // ---------- 1. exámenes ----------
    function cargarExamenes() {
      llamar({ accion: 'examenes' }).then(function (r) {
        if (!r.ok) throw new Error(r.msg);
        E.examenes = r.examenes;
        $('rvExams').innerHTML = r.examenes.length ? r.examenes.map(function (x, i) {
          return '<button class="ex" data-i="' + i + '"><span><b>' + esc(x.nombre || x.id) + '</b><br><span class="mini">' + esc(x.fecha) + ' · ' + esc(x.tipo) + (x.area ? ' · ' + esc(x.area) : '') + '</span></span>' +
            (x.tieneClave ? '<span class="pill p-ok">CLAVE OK</span>' : '<span class="pill p-do">SIN CLAVE</span>') + '</button>';
        }).join('') : '<p class="mini">No hay exámenes de estos días en EXAMENES.</p>';
        el.querySelectorAll('.ex').forEach(function (b) { b.onclick = function () { elegirExamen(E.examenes[+b.dataset.i], b); }; });
      }).catch(function (e) { msg('rvMsg', esc(e.message || 'No se pudo conectar'), 'err'); });
      llamar({ accion: 'alumnos' }).then(function (r) {
        if (r.ok) { E.alumnos = r.alumnos; $('rvLista').innerHTML = r.alumnos.map(function (a) { return '<option value="' + esc(a.codigo) + '">' + esc(a.nombre) + '</option>'; }).join(''); }
      });
    }
    function elegirExamen(x, b) {
      el.querySelectorAll('.ex').forEach(function (z) { z.classList.toggle('sel', z === b); });
      E.ex = x; $('rvSub').textContent = (x.nombre || x.id) + ' · ' + x.tipo + (x.area ? ' · ' + x.area : '');
      msg('rvMsg', x.tieneClave ? '' : 'Este examen <b>todavía no tiene clave</b>. Puedes leer las fichas, pero solo se califican cuando el Gerente cargue la clave.', x.tieneClave ? '' : 'aviso');
      $('rvPaso2').classList.remove('oculto'); limpiar(); armarManual(); progreso();
    }
    function limpiar() { E.lectura = null; E.previa = null; $('rvLeida').classList.add('oculto'); $('rvPaso3').classList.add('oculto'); $('rvCalif').classList.remove('oculto'); $('rvFile').value = ''; }


    // ---------- 2a. foto ----------
    $('rvTFoto').onclick = function () { E.modo = 'foto'; this.classList.add('on'); $('rvTMan').classList.remove('on'); $('rvFoto').classList.remove('oculto'); $('rvMan').classList.add('oculto'); };
    $('rvTMan').onclick = function () { E.modo = 'manual'; this.classList.add('on'); $('rvTFoto').classList.remove('on'); $('rvMan').classList.remove('oculto'); $('rvFoto').classList.add('oculto'); };
    $('rvCam').onclick = function () { $('rvFile').click(); };
    $('rvFile').onchange = function (e) {
      var f = e.target.files[0]; if (!f || !E.ex) return;
      carga('Leyendo la ficha…');
      cargarOpenCV().then(function (o) { return leerFoto(o.cv, f); }).catch(function (er) { carga(''); msg('rvMsg', esc(er.message || er), 'err'); });
    };
    function leerFoto(cv, file) {
      return new Promise(function (res, rej) {
        var img = new Image(), url = URL.createObjectURL(file);
        img.onload = function () {
          try {
            var s = Math.min(1, 1600 / Math.max(img.width, img.height)), c = document.createElement('canvas');
            c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
            c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
            var mat = cv.imread(c), tipo = E.ex.tipo === 'DIARIO' ? 'diario' : 'semanal';
            var r = LectorFichas.leer(cv, mat, tipo); mat.delete();
            if (r.error) throw new Error(r.error);
            E.lectura = r; E.idRev = nuevoId();
            r.revisadas = {};
            cv.imshow($('rvCanvas'), r.warp); r.warp.delete(); delete r.warp;
            E.fondo = $('rvCanvas').getContext('2d').getImageData(0, 0, $('rvCanvas').width, $('rvCanvas').height);
            mostrarLectura(); carga(''); msg('rvMsg', '', ''); res();
          } catch (er) { carga(''); rej(er); } finally { URL.revokeObjectURL(url); }
        };
        img.onerror = function () { rej(new Error('No se pudo abrir la foto')); };
        img.src = url;
      });
    }
    function mostrarLectura() {
      var r = E.lectura, x = E.ex;
      $('rvLeida').classList.remove('oculto'); $('rvPaso3').classList.add('oculto');
      $('rvCod').value = r.codigo_marcado.replace(/\?/g, '');
      var av = [];
      if (/\?/.test(r.codigo_marcado)) av.push('Hay dígitos del código que no se leyeron: escríbelos.');
      if (x.tipo === 'SEMANAL' || x.tipo === 'SIMULACRO') { var t = r.tipo[0][0]; if (t && t !== '*' && t !== x.tipo) av.push('La ficha dice <b>' + esc(t) + '</b> y el examen es <b>' + esc(x.tipo) + '</b>. Se califica como ' + esc(x.tipo) + '.'); }
      else { var a = r.area[0][0]; if (a && a !== '*' && a !== x.area) av.push('La ficha marca el área <b>' + esc(a) + '</b> y el diario es de <b>' + esc(x.area) + '</b>. Revisa que sea la ficha correcta.'); }
      $('rvTipoAviso').innerHTML = av.length ? '<div class="aviso" style="margin-top:10px">' + av.join('<br>') + '</div>' : '';
      pintarPreguntas(); pintarCanvas();
    }
    function pintarPreguntas() {
      var r = E.lectura, n = r.preguntas.length, h = '', porArea = n === 80 ? 20 : 10;
      for (var a = 0; a < n / porArea; a++) {
        h += '<div class="area">' + (n === 80 ? esc(NOM_AREA[AREAS[a]]) + ' · ' + (a * 20 + 1) + '–' + (a * 20 + 20) : 'Preguntas 1–10') + '</div><div class="grid">';
        for (var i = a * porArea; i < (a + 1) * porArea; i++) {
          var p = r.preguntas[i], est = r.revisadas[i] ? 'ok revisada' : p[1];
          h += '<div class="q ' + est + '" data-i="' + i + '"><span>' + (i + 1) + '</span><b>' + (p[0] === '' ? '–' : esc(p[0])) + '</b></div>';
        }
        h += '</div>';
      }
      var pend = pendientes();
      h += '<p class="mini" style="margin-top:10px">' + (pend ? '<b>' + pend + ' dudosa(s) por revisar.</b> Tócalas y confirma la letra.' : 'Todo revisado. Toca cualquier pregunta si quieres corregirla.') + '</p>';
      $('rvPreg').innerHTML = h;
      $('rvPreg').querySelectorAll('.q').forEach(function (q) { q.onclick = function () { elegirLetra(+q.dataset.i); }; });
    }
    function pendientes() { var r = E.lectura; return r.preguntas.filter(function (p, i) { return p[1] === 'dudosa' && !r.revisadas[i]; }).length; }
    function elegirLetra(i) {
      var r = E.lectura;
      $('rvPopT').textContent = 'Pregunta ' + (i + 1) + ' · leída: ' + (r.preguntas[i][0] === '' ? 'en blanco' : r.preguntas[i][0] === '*' ? 'doble marca' : r.preguntas[i][0]);
      $('rvPopL').innerHTML = ['A', 'B', 'C', 'D', 'E', '–', '*'].map(function (l) { return '<button data-l="' + l + '">' + (l === '*' ? '✕✕' : l) + '</button>'; }).join('');
      $('rvPop').classList.remove('oculto');
      $('rvPopL').querySelectorAll('button').forEach(function (b) {
        b.onclick = function () {
          var l = b.dataset.l; r.preguntas[i] = [l === '–' ? '' : l, l === '*' ? 'doble' : l === '–' ? 'blanco' : 'ok']; r.revisadas[i] = 1;
          $('rvPop').classList.add('oculto'); pintarPreguntas(); pintarCanvas(); $('rvPaso3').classList.add('oculto');
        };
      });
    }
    $('rvPopC').onclick = function () { $('rvPop').classList.add('oculto'); };
    function pintarCanvas() {
      var r = E.lectura, cv = $('rvCanvas'), g = cv.getContext('2d'), px = r.tamano.px;
      g.putImageData(E.fondo, 0, 0);
      var col = { ok: '#1d8a4e', dudosa: '#d9a400', doble: '#c62828', blanco: '#9aa3ab' };
      ['codigo', 'tipo', 'area', 'preguntas'].forEach(function (grp) {
        if (!r.burbujas[grp]) return;
        r.burbujas[grp].forEach(function (fila, i) {
          var v = r[grp][i], est = grp === 'preguntas' && r.revisadas[i] ? 'ok' : v[1];
          g.lineWidth = 3; g.strokeStyle = col[est];
          fila.forEach(function (b) {
            if (v[0] === b.v || (v[0] === '*' && b.nivel > 0.3) || (est === 'blanco' && grp === 'preguntas' && b === fila[0])) {
              g.beginPath(); g.arc(b.x * px, b.y * px, 2.2 * px, 0, 7); g.stroke();
            }
          });
        });
      });
    }


    // ---------- 2b. manual ----------
    function armarManual() {
      var x = E.ex, areas = x.tipo === 'DIARIO' ? [x.area] : AREAS, tope = x.tipo === 'DIARIO' ? 10 : 20, h = '';
      areas.forEach(function (a) {
        h += '<div class="fila"><div><label>' + esc(NOM_AREA[a] || a) + ' · correctas (0–' + tope + ')</label><input type="number" inputmode="numeric" min="0" max="' + tope + '" data-c="' + a + '"></div>' +
          (x.tipo === 'SIMULACRO' || x.tipo === 'DIARIO' ? '<div><label>incorrectas' + (x.tipo === 'SIMULACRO' ? ' (obligatorio)' : ' (opcional)') + '</label><input type="number" inputmode="numeric" min="0" max="' + tope + '" data-i="' + a + '"></div>' : '<div><label>incorrectas (opcional)</label><input type="number" inputmode="numeric" min="0" max="' + tope + '" data-i="' + a + '"></div>') + '</div>';
      });
      $('rvManAreas').innerHTML = h;
    }
    function datosManual() {
      var c = [null, null, null, null], i = [null, null, null, null];
      $('rvManAreas').querySelectorAll('input[data-c]').forEach(function (z) { c[AREAS.indexOf(z.dataset.c)] = z.value === '' ? null : Number(z.value); });
      $('rvManAreas').querySelectorAll('input[data-i]').forEach(function (z) { i[AREAS.indexOf(z.dataset.i)] = z.value === '' ? null : Number(z.value); });
      return { c: c, i: i };
    }


    // ---------- 3. calificar y guardar ----------
    function peticion() {
      if (E.modo === 'foto') {
        if (!E.lectura) throw new Error('Primero toma la foto de la ficha.');
        var cod = $('rvCod').value.replace(/\D/g, '');
        if (cod.length !== 8) throw new Error('El código debe tener 8 dígitos.');
        if (pendientes()) throw new Error('Revisa primero las preguntas dudosas (en amarillo).');
        return { idExamen: E.ex.id, codigo: cod, respuestas: E.lectura.preguntas.map(function (p) { return p[0] === '' ? '-' : p[0]; }).join(''),
          dudosas: Object.keys(E.lectura.revisadas).length, idRevision: E.idRev };
      }
      var codm = $('rvCodM').value.replace(/\D/g, '');
      if (codm.length !== 8) throw new Error('El código debe tener 8 dígitos.');
      if (!E.idRev || E.idRevCod !== codm) { E.idRev = nuevoId(); E.idRevCod = codm; }
      return { idExamen: E.ex.id, codigo: codm, manual: datosManual(), idRevision: E.idRev };
    }
    $('rvCalif').onclick = function () {
      var p; try { p = peticion(); } catch (e) { msg('rvMsg', esc(e.message), 'err'); return; }
      msg('rvMsg', '', ''); carga('Calculando…');
      p.accion = 'calificar';
      llamar(p).then(function (r) { carga(''); if (!r.ok) { msg('rvMsg', esc(r.msg), 'err'); return; } E.previa = { p: p, r: r }; mostrarPrevia(r); })
        .catch(function () { carga(''); msg('rvMsg', 'No se pudo conectar. Revisa el internet.', 'err'); });
    };
    function tablaAreas(r) {
      var filas = AREAS.map(function (a, i) { return r.correctas[i] === null ? '' : '<tr><td>' + esc(NOM_AREA[a]) + '</td><td>✔ ' + r.correctas[i] + '</td><td>✘ ' + (r.incorrectas[i] === null ? '–' : r.incorrectas[i]) + '</td><td>○ ' + (r.blancos[i] === null ? '–' : r.blancos[i]) + '</td></tr>'; }).join('');
      return '<table>' + filas + '</table>';
    }
    function mostrarPrevia(r) {
      var c = r.comparacion || {}, h = '<h3>3 · Resultado (vista previa)</h3>' +
        '<div style="display:flex;justify-content:space-between;align-items:flex-end"><div><b>' + esc(r.alumno.nombre) + '</b><div class="mini">' + esc(r.alumno.codigo) + ' · ' + esc(r.alumno.aula || 'sin aula') + ' · ' + esc(r.alumno.producto) + '</div></div>' +
        '<div style="text-align:right"><div class="nota">' + (r.puntaje === null ? '—' : r.puntaje) + '</div><div class="mini">de ' + r.max + '</div></div></div>';
      if (r.examen.tipo !== 'DIARIO') h += '<p class="mini">Carrera: <b>' + esc(r.carrera || '—') + '</b> · Grupo <b>' + esc(r.grupo) + '</b></p>';
      if (c.minimo !== undefined) h += '<p><span class="sem ' + esc(c.semaforo) + '">' + ({ VERDE: '🟢 Llega a su meta', AMARILLO: '🟡 Pasa el mínimo', ROJO: '🔴 Debajo del mínimo' }[c.semaforo] || '') + '</span></p>' +
        '<p class="mini">Mínimo ' + esc(c.modalidad) + ': <b>' + c.minimo + '</b> · Meta: <b>' + c.meta + '</b>' + (c.referencia ? ' · ⚠ referencia baja' : '') + '</p>';
      h += tablaAreas(r);
      if (r.aviso) h += '<div class="aviso" style="margin-top:10px">' + esc(r.aviso) + '</div>';
      if (!r.enSuAula) h += '<div class="aviso" style="margin-top:10px">⚠ Este alumno es del <b>' + esc(r.alumno.aula || 'sin aula') + '</b>, no de tu aula.</div>';
      if (r.yaTieneNota) h += '<div class="err" style="margin-top:10px">Ya tiene nota en este examen: <b>' + esc(r.yaTieneNota.puntaje) + '</b> (' + esc(r.yaTieneNota.por) + '). No se puede guardar otra; solo el Gerente la reemplaza.</div>';
      else h += '<button class="btn" id="rvGuardar" style="margin-top:12px">✔ Confirmar y guardar</button>';
      h += '<button class="btn sec" id="rvOtra" style="margin-top:8px">Corregir</button>';
      $('rvPaso3').innerHTML = h; $('rvPaso3').classList.remove('oculto'); $('rvCalif').classList.add('oculto');
      $('rvPaso3').scrollIntoView({ behavior: 'smooth' });
      if ($('rvGuardar')) $('rvGuardar').onclick = function () { guardar(!r.enSuAula); };
      $('rvOtra').onclick = function () { $('rvPaso3').classList.add('oculto'); $('rvCalif').classList.remove('oculto'); };
    }
    function guardar(otraAula) {
      if (otraAula && !confirm('Este alumno no es de tu aula. ¿Igual registras su nota?')) return;
      var p = Object.assign({}, E.previa.p, { accion: 'guardar', confirmarOtraAula: !!otraAula });
      carga('Guardando…');
      llamar(p).then(function (r) {
        carga('');
        if (!r.ok) { msg('rvMsg', esc(r.msg) + (r.existente ? ' (nota guardada: ' + esc(r.existente.puntaje) + ')' : ''), 'err'); return; }
        msg('rvMsg', '✔ Guardado: <b>' + esc(r.alumno) + '</b> · ' + (r.puntaje === null ? 'sin puntaje (' + esc(r.aviso) + ')' : '<b>' + r.puntaje + '</b>') +
          (r.semaforo ? ' · ' + esc(r.semaforo) : '') + (r.repetida ? ' (ya estaba guardada)' : '') + '. Sigue con la próxima ficha.', 'ok');
        limpiar(); E.idRev = ''; $('rvCodM').value = ''; armarManual(); progreso();
        el.scrollIntoView({ behavior: 'smooth' });
      }).catch(function () { carga(''); msg('rvMsg', 'No se pudo guardar (sin conexión). Vuelve a tocar Confirmar: no se duplica.', 'err'); });
    }
    function progreso() {
      llamar({ accion: 'revisadas', idExamen: E.ex.id }).then(function (r) {
        if (!r.ok) return;
        var v = r.revisadas.filter(function (x) { return x.estado !== 'ANULADA'; });
        $('rvProg').innerHTML = '<h3>Avance de tu aula</h3><p><b>' + v.length + '</b> revisadas · <b>' + r.faltan.length + '</b> faltan</p>' +
          (r.faltan.length ? '<p class="mini">Faltan: ' + r.faltan.slice(0, 40).map(function (a) { return esc(a.nombre) + ' (' + esc(a.codigo) + ')'; }).join(', ') + '</p>' : '');
        $('rvProg').classList.remove('oculto');
      });
    }


    // ---------- OpenCV.js (se carga una sola vez, al usar la cámara) ----------
    function cargarOpenCV() {
      if (root.cv && root.cv.Mat) return Promise.resolve({ cv: root.cv });
      if (root._rvCv) return root._rvCv;
      carga('Preparando la lectora (solo la primera vez)…');
      root._rvCv = new Promise(function (res, rej) {
        var i = 0;
        (function probar() {
          if (i >= OPENCV_URLS.length) { rej(new Error('No se pudo cargar la lectora. Usa el ingreso a mano.')); return; }
          var s = document.createElement('script'); s.src = OPENCV_URLS[i++]; s.async = true;
          s.onload = function () {
            var cv = root.cv; if (!cv) { probar(); return; }
            // OpenCV.js es "thenable": se entrega envuelto para que la promesa no lo vuelva a esperar
            if (cv.Mat) res({ cv: cv }); else cv.onRuntimeInitialized = function () { res({ cv: root.cv }); };
          };
          s.onerror = probar; document.head.appendChild(s);
        })();
      });
      return root._rvCv;
    }


    cargarExamenes();
    return { refrescar: function () { cargarExamenes(); if (E.ex) progreso(); }, cerrarPopups: function () { $('rvPop').classList.add('oculto'); carga(''); } };
  }


  // ---------- datos simulados (?demo=1) ----------
  var DEMO = (function () {
    var kD = 'CBDAAEACEA', kS = 'EBAADDABAEDAEABEAEEDABAEBCDBEAECEBAEEBCAEAEAEBDEDCDEDCCBBBAECEDCDCEAAEDBCBDDAAEE', guardadas = [];
    var EX = [{ id: 'D-0111-MAT', fecha: '11/01/2027', tipo: 'DIARIO', nombre: 'Diario Matemática', area: 'MAT', tieneClave: true, preguntas: 10, clave: kD },
              { id: 'S-0116', fecha: '16/01/2027', tipo: 'SEMANAL', nombre: 'Semanal 1', area: '', tieneClave: true, preguntas: 80, clave: kS },
              { id: 'M-0130', fecha: '30/01/2027', tipo: 'SIMULACRO', nombre: 'Simulacro regional 1', area: '', tieneClave: false, preguntas: 80, clave: '' }];
    var AL = { '27010001': ['RAMOS CUEVA, Valeria', 'Aula 1', 'PRE', 'Medicina Humana', 'B', 'QUINTO', 127.2, 140], '27010002': ['TORRES DÍAZ, Mateo', 'Aula 1', 'PRE', 'Ingeniería de Sistemas', 'A', 'ORDINARIO', 82.3, 91],
               '27010003': ['LÓPEZ VEGA, Ana', 'Aula 2', 'PRE', 'Derecho y Ciencias Políticas', 'C', 'QUINTO', 110, 121] };
    var P = { A: [2, 4, 3, 1], B: [2, 3, 4, 1], C: [4, 2, 1, 3], D: [3, 2, 1, 4] };
    function calc(p) {
      var ex = EX.filter(function (e) { return e.id === p.idExamen; })[0], a = AL[p.codigo];
      if (!a) return { ok: false, codigo: 'NO_MATRICULADO', msg: 'El código ' + p.codigo + ' no está matriculado' };
      if (p.respuestas && !ex.clave) return { ok: false, codigo: 'SIN_CLAVE', msg: 'Este examen todavía no tiene clave. Pide al Gerente que la cargue.' };
      var C = [null, null, null, null], I = [null, null, null, null], B = [null, null, null, null];
      if (p.respuestas) {
        var k = ex.clave, r = p.respuestas;
        if (ex.tipo === 'DIARIO') { var c = 0, b = 0; for (var i = 0; i < 10; i++) { if (r[i] === k[i]) c++; else if (r[i] === '-') b++; } C[1] = c; B[1] = b; I[1] = 10 - c - b; }
        else for (var q = 0; q < 4; q++) { var cc = 0, bb = 0; for (var j = q * 20; j < q * 20 + 20; j++) { if (r[j] === k[j]) cc++; else if (r[j] === '-') bb++; } C[q] = cc; B[q] = bb; I[q] = 20 - cc - bb; }
      } else {
        var m = p.manual, areas = ex.tipo === 'DIARIO' ? [AREAS.indexOf(ex.area)] : [0, 1, 2, 3];
        for (var z = 0; z < areas.length; z++) { var ai = areas[z]; if (m.c[ai] === null) return { ok: false, codigo: 'DATOS', msg: 'Falta el número de correctas de ' + AREAS[ai] }; C[ai] = m.c[ai]; if (m.i[ai] !== null) { I[ai] = m.i[ai]; B[ai] = (ex.tipo === 'DIARIO' ? 10 : 20) - C[ai] - I[ai]; } else if (ex.tipo === 'SIMULACRO') return { ok: false, codigo: 'DATOS', msg: 'En simulacro escribe también las incorrectas' }; }
      }
      var sum = function (v) { return v.reduce(function (s, x) { return s + (x || 0); }, 0); };
      var pts = ex.tipo === 'DIARIO' ? sum(C) * 2 : Math.round((C[0] * P[a[4]][0] + C[1] * P[a[4]][1] + C[2] * P[a[4]][2] + C[3] * P[a[4]][3] - (ex.tipo === 'SIMULACRO' ? 0.1 * sum(I) : 0)) * 1000) / 1000;
      var cmp = ex.tipo === 'DIARIO' ? {} : { modalidad: a[5], minimo: a[6], meta: a[7], referencia: '', semaforo: pts >= a[7] ? 'VERDE' : pts >= a[6] ? 'AMARILLO' : 'ROJO' };
      var ya = guardadas.filter(function (g) { return g.idExamen === p.idExamen && g.codigo === p.codigo; })[0];
      return { ok: true, examen: ex, alumno: { codigo: p.codigo, nombre: a[0], aula: a[1], producto: a[2] }, enSuAula: a[1] === 'Aula 1', carrera: a[3], grupo: a[4],
        correctas: C, incorrectas: I, blancos: B, puntaje: pts, max: ex.tipo === 'DIARIO' ? 20 : 200, comparacion: cmp,
        yaTieneNota: ya && ya.idRevision !== p.idRevision ? { puntaje: String(ya.puntaje), por: 'Madeleine' } : null };
    }
    return { api: function (p) {
      return new Promise(function (res) { setTimeout(function () {
        if (p.accion === 'examenes') return res({ ok: true, examenes: EX.map(function (e) { var o = Object.assign({}, e); delete o.clave; return o; }) });
        if (p.accion === 'alumnos') return res({ ok: true, alumnos: Object.keys(AL).filter(function (c) { return AL[c][1] === 'Aula 1'; }).map(function (c) { return { codigo: c, nombre: AL[c][0], producto: AL[c][2] }; }) });
        if (p.accion === 'revisadas') return res({ ok: true, revisadas: guardadas.filter(function (g) { return g.idExamen === p.idExamen; }).map(function (g) { return { codigo: g.codigo, estado: 'VIGENTE' }; }),
          faltan: Object.keys(AL).filter(function (c) { return AL[c][1] === 'Aula 1' && !guardadas.some(function (g) { return g.idExamen === p.idExamen && g.codigo === c; }); }).map(function (c) { return { codigo: c, nombre: AL[c][0] }; }) });
        var r = calc(p); if (!r.ok || p.accion === 'calificar') return res(r);
        var rep = guardadas.filter(function (g) { return g.idRevision === p.idRevision; })[0];
        if (rep) return res({ ok: true, repetida: true, alumno: AL[p.codigo][0], puntaje: rep.puntaje, semaforo: rep.semaforo });
        if (r.yaTieneNota) return res({ ok: false, codigo: 'YA_TIENE_NOTA', msg: 'Este alumno ya tiene nota en este examen. Solo el Gerente puede reemplazarla.', existente: r.yaTieneNota });
        if (!r.enSuAula && !p.confirmarOtraAula) return res({ ok: false, codigo: 'OTRA_AULA', msg: 'El alumno es de otra aula. Confirma si igual lo registras.' });
        guardadas.push({ idExamen: p.idExamen, codigo: p.codigo, idRevision: p.idRevision, puntaje: r.puntaje, semaforo: r.comparacion.semaforo || '' });
        res({ ok: true, guardado: true, alumno: AL[p.codigo][0], puntaje: r.puntaje, semaforo: r.comparacion.semaforo || '' });
      }, 200); });
    } };
  })();


  // ---------- registro en la App del Tutor (contrato del ingeniero, 01-dic) ----------
  var URL_NOTAS = ''; // ← URL /exec de la app web de NOTAS (CÓDIGO v5). También puede venir en sesion.apiNotas
  var vista = null;
  function registrar() {
    root.AppTutor.registrarPestana('revision', {
      titulo: 'Revisión de exámenes',
      montar: function (contenedor, sesion) {
        sesion = sesion || {};
        if (!document.getElementById('rvx-css')) { var st = document.createElement('style'); st.id = 'rvx-css'; st.textContent = CSS; document.head.appendChild(st); }
        vista = montar(contenedor, { api: sesion.apiNotas || URL_NOTAS, pin: sesion.pin, demo: !!sesion.demo });
      },
      alMostrar: function () { if (vista) vista.refrescar(); },
      alSalir: function () { if (vista) vista.cerrarPopups(); }
    });
  }
  if (root.AppTutor && typeof root.AppTutor.registrarPestana === 'function') registrar();
  else {
    // si este archivo carga antes que la App del Tutor, se registra apenas exista AppTutor
    var intentos = 0, t = setInterval(function () {
      if (root.AppTutor && typeof root.AppTutor.registrarPestana === 'function') { clearInterval(t); registrar(); }
      else if (++intentos > 200) clearInterval(t);
    }, 50);
  }
  root.RevisionExamenes = { montar: montar, version: 'v1' };   // para pruebas
})(window);