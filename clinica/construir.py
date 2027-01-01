#!/usr/bin/env python3
"""Arma clinica/index.html a partir del expediente personal (apps/expediente.html).

La app de la clínica es IGUAL al expediente personal (apertura, consulta SOAP con examen
físico por áreas, copiloto, laboratorio, citas, reportes, respaldo, PDF). Solo se le agrega
la capa de la clínica: usuario y contraseña para cada médico, el administrador que ve todo,
la actividad de cada médico, el logo de Clínica Seniors y el Google de la clínica.

Cuando cambiés el expediente personal, corré:   python3 clinica/construir.py
"""
import base64, os, re, sys

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.dirname(AQUI)
leer = lambda *p: open(os.path.join(*p), encoding='utf-8').read()

src = leer(RAIZ, 'apps', 'expediente.html')
datos = leer(AQUI, 'src', 'capa-datos.js')
final = leer(AQUI, 'src', 'capa-final.js')
_esp = leer(AQUI, 'src', 'especialidades.js') + '\n' + leer(AQUI, 'src', 'sugerencias.js')
_ic = leer(AQUI, 'src', 'capa-especialidad-interconsulta.js') + '\n' + leer(AQUI, 'src', 'escalas.js') + '\n' + leer(AQUI, 'src', 'escalas2.js') + '\n' + leer(AQUI, 'src', 'capa-herramientas.js') + '\n' + leer(AQUI, 'src', 'capa-adjuntos.js') + '\n' + leer(AQUI, 'src', 'capa-perfil.js') + '\n' + leer(AQUI, 'src', 'capa-web.js') + '\n' + leer(AQUI, 'src', 'capa-equipo.js') + '\n' + leer(AQUI, 'src', 'capa-actualizar.js') + '\n' + leer(AQUI, 'src', 'capa-acceso.js') + '\n' + leer(AQUI, 'src', 'capa-recordar.js') + '\n' + leer(AQUI, 'src', 'capa-conteo.js') + '\n' + leer(AQUI, 'src', 'capa-cuentas.js')
assert final.count('ojitos();\narrancar();') == 1
final = _esp + '\n' + final.replace('ojitos();\narrancar();', _ic + '\nojitos();\narrancar();')
gas = leer(AQUI, 'src', 'servidor-google.js')
merge = re.search(r'/\*MERGE-INICIO\*/(.*?)/\*MERGE-FIN\*/', datos, re.S).group(1).strip()
gas = gas.replace('/* __MERGE__ */', merge)
# El servidor se pega UNA sola vez (un cargador corto). Las instrucciones completas se publican en
# clinicaseniors.github.io/servidor.js y el servidor las busca solo: así nunca hay que volver a pegar nada.
assert gas.count("var CLAVE = '__CLAVE__';\n") == 1
gas_publico = gas.replace("var CLAVE = '__CLAVE__';\n", '')
for f in ['doGet', 'doPost', 'recordatorios', 'instalar']:
    assert gas_publico.count('function ' + f + '(') == 1, f
    gas_publico = gas_publico.replace('function ' + f + '(', 'function ' + f + '_(')
gas = leer(AQUI, 'src', 'servidor-cargador.js')
logo_b64 = base64.b64encode(open(os.path.join(AQUI, 'logo.jpg'), 'rb').read()).decode()

h = src
def cambiar(viejo, nuevo, veces=1):
    """Reemplazo exacto; falla si el expediente personal cambió y ya no se encuentra."""
    global h
    n = h.count(viejo)
    if n != veces:
        sys.exit(f'ERROR: se esperaba {veces} vez/veces y se encontró {n}: {viejo[:90]!r}')
    h = h.replace(viejo, nuevo)

def cambiar_re(patron, nuevo, flags=re.S):
    global h
    h2, n = re.subn(patron, lambda m: nuevo, h, count=1, flags=flags)
    if n != 1:
        sys.exit(f'ERROR: no se encontró {patron[:90]!r}')
    h = h2

# ---------- cabecera: nombre, manifiesto e íconos de la clínica ----------
cambiar('<title>Expediente Clínico — Dr. Julio Barrantes</title>', '<title>Expediente Clínico — Clínica Seniors</title>')
cambiar_re(r'<script>\s*\(function\(\)\{\s*var path = location\.pathname.*?</script>\n',
           '<link rel="manifest" href="manifest.webmanifest">\n')
cambiar_re(r'<link rel="apple-touch-icon" href="data:image/png;base64,[^"]*">', '<link rel="apple-touch-icon" href="apple-touch-icon.png">')
cambiar_re(r'<link rel="icon" type="image/png" href="data:image/png;base64,[^"]*">', '<link rel="icon" type="image/png" href="icon-192.png">')
cambiar('<meta name="apple-mobile-web-app-title" content="Expediente">', '<meta name="apple-mobile-web-app-title" content="Clínica Seniors">')

