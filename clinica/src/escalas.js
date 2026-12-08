/* ================= ESCALAS Y CUESTIONARIOS POR ESPECIALIDAD =================
   Cada escala calcula su puntaje sola y se puede agregar a la consulta abierta.
   e: especialidades (claves de PLANTILLAS) donde aparece primero. */
const FREC4=[['Nunca',0],['Varios días',1],['Más de la mitad de los días',2],['Casi todos los días',3]];
const SINO=[['No',0],['Sí',1]];
const ESCALAS=[
 {id:'phq9', n:'PHQ-9 — Depresión', e:['psicologia','psiquiatria','general','interna','geriatria'], d:'En las últimas 2 semanas, ¿con qué frecuencia le han molestado…?', o:FREC4, q:[
  'Poco interés o placer en hacer cosas','Se ha sentido decaído(a), deprimido(a) o sin esperanzas','Dificultad para dormir o permanecer dormido(a), o ha dormido demasiado',
  'Se ha sentido cansado(a) o con poca energía','Sin apetito o ha comido en exceso','Se ha sentido mal consigo mismo(a), que es un fracaso o que ha quedado mal con su familia',
  'Dificultad para concentrarse (leer, ver televisión)','Se ha movido o hablado tan lento que otros lo notaron, o lo contrario: muy inquieto(a)',
  'Pensamientos de que estaría mejor muerto(a) o de lastimarse de alguna manera'],
  r:(t,v)=>(t<5?'Depresión mínima':t<10?'Depresión leve':t<15?'Depresión moderada':t<20?'Depresión moderadamente severa':'Depresión severa')+(v[8]>0?' · ⚠ Ítem 9 positivo: evaluar riesgo suicida (C-SSRS)':'')},
 {id:'gad7', n:'GAD-7 — Ansiedad', e:['psicologia','psiquiatria','general','interna'], d:'En las últimas 2 semanas, ¿con qué frecuencia le han molestado…?', o:FREC4, q:[
  'Sentirse nervioso(a), ansioso(a) o con los nervios de punta','No poder parar o controlar la preocupación','Preocuparse demasiado por diferentes cosas',
  'Dificultad para relajarse','Estar tan inquieto(a) que es difícil quedarse quieto(a)','Molestarse o irritarse fácilmente','Sentir miedo de que algo terrible pueda pasar'],
  r:t=>t<5?'Ansiedad mínima':t<10?'Ansiedad leve':t<15?'Ansiedad moderada':'Ansiedad severa'},
 {id:'asrs', n:'ASRS v1.1 — TDAH en adultos (cribado OMS)', e:['psiquiatria','psicologia'], d:'En los últimos 6 meses, ¿con qué frecuencia…?',
  o:[['Nunca',0],['Rara vez',1],['Algunas veces',2],['Con frecuencia',3],['Muy frecuentemente',4]], q:[
  'Tiene dificultad para acabar los detalles finales de un proyecto, una vez hechas las partes difíciles','Tiene dificultad para tener las cosas en orden en una tarea que requiere organización',
  'Tiene problemas para recordar citas u obligaciones','Evita o retrasa empezar una tarea que requiere mucha concentración',
  'Mueve o retuerce manos o pies cuando tiene que estar sentado mucho tiempo','Se siente demasiado activo(a), impulsado(a) a hacer cosas, como si lo moviera un motor'],
  total:v=>v.filter((x,i)=>x>=(i<3?2:3)).length, unidad:'respuestas en zona de riesgo (de 6)',
  r:t=>t>=4?'Cribado POSITIVO: síntomas muy consistentes con TDAH del adulto. Completar evaluación diagnóstica (DSM-5).':'Cribado negativo'},
 {id:'snap', n:'SNAP-IV — TDAH en niños y adolescentes (padres / maestros)', e:['psiquiatria','psicologia','pedia','neuro'],
  o:[['Nada',0],['Un poco',1],['Bastante',2],['Mucho',3]], q:[
  'No presta atención a los detalles o comete errores por descuido','Tiene dificultad para mantener la atención en tareas o juegos','Parece no escuchar cuando se le habla directamente',
  'No sigue instrucciones y no termina tareas','Tiene dificultad para organizar tareas y actividades','Evita tareas que requieren esfuerzo mental sostenido',
  'Pierde cosas necesarias para sus tareas','Se distrae fácilmente con estímulos externos','Es olvidadizo(a) en las actividades diarias',
  'Mueve en exceso manos o pies o se retuerce en el asiento','Se levanta del asiento cuando debería estar sentado(a)','Corre o trepa en situaciones inapropiadas',
  'Tiene dificultad para jugar o hacer actividades en silencio','Está "en marcha", como impulsado(a) por un motor','Habla en exceso',
  'Responde antes de que se termine la pregunta','Tiene dificultad para esperar su turno','Interrumpe o se entromete en conversaciones o juegos'],
  total:v=>v.filter(x=>x>=2).length, unidad:'síntomas presentes (Bastante o Mucho)',
  r:(t,v)=>{ const ina=v.slice(0,9).filter(x=>x>=2).length, hip=v.slice(9).filter(x=>x>=2).length;
    const p=[ina>=6&&'inatento', hip>=6&&'hiperactivo-impulsivo'].filter(Boolean);
    return `Inatención: ${ina}/9 · Hiperactividad-impulsividad: ${hip}/9 → `+(p.length===2?'compatible con presentación COMBINADA':p.length?'compatible con presentación predominantemente '+p[0]:'no alcanza 6 síntomas en ningún dominio')+' (corte 6 síntomas; 5 si tiene 17 años o más). Confirmar con criterios DSM-5 en 2 ambientes.'; }},
 {id:'cssrs', n:'C-SSRS — Riesgo suicida (cribado Columbia)', e:['psiquiatria','psicologia','general'], o:SINO, q:[
  '¿Ha deseado estar muerto(a) o poder dormirse y no despertar? (último mes)','¿Ha tenido realmente pensamientos de suicidarse? (último mes)',
  '¿Ha pensado en cómo podría hacerlo? (último mes)','¿Ha tenido alguna intención de actuar sobre esos pensamientos? (último mes)',
  '¿Ha planeado los detalles de cómo suicidarse y tiene intención de llevarlo a cabo? (último mes)','¿Ha hecho, empezado a hacer o preparado algo para terminar con su vida? (últimos 3 meses)'],
  r:(t,v)=>(v[3]||v[4]||v[5])?'🔴 RIESGO ALTO: no dejar solo(a), valoración psiquiátrica inmediata / emergencia':v[2]?'🟠 Riesgo MODERADO: valoración psiquiátrica pronta y plan de seguridad':(v[0]||v[1])?'🟡 Riesgo BAJO: plan de seguridad y seguimiento':'Sin riesgo identificado'},
 {id:'auditc', n:'AUDIT-C — Consumo de alcohol', e:['psiquiatria','psicologia','general','interna'], q2:[
  ['¿Con qué frecuencia consume alguna bebida alcohólica?',[['Nunca',0],['1 vez al mes o menos',1],['2 a 4 veces al mes',2],['2 a 3 veces por semana',3],['4 o más veces por semana',4]]],
  ['¿Cuántas bebidas toma en un día típico de consumo?',[['1 o 2',0],['3 o 4',1],['5 o 6',2],['7 a 9',3],['10 o más',4]]],
  ['¿Con qué frecuencia toma 6 o más bebidas en una sola ocasión?',[['Nunca',0],['Menos de 1 vez al mes',1],['Mensualmente',2],['Semanalmente',3],['A diario o casi',4]]]],
  r:t=>t>=4?'POSITIVO (≥4 hombres / ≥3 mujeres): consumo de riesgo, aplicar AUDIT completo e intervención breve':t===3?'Positivo en mujeres (≥3): consumo de riesgo':'Negativo'},
 {id:'gds', n:'GDS-15 Yesavage — Depresión geriátrica', e:['geriatria','psiquiatria','psicologia','interna'], o:[['Sí',1],['No',0]], inv:[0,4,6,10,12], q:[
  '¿Está básicamente satisfecho(a) con su vida?','¿Ha renunciado a muchas de sus actividades e intereses?','¿Siente que su vida está vacía?','¿Se aburre a menudo?',
  '¿Está de buen humor la mayor parte del tiempo?','¿Tiene miedo de que algo malo le vaya a pasar?','¿Se siente feliz la mayor parte del tiempo?','¿Se siente a menudo desamparado(a)?',
  '¿Prefiere quedarse en casa en vez de salir y hacer cosas nuevas?','¿Siente que tiene más problemas de memoria que la mayoría?','¿Piensa que es maravilloso estar vivo(a)?',
  '¿Se siente inútil tal como está ahora?','¿Se siente lleno(a) de energía?','¿Siente que su situación es desesperada?','¿Cree que la mayoría de la gente está mejor que usted?'],
  r:t=>t<5?'Normal':t<9?'Depresión leve':t<12?'Depresión moderada':'Depresión severa'},
 {id:'minicog', n:'Mini-Cog — Deterioro cognitivo', e:['geriatria','neuro','interna'], q2:[
  ['Palabras recordadas (de 3)',[['0',0],['1',1],['2',2],['3',3]]],['Dibujo del reloj',[['Anormal',0],['Normal (números y manecillas correctas)',2]]]],
  r:t=>t<3?'Cribado POSITIVO para deterioro cognitivo: evaluar con MoCA y estudio de demencia':'Cribado negativo'},
 {id:'barthel', n:'Índice de Barthel — Actividades básicas', e:['geriatria','rehab','neuro','orto'], q2:[
  ['Comer',[['Independiente',10],['Necesita ayuda',5],['Dependiente',0]]],['Bañarse',[['Independiente',5],['Dependiente',0]]],
  ['Vestirse',[['Independiente',10],['Necesita ayuda',5],['Dependiente',0]]],['Arreglarse (aseo personal)',[['Independiente',5],['Dependiente',0]]],
  ['Deposiciones',[['Continente',10],['Accidente ocasional',5],['Incontinente',0]]],['Micción',[['Continente',10],['Accidente ocasional',5],['Incontinente',0]]],
  ['Uso del inodoro',[['Independiente',10],['Necesita ayuda',5],['Dependiente',0]]],['Trasladarse sillón–cama',[['Independiente',15],['Mínima ayuda',10],['Gran ayuda',5],['Dependiente',0]]],
  ['Deambular',[['Independiente 50 m',15],['Con ayuda 50 m',10],['Independiente en silla de ruedas',5],['Inmóvil',0]]],['Subir y bajar escaleras',[['Independiente',10],['Necesita ayuda',5],['Incapaz',0]]]],
  r:t=>t===100?'Independiente':t>=60?'Dependencia leve':t>=40?'Dependencia moderada':t>=20?'Dependencia severa':'Dependencia total'},
 {id:'lawton', n:'Lawton y Brody — Actividades instrumentales', e:['geriatria','rehab'], o:[['Lo hace solo(a)',1],['Necesita ayuda / no lo hace',0]], q:[
  'Usar el teléfono','Hacer compras','Preparar la comida','Cuidado de la casa','Lavar la ropa','Usar transporte','Manejar sus medicamentos','Manejar su dinero'],
  r:t=>t===8?'Independiente en actividades instrumentales':t>=6?'Dependencia leve':t>=4?'Dependencia moderada':'Dependencia severa'},
 {id:'mnasf', n:'MNA-SF — Estado nutricional (adulto mayor)', e:['geriatria','nutricion'], q2:[
  ['¿Perdió el apetito o comió menos en los últimos 3 meses?',[['Disminución severa',0],['Disminución moderada',1],['Sin disminución',2]]],
  ['Pérdida de peso en los últimos 3 meses',[['Más de 3 kg',0],['No sabe',1],['Entre 1 y 3 kg',2],['Sin pérdida',3]]],
  ['Movilidad',[['En cama o sillón',0],['Se levanta pero no sale de casa',1],['Sale de casa',2]]],
  ['Estrés psicológico o enfermedad aguda en 3 meses',[['Sí',0],['No',2]]],
  ['Problemas neuropsicológicos',[['Demencia o depresión grave',0],['Demencia leve',1],['Sin problemas',2]]],
  ['IMC',[['Menor de 19',0],['19 a 21',1],['21 a 23',2],['23 o más',3]]]],
  r:t=>t>=12?'Estado nutricional normal':t>=8?'En riesgo de malnutrición':'Malnutrición'},
 {id:'frail', n:'FRAIL — Fragilidad', e:['geriatria','interna'], o:SINO, q:[
  'Fatiga: se siente cansado(a) la mayor parte del tiempo','Resistencia: no puede subir 10 escalones sin descansar','Deambulación: no puede caminar una cuadra',
  'Enfermedades: tiene más de 5','Pérdida de peso mayor de 5 % en el último año'],
  r:t=>t===0?'Robusto':t<3?'Prefrágil':'Frágil'},
 {id:'findrisc', n:'FINDRISC — Riesgo de diabetes a 10 años', e:['diabetes','interna','general','nutricion'], q2:[
  ['Edad',[['Menos de 45',0],['45 a 54',2],['55 a 64',3],['Más de 64',4]]],['IMC',[['Menos de 25',0],['25 a 30',1],['Más de 30',3]]],
  ['Cintura',[['H <94 / M <80 cm',0],['H 94–102 / M 80–88 cm',3],['H >102 / M >88 cm',4]]],['30 min de actividad física diaria',[['Sí',0],['No',2]]],
  ['Come frutas o verduras todos los días',[['Sí',0],['No',1]]],['Toma medicamentos para la presión',[['No',0],['Sí',2]]],
  ['Alguna vez le encontraron la glucosa alta',[['No',0],['Sí',5]]],['Familiares con diabetes',[['No',0],['Abuelos, tíos o primos',3],['Padres, hermanos o hijos',5]]]],
  r:t=>t<7?'Riesgo bajo (≈1 %)':t<12?'Ligeramente elevado (≈4 %)':t<15?'Moderado (≈17 %)':t<=20?'Alto (≈33 %)':'Muy alto (≈50 %)'},
 {id:'chads', n:'CHA₂DS₂-VASc — Riesgo de ACV en fibrilación auricular', e:['cardio','interna','general','neuro'], q2:[
  ['Insuficiencia cardíaca',[['No',0],['Sí',1]]],['Hipertensión',[['No',0],['Sí',1]]],['Edad',[['Menos de 65',0],['65 a 74',1],['75 o más',2]]],
  ['Diabetes',[['No',0],['Sí',1]]],['ACV, AIT o tromboembolia previa',[['No',0],['Sí',2]]],['Enfermedad vascular (infarto, arteriopatía, placa aórtica)',[['No',0],['Sí',1]]],['Sexo',[['Masculino',0],['Femenino',1]]]],
  r:(t,v)=>{ const m=v[6]===1, s=t-(m?1:0); return s===0?'Riesgo bajo: no anticoagular':s===1?'Considerar anticoagulación (individualizar)':'Anticoagulación oral recomendada'; }},
 {id:'hasbled', n:'HAS-BLED — Riesgo de sangrado con anticoagulantes', e:['cardio','interna'], o:SINO, q:[
  'Hipertensión no controlada (sistólica >160)','Función renal anormal (diálisis, trasplante, creatinina ≥2.26)','Función hepática anormal (cirrosis, bilirrubina/transaminasas elevadas)',
  'ACV previo','Sangrado mayor previo o predisposición','INR lábil','Edad mayor de 65','Fármacos: antiagregantes o AINE','Alcohol (8 o más bebidas por semana)'],
  r:t=>t>=3?'Riesgo de sangrado ALTO: corregir factores modificables y vigilar de cerca':'Riesgo de sangrado bajo a moderado'},
 {id:'ottawaT', n:'Reglas de Ottawa — Tobillo y pie', e:['orto','rehab','general'], o:SINO, q:[
  'Dolor en el borde posterior o punta del maléolo lateral (últimos 6 cm)','Dolor en el borde posterior o punta del maléolo medial (últimos 6 cm)',
  'Dolor en la base del 5.º metatarsiano','Dolor en el hueso navicular','Incapaz de apoyar y dar 4 pasos (inmediatamente y en la consulta)'],
  r:(t,v)=>(v[0]||v[1]||v[4])&&(v[2]||v[3])?'Indicada radiografía de TOBILLO y de PIE':(v[0]||v[1]||(v[4]&&!(v[2]||v[3])))?'Indicada radiografía de TOBILLO':(v[2]||v[3])?'Indicada radiografía de PIE':'No requiere radiografía (sensibilidad ~98 %)'},
 {id:'ottawaR', n:'Reglas de Ottawa — Rodilla', e:['orto','rehab','general'], o:SINO, q:[
  'Edad 55 años o más','Dolor aislado en la rótula','Dolor en la cabeza del peroné','Incapaz de flexionar la rodilla a 90°','Incapaz de apoyar y dar 4 pasos'],
  r:t=>t?'Indicada radiografía de rodilla':'No requiere radiografía'},
 {id:'acrRodilla', n:'Criterios ACR — Artrosis de rodilla (clínicos)', e:['orto','reuma','rehab','geriatria'], o:SINO, q:[
  'Dolor de rodilla la mayoría de los días (requisito)','Edad mayor de 50 años','Rigidez matutina menor de 30 minutos','Crepitación con el movimiento activo',
  'Sensibilidad ósea a la palpación','Ensanchamiento óseo','Sin calor local palpable'],
  r:(t,v)=>v[0]&&(t-v[0])>=3?'Cumple criterios clínicos de ARTROSIS de rodilla (sensibilidad 95 %)':'No cumple criterios (requiere dolor + 3 de 6)'},
 {id:'oswestry', n:'Oswestry — Discapacidad por dolor lumbar', e:['orto','rehab','dolor','neuro'],
  o:[['0 · Sin limitación',0],['1 · Leve',1],['2 · Moderada',2],['3 · Importante',3],['4 · Muy importante',4],['5 · Imposible / máxima',5]], q:[
  'Intensidad del dolor','Cuidados personales (lavarse, vestirse)','Levantar peso','Caminar','Estar sentado(a)','Estar de pie','Dormir','Actividad sexual','Vida social','Viajar'],
  total:v=>Math.round(v.reduce((a,b)=>a+b,0)/50*100), unidad:'% de discapacidad',
  r:t=>t<=20?'Limitación mínima':t<=40?'Limitación moderada':t<=60?'Limitación severa':t<=80?'Discapacidad':'Postrado(a) o exagera síntomas'},
 {id:'banderas', n:'Banderas rojas en dolor lumbar', e:['orto','rehab','general','neuro','dolor'], o:SINO, q:[
  'Edad menor de 20 o mayor de 50 años al inicio','Traumatismo importante','Antecedente de cáncer','Pérdida de peso sin explicación','Fiebre o infección reciente',
  'Inmunosupresión o uso de drogas IV / esteroides','Dolor nocturno o en reposo que no cede','Déficit neurológico progresivo',
  'Retención urinaria, incontinencia o anestesia en silla de montar (cauda equina)'],
  r:(t,v)=>v[8]?'🔴 SOSPECHA DE CAUDA EQUINA: referir a emergencia de inmediato':t?'⚠ Hay banderas rojas: solicitar estudios (Rx/RM, laboratorio) y valorar referencia':'Sin banderas rojas: manejo conservador'},
 {id:'ar2010', n:'Criterios ACR/EULAR 2010 — Artritis reumatoide', e:['reuma','interna','orto'], q2:[
  ['Articulaciones afectadas',[['1 grande',0],['2 a 10 grandes',1],['1 a 3 pequeñas',2],['4 a 10 pequeñas',3],['Más de 10 (al menos 1 pequeña)',5]]],
  ['Serología (FR / anti-CCP)',[['Ambos negativos',0],['Alguno positivo bajo',2],['Alguno positivo alto (>3 veces lo normal)',3]]],
  ['Reactantes de fase aguda (PCR / VSG)',[['Normales',0],['Alguno anormal',1]]],['Duración de los síntomas',[['Menos de 6 semanas',0],['6 semanas o más',1]]]],
  r:t=>t>=6?'Clasifica como ARTRITIS REUMATOIDE definida (≥6/10)':'No clasifica como AR (<6/10); reevaluar en el tiempo'},
 {id:'wexner', n:'Wexner — Incontinencia fecal', e:['colo','gastro','gineco','geriatria'],
  o:[['Nunca',0],['Rara vez (<1/mes)',1],['A veces (<1/sem)',2],['Usualmente (<1/día)',3],['Siempre (≥1/día)',4]], q:[
  'Incontinencia a heces sólidas','Incontinencia a heces líquidas','Incontinencia a gases','Usa toalla o protector','Altera su estilo de vida'],
  r:t=>t===0?'Continencia perfecta':t<=8?'Incontinencia leve':t<=14?'Incontinencia moderada':'Incontinencia severa'},
 {id:'romaE', n:'Roma IV — Estreñimiento funcional', e:['colo','gastro','general','geriatria'], o:SINO, q:[
  'Esfuerzo en más del 25 % de las evacuaciones','Heces duras o caprinas (Bristol 1–2) en más del 25 %','Sensación de evacuación incompleta en más del 25 %',
  'Sensación de obstrucción anorrectal en más del 25 %','Maniobras manuales para evacuar en más del 25 %','Menos de 3 evacuaciones espontáneas por semana'],
  r:t=>t>=2?'Cumple criterios de ESTREÑIMIENTO FUNCIONAL (si síntomas ≥3 meses, inicio ≥6 meses, rara vez heces blandas sin laxantes y no cumple SII)':'No cumple criterios (requiere 2 o más)'},
 {id:'romaS', n:'Roma IV — Síndrome de intestino irritable', e:['colo','gastro','general'], o:SINO, q:[
  'Dolor abdominal recurrente, al menos 1 día por semana en los últimos 3 meses (requisito)','El dolor se relaciona con la defecación',
  'Se asocia a cambio en la frecuencia de las evacuaciones','Se asocia a cambio en la forma (aspecto) de las heces'],
  r:(t,v)=>v[0]&&(t-v[0])>=2?'Cumple criterios de SÍNDROME DE INTESTINO IRRITABLE (descartar datos de alarma)':'No cumple criterios'},
 {id:'must', n:'MUST — Riesgo de malnutrición', e:['nutricion','interna','cirugia','geriatria'], q2:[
  ['IMC',[['Mayor de 20',0],['18.5 a 20',1],['Menor de 18.5',2]]],['Pérdida de peso involuntaria en 3–6 meses',[['Menos de 5 %',0],['5 a 10 %',1],['Más de 10 %',2]]],
  ['Enfermedad aguda sin ingesta por más de 5 días',[['No',0],['Sí',2]]]],
  r:t=>t===0?'Riesgo bajo: repetir tamizaje periódicamente':t===1?'Riesgo medio: observar y registrar ingesta 3 días':'Riesgo ALTO: intervención nutricional'},
 {id:'mifflin', n:'Mifflin-St Jeor — Requerimiento calórico', e:['nutricion','diabetes'], calc:[
  {k:'sexo', n:'Sexo', o:[['Masculino',5],['Femenino',-161]]},{k:'peso', n:'Peso (kg)'},{k:'talla', n:'Talla (cm)'},{k:'edad', n:'Edad (años)'},
  {k:'act', n:'Actividad', o:[['Sedentario',1.2],['Ligera',1.375],['Moderada',1.55],['Intensa',1.725],['Muy intensa',1.9]]}],
  f:x=>{ if(!x.peso||!x.talla||!x.edad) return null; const b=10*x.peso+6.25*x.talla-5*x.edad+x.sexo; return {t:Math.round(b*x.act), txt:`Gasto basal ${Math.round(b)} kcal · Requerimiento total ≈ ${Math.round(b*x.act)} kcal/día (para bajar de peso: −500 kcal/día)`}; }, unidad:'kcal/día'},
 {id:'abcde', n:'ABCDE — Lunares sospechosos de melanoma', e:['derma','general'], o:SINO, q:[
  'Asimetría','Bordes irregulares o mal definidos','Color variado (varios tonos)','Diámetro mayor de 6 mm','Evolución: cambio de tamaño, forma o color, o sangrado'],
  r:t=>t?'⚠ Lesión sospechosa: dermatoscopía y considerar biopsia':'Sin criterios de alarma'}
];

