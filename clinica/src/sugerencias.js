/* ================= SUGERENCIAS DE LOS CAMPOS DE LA VALORACIÓN =================
   Cada campo de texto muestra una lista para elegir, pero siempre se puede escribir libre.
   Clave: 'especialidad.campo'. Si un campo no está aquí, la lista sale de su ejemplo (placeholder). */
const SUG = {
  // EKG
  'ekg.onda_p':['Normal','P pulmonar (picuda en DII)','P mitral (bífida)','Ausente (fibrilación auricular)','Ondas F (flutter)'],
  'ekg.st_der':['DII, DIII, aVF (inferior)','V1–V4 (anterior)','V1–V2 (septal)','DI, aVL, V5–V6 (lateral)','V7–V9 (posterior)','Difuso'],
  'ekg.onda_t':['Normal','Invertida','Picuda (hiperpotasemia)','Aplanada','Bifásica'],
  'ekg.hipertrofia':['Ninguna','Hipertrofia ventricular izquierda','Hipertrofia ventricular derecha','Crecimiento auricular izquierdo','Crecimiento auricular derecho'],
  'ekg.isquemia':['Sin datos de isquemia','Isquemia subepicárdica (T invertidas)','Lesión subepicárdica (elevación ST)','Lesión subendocárdica (descenso ST)','Necrosis antigua (ondas Q)'],
  'ekg.arritmias':['Ninguna','Extrasístoles auriculares aisladas','Extrasístoles ventriculares aisladas','Bigeminismo ventricular','Taquicardia sinusal','Bradicardia sinusal'],
  // Medicina general
  'general.riesgos':['Ninguno','Tabaquismo','Alcohol','Sedentarismo','Obesidad','Hipertensión','Diabetes','Dislipidemia','Antecedente familiar cardiovascular'],
  'general.tamizajes':['Al día','Pendiente glucosa y lípidos','Pendiente Papanicolaou','Pendiente mamografía','Pendiente PSA','Pendiente tamizaje de colon'],
  'general.vacunas':['Esquema completo','Influenza pendiente','Neumococo pendiente','COVID-19 pendiente','Td pendiente','Hepatitis B pendiente'],
  'general.referencias':['No requiere','Control en 1 mes','Control en 3 meses','Referido a especialista','Referido a hospital'],
  // Medicina interna
  'interna.hta':['Controlada, en metas','No controlada','Mala adherencia al tratamiento','Recién diagnosticada','Ajuste de tratamiento'],
  'interna.dm':['Controlada (HbA1c en meta)','No controlada','Con complicaciones microvasculares','Con complicaciones macrovasculares','Recién diagnosticada'],
  'interna.lipidos':['En meta de LDL','LDL fuera de meta','Hipertrigliceridemia','Sin perfil reciente'],
  'interna.renal':['Normal','ERC estadio 2','ERC estadio 3a','ERC estadio 3b','ERC estadio 4','ERC estadio 5'],
  'interna.polifarmacia':['Sin interacciones relevantes','Interacciones revisadas y ajustadas','Se suspendieron fármacos','Pendiente revisar'],
  // Geriatría
  'geriatria.katz':['A — independiente en todo','B','C','D','E','F','G — dependiente en todo'],
  'geriatria.cognicion':['Normal','Deterioro cognitivo leve','Demencia leve','Demencia moderada','Demencia severa'],
  'geriatria.mna':['Estado nutricional normal (24–30)','Riesgo de desnutrición (17–23.5)','Desnutrición (<17)'],
  'geriatria.caidas':['Sin caídas','1 caída en el último año','2 o más caídas','Riesgo alto de caídas (TUG >12 s)','Usa bastón / andadera'],
  'geriatria.polifarmacia':['Sin polifarmacia','Polifarmacia (5 o más fármacos)','Criterios Beers presentes','Se ajustó tratamiento (STOPP-START)'],
  'geriatria.continencia':['Continente','Incontinencia urinaria de urgencia','Incontinencia urinaria de esfuerzo','Incontinencia mixta','Incontinencia fecal','Usa pañal'],
  'geriatria.sensorial':['Visión y audición normales','Disminución visual','Disminución auditiva','Usa lentes','Usa audífonos'],
  'geriatria.social':['Vive con familia, buena red de apoyo','Vive solo(a)','Cuidador principal identificado','Sobrecarga del cuidador','Red de apoyo insuficiente'],
  'geriatria.voluntades':['No conversadas','Conversadas con la familia','Documentadas','No desea reanimación'],
  // Diabetes
  'diabetes.automonitoreo':['No se monitorea','Glucómetro 1 vez al día','Glucómetro 2–3 veces al día','Glucómetro 4 o más veces al día','Sensor continuo (CGM)','Glucosas en meta','Glucosas fuera de meta'],
  'diabetes.hipos':['Ninguna','Leves, ocasionales (menos de 1 por semana)','Frecuentes (1 o más por semana)','Nocturnas','Severas (necesitó ayuda de otra persona)','No percibe síntomas (hipoglucemia inadvertida)'],
  'diabetes.insulina':['No usa insulina','Basal (NPH o glargina) 1 vez al día','Basal 2 veces al día','Basal-bolo','Premezclada 70/30','Bomba de insulina'],
  'diabetes.monofilamento':['Sensibilidad conservada','Sensibilidad disminuida','Sensibilidad ausente (pie en riesgo)','Neuropatía periférica'],
  'diabetes.pulsos':['Presentes y simétricos','Disminuidos','Ausentes','Pedio ausente, tibial presente'],
  'diabetes.retina':['Sin retinopatía','Retinopatía no proliferativa leve','Retinopatía no proliferativa moderada','Retinopatía no proliferativa severa','Retinopatía proliferativa','Edema macular','Pendiente valoración por oftalmología'],
  'diabetes.renal':['Normal (TFG >60, sin albuminuria)','Microalbuminuria (30–300 mg/g)','Macroalbuminuria (>300 mg/g)','TFG 45–59','TFG 30–44','TFG <30'],
  'diabetes.tiroides':['Normal','Hipotiroidismo','Hipertiroidismo','Bocio','Nódulo tiroideo','En tratamiento con levotiroxina'],
  // Cardiología
  'cardio.soplos':['Sin soplos','Soplo sistólico','Soplo diastólico','Tercer ruido (S3)','Cuarto ruido (S4)','Frote pericárdico'],
  'cardio.edema':['Sin edema','Edema leve (+)','Edema moderado (++)','Edema severo (+++)','Ingurgitación yugular presente'],
  'cardio.eco':['Normal (FEVI >50 %)','FEVI levemente reducida (41–49 %)','FEVI reducida (≤40 %)','Hipertrofia ventricular izquierda','Valvulopatía','Pendiente'],
  'cardio.esfuerzo':['Normal','Positiva para isquemia','Arritmias en Holter','MAPA: hipertensión no controlada','Pendiente'],
  'cardio.riesgo':['Bajo','Moderado','Alto','Muy alto'],
  // Neumología
  'neumo.espirometria':['Normal','Patrón obstructivo','Patrón restrictivo','Patrón mixto','Respuesta positiva al broncodilatador','Pendiente'],
  'neumo.sat':['Normal en reposo y esfuerzo','Desatura al esfuerzo','Hipoxemia en reposo','Usa oxígeno domiciliar'],
  'neumo.imagen':['Normal','Infiltrado','Derrame pleural','Nódulo pulmonar','Fibrosis','Enfisema','Pendiente'],
  // Gastro
  'gastro.higado':['Pruebas hepáticas normales','Transaminasas elevadas','Hígado graso en USG','Cirrosis','Pendiente'],
  // Coloproctología
  'colo.inspeccion':['Normal','Hemorroides externas','Fisura anal','Orificio de fístula','Condilomas','Prolapso'],
  'colo.anoscopia':['Normal','Hemorroides internas grado I','Grado II','Grado III','Grado IV','Pólipo','No realizada'],
  'colo.fisura':['No','Fisura anal aguda','Fisura anal crónica','Fístula perianal','Absceso perianal'],
  // Nefrología
  'nefro.albuminuria':['A1 (normal, <30 mg/g)','A2 (moderada, 30–300 mg/g)','A3 (severa, >300 mg/g)'],
  'nefro.electrolitos':['Normales','Hiperpotasemia','Hipopotasemia','Hiponatremia','Hiperfosfatemia'],
  'nefro.volumen':['Euvolémico','Sobrecarga de volumen','Deshidratación','Edema de miembros inferiores'],
  'nefro.dialisis':['No requiere','Hemodiálisis por fístula','Hemodiálisis por catéter','Diálisis peritoneal','En preparación para diálisis'],
  // Urología
  'uro.prostata':['Normal','Aumentada de tamaño, lisa','Nódulo palpable','Dolorosa','No realizado'],
  'uro.genitales':['Normales','Fimosis','Hidrocele','Varicocele','Lesión'],
  'uro.usg':['Normal','Hiperplasia prostática','Litiasis renal','Residuo posmiccional aumentado','Pendiente'],
  // Reumatología
  'reuma.das28':['Remisión (<2.6)','Actividad baja (2.6–3.2)','Actividad moderada (3.2–5.1)','Actividad alta (>5.1)'],
  'reuma.labs':['Negativos','FR positivo','Anti-CCP positivo','ANA positivo','VSG / PCR elevadas','Pendientes'],
  'reuma.extra':['Ninguna','Nódulos reumatoides','Afectación pulmonar','Ojo seco / boca seca','Vasculitis'],
  // Neurología
  'neuro.pares':['Sin alteraciones','Parálisis facial periférica','Parálisis facial central','Alteración oculomotora','Disartria / disfagia'],
  'neuro.fuerza':['5/5 en las cuatro extremidades','Hemiparesia derecha','Hemiparesia izquierda','Paraparesia','Debilidad proximal'],
  'neuro.tono':['Normal','Hipotonía','Espasticidad','Rigidez','Atrofia muscular'],
  'neuro.reflejos':['Normales (++) y simétricos','Hiperreflexia','Hiporreflexia','Babinski positivo','Clonus'],
  'neuro.sensibilidad':['Conservada','Hipoestesia en guante y calcetín','Nivel sensitivo','Hemihipoestesia'],
  'neuro.coordinacion':['Normal','Dismetría','Disdiadococinesia','Temblor de intención'],
  'neuro.marcha':['Normal','Romberg negativo','Romberg positivo','Marcha atáxica','Marcha parkinsoniana','Marcha en steppage','No deambula'],
  'neuro.meningeos':['Negativos','Rigidez de nuca','Kernig positivo','Brudzinski positivo'],
  'neuro.cognitivo':['Normal','Deterioro cognitivo leve','Demencia','Pendiente'],
  // Salud mental (psiquiatría y psicología)
  'psiquiatria.atencion':['Conservadas','Atención disminuida','Memoria reciente alterada','Memoria remota alterada'],
  'psiquiatria.juicio':['Juicio conservado, buena introspección','Introspección parcial','Sin introspección','Juicio alterado'],
  'psiquiatria.sueno':['Sueño y apetito conservados','Insomnio de inicio','Insomnio de mantenimiento','Hipersomnia','Apetito disminuido','Apetito aumentado'],
  'psiquiatria.otras_escalas':['No aplicadas','HAM-D','HAM-A','YMRS','PANSS','PHQ-9','GAD-7'],
  'psiquiatria.dsm':['Trastorno depresivo mayor','Trastorno de ansiedad generalizada','Trastorno bipolar','Esquizofrenia','Trastorno por consumo de sustancias','Insomnio','Demencia con síntomas conductuales'],
  'psiquiatria.psicoterapia':['No por ahora','Referido a psicología','Ya está en psicoterapia'],
  'psicologia.familia':['Buena red de apoyo','Conflictos familiares','Conflictos de pareja','Duelo reciente','Red de apoyo escasa'],
  'psicologia.laboral':['Sin dificultades','Estrés laboral','Desempleo','Bajo rendimiento escolar','Acoso escolar / laboral'],
  'psicologia.atencion':['Conservadas','Atención disminuida','Olvidos frecuentes'],
  'psicologia.juicio':['Conservado, buena introspección','Introspección parcial','Sin introspección'],
  'psicologia.sueno':['Conservados','Insomnio','Duerme de más','Come menos','Come más'],
  'psicologia.impresion':['Trastorno de ansiedad','Episodio depresivo','Duelo','Estrés agudo','Problemas de pareja / familiares'],
  'psicologia.tareas':['Registro de pensamientos','Técnica de respiración / relajación','Actividades agradables programadas','Higiene del sueño','Lectura recomendada'],
  // Ortopedia y rehabilitación
  'orto.mecanismo':['Caída','Torsión','Golpe directo','Accidente de tránsito','Sobreuso','Sin trauma'],
  'orto.inspeccion':['Sin alteraciones','Edema','Deformidad','Equimosis','Herida'],
  'orto.palpacion':['Sin dolor','Dolor localizado','Crepitación','Aumento de temperatura','Derrame articular'],
  'orto.arcos':['Completos','Limitados por dolor','Limitados por rigidez','Muy limitados'],
  'orto.fuerza':['5/5','4/5','3/5','2/5','1/5','0/5'],
  'orto.nv':['Pulsos, sensibilidad y movilidad conservados','Alteración sensitiva distal','Pulsos disminuidos'],
  'orto.marcha':['Normal','Claudicante','Con muletas','Con andadera','No deambula'],
  'orto.clasificacion':['Esguince grado I','Esguince grado II','Esguince grado III','Fractura no desplazada','Fractura desplazada','Luxación','Tendinitis','Desgarro muscular'],
  'orto.procedimiento':['Ninguno','Férula','Yeso','Vendaje','Infiltración','Reducción','Referido a cirugía'],
  'rehab.arcos':['Completos','Limitados por dolor','Limitados por rigidez'],
  'rehab.fuerza':['5/5','4/5','3/5','2/5','1/5','0/5'],
  'rehab.funcion':['Independiente','Dependencia leve','Dependencia moderada','Dependencia severa','Riesgo de caídas'],
  'rehab.postura':['Normal','Hipercifosis','Hiperlordosis','Escoliosis','Rectificación cervical'],
  'rehab.sesiones':['1 de 10','5 de 10','10 de 10','Indicadas 10 sesiones','Indicadas 20 sesiones'],
  // Nutrición
  'nutricion.actividad':['Sedentario','Actividad ligera','Actividad moderada','Actividad intensa'],
  'nutricion.dx_nut':['Normopeso','Bajo peso','Sobrepeso','Obesidad grado I','Obesidad grado II','Obesidad grado III','Desnutrición','Sarcopenia'],
  'nutricion.metas':['Bajar 5 % del peso','Mantener el peso','Subir de peso','Mejorar control de glucosa','Reducir sal','Aumentar proteína'],
  // Pediatría
  'pedia.percentiles':['Peso y talla normales para la edad','Bajo peso','Talla baja','Sobrepeso','Obesidad'],
  'pedia.desarrollo':['Adecuado para la edad','Retraso del lenguaje','Retraso motor','Pendiente evaluar'],
  'pedia.vacunas':['Completo para la edad','Incompleto','Pendiente revisar tarjeta'],
  'pedia.alimentacion':['Lactancia materna exclusiva','Lactancia mixta','Fórmula','Alimentación complementaria','Dieta familiar','Mal apetito'],
  'pedia.escolar':['Sin problemas','Bajo rendimiento escolar','Problemas de conducta','Dificultad de atención'],
  // Ginecología
  'gineco.gpca':['G0 P0 C0 A0','G1 P1 C0 A0','G2 P2 C0 A0','G2 P1 C1 A0','G3 P2 C1 A0'],
  'gineco.ciclos':['Regulares','Irregulares','Abundantes','Dolorosos (dismenorrea)','Ausentes (amenorrea)','Menopausia'],
  'gineco.anticonceptivo':['Ninguno','Anticonceptivos orales','Inyectable mensual','Inyectable trimestral','DIU','Implante subdérmico','Preservativo','Esterilización'],
  'gineco.pap':['Normal','ASCUS','LSIL','HSIL','VPH positivo','Nunca se lo ha hecho','Pendiente'],
  'gineco.mamas':['Normal','Nódulo palpable','Secreción por pezón','Mamografía BI-RADS 1','Mamografía BI-RADS 2','Mamografía pendiente'],
  'gineco.especuloscopia':['Normal','Leucorrea','Cervicitis','Pólipo cervical','Lesión en cérvix'],
  'gineco.bimanual':['Normal','Útero aumentado de tamaño','Masa anexial','Dolor a la movilización del cérvix'],
  'gineco.usg':['Normal','Miomatosis uterina','Quiste ovárico','Endometrio engrosado','Embarazo intrauterino','Pendiente'],
  'gineco.fcf':['FCF normal, movimientos presentes','Altura uterina acorde','Altura uterina menor a la esperada','Disminución de movimientos'],
  'gineco.climaterio':['Sin síntomas','Bochornos','Sequedad vaginal','Insomnio','En terapia hormonal'],
  // Cirugía y vascular
  'cirugia.herida':['Limpia, bien afrontada','Con signos de infección','Seroma','Dehiscencia','Drenaje funcional'],
  'cirugia.preop':['Completos y normales','Pendientes','Riesgo quirúrgico ASA I','ASA II','ASA III'],
  'vascular.pulsos':['Presentes y simétricos','Disminuidos','Ausentes'],
  'vascular.itb':['Normal (0.9–1.3)','Enfermedad arterial leve (0.7–0.9)','Moderada (0.4–0.7)','Severa (<0.4)','No compresible (>1.3)'],
  'vascular.varices':['C0 sin signos','C1 telangiectasias','C2 várices','C3 edema','C4 cambios de piel','C5 úlcera cicatrizada','C6 úlcera activa'],
  'vascular.ulceras':['Ninguna','Úlcera venosa','Úlcera arterial','Pie diabético','Lesión trófica'],
  // Dermatología
  'derma.distribucion':['Localizada','Generalizada','Simétrica','Zonas expuestas al sol','Pliegues'],
  'derma.morfologia':['Menor de 1 cm','Mayor de 1 cm','Eritematosa','Hiperpigmentada','Bordes regulares','Bordes irregulares'],
  'derma.abcde':['Sin datos de alarma','Asimetría','Bordes irregulares','Varios colores','Diámetro mayor de 6 mm','Evolución / cambio reciente'],
  'derma.dermatoscopia':['Patrón benigno','Patrón sospechoso','No realizada'],
  'derma.anexos':['Normales','Alopecia','Onicomicosis','Uñas distróficas'],
  // Oftalmología
  'oftalmo.av_od':['20/20','20/25','20/30','20/40','20/50','20/70','20/100','20/200','Cuenta dedos','Movimiento de manos','Percibe luz'],
  'oftalmo.av_oi':['20/20','20/25','20/30','20/40','20/50','20/70','20/100','20/200','Cuenta dedos','Movimiento de manos','Percibe luz'],
  'oftalmo.biomicroscopia':['Normal','Catarata','Pterigión','Conjuntivitis','Ojo seco'],
  'oftalmo.fondo':['Normal','Retinopatía diabética','Retinopatía hipertensiva','Excavación papilar aumentada','No valorable'],
  'oftalmo.refraccion':['Emétrope','Miopía','Hipermetropía','Astigmatismo','Presbicia'],
  // ORL
  'orl.otoscopia':['Normal','Tapón de cerumen','Otitis externa','Otitis media','Perforación timpánica'],
  'orl.rinoscopia':['Normal','Desviación septal','Hipertrofia de cornetes','Pólipos nasales','Rinorrea'],
  'orl.orofaringe':['Normal','Amígdalas hipertróficas','Faringitis','Lesión en cavidad oral'],
  'orl.cuello':['Normal','Adenopatías','Nódulo tiroideo','Masa cervical'],
  'orl.audiometria':['Normal','Hipoacusia conductiva','Hipoacusia neurosensorial','Hipoacusia mixta','Pendiente'],
  // Alergia, dolor, odontología
  'alergia.desencadenantes':['Polvo / ácaros','Polen','Mascotas','Alimentos','Medicamentos','Picaduras','Frío','No identificados'],
  'alergia.pruebas':['Negativas','Positivas a ácaros','Positivas a alimentos','IgE total elevada','Pendientes'],
  'alergia.inmunoterapia':['No','En inmunoterapia subcutánea','En inmunoterapia sublingual'],
  'dolor.localizacion':['Columna lumbar','Columna cervical','Rodilla','Hombro','Cabeza','Abdomen','Generalizado','Irradiado a miembro inferior'],
  'dolor.interferencia':['No interfiere','Interfiere leve','Interfiere moderado','Interfiere severo','No duerme por el dolor'],
  'dolor.opioides':['No usa','Paracetamol','AINE','Tramadol','Morfina','Oxicodona'],
  'dolor.procedimiento':['Ninguno','Bloqueo epidural','Bloqueo de nervio periférico','Infiltración articular','Radiofrecuencia'],
  'odonto.higiene':['Buena','Regular','Mala','Placa abundante'],
  'odonto.periodonto':['Sano','Gingivitis','Periodontitis','Recesión gingival'],
  'odonto.atm':['Normal','Chasquido','Dolor','Bruxismo','Maloclusión'],
  // Oncología y radiología
  'onco.histologia':['Adenocarcinoma','Carcinoma escamoso','Carcinoma ductal','Linfoma','Sarcoma','Pendiente'],
  'radiologia.tecnica':['Simple','Con contraste','Doppler','Sin contraste'],
  'radiologia.comparacion':['Sin estudios previos','Sin cambios','Mejoría','Progresión'],
  'radiologia.birads':['BI-RADS 0','BI-RADS 1','BI-RADS 2','BI-RADS 3','BI-RADS 4','BI-RADS 5','TI-RADS 1','TI-RADS 2','TI-RADS 3','TI-RADS 4','TI-RADS 5'],
  'radiologia.recomendaciones':['Control en 6 meses','Control en 1 año','Correlación clínica','Biopsia','Estudio complementario'],
  'enfermeria.procedimiento':['Toma de signos vitales','Aplicación de inyección','Curación','Glucometría','Nebulización','Retiro de puntos','Electrocardiograma'],
  // listas con códigos: con su significado
  'diabetes.wagner':['Sin úlcera','Grado 0 — pie en riesgo, sin úlcera abierta','Grado 1 — úlcera superficial','Grado 2 — úlcera profunda (llega a tendón o cápsula)','Grado 3 — úlcera profunda con absceso u osteomielitis','Grado 4 — gangrena localizada (dedos, talón)','Grado 5 — gangrena de todo el pie'],
  'cardio.nyha':['I — sin síntomas con la actividad diaria','II — síntomas con esfuerzos moderados','III — síntomas con esfuerzos leves','IV — síntomas en reposo'],
  'cardio.ccs':['Sin angina','I — angina solo con esfuerzo intenso','II — angina al subir escaleras o caminar rápido','III — angina al caminar 1–2 cuadras','IV — angina en reposo o con mínimo esfuerzo'],
  'colo.hemorroides':['No','Grado I — no salen','Grado II — salen y vuelven solas','Grado III — salen y hay que meterlas con la mano','Grado IV — quedan afuera siempre','Externas'],
  'nefro.erc':['G1 — TFG ≥90 (normal)','G2 — TFG 60–89','G3a — TFG 45–59','G3b — TFG 30–44','G4 — TFG 15–29','G5 — TFG <15','G5D — en diálisis'],
  'cirugia.asa':['ASA I — sano','ASA II — enfermedad leve controlada','ASA III — enfermedad severa','ASA IV — enfermedad severa con riesgo de muerte','ASA V — moribundo'],
  'onco.ecog':['0 — actividad normal','1 — síntomas, hace trabajos ligeros','2 — en cama menos de la mitad del día','3 — en cama más de la mitad del día','4 — en cama todo el día'],
  'geriatria.fragilidad':['Robusto — sin criterios','Prefrágil — 1 o 2 criterios','Frágil — 3 o más criterios'],
  'ekg.bloqueo':['Ninguno','BAV 1° grado — PR largo','BAV 2° Mobitz I — PR se alarga hasta que falta un latido','BAV 2° Mobitz II — faltan latidos sin aviso','BAV 3° grado — bloqueo completo','BRDHH — bloqueo de rama derecha','BRIHH — bloqueo de rama izquierda','Hemibloqueo anterior izquierdo','Hemibloqueo posterior izquierdo'],
  'enfermeria.educacion':['Uso de insulina','Cuidado de pies','Dieta','Toma de medicamentos','Cuidado de heridas','Signos de alarma']
};
function sugerenciasDe(k, c){
  if(SUG[k+'.'+c.k]) return SUG[k+'.'+c.k];
  if(c.t==='sel' && c.o) return c.o;
  if(!c.ph) return null;
  const t=String(c.ph).replace(/^Ej:\s*/,'').replace(/…$/,'');
  const l=t.split(/\s*[\/,;]\s*/).map(x=>x.trim()).filter(x=>x && x.length<60);
  return l.length>1 ? l : null;
}
(function(){ const st=document.createElement('style');
  st.textContent='input.con-lista{padding-right:30px;background-image:url("data:image/svg+xml;utf8,<svg xmlns=%27http://www.w3.org/2000/svg%27 width=%2712%27 height=%2712%27 viewBox=%270 0 12 12%27><path d=%27M2 4l4 4 4-4%27 fill=%27none%27 stroke=%27%23556%27 stroke-width=%271.6%27/></svg>");background-repeat:no-repeat;background-position:right 10px center}';
  document.head.appendChild(st); })();