CSS = r'''
  /* ===== Clínica Seniors ===== */
  body.sin-sesion > :not(#loginScreen):not(script):not(.toast){display:none !important;}
  #loginScreen{position:fixed;inset:0;z-index:900;background:var(--cream-2);overflow:auto;padding:calc(24px + env(safe-area-inset-top)) 14px 40px;}
  #loginScreen .lg-box{max-width:430px;margin:0 auto;background:#fff;border:1px solid var(--line);border-radius:16px;padding:22px 18px;box-shadow:var(--shadow);}
  #loginScreen .lg-logo{display:block;width:100%;max-width:300px;margin:0 auto 6px;}
  #loginScreen h2{text-align:center;color:var(--teal-deep);font-family:Georgia,serif;margin:6px 0 14px;}
  #loginScreen .lg-link{display:block;text-align:center;margin-top:14px;font-size:13px;color:var(--teal);cursor:pointer;text-decoration:underline;background:none;border:none;width:100%;}
  .topbar .logo img{height:40px;}
  .topbar .salir{background:rgba(255,255,255,.16);color:#fff;border:1px solid rgba(255,255,255,.35);border-radius:9px;padding:7px 11px;font-size:12.5px;cursor:pointer;margin-left:10px;font-family:'Helvetica Neue',Arial,sans-serif;}
  .estado{font-family:'Helvetica Neue',Arial,sans-serif;font-size:12px;text-align:center;padding:6px 10px;}
  .estado.off{background:#f4efe7;color:var(--muted);}
  .estado.pend{background:#fff6e0;color:#7a5a12;}
  .estado.ok{background:#e8f6ee;color:#145a33;}
  .med-item{display:flex;align-items:center;gap:12px;padding:10px;border:1px solid var(--line);border-radius:12px;margin-bottom:8px;cursor:pointer;background:#fff;}
  .med-item.apagado{opacity:.55;}
  .tag-admin,.tag-off,.tag-med{font-family:'Helvetica Neue',Arial,sans-serif;font-size:10.5px;font-weight:700;border-radius:10px;padding:2px 7px;white-space:nowrap;}
  .tag-admin{background:var(--teal-deep);color:#fff;}
  .tag-off{background:#f3d9d2;color:var(--danger);}
  .tag-med{background:var(--cream);color:var(--teal-deep);border:1px solid var(--teal-light);}
  .res-wrap{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:10px;}
  .res-card{border:1px solid var(--line);border-radius:12px;padding:12px;cursor:pointer;background:var(--cream-2);}
  .res-n{font-weight:700;color:var(--navy);}
  .res-e{font-size:12px;color:var(--muted);margin-bottom:8px;}
  .res-nums{display:flex;gap:8px;}
  .res-nums div{flex:1;background:#fff;border:1px solid var(--line);border-radius:9px;text-align:center;padding:6px 2px;font-size:11px;color:var(--muted);}
  .res-nums b{display:block;font-size:20px;color:var(--teal-deep);}
  .res-u{font-size:12px;color:var(--muted);margin-top:8px;}
  .act-item{padding:8px 2px;border-bottom:1px solid var(--line);font-size:13.5px;line-height:1.4;}
  .act-t{color:var(--muted);font-size:12px;margin-right:4px;}
  .chk{display:flex;gap:8px;align-items:center;font-size:14px;margin:6px 0;color:var(--ink);text-transform:none;letter-spacing:0;}
  .chk input{width:auto;margin:0;}
  .card-cab{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;}
  .card-cab h2{margin:0;}
  .est-linea{display:flex;gap:10px;align-items:center;padding:10px 0;border-bottom:1px solid var(--line);font-size:14px;}
  .est-linea:last-child{border-bottom:0;}
  .tipo-acceso{display:flex;gap:8px;margin:4px 0 8px;}
  .tipo-acceso button{flex:1;padding:12px 8px;border:2px solid var(--line);background:#fff;border-radius:12px;font-size:15px;font-weight:700;cursor:pointer;color:var(--ink);}
  .tipo-acceso button.on{border-color:var(--teal);background:#e8f0fa;color:var(--teal-deep);}
  .es-recep .solo-medico{display:none;}
  .pw-wrap{position:relative;display:block;}
  .campana{position:relative;font-size:16px;}
  .btn-perfil{background:none;border:0;padding:0;margin-left:10px;cursor:pointer;}
  .av-mini{width:34px;height:34px;border-radius:50%;object-fit:cover;display:inline-flex;align-items:center;justify-content:center;border:2px solid rgba(255,255,255,.6);}
  .av-grande{width:92px;height:92px;border-radius:50%;object-fit:cover;display:inline-flex;align-items:center;justify-content:center;font-size:30px;}
  .av-ini{background:#dfeaf7;color:var(--teal-deep);font-weight:700;font-family:'Helvetica Neue',Arial,sans-serif;}
  .av-mini.av-ini{font-size:13px;background:rgba(255,255,255,.2);color:#fff;}
  .perfil-cab{display:flex;gap:16px;align-items:center;margin-bottom:6px;}
  .barra-herr{display:flex;gap:6px;overflow-x:auto;padding:7px 10px;background:#fff;border-bottom:1px solid var(--line);}
  .barra-herr button{flex:none;border:1px solid var(--line);background:var(--cream-2);border-radius:18px;padding:6px 12px;font-size:13px;font-weight:600;color:var(--navy);cursor:pointer;white-space:nowrap;}
  #toolOverlay{position:fixed;inset:0;z-index:800;background:var(--cream-2);display:flex;flex-direction:column;}
  .tool-top{display:flex;align-items:center;gap:12px;padding:calc(8px + env(safe-area-inset-top)) 12px 8px;background:#fff;border-bottom:1px solid var(--line);}
  .tool-top{flex-wrap:wrap;}
  .tool-pac{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-left:auto;}
  #toolPacNom{font-size:13.5px;} .tool-busca{position:relative;} .tool-busca input{width:220px;margin:0;padding:7px 10px;}
  .tool-busca .cita-res{position:absolute;top:100%;left:0;right:0;z-index:5;background:#fff;}
  .tool-chk{margin:0;font-size:12.5px;}
  #toolFrames{flex:1;position:relative;} .tool-frame{position:absolute;inset:0;width:100%;height:100%;border:0;}
  .esc-q{padding:8px 0;border-bottom:1px solid var(--line);} .esc-t{font-size:14px;margin-bottom:5px;}
  .esc-o{display:flex;flex-wrap:wrap;gap:6px 14px;} .esc-o label{display:flex;align-items:center;gap:5px;font-size:13px;color:var(--ink);text-transform:none;letter-spacing:0;margin:0;}
  .esc-o input{width:auto;margin:0;}
  .esc-cl label{display:block;padding:8px 6px;border-bottom:1px solid var(--line);font-size:13.5px;color:var(--ink);text-transform:none;letter-spacing:0;margin:0;cursor:pointer;}
  .esc-cl input{width:auto;margin:0 6px 0 0;}
  .esc-hist{margin-top:8px;} .esc-hist summary{cursor:pointer;font-weight:600;color:var(--teal-deep);}
  .esc-h{padding:6px 0;border-bottom:1px solid var(--line);font-size:13px;}
  .adj-box{background:#fff;border:1px solid var(--line);border-radius:12px;padding:10px 12px;margin:10px 0;}
  .adj-cab{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;}
  .adj-item{display:flex;align-items:center;gap:10px;padding:7px 0;border-top:1px solid var(--line);} .adj-ico{font-size:22px;} .adj-txt{flex:1;font-size:13.5px;}
  .esc-res{margin:10px 0;padding:10px 12px;background:#e8f0fa;border-radius:10px;font-size:14px;}
  body.modo-psico #examenFisico, body.modo-psico #telemedNota, body.modo-psico #bloqueMedLab, body.modo-psico #cop_root, body.modo-psico #vsToggle{display:none !important;}
  .topbar .brand{min-width:0;flex:1 1 auto;} .topbar .brand small{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
  @media (max-width:560px){
    .topbar .mini{display:none;}
    .topbar .salir{padding:6px 8px;margin-left:6px;font-size:12px;}
    .topbar .logo{padding:4px 8px;} .topbar .logo img{height:30px;}
    .topbar .brand{font-size:14px;min-width:0;}
  }
  .campana-n{position:absolute;top:-6px;right:-6px;background:#d93025;color:#fff;border-radius:10px;font-size:11px;font-weight:700;padding:1px 6px;}
  .esp-card{border:1px solid var(--line);border-radius:12px;margin:12px 0;background:#fff;}
  .esp-card summary{cursor:pointer;padding:11px 14px;font-weight:700;color:var(--teal-deep);font-size:14.5px;}
  .esp-lleno{font-size:10.5px;background:#e8f0fa;color:var(--teal-deep);border-radius:8px;padding:2px 7px;margin-left:6px;}
  .esp-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:4px 12px;padding:0 14px 12px;}
  .esp-ancho{grid-column:1/-1;}
  .esp-mas select{width:100%;margin-top:4px;}
  .ic-item{border:1px solid var(--line);border-radius:12px;padding:11px 13px;margin:10px 0;background:#fff;}
  .ic-nueva{border-color:var(--teal);box-shadow:0 0 0 2px #e8f0fa;}
  .ic-top{font-size:15px;}
  .ic-meta{font-size:12.5px;color:var(--muted);margin-top:3px;}
  .ic-motivo{margin-top:6px;font-size:13.5px;}
  .ic-resp{margin-top:8px;background:#e8f6ee;border-radius:8px;padding:8px 10px;font-size:13px;}
  .ic-epi{white-space:pre-wrap;font-size:12px;background:var(--cream-2);border-radius:8px;padding:10px;max-height:320px;overflow:auto;}
  .ic-urg{font-size:10.5px;font-weight:700;border-radius:8px;padding:2px 7px;margin-left:4px;}
  .ic-alta{background:#fde2e0;color:#b3261e;} .ic-media{background:#fff1d6;color:#8a5a00;} .ic-baja{background:#e8f0fa;color:var(--teal-deep);}
  .ic-est{font-size:11px;color:var(--muted);margin-left:4px;}
  .pw-wrap input{padding-right:46px !important;}
  .pw-ojo{position:absolute;right:6px;top:50%;transform:translateY(-50%);border:0;background:none;font-size:19px;cursor:pointer;padding:6px;line-height:1;}
  body.rol-recep .nav button[data-view="pacientes"], body.rol-recep .nav button[data-view="nuevo"], body.rol-recep .nav button[data-view="reportes"],
  body.rol-recep #view-ajustes > .card:not(.para-recep){display:none !important;}
  .cp-form{background:var(--cream-2);border:1px solid var(--line);border-radius:12px;padding:10px 12px;margin-top:8px;}
  .cal-top{display:flex;align-items:center;justify-content:space-between;text-transform:capitalize;}
  .cal-grid{display:grid;grid-template-columns:repeat(7,1fr);gap:4px;margin-top:6px;}
  .cal-h{text-align:center;font-size:11px;color:var(--muted);font-weight:700;}
  .cal-d{position:relative;text-align:center;padding:9px 0;border-radius:9px;background:var(--cream-2);cursor:pointer;font-size:13.5px;}
  .cal-d.con{background:#dfeaf7;font-weight:700;color:var(--teal-deep);}
  .cal-d.hoy{outline:2px solid var(--teal);}
  .cal-d.sel{background:var(--teal-deep);color:#fff;}
  .cal-d span{position:absolute;top:2px;right:4px;font-size:9.5px;background:var(--danger);color:#fff;border-radius:8px;padding:0 4px;}
  .cal-pie{font-size:12.5px;margin-top:8px;}
</style>'''
cambiar('</style>\n</head>', CSS + '\n</head>')

