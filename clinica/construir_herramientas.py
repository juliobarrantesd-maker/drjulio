#!/usr/bin/env python3
"""Copia las herramientas del consultorio personal (receta, laboratorio, ECG, recomendaciones,
constancias) a la clínica. Cada una toma sola los datos del médico que entró (nombre, código MINSA,
teléfono, correo, especialidad, firma) y el logo de la Clínica Seniors. Las llama construir.py."""
import base64, os, re, sys

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.dirname(AQUI)
HERRAMIENTAS = [('recetario', 'receta'), ('laboratorio', 'laboratorio'), ('ecg', 'ecg'),
                ('recomendaciones', 'recomendaciones'), ('constancias', 'constancia')]

# Datos del médico que entró: los lee de la app de la clínica (misma pestaña) o de lo guardado.
CABECERA = r'''<script>
(function(){
  var yo=null;
  try{ if(window.parent && window.parent!==window && window.parent.clinYo) yo=window.parent.clinYo(); }catch(e){}
  if(!yo){ try{ var s=JSON.parse(sessionStorage.getItem('clin_sesion')||localStorage.getItem('clin_sesion_recordada')||'null');
    var F=JSON.parse(localStorage.getItem('clin_emr_v1')||'null'); if(s&&F&&F.medicos) yo=F.medicos[s.id]||null; }catch(e){} }
  yo=yo||{};
  window.CM={ nombre:yo.nombre||'Clínica Seniors', minsa:yo.codigo||'', tel:yo.tel||'(505) 2222-3467', correo:yo.correo||'',
    esp:[yo.especialidad,yo.subespecialidad].filter(Boolean).join(' · '), firma:(yo.firma&&yo.firma.src)?yo.firma:null,
    esJulio:/\bjulio\b.*\bbarrantes\b/i.test(yo.nombre||'') };
})();
var CL_LOGO='data:image/jpeg;base64,__LOGO__';
var CM_BLANCO='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=';
/* Logo y frase: los del Dr. Julio (B.) SOLO en su usuario; los demás, logo Seniors y "Un nuevo concepto en salud" */
CM.lema = CM.esJulio? 'Medicina sencilla para tu salud y tu azúcar.' : 'Un nuevo concepto en salud';
function CM_PROPIO(){ return CM.esJulio && typeof LOGO_IMG_B64!=='undefined'; }
function CM_LOGO(){ return CM_PROPIO()? LOGO_IMG_B64 : CL_LOGO; }
function CM_LOGO_T(){ return CM_PROPIO()? 'PNG' : 'JPEG'; }
function CM_LOGO_AR(){ return CM_PROPIO()? (324/854) : (260/700); }
function CM_FIRMA(){ return CM.firma? CM.firma.src : (CM.esJulio && typeof SIG_B64!=='undefined')? SIG_B64 : CM_BLANCO; }
function CM_FIRMA_T(){ var s=CM_FIRMA(); return s.indexOf('image/png')>0? 'PNG' : 'JPEG'; }
function CM_FIRMA_AR(){ return CM.firma? (CM.firma.h/CM.firma.w) : (383/1170); }
function CM_SUB(){ return (CM.esp||'Clínica Seniors')+(CM.minsa?' · Cód. MINSA: '+CM.minsa:''); }
function CM_LINEA(sep){ return [!CM.esJulio&&CM.esp, CM.correo, 'Tel: '+CM.tel, CM.minsa&&('Cod. MINSA: '+CM.minsa)].filter(Boolean).join(sep); }
function CM_LINEA2(){ return CM.nombre+(CM.esp&&!CM.esJulio?' · '+CM.esp:'')+(CM.minsa?' · Cód. MINSA '+CM.minsa:''); }
document.addEventListener('DOMContentLoaded',function(){
  document.querySelectorAll('[data-cm=nombre]').forEach(function(e){ e.textContent=CM.nombre; });
  document.querySelectorAll('[data-cm=linea2]').forEach(function(e){ e.textContent=CM_LINEA2(); });
  document.querySelectorAll('[data-cm=sub]').forEach(function(e){ e.textContent=CM.esJulio? CM.lema : [CM.esp, CM.lema].filter(Boolean).join(' · '); });
  document.querySelectorAll('img[data-cm=logo]').forEach(function(e){ if(CM_PROPIO()) e.src='data:image/png;base64,'+LOGO_IMG_B64; });
});
/* el expediente abierto llena solo los datos del paciente */
window.cmPrefill=function(forzar){
  var p=null; try{ var w=window.parent; if(w && w!==window && w.clinPacienteActual) p=w.clinPacienteActual(); }catch(e){}
  if(!p) return;
  var poner=function(ids,v){ if(!v) return; ids.forEach(function(id){ var el=document.getElementById(id); if(el && (forzar || !el.value)){ el.value=v; el.dispatchEvent(new Event('input',{bubbles:true})); el.dispatchEvent(new Event('change',{bubbles:true})); } }); };
  poner(['pName','eName','rName','p_nombre'], p.nombre);
  poner(['pAgeType','p_edad'], p.edad); poner(['eEdad'], p.edad? p.edad+' años' : '');
  poner(['p_cedula'], p.cedula);
};
document.addEventListener('DOMContentLoaded',function(){ setTimeout(window.cmPrefill,300); });
/* cada PDF que se genera también se guarda en el expediente del paciente elegido */
document.addEventListener('DOMContentLoaded',function(){
  try{ var J=window.jspdf&&window.jspdf.jsPDF; if(J && !J.__cm){
    var envolver=function(){ var d=Object.create(J.prototype); var r=J.apply(d, arguments); d=(r&&typeof r==='object')? r : d; var s=d.save;
      d.save=function(n){ try{ var w=window.parent; if(w && w!==window && w.clinGuardarDocumento) w.clinGuardarDocumento(d.output('datauristring'), n||'documento.pdf', document.title.split(' — ')[0]); }catch(e){} return s.apply(d, arguments); };
      return d; };
    Object.keys(J).forEach(function(k){ envolver[k]=J[k]; }); envolver.prototype=J.prototype; envolver.API=J.API; envolver.__cm=1;
    window.jspdf.jsPDF=envolver; } }catch(e){}
});
</script>
'''