/* ---- dibujar y calcular ----
   Tipos: q (mismas opciones para todas), q2 (cada pregunta con sus opciones), calc (fórmula con datos), cl (clasificación: se elige una). */
function escPuntos(E){
  if(E.calc){ const x={}; E.calc.forEach(c=>{ const el=$id('esc_'+E.id+'_'+c.k); if(el) x[c.k]=parseFloat(el.value); }); return {x}; }
  const items=E.cl? 1 : E.q2? E.q2.length : E.q.length, v=[];
  for(let i=0;i<items;i++){ const el=document.querySelector(`input[name="esc_${E.id}_${i}"]:checked`); v.push(el? Number(el.value) : null); }
  return {v};
}
function escCalcular(id){
  const E=ESCALAS.find(x=>x.id===id); const out=$id('escRes_'+id); if(!E||!out) return null;
  const P=escPuntos(E);
  if(E.calc){ const r=E.f(P.x); out.innerHTML=r? `<b>${esc(r.txt)}</b>` : '<span class="muted">Llená los datos.</span>'; return r? `${E.n}: ${r.txt}` : null; }
  if(E.cl){ const k=P.v[0]; if(k===null){ out.innerHTML='<span class="muted">Elegí una opción.</span>'; return null; }
    const [l,d]=E.cl[k]; const txt=l+(d?' — '+d:''); out.innerHTML=`<b>${esc(txt)}</b>`; return `${E.n}: ${txt}`; }
  let v=P.v.slice(); const faltan=v.filter(x=>x===null).length; v=v.map(x=>x||0);
  if(E.inv) v=v.map((x,i)=>E.inv.indexOf(i)>=0? 1-x : x);   // preguntas positivas: puntúa el "No"
  const t=E.total? E.total(v) : v.reduce((a,b)=>a+b,0);
  const txt=`${t} ${E.unidad||'puntos'} — ${E.r(t,v)}`;
  out.innerHTML=(faltan? `<span class="muted">Faltan ${faltan} respuesta(s). </span>` : '')+`<b>${esc(txt)}</b>`;
  return faltan===((E.q2||E.q).length)? null : `${E.n}: ${txt}`;
}
function escHTML(E){
  let h=`<details class="esp-card" id="escCard_${E.id}"><summary>📊 ${esc(E.n)}</summary><div style="padding:0 14px 12px">${E.d?`<div class="sub">${esc(E.d)}</div>`:''}`;
  if(E.calc){
    h+='<div class="esp-grid" style="padding:0">'+E.calc.map(c=>`<div class="esp-f"><label>${esc(c.n)}</label>${c.o? `<select id="esc_${E.id}_${c.k}" onchange="escCalcular('${E.id}')">${c.o.map(([l,v])=>`<option value="${v}">${esc(l)}</option>`).join('')}</select>` : `<input id="esc_${E.id}_${c.k}" inputmode="decimal" oninput="escCalcular('${E.id}')">`}</div>`).join('')+'</div>';
  } else if(E.cl){
    h+='<div class="esc-cl">'+E.cl.map(([l,d],i)=>`<label><input type="radio" name="esc_${E.id}_0" value="${i}" onchange="escCalcular('${E.id}')"> <b>${esc(l)}</b>${d?' — '+esc(d):''}</label>`).join('')+'</div>';
  } else {
    const lista=E.q2? E.q2 : E.q.map(q=>[q,E.o]);
    h+=lista.map(([q,o],i)=>`<div class="esc-q"><div class="esc-t">${i+1}. ${esc(q)}</div><div class="esc-o">${o.map(([l,v])=>`<label><input type="radio" name="esc_${E.id}_${i}" value="${v}" onchange="escCalcular('${E.id}')"> ${esc(l)}</label>`).join('')}</div></div>`).join('');
  }
  h+=`<div class="esc-res" id="escRes_${E.id}"><span class="muted">Respondé para ver el resultado.</span></div>
    <button class="btn btn-primary btn-sm" onclick="escGuardar('${E.id}')">💾 Guardar en el expediente</button>
    <button class="btn btn-ghost btn-sm" onclick="escLimpiar('${E.id}')">Borrar respuestas</button></div></details>`;
  return h;
}
let ESC_VOLVER='pacientes';
const ESC_GRUPOS={mias:'De mi especialidad', todas:'Todas'};
function pintarEscalas(){
  const box=$id('listaEscalas'); if(!box) return;
  const sel=$id('escFiltro'), val=sel.value||'mias';
  if(sel.options.length<3){
    const grupos={}; ESCALAS.forEach(E=>E.e.forEach(k=>{ if(PLANTILLAS[k]) grupos[k]=PLANTILLAS[k].n; }));
    sel.innerHTML='<option value="mias">De mi especialidad</option><option value="todas">Todas</option>'+Object.keys(grupos).sort((a,b)=>grupos[a].localeCompare(grupos[b])).map(k=>`<option value="${k}">${esc(grupos[k])}</option>`).join('');
    sel.value=val;
  }
  const mias=plantillasDe(YO), f=sel.value||'mias', q=norm(($id('escBuscar')||{}).value||'');
  let lista= f==='todas'? ESCALAS : f==='mias'? ESCALAS.filter(E=>E.e.some(k=>mias.indexOf(k)>=0)) : ESCALAS.filter(E=>E.e.indexOf(f)>=0);
  if(q) lista=ESCALAS.filter(E=>norm(E.n+' '+(E.d||'')).indexOf(q)>=0);
  box.innerHTML=(lista.length? lista.map(escHTML).join('') : '<div class="muted">No hay escalas con ese nombre.</div>');
  const p=currentPatientId && getPatient(currentPatientId);
  $id('escPaciente').innerHTML= p? `Paciente: <b>${esc(p.nombre)}</b> · Exp. ${esc(p.expediente||'')}` : '⚠ Abrí un paciente para poder guardar las escalas en su expediente.';
  $id('escVolver').classList.toggle('hidden', ESC_VOLVER!=='encuentro' && ESC_VOLVER!=='detalle');
  $id('escVolver').textContent = ESC_VOLVER==='encuentro'? '‹ Volver a la consulta' : '‹ Volver al expediente';
}
function abrirEscalas(){
  const act=(document.querySelector('.view.active')||{}).id||'';
  ESC_VOLVER = act==='view-encuentro'? 'encuentro' : act==='view-detalle'? 'detalle' : act==='view-escalas'? ESC_VOLVER : 'pacientes';
  showView('escalas');
}
function escVolver(){ if(ESC_VOLVER==='encuentro') showView('encuentro'); else if(currentPatientId) abrirDetalle(currentPatientId); else showView('pacientes'); }
function escLimpiar(id){ document.querySelectorAll(`#escCard_${id} input`).forEach(i=>{ if(i.type==='radio') i.checked=false; else i.value=''; }); escCalcular(id); }
/* guarda el resultado en el expediente del paciente (y si hay consulta abierta, también en su Análisis) */
function escGuardar(id){
  const txt=escCalcular(id); if(!txt) return toast('Primero respondé la escala');
  const p=currentPatientId && getPatient(currentPatientId);
  if(!p){ copiarTexto(txt, 'Resultado copiado ✓ (abrí un paciente para guardarlo en su expediente)'); return; }
  const E=ESCALAS.find(x=>x.id===id), now=new Date().toISOString();
  p.escalas=p.escalas||[];
  p.escalas.push({id:'es'+Date.now().toString(36)+Math.random().toString(36).slice(2,5), escala:id, nombre:E.n, resultado:txt.slice(E.n.length+2), fecha:now, medicoId:YO.id, medicoNombre:YO.nombre, mod:now});
  p.modificado=now; saveDB(DB);
  registrar('Aplicó la escala '+E.n+' a', p.nombre);
  if(ESC_VOLVER==='encuentro' && $id('e_analisis')){
    const a=$id('e_analisis'); a.value=(a.value.trim()? a.value.trim()+'\n' : '')+txt;
    showView('encuentro'); a.scrollIntoView({behavior:'smooth', block:'center'}); toast('Guardado en el expediente y en el Análisis de la consulta ✓');
  } else toast('Guardado en el expediente de '+p.nombre+' ✓');
}
/* en el expediente: las escalas aplicadas */
function escalasDelPaciente(p){
  const l=(p.escalas||[]).slice().sort((a,b)=>(b.fecha||'').localeCompare(a.fecha||''));
  if(!l.length || esRecep()) return '';
  return `<details class="kv esc-hist"><summary>📊 Escalas aplicadas (${l.length})</summary>${l.map(x=>`<div class="esc-h"><b>${esc(x.nombre)}</b>: ${esc(x.resultado)}<br><small class="muted">${esc(fmtDateTime(x.fecha))} · ${esc(x.medicoNombre||'')}</small></div>`).join('')}</details>`;
}