# ---------- pantalla de entrada (usuario y contraseña) ----------
LOGIN = '''<body class="sin-sesion">
<div id="loginScreen">
  <iframe name="lgMarco" id="lgMarco" title="" tabindex="-1" aria-hidden="true" style="display:none"></iframe>
  <div class="lg-box">
    <img src="logo.jpg" class="lg-logo" alt="Clínica Seniors">
    <h2>Expediente clínico</h2>
    <div id="lgEntrar" class="hidden">
      <form method="post" action="about:blank" target="lgMarco" onsubmit="entrar()">
        <label>Correo (o usuario)</label>
        <input id="loginUsuario" type="text" inputmode="email" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="tucorreo@gmail.com">
        <label>Contraseña</label>
        <input id="loginPin" type="password" autocomplete="current-password">
        <button class="btn btn-primary" type="submit" style="width:100%;margin-top:14px">Entrar</button>
      </form>
      <div class="muted" style="font-size:12px;margin-top:12px;text-align:center" id="loginModo"></div>
      <button class="lg-link" type="button" onclick="olvideInicio()">¿Olvidaste tu contraseña?</button>
      <button class="lg-link" type="button" onclick="lgPanel('lgNuevo')">¿Sos doctor nuevo? Pedí tu acceso</button>
    </div>
    <div id="lgRecordar" class="hidden">
      <h3 style="text-align:center;margin:4px 0 8px">¿Mantener la sesión iniciada?</h3>
      <div class="sub" style="text-align:center">Si decís <b>Sí</b>, no vas a tener que poner la contraseña cada vez en este aparato. Hacelo solo en <b>tu</b> teléfono o <b>tu</b> computadora, no en una compartida.</div>
      <div style="display:flex;gap:10px;margin-top:14px">
        <button class="btn btn-secondary" id="rec_no" style="flex:1">No</button>
        <button class="btn btn-primary" id="rec_si" style="flex:1">Sí</button>
      </div>
    </div>
    <div id="lgOlvido" class="hidden">
      <div id="ol_local" class="sub">Pedile al <b>administrador</b> de la clínica que te ponga una contraseña nueva (en <b>Médicos</b>, tocando tu nombre).</div>
      <form id="ol_paso1" method="post" action="about:blank" target="lgMarco" onsubmit="olvideCambiar()">
        <div class="sub">Escribí tu correo. Te mandamos un código de 6 números para que pongás una contraseña nueva.</div>
        <label>Tu correo</label>
        <input id="ol_correo" type="email" inputmode="email" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false">
        <button type="button" class="btn btn-primary" style="width:100%;margin-top:10px" onclick="olvideCodigo()">Mandarme el código</button>
        <div id="ol_paso2" class="hidden">
          <label>Código que te llegó al correo</label>
          <input id="ol_codigo" inputmode="numeric" maxlength="6" autocomplete="one-time-code">
          <div class="row2">
            <div><label>Contraseña nueva</label><input id="ol_pin" type="password" autocomplete="new-password"></div>
            <div><label>Repetir</label><input id="ol_pin2" type="password" autocomplete="new-password"></div>
          </div>
          <button type="submit" class="btn btn-primary" style="width:100%;margin-top:10px">Cambiar mi contraseña</button>
        </div>
      </form>
      <button class="lg-link" type="button" onclick="lgPanel('lgEntrar')">‹ Volver</button>
    </div>
    <div id="lgNuevo" class="hidden">
      <div class="sub">Llená tus datos. El <b>administrador de la clínica</b> recibe tu solicitud y te aprueba. Después entrás con tu correo y tu contraseña.</div>
      <label>Nombre como sale en el expediente</label><input id="n_nombre" placeholder="Dr. / Dra. …">
      <div class="row2">
        <div><label>Especialidad</label><input id="n_esp"></div>
        <div><label>Código MINSA</label><input id="n_cod"></div>
      </div>
      <div class="row2">
        <div><label>Correo</label><input id="n_correo" type="email" inputmode="email" autocapitalize="none" autocorrect="off" spellcheck="false"></div>
        <div><label>Teléfono</label><input id="n_tel" inputmode="tel"></div>
      </div>
      <div class="row2">
        <div><label>Contraseña (mínimo 4)</label><input id="n_pin" type="password" autocomplete="new-password"></div>
        <div><label>Repetir contraseña</label><input id="n_pin2" type="password" autocomplete="new-password"></div>
      </div>
      <div id="n_paso2" class="hidden">
        <label>Código que te llegó al correo</label>
        <input id="n_codigo" inputmode="numeric" maxlength="6" autocomplete="one-time-code">
      </div>
      <button class="btn btn-primary" id="n_btn" style="width:100%;margin-top:14px" onclick="pedirAcceso()">Pedir mi acceso</button>
      <button class="lg-link" type="button" onclick="lgPanel('lgEntrar')">‹ Volver</button>
    </div>
    <div id="lgInicio" class="hidden">
      <div class="sub">Primero creamos al <b>médico administrador</b>: el que agrega a los demás doctores y ve lo que hace cada uno.</div>
      <label>Nombre como sale en el expediente</label>
      <input id="i_nombre" value="" placeholder="Nombre del administrador">
      <div class="row2">
        <div><label>Especialidad</label><input id="i_esp" value="Diabetología"></div>
        <div><label>Código MINSA (opcional)</label><input id="i_cod"></div>
      </div>
      <label>Tu correo (con este entrás y recuperás la contraseña)</label>
      <input id="i_correo" type="email" inputmode="email" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="tucorreo@gmail.com">
      <input id="i_usuario" type="hidden" value="">
      <div class="row2">
        <div><label>Contraseña (mínimo 4)</label><input id="i_pin" type="password" autocomplete="new-password"></div>
        <div><label>Repetir contraseña</label><input id="i_pin2" type="password" autocomplete="new-password"></div>
      </div>
      <button class="btn btn-primary" style="width:100%;margin-top:14px" onclick="crearAdmin()">Crear y entrar</button>
    </div>
    <div id="lgConectar" class="hidden">
      <div class="sub">Pegá aquí el <b>enlace de la clínica</b> que te mandó el administrador (o abrí ese enlace directo en este aparato).</div>
      <textarea id="i_codigo" placeholder="https://…/clinica/#conectar=…"></textarea>
      <button class="btn btn-primary" style="width:100%;margin-top:10px" onclick="conectarConCodigo(document.getElementById('i_codigo').value)">Conectar</button>
      <button class="lg-link" type="button" onclick="arrancar()">‹ Volver</button>
    </div>
    <div id="loginMsg"></div>
  </div>
  <button class="lg-link" type="button" style="margin-top:18px" onclick="forzarActualizar()">🔄 Actualizar app</button>
</div>
'''
cambiar('<body>\n', LOGIN)