def construir_una(origen, destino, logo_b64):
    h = open(os.path.join(RAIZ, 'apps', origen + '.html'), encoding='utf-8').read()
    avisos = []
    def r(viejo, nuevo, minimo=1):
        nonlocal h
        n = h.count(viejo)
        if n < minimo: avisos.append(f'{origen}: no se encontró {viejo[:70]!r}')
        h = h.replace(viejo, nuevo)
    # nombre de la página y manifiestos del consultorio personal
    h = re.sub(r'<title>([^<]*?) — Dr\. Julio Barrantes</title>', r'<title>\1 — Clínica Seniors</title>', h)
    h = re.sub(r'<script>\s*\(function\(\)\{\s*var path = location\.pathname.*?</script>\n?', '', h, flags=re.S)
    # textos del médico en los PDF
    r("'drjuliobarrantesduarte@gmail.com   •   Tel: 8588-2998   •   Cod. MINSA: 74679'", "CM_LINEA('   •   ')", 0)
    r("'drjuliobarrantesduarte@gmail.com  ·  Tel: 8588-2998  ·  Cod. MINSA: 74679'", "CM_LINEA('  ·  ')", 0)
    r("'Médico General · Cód. MINSA: 74679'", 'CM_SUB()', 0)
    r("'Tel: 8588-2998'", "('Tel: '+CM.tel)", 0)
    h = re.sub(r"const MED = \{ email:'[^']*', tel:'[^']*', minsa:'[^']*',\s*nombre:'[^']*', tagline:'[^']*' \};",
               "const MED = { email:CM.correo, tel:CM.tel, minsa:CM.minsa, nombre:CM.nombre, tagline:CM.lema };", h)
    r("'Firma y sello · Cód. MINSA 74679'", "('Firma y sello'+(CM.minsa?' · Cód. MINSA '+CM.minsa:''))", 0)
    r("\\nDr. Julio Barrantes\\nCód. MINSA 74679</div>`", "\\n${esc(CM.nombre)}${CM.minsa?'\\nCód. MINSA '+esc(CM.minsa):''}</div>`", 0)
    r("'Dr. Julio Barrantes'", 'CM.nombre', 0)
    r('asistió a consulta médica en este consultorio', 'asistió a consulta médica en la Clínica Seniors', 0)
    r("const PREAMBULO = 'El suscrito, Dr. Julio Barrantes, Médico y Cirujano, con Código Sanitario MINSA No. 74679, por este medio HACE CONSTAR que:';",
      "const PREAMBULO = 'El/la suscrito(a), '+CM.nombre+', '+(CM.esp||'Médico y Cirujano')+(CM.minsa?', con Código Sanitario MINSA No. '+CM.minsa:'')+', por este medio HACE CONSTAR que:';", 0)
    h = re.sub(r"const MED = \{ email:'[^']*', tel:'[^']*', minsa:'[^']*',\s*nombre:'[^']*', tagline:'[^']*' \};",
               "const MED = { email:CM.correo, tel:CM.tel, minsa:CM.minsa, nombre:CM.nombre, tagline:CM.lema };", h)
    # la clínica no indica a qué laboratorio o centro de imagen ir
    if origen == 'laboratorio':
        h, n1 = re.subn(r'    <div style="[^"]*">📍 ¿Dónde realizarlo\?.*?(?=    <textarea id="pIndic")', '', h, flags=re.S)
        h, n2 = re.subn(r'function insertLugar\(n\)\{.*?\n\}\n', '', h, flags=re.S)
        assert n1 == 1 and n2 == 1, 'lugar de laboratorio'
    # textos en pantalla
    h = h.replace('<h1>Dr. Julio Barrantes</h1>', '<h1 data-cm="nombre">Clínica Seniors</h1>')
    h = re.sub(r'<(p|small)>Dr\. Julio Barrantes · Cód\. MINSA 74679</\1>', r'<\1 data-cm="linea2"></\1>', h)
    # logo de la clínica y firma del médico
    h = re.sub(r"LOGO_IMG_B64\s*,\s*'PNG'", "CM_LOGO(),CM_LOGO_T()", h)
    h = h.replace('(324/854)', 'CM_LOGO_AR()')
    # logo del consultorio personal pegado en el encabezado de la página → logo de la clínica
    h = re.sub(r'<img src="(?:data:image/png;base64,)?iVBOR[A-Za-z0-9+/=]{20000,}"', '<img src="logo.jpg" data-cm="logo"', h)
    # frase del consultorio personal → especialidad del médico que entró
    h = h.replace('<p>Medicina sencilla para tu salud y tu azúcar.</p>', '<p data-cm="sub">Clínica Seniors</p>')
    h = h.replace("'Medicina sencilla para tu salud y tu azúcar.'", "CM.lema")
    h = h.replace("document.getElementById('brandLogo').src = LOGO_IMG_B64;", "document.getElementById('brandLogo').src = CM_PROPIO()? 'data:image/png;base64,'+LOGO_IMG_B64 : 'logo.jpg';")
    h = re.sub(r"SIG_B64\s*,\s*'PNG'", 'CM_FIRMA(),CM_FIRMA_T()', h)
    h = h.replace('(383/1170)', 'CM_FIRMA_AR()')
    # botón actualizar y colores de la clínica
    h = h.replace('data-cache="drjulio-"', 'data-cache="clinica-"')
    for verde, azul in [('#0c3d3d','#082c55'), ('#0f4c4c','#0b3a6e'), ('#1c7373','#1f5fa8'), ('#5fa8a3','#6a9fd4'), ('15,76,76','11,58,110'), ('28,115,115','31,95,168')]:
        h = h.replace(verde, azul)
    # los datos del médico se agregan AL FINAL, para que los reemplazos de arriba no los toquen
    h = h.replace('<head>', '<head>\n' + CABECERA.replace('__LOGO__', logo_b64), 1)
    # ¿quedó algo del consultorio personal?
    for resto in ['Julio Barrantes', '74679', '8588-2998', 'drjuliobarrantes', 'Medicina sencilla']:
        for ln in h.splitlines():
            if resto in ln and 'julio barrantes/i' not in ln and 'CM.lema' not in ln and len(ln) < 2000:
                avisos.append(f'{origen}: quedó {resto!r} → {ln.strip()[:110]}')
    open(os.path.join(destino, destino_nombre(origen)), 'w', encoding='utf-8').write(h)
    return avisos

def destino_nombre(origen):
    return dict(HERRAMIENTAS)[origen] + '.html'

def construir(destinos):
    logo_b64 = base64.b64encode(open(os.path.join(AQUI, 'logo.jpg'), 'rb').read()).decode()
    avisos = []
    for d in destinos:
        os.makedirs(d, exist_ok=True)
        for origen, _ in HERRAMIENTAS:
            avisos += construir_una(origen, d, logo_b64)
    for a in sorted(set(avisos)):
        print('AVISO herramientas:', a)
    print('Herramientas listas:', ', '.join(n for _, n in HERRAMIENTAS))

if __name__ == '__main__':
    construir([AQUI] + sys.argv[1:])