# ---------- barra de arriba: logo de la clínica, médico que entró, Salir ----------
cambiar('''  <div class="brand">Expediente Clínico
    <small>Dr. Julio Barrantes · Cód. MINSA 74679</small>
  </div>
  <div class="spacer"></div>
  <div class="mini" id="statLine">—</div>''', '''  <div class="brand">Expediente Clínico
    <small id="hdrSub">Clínica Seniors</small>
  </div>
  <div class="spacer"></div>
  <div class="mini" id="statLine">—</div>
  <button class="btn-perfil hidden" id="btnPerfil" onclick="showView('perfil')" title="Mi perfil"></button>
  <button class="salir campana hidden" id="btnAvisos" onclick="showView('avisos')">🔔</button>
  <button class="salir hidden" id="btnSalir" onclick="salir()">Salir</button>''')
cambiar('''  <button data-view="ajustes">Respaldo</button>
</nav>''', '''  <button data-view="ajustes">Respaldo</button>
  <button data-view="equipo" id="navEquipo">Equipo</button>
  <button data-view="medicos" id="navMedicos" class="hidden">Médicos</button>
  <button data-view="actividad" id="navActividad" class="hidden">Supervisión</button>
</nav>
<div id="estadoBar" class="estado hidden"></div>
<div id="barraHerr" class="barra-herr hidden">
  <button onclick="abrirHerramienta('receta.html','📝 Receta')">📝 Receta</button>
  <button onclick="abrirHerramienta('laboratorio.html','🧪 Laboratorio')">🧪 Laboratorio</button>
  <button onclick="abrirHerramienta('ecg.html','💓 ECG')">💓 ECG</button>
  <button onclick="abrirHerramienta('recomendaciones.html','🥗 Recomendaciones')">🥗 Recomendaciones</button>
  <button onclick="abrirHerramienta('constancia.html','📄 Constancia')">📄 Constancia</button>
  <button onclick="abrirEscalas()">📊 Escalas</button>
</div>
<div id="toolOverlay" class="hidden">
  <div class="tool-top"><button class="btn btn-ghost btn-sm" onclick="cerrarHerramienta()">‹ Volver</button><b id="toolTitulo"></b>
    <div class="tool-pac"><span id="toolPacNom"></span>
      <div class="tool-busca"><input id="toolBuscar" placeholder="🔍 Buscar paciente…" autocomplete="off" oninput="toolBuscarPac(this.value)"><div id="toolRes" class="cita-res"></div></div>
      <label class="chk tool-chk"><input type="checkbox" id="toolGuardar" checked> Guardar el PDF en su expediente</label></div></div>
  <div id="toolFrames"></div>
</div>''')

# ---------- lista de pacientes: el administrador filtra por médico ----------
cambiar('''    <div id="citasBanner"></div>
    <ul class="plist" id="patientList"></ul>''', '''    <div id="filtroMedBox" class="hidden" style="margin:0 0 10px"><select id="filtroMedico" onchange="renderPatients(document.getElementById('searchBox').value)"></select></div>
    <div id="citasBanner"></div>
    <ul class="plist" id="patientList"></ul>''')
cambiar('let list = DB.patients.slice().sort((a,b)=>{', 'let list = DB.patients.filter(filtroMedicoOk).sort((a,b)=>{')
cambiar("""<div class="pmeta">${p.edad?esc(p.edad)+' años · ':''}${esc(p.sexo||'')} ${last?'· última: '+fmtDate(last.fecha):'· sin consultas'}</div>""",
        """<div class="pmeta">${p.edad?esc(p.edad)+' años · ':''}${esc(p.sexo||'')} ${last?'· última: '+fmtDate(last.fecha):'· sin consultas'}${etiquetaMedico(p)}</div>""")

# ---------- expediente: médico tratante, compartir, quién hizo cada consulta ----------
cambiar('<h3>${esc(p.nombre)} · Exp. ${esc(p.expediente)}</h3>', '<h3>${esc(p.nombre)} · Exp. ${esc(p.expediente)}</h3>\n    ${lineaMedicos(p)}')
cambiar('<div class="vw">${esc(e.via)}</div>', "<div class=\"vw\">${e.medicoNombre?esc(e.medicoNombre):''}</div>")
# ---------- en la clínica todo es en la clínica: sin "vía de atención" (Clínica / Domicilio / WhatsApp) ----------
cambiar('''      <label>Vía de atención</label>
      <div class="segmented" id="segVia">''', '''      <div class="segmented hidden" id="segVia">''')
cambiar(" (${esc(last.via)})</div>", "</div>")
cambiar("t+=`${fmtDateTime(e.fecha)} · ${e.tipo} · Vía: ${e.via}\\n\\n`;", "t+=`${fmtDateTime(e.fecha)} · ${e.tipo}\\n\\n`;")
cambiar("doc.text(`${e.tipo}  ·  Vía de atención: ${e.via}`, 16, y);", "doc.text(`${e.tipo}`, 16, y);")
cambiar("<th>Edad/Sexo</th><th>Vía</th><th>Dx</th>", "<th>Edad/Sexo</th><th>Dx</th>")
cambiar("<td>${esc(r.edad||'')}/${esc((r.sexo||'')[0]||'')}</td><td>${esc(r.via)}</td>", "<td>${esc(r.edad||'')}/${esc((r.sexo||'')[0]||'')}</td>")
cambiar("${(r.sexo||'')[0]||''} | ${r.via} | ${r.dx}", "${(r.sexo||'')[0]||''} | ${r.dx}")
cambiar('''      <div class="actions">
        <button class="btn btn-primary" onclick="guardarPaciente()">''', '''      <div id="f_compartirBox" class="hidden">
        <div class="section-title">Médicos de la clínica que también pueden ver este expediente</div>
        <div id="f_compartir"></div>
      </div>

      <div class="actions">
        <button class="btn btn-primary" onclick="guardarPaciente()">''')
cambiar("id:'e'+Date.now().toString(36),", "id:'e'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),")

# ---------- citas: con qué doctor, paciente nuevo y calendario ----------
cambiar("""      <div id="cita_elegido" class="cita-elegido hidden"></div>""", """      <div id="cita_elegido" class="cita-elegido hidden"></div>
      <button type="button" class="btn btn-ghost btn-sm" style="margin-top:6px" onclick="nuevoPacienteCita()">+ Paciente nuevo</button>
      <div id="cpForm" class="hidden cp-form">
        <div class="section-title" style="margin-top:4px">Datos del paciente nuevo</div>
        <label>Nombre completo</label><input id="cp_nombre">
        <div class="row2">
          <div><label>Fecha de nacimiento</label><input id="cp_fnac" type="date"></div>
          <div><label>Cédula</label><input id="cp_cedula" placeholder="001-010150-0000A"></div>
        </div>
        <div class="row2">
          <div><label>Teléfono / WhatsApp</label><input id="cp_tel" inputmode="tel"></div>
          <div><label>Correo</label><input id="cp_correo" type="email" inputmode="email" autocapitalize="off"></div>
        </div>
        <div class="row2">
          <div><label>Sexo</label><select id="cp_sexo"><option value="">—</option><option>Femenino</option><option>Masculino</option></select></div>
          <div><label>Dirección</label><input id="cp_dir"></div>
        </div>
        <button type="button" class="btn btn-primary btn-sm" style="margin-top:8px" onclick="guardarPacienteCita()">Guardar paciente</button>
      </div>
      <label>¿Con qué doctor?</label>
      <select id="cita_medico"></select>""")
cambiar("""    <div id="citasLista"></div>""", """    <div class="card"><select id="cita_filtro" onchange="renderCitas()"></select><div id="calCitas" style="margin-top:10px"></div></div>
    <div id="citasLista"></div>""")
cambiar("Si es nuevo, abrí primero su expediente en <b>Nuevo expediente</b>.", "Si es nuevo, tocá <b>+ Paciente nuevo</b>.")

# ---------- consulta: valoración de la especialidad + EKG; expediente: interconsulta ----------
cambiar('''      <div id="telemedNota" class="alert alert-info hidden"><b>Atención a distancia / Telemedicina.</b> Examen físico omitido y documentado según la modalidad WhatsApp.</div>''',
        '''      <div id="telemedNota" class="alert alert-info hidden"><b>Atención a distancia / Telemedicina.</b> Examen físico omitido y documentado según la modalidad WhatsApp.</div>
      <div id="espSeccion"></div>''')
cambiar("    bloque('EXAMEN FÍSICO', e.examen);\n  } else {", "    bloque('EXAMEN FÍSICO', e.examen);\n  } else {")
cambiar("  bloque('ANÁLISIS', e.analisis);", "  if(typeof espBloques==='function') espBloques(e).forEach(([t,x])=>bloque(t,x));\n  bloque('ANÁLISIS', e.analisis);")
cambiar('''        <button class="btn btn-secondary" onclick="agendarPara(currentPatientId)">📅 Agendar cita</button>''',
        '''        <button class="btn btn-secondary" onclick="agendarPara(currentPatientId)">📅 Agendar cita</button>
        <button class="btn btn-secondary" onclick="abrirInterconsulta()">🤝 Solicitar interconsulta</button>''')

# ---------- psicología no receta ni pide laboratorio: ese bloque se puede ocultar ----------
cambiar('<button class="btn btn-danger btn-sm" onclick="eliminarPaciente()">Eliminar paciente</button>', '<button class="btn btn-danger btn-sm solo-admin" onclick="eliminarPaciente()">Eliminar paciente</button>')
cambiar('<div class="sub-title">2 · Medicamentos (prescripción)</div>', '<div id="bloqueMedLab"><div class="sub-title">2 · Medicamentos (prescripción)</div>')
cambiar('<div class="sub-title">4 · Plan educacional / consejería</div>', '</div><div class="sub-title">4 · Plan educacional / consejería</div>')

# ---------- sin receta por ahora ----------
cambiar('        <button class="btn btn-primary btn-sm" onclick="pdfReceta()">PDF Receta</button>\n', '')

# ---------- el texto del recordatorio pasa a la sección Mensajes ----------
cambiar("""    <div class="card">
      <h2>Mensaje del recordatorio</h2>
      <div class="sub">Podés cambiar el texto. Se reemplazan solos: <b>{nombre}</b>, <b>{cuando}</b>, <b>{dia}</b>, <b>{fecha}</b>, <b>{hora}</b>, <b>{motivo}</b>.</div>
      <textarea id="cita_plantilla" style="min-height:110px" oninput="guardarPlantilla()"></textarea>
      <div class="row2">
        <div><label>Código de país para WhatsApp</label><input id="cita_pais" inputmode="numeric" placeholder="505" oninput="guardarPlantilla()"></div>
        <div style="align-self:end"><button class="btn btn-ghost btn-sm" onclick="restaurarPlantilla()">Volver al mensaje original</button></div>
      </div>
    </div>
""", "")

# ---------- recordatorios automáticos: solo el administrador ----------
cambiar('''    <div class="card">
      <h2>🤖 Recordatorios automáticos</h2>''', '''    <div class="card hidden" id="autoCard">
      <h2>🤖 Recordatorios automáticos</h2>''')
cambiar('cuenta <b>del consultorio (Dr. Julio Barrantes Duarte)</b>', 'cuenta <b>de la clínica</b>')

# ---------- Respaldo: mi perfil y Google de la clínica ----------
cambiar('''  <div class="view" id="view-ajustes">
''', '''  <div class="view" id="view-ajustes">
    <div class="card para-recep"><button class="btn btn-secondary" onclick="showView('perfil')">👤 Mi perfil (nombre, foto, código, firma, contraseña)</button></div>
    <div class="card para-recep">
      <h2>☁️ Base de datos de la clínica (varios aparatos y varios doctores)</h2>
      <div id="googleClinica"></div>
    </div>
    <div class="card hidden" id="smsCard">
      <h2>📱 Conectar el teléfono de la clínica (mensajes de texto)</h2>
      <div class="sub">Se hace <b>una sola vez</b>, cuando tengás el teléfono Android de la clínica con la app <b>SMS Gateway</b>. Después los mensajes de las citas salen solos de ese teléfono; nadie tiene que mandarlos.</div>
      <div id="smsEstado"></div>
      <div class="row2"><div><label>Usuario que sale en la app</label><input id="sms_u" autocapitalize="none" autocorrect="off" spellcheck="false"></div>
      <div><label>Contraseña que sale en la app</label><input id="sms_p" autocapitalize="none" autocorrect="off" spellcheck="false"></div></div>
      <button class="btn btn-primary btn-sm" style="margin-top:8px" onclick="guardarSMS()">🔗 Conectar teléfono</button>
      <label>Probar con tu celular</label>
      <div class="row2"><div><input id="sms_tel" inputmode="tel" placeholder="8888 8888"></div>
      <div><button class="btn btn-secondary btn-sm" onclick="probarSMS2()">📤 Mandarme un mensaje de prueba</button></div></div>
    </div>
''')

# ---------- vistas nuevas: Médicos y Actividad (administrador) ----------
VISTAS = '''
  <!-- ===== VISTA: MÉDICOS (administrador) ===== -->
  <div class="view" id="view-medicos">
    <div class="card">
      <h2>Médicos y recepcionistas</h2>
      <div class="sub">Cada doctor entra con su <b>correo y contraseña</b> y ve <b>solo sus pacientes</b> (y los que otro doctor le comparta). El administrador ve todo. Tocá un médico para cambiar sus datos.</div>
      <div id="listaMedicos"></div>
    </div>
    <div class="card" id="cardMedicoForm">
      <h2 id="mTitulo">Agregar acceso</h2>
      <div class="tipo-acceso">
        <button type="button" id="tipoMed" onclick="tipoAcceso('medico')">👨‍⚕️ Médico</button>
        <button type="button" id="tipoRec" onclick="tipoAcceso('recepcion')">🗂️ Recepcionista</button>
      </div>
      <div class="sub" id="tipoAyuda"></div>
      <select id="m_rol" class="hidden" onchange="tipoAcceso(this.value)"><option value="medico">Médico</option><option value="recepcion">Recepcionista</option></select>
      <div class="row2"><div><label>Primer nombre</label><input id="m_pn"></div><div><label>Segundo nombre</label><input id="m_sn"></div></div>
      <div class="row2"><div><label>Primer apellido</label><input id="m_pa"></div><div><label>Segundo apellido</label><input id="m_sa"></div></div>
      <input type="hidden" id="m_nombre">
      <div class="row2 solo-medico">
        <div><label>Título</label><select id="m_tit"></select></div>
        <div><label>Código MINSA</label><input id="m_cod"></div>
      </div>
      <div class="row2 solo-medico">
        <div><label>Especialidad</label><select id="m_espSel" onchange="espSubOpciones('')"></select>
          <input id="m_espOtra" class="hidden" placeholder="Escribí la especialidad" oninput="espComponer()" style="margin-top:6px"></div>
        <div><label>Subespecialidad</label><select id="m_subSel" onchange="espSubOtra()"></select>
          <input id="m_subOtra" class="hidden" placeholder="Escribí la subespecialidad" oninput="espComponer()" style="margin-top:6px"></div>
      </div>
      <input type="hidden" id="m_esp"><input type="hidden" id="m_sub">
      <div class="row2">
        <div><label>Correo (con este entra)</label><input id="m_correo" type="email" inputmode="email" autocapitalize="off" placeholder="correo@gmail.com"></div>
        <div><label>Teléfono</label><input id="m_tel" inputmode="tel"></div>
      </div>
      <div class="row2">
        <div><label>Usuario corto (opcional)</label><input id="m_usuario" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="ej. melba"></div>
        <div><label id="m_pinLbl">Contraseña (mínimo 4)</label><input id="m_pin" type="password" autocomplete="new-password"></div>
      </div>
      <div class="solo-medico">
        <label>¿Es administrador?</label>
        <select id="m_admin"><option value="0">No</option><option value="1">Sí (ve todo y agrega médicos)</option></select>
      </div>
      <div class="actions">
        <button class="btn btn-primary" id="m_guardar" onclick="guardarMedico()">💾 Guardar médico</button>
        <button class="btn btn-secondary btn-sm hidden" id="m_activo" onclick="activarMedico()">Desactivar</button>
        <button class="btn btn-danger btn-sm hidden" id="m_borrar" onclick="borrarMedico()">🗑️ Borrar</button>
        <button class="btn btn-ghost btn-sm hidden" id="m_cancelar" onclick="limpiarMedico()">Cancelar</button>
      </div>
    </div>
  </div>

  <!-- textos internos de los botones de WhatsApp/SMS de cada cita (no se muestran) -->
  <div class="hidden"><textarea id="cita_plantilla"></textarea><input id="cita_pais"></div>

  <!-- ===== VISTA: SOLICITAR INTERCONSULTA ===== -->
  <div class="view" id="view-interconsulta">
    <button class="btn btn-ghost btn-sm" onclick="abrirDetalle(IC_PACIENTE)">‹ Volver al expediente</button>
    <div class="card">
      <h2>🤝 Solicitar interconsulta</h2>
      <div class="sub" id="ic_paciente"></div>
      <div class="row2">
        <div><label>Especialidad</label><select id="ic_esp" onchange="icFiltrarMedicos()"></select></div>
        <div><label>Doctor</label><select id="ic_med" onchange="icPintarCompartir()"></select></div>
      </div>
      <label>Urgencia</label>
      <select id="ic_urg"><option>Rutina</option><option>Prioritaria</option><option>Urgente</option></select>
      <label>Motivo: ¿qué necesitás que valore?</label>
      <textarea id="ic_motivo" placeholder="Ej: paciente con DM2 y deterioro cognitivo reciente, solicito valoración geriátrica integral." onchange="icActualizarEpi()"></textarea>
      <label class="chk"><input type="checkbox" id="ic_agendar" checked> Pedir a recepción que agende la cita con el especialista</label>
      <div class="ic-compartir"><label class="chk"><input type="checkbox" id="ic_compartir"> <b id="ic_compartirTxt">Compartir el expediente con el doctor elegido</b></label>
        <div class="muted" style="font-size:12.5px;margin:2px 0 0 26px">Si no lo compartís, no va a poder ver el expediente. Después le podés quitar el permiso en <b>Editar datos del paciente → Compartir</b>.</div></div>
      <label>Epicrisis (se armó sola con el expediente; podés corregirla)</label>
      <textarea id="ic_epi" style="min-height:260px;font-size:12.5px"></textarea>
      <div class="actions">
        <button class="btn btn-primary" onclick="enviarInterconsulta()">📨 Compartir expediente y enviar</button>
        <button class="btn btn-ghost btn-sm" onclick="abrirDetalle(IC_PACIENTE)">Cancelar</button>
      </div>
    </div>
  </div>

  <!-- ===== VISTA: EQUIPO (todos ven el perfil de los demás, sin cambiar nada) ===== -->
  <div class="view" id="view-equipo">
    <div class="card">
      <h2>👥 Equipo de la clínica</h2>
      <div class="sub">Los doctores y el personal de la Clínica Seniors. Tocá a alguien para ver su perfil.</div>
      <input id="eq_buscar" placeholder="🔍 Buscar por nombre o especialidad…" oninput="pintarEquipo()" autocomplete="off">
      <div id="equipoLista"></div>
    </div>
  </div>
  <div id="equipoFicha" class="eq-modal hidden" onclick="if(event.target===this)cerrarFichaEquipo()"></div>

  <!-- ===== VISTA: MI PERFIL ===== -->
  <div class="view" id="view-perfil">
    <div class="card">
      <div class="perfil-cab"><div id="pf_fotoVer"></div>
        <div><h2 style="margin:0">Mi perfil</h2><div class="sub" id="perfilRol" style="margin:2px 0 8px"></div>
          <label class="btn btn-secondary btn-sm" style="cursor:pointer;margin:0">📷 Subir foto de perfil<input type="file" accept="image/*" onchange="subirFotoPerfil(event)" style="display:none"></label>
          <button class="btn btn-ghost btn-sm hidden" id="pf_quitarFoto" onclick="quitarFotoPerfil()">Quitar foto</button></div></div>
      <div class="section-title">Nombre</div>
      <div class="row2 pf-medico"><div><label>Título</label><select id="pf_tit"></select></div><div></div></div>
      <div class="row2"><div><label>Primer nombre</label><input id="pf_pn"></div><div><label>Segundo nombre</label><input id="pf_sn"></div></div>
      <div class="row2"><div><label>Primer apellido</label><input id="pf_pa"></div><div><label>Segundo apellido</label><input id="pf_sa"></div></div>
      <div class="pf-medico">
        <div class="section-title">Datos profesionales (salen en tus PDF)</div>
        <div class="row2"><div><label>Especialidad</label><input id="pf_esp"></div><div><label>Subespecialidad</label><input id="pf_sub"></div></div>
        <label>Código MINSA (dejalo vacío si no querés que salga)</label><input id="pf_cod">
      </div>
      <div class="section-title">Contacto</div>
      <div class="row2"><div><label>Teléfono</label><input id="pf_tel" inputmode="tel"></div><div><label>Correo (con este entrás)</label><input id="pf_correo" type="email" autocapitalize="off"></div></div>
      <button class="btn btn-primary" style="margin-top:12px" onclick="guardarMisDatos()">💾 Guardar información</button>
    </div>
    <div class="card pf-medico">
      <h2>Mi firma para los PDF</h2>
      <div id="pf_firmaVer"></div>
      <label class="btn btn-secondary btn-sm" style="display:inline-block;cursor:pointer;margin-top:8px">📷 Subir foto de mi firma
        <input type="file" accept="image/*" onchange="subirFirma(event)" style="display:none"></label>
      <button class="btn btn-ghost btn-sm" onclick="quitarFirma()">Quitar firma</button>
    </div>
    <div class="card">
      <h2>Cambiar mi contraseña</h2>
      <form method="post" action="about:blank" target="lgMarco" onsubmit="cambiarMiClave()">
      <input id="pf_usuarioLlavero" type="text" autocomplete="username" tabindex="-1" aria-hidden="true" class="campo-oculto">
      <div class="row2"><div><label>Contraseña nueva</label><input id="pf_pin" type="password" autocomplete="new-password"></div>
        <div><label>Repetir</label><input id="pf_pin2" type="password" autocomplete="new-password"></div></div>
      <button type="submit" class="btn btn-secondary btn-sm" style="margin-top:8px">Cambiar mi contraseña</button>
      </form>
    </div>
  </div>

  <!-- ===== VISTA: ESCALAS Y CUESTIONARIOS ===== -->
  <div class="view" id="view-escalas">
    <button class="btn btn-ghost btn-sm hidden" id="escVolver" onclick="escVolver()">‹ Volver a la consulta</button>
    <div class="card">
      <div class="card-cab"><h2>📊 Escalas y cuestionarios</h2>
        <select id="escFiltro" onchange="$id('escBuscar').value='';pintarEscalas()" style="width:auto"><option value="mias">De mi especialidad</option><option value="todas">Todas</option></select></div>
      <div class="sub" id="escPaciente"></div>
      <input id="escBuscar" placeholder="🔍 Buscar escala (ej. Apgar, BI-RADS, PHQ-9, Glasgow)…" oninput="pintarEscalas()">
      <div id="listaEscalas"></div>
    </div>
  </div>

  <!-- ===== VISTA: AVISOS (interconsultas) ===== -->
  <div class="view" id="view-avisos">
    <div class="card" id="listaAvisos"></div>
  </div>

  <!-- ===== VISTA: ACTIVIDAD (administrador) ===== -->
  <div class="view" id="view-actividad">
    <div class="card">
      <h2>👁️ Supervisión del equipo</h2>
      <div class="sub">Doctores, licenciados y recepción: lo que hicieron, la última vez que entraron y lo que tienen <b>pendiente</b> (en rojo). Tocá un doctor para ver sus pacientes.</div>
      <div id="supResumen"></div>
      <div class="res-wrap" id="resumenMedicos"></div>
    </div>
    <div class="card">
      <h2>Lo último que se hizo</h2>
      <label>Ver de</label><select id="actFiltro" onchange="pintarActividad()"></select>
      <div id="listaActividad" style="margin-top:8px"></div>
    </div>
  </div>

</div>

<div class="toast" id="toast"></div>'''
cambiar('\n</div>\n\n<div class="toast" id="toast"></div>', VISTAS)

# ---------- almacenamiento: todos los médicos, cada uno ve lo suyo ----------
cambiar_re(r"const DB_KEY = 'emr_julio_v1';\nfunction loadDB\(\)\{.*?\nlet DB = loadDB\(\);\n", datos + '\n')
cambiar("  DB.patients.forEach(p=>{\n    const m = /^(\\d{3})-(\\d{4})$/.exec(p.expediente||'');",
        "  todosLosExpedientes().forEach(p=>{\n    const m = /^(\\d{3})-(\\d{4})$/.exec(p.expediente||'');")

# ---------- logo y PDF con los datos del médico que entró ----------
cambiar("document.getElementById('brandLogo').src = LOGO_IMG_B64;", "document.getElementById('brandLogo').src = 'logo.jpg';")
cambiar_re(r"const MED = \{ email:'[^']*', tel:'[^']*', minsa:'[^']*',\n  nombre:'[^']*', tagline:'[^']*' \};",
           "const MED = { email:'', tel:'', minsa:'', nombre:'', tagline:'Clínica Seniors' };\nconst CL_LOGO = 'data:image/jpeg;base64," + logo_b64 + "';")
cambiar("try{ doc.addImage(LOGO_IMG_B64,'PNG',14,10,44,44*(324/854)); }catch(e){}", "try{ if(esJulioMED()) doc.addImage(LOGO_IMG_B64,'PNG',14,10,44,44*(324/854)); else doc.addImage(CL_LOGO,'JPEG',14,10,50,50*(260/700)); }catch(e){}")
cambiar("doc.text('Cód. MINSA '+MED.minsa+'  ·  Tel. '+MED.tel, 196, 25, {align:'right'});", "doc.text(medLinea(), 196, 25, {align:'right'});")
cambiar("try{ doc.addImage(SIG_B64,'PNG',130,y-8,60,60*(383/1170)); }catch(e){}", "try{ const f=firmaMed(); if(f) doc.addImage(f.src,f.tipo,130,y-8,60,Math.min(24,60*(f.h/f.w))); }catch(e){}")
cambiar("doc.text('Firma y sello  ·  Cód. MINSA '+MED.minsa, 160, y+23.5, {align:'center'});", "doc.text('Firma y sello'+(MED.minsa?'  ·  Cód. MINSA '+MED.minsa:''), 160, y+23.5, {align:'center'});")
cambiar("doc.text(MED.nombre+'  ·  Cód. MINSA '+MED.minsa+'  ·  Tel. '+MED.tel, 105, 294.5, {align:'center'});", "doc.text('Clínica Seniors  ·  '+MED.nombre+'  ·  '+medLinea(), 105, 294.5, {align:'center'});")
cambiar('Dr. Julio Barrantes · Cód. MINSA 74679\\n`;', '${MED.nombre}${MED.minsa?\' · Cód. MINSA \'+MED.minsa:\'\'} · Clínica Seniors\\n`;')

# ---------- textos de citas con el nombre de la clínica ----------
cambiar("le saluda el Dr. Julio Barrantes. Le recordamos", "le saludamos de la Clínica Seniors. Le recordamos", 2)
cambiar("'Recordatorio de cita — Dr. Julio Barrantes'", "'Recordatorio de cita — Clínica Seniors'")
cambiar("PRODID:-//Consultorio//Citas//ES", "PRODID:-//ClinicaSeniors//Citas//ES")
cambiar("'@consultorio'", "'@clinicaseniors'")
cambiar("var REMITENTE = 'Dr. Julio Barrantes — Clínica Seniors';", "var REMITENTE = 'Clínica Seniors';")
cambiar("/* Recordatorios automáticos — Consultorio Dr. Julio Barrantes", "/* Recordatorios automáticos — Clínica Seniors")

# ---------- nombres de guardado propios (no se mezclan con el expediente personal) ----------
h = h.replace("'emr_julio_", "'clin_emr_")
cambiar("indexedDB.open('emr-handles',1)", "indexedDB.open('clin-handles',1)")
cambiar("const SYNC_FILE = 'expediente_respaldo.json';", "const SYNC_FILE = 'clinica_seniors_respaldo.json';")
h = h.replace('respaldo_expedientes_', 'respaldo_clinica_')
cambiar('<script src="../shared/actualizar.js" data-cache="drjulio-"></script>', '<script src="../shared/actualizar.js" data-cache="clinica-"></script>')

# ---------- servidor de Google de la clínica + capa final ----------
cambiar('<script src="../shared/actualizar.js"', '<script type="text/plain" id="gasClinica">\n' + gas + '\n</script>\n<script>\n' + final + '\n</script>\n<script src="../shared/actualizar.js"')

h = h.replace('<script src="../shared/actualizar.js"', leer(AQUI, 'src', 'instrucciones.html') + '<script src="../shared/actualizar.js"', 1)

for resto in ['Dr. Julio Barrantes', 'emr_julio', '74679']:
    for ln in h.splitlines():
        if resto in ln and 'julio barrantes/i' not in ln and 'i_nombre' not in ln and 'i_cod' not in ln and 'consultorio del Dr' not in ln:
            print('AVISO: quedó', repr(resto), '→', ln.strip()[:120])

# ---------- sin "¿Dónde realizarlo?": la clínica no indica a qué laboratorio o centro de imagen ir ----------
# Queda solo una casilla oculta, para que una consulta vieja que ya lo traía escrito no lo pierda al editarla.
h, _n = re.subn(r'      <div class="lab-lugar-t">.*?<input id="e_lab_lugar"[^>]*>', '      <input id="e_lab_lugar" type="hidden">', h, flags=re.S)
assert _n == 1, 'lugar de laboratorio'
cambiar("function labLugar(n){ const el=document.getElementById('e_lab_lugar'); if(!el) return; el.value=n; labSync(); }\n", '')

# ---------- color azul de la clínica (en vez del verde del expediente personal) ----------
for verde, azul in [('#0c3d3d','#082c55'), ('#0f4c4c','#0b3a6e'), ('#1c7373','#1f5fa8'), ('#5fa8a3','#6a9fd4'), ('15,76,76','11,58,110'), ('28,115,115','31,95,168')]:
    h = h.replace(verde, azul)

# versión de esta compilación: la app la compara con version.json y se actualiza sola
import hashlib
APP_VER = hashlib.sha1(h.encode('utf-8')).hexdigest()[:12]
assert h.count('<script type="text/plain" id="gasClinica">') == 1
h = h.replace('<script type="text/plain" id="gasClinica">', '<script>window.APP_VER="' + APP_VER + '";</script>\n<script type="text/plain" id="gasClinica">')
open(os.path.join(AQUI, 'version.json'), 'w').write('{"v":"' + APP_VER + '"}\n')
open(os.path.join(AQUI, 'index.html'), 'w', encoding='utf-8').write(h)
import importlib.util as _iu
_sp = _iu.spec_from_file_location('herr', os.path.join(AQUI, 'construir_herramientas.py')); _herr = _iu.module_from_spec(_sp); _sp.loader.exec_module(_herr)
_herr.construir([AQUI] + ([sys.argv[sys.argv.index('--destino') + 1]] if '--destino' in sys.argv else []))
print('Listo: clinica/index.html', len(h)//1024, 'KB')

# ---------- copia para la página propia de la clínica (clinicaseniors.github.io) ----------
# Uso:  python3 clinica/construir.py --destino /ruta/a/clinicaseniors.github.io
if '--destino' in sys.argv:
    # El expediente en la raíz (clinicaseniors.github.io), como siempre. La página web pública en /sitio/.
    import shutil
    dest = sys.argv[sys.argv.index('--destino') + 1]
    os.makedirs(os.path.join(dest, 'shared'), exist_ok=True)
    open(os.path.join(dest, 'index.html'), 'w', encoding='utf-8').write(h.replace('src="../shared/', 'src="shared/'))
    for a in ['logo.jpg', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png', 'manifest.webmanifest', 'sw.js', 'conexion.json', 'version.json']:
        if os.path.exists(os.path.join(AQUI, a)):
            shutil.copy(os.path.join(AQUI, a), os.path.join(dest, a))
    for a in ['jspdf.js', 'assets.js', 'actualizar.js', 'instrucciones.js']:
        shutil.copy(os.path.join(RAIZ, 'shared', a), os.path.join(dest, 'shared', a))
    # página web pública
    os.makedirs(os.path.join(dest, 'sitio'), exist_ok=True)
    shutil.copy(os.path.join(AQUI, 'sitio', 'index.html'), os.path.join(dest, 'sitio', 'index.html'))
    # quien haya abierto /expediente/ en estos minutos vuelve a la dirección de siempre
    os.makedirs(os.path.join(dest, 'expediente'), exist_ok=True)
    for f in os.listdir(os.path.join(dest, 'expediente')): os.remove(os.path.join(dest, 'expediente', f))
    open(os.path.join(dest, 'expediente', 'index.html'), 'w', encoding='utf-8').write('<!DOCTYPE html><meta charset="utf-8"><script>location.replace("../"+location.hash)</script><a href="../">Expediente Clínica Seniors</a>')
    open(os.path.join(dest, 'servidor.js'), 'w', encoding='utf-8').write(gas_publico)
    open(os.path.join(dest, '.nojekyll'), 'w').close()
    print('Copiada también a', dest)
