/* ================= MÁS ESCALAS, CRITERIOS Y CLASIFICACIONES (por especialidad) ================= */
const Y=SINO;
const MAS_ESCALAS=[
 /* ---------- Pediatría y neonatología (AIEPI / MINSA) ---------- */
 {id:'apgar', n:'Apgar — Recién nacido', e:['pedia','gineco'], d:'Al minuto 1 y 5 de vida.', q2:[
  ['Frecuencia cardíaca',[['Ausente',0],['Menos de 100',1],['100 o más',2]]],['Esfuerzo respiratorio',[['Ausente',0],['Lento, irregular',1],['Llanto fuerte',2]]],
  ['Tono muscular',[['Flácido',0],['Alguna flexión',1],['Movimiento activo',2]]],['Irritabilidad refleja',[['Sin respuesta',0],['Mueca',1],['Llanto, tos o estornudo',2]]],
  ['Color',[['Azul o pálido',0],['Cuerpo rosado, extremidades azules',1],['Completamente rosado',2]]]],
  r:t=>t>=7?'Normal':t>=4?'Depresión moderada: estimular, oxígeno, valorar ventilación':'Depresión severa: reanimación neonatal inmediata'},
 {id:'silverman', n:'Silverman-Andersen — Dificultad respiratoria del RN', e:['pedia'], q2:[
  ['Movimientos tóraco-abdominales',[['Rítmicos y regulares',0],['Tórax inmóvil, abdomen en movimiento',1],['Disociación tóraco-abdominal',2]]],
  ['Tiraje intercostal',[['No',0],['Leve',1],['Marcado',2]]],['Retracción xifoidea',[['No',0],['Leve',1],['Marcada',2]]],
  ['Aleteo nasal',[['No',0],['Leve',1],['Marcado',2]]],['Quejido espiratorio',[['No',0],['Audible con estetoscopio',1],['Audible sin estetoscopio',2]]]],
  r:t=>t===0?'Sin dificultad respiratoria':t<=3?'Dificultad respiratoria leve':t<=6?'Dificultad respiratoria moderada':'Dificultad respiratoria SEVERA'},
 {id:'downes', n:'Downes — Dificultad respiratoria neonatal', e:['pedia'], q2:[
  ['Frecuencia respiratoria',[['Menos de 60',0],['60 a 80',1],['Más de 80',2]]],['Cianosis',[['No',0],['Con aire ambiente',1],['Con FiO2 mayor de 40 %',2]]],
  ['Entrada de aire',[['Buena',0],['Disminuida',1],['Nula',2]]],['Quejido',[['No',0],['Audible con estetoscopio',1],['Audible sin estetoscopio',2]]],
  ['Retracciones',[['No',0],['Moderadas',1],['Severas',2]]]],
  r:t=>t<=3?'Dificultad leve':t<=6?'Dificultad moderada':'Dificultad GRAVE: insuficiencia respiratoria'},
 {id:'capurro', n:'Capurro somático — Edad gestacional', e:['pedia','gineco'], q2:[
  ['Forma del pezón',[['Apenas visible, sin areola',0],['Diámetro menor de 7.5 mm, areola lisa',5],['Mayor de 7.5 mm, areola punteada, borde no levantado',10],['Mayor de 7.5 mm, borde levantado',15]]],
  ['Textura de la piel',[['Muy fina, gelatinosa',0],['Fina, lisa',5],['Algo gruesa, descamación superficial',10],['Gruesa, grietas en manos y pies',15],['Gruesa, apergaminada, grietas profundas',20]]],
  ['Forma de la oreja',[['Chata, sin incurvar',0],['Borde parcialmente incurvado',8],['Incurvado todo el borde superior',16],['Totalmente incurvado',24]]],
  ['Tamaño de la glándula mamaria',[['No palpable',0],['Menor de 5 mm',5],['5 a 10 mm',10],['Mayor de 10 mm',15]]],
  ['Pliegues plantares',[['Sin pliegues',0],['Marcas mal definidas en mitad anterior',5],['Marcas bien definidas en mitad anterior',10],['Surcos en mitad anterior',15],['Surcos en más de la mitad anterior',20]]]],
  total:v=>Math.round((v.reduce((a,b)=>a+b,0)+204)/7*10)/10, unidad:'semanas de gestación',
  r:t=>t<37?'Pretérmino':t<42?'A término':'Postérmino'},
 {id:'westley', n:'Westley — Crup (laringotraqueítis)', e:['pedia','orl'], q2:[
  ['Estridor',[['Ninguno',0],['Con agitación',1],['En reposo',2]]],['Retracciones',[['Ninguna',0],['Leves',1],['Moderadas',2],['Severas',3]]],
  ['Entrada de aire',[['Normal',0],['Disminuida',1],['Muy disminuida',2]]],['Cianosis',[['Ninguna',0],['Con agitación',4],['En reposo',5]]],['Nivel de conciencia',[['Normal',0],['Alterado',5]]]],
  r:t=>t<=2?'Crup leve: dexametasona y manejo ambulatorio':t<=7?'Crup moderado: dexametasona, observar, considerar epinefrina nebulizada':t<=11?'Crup SEVERO: epinefrina nebulizada y hospitalizar':'Falla respiratoria inminente'},
 {id:'wooddownes', n:'Wood-Downes-Ferrés — Bronquiolitis / sibilancias', e:['pedia','neumo'], q2:[
  ['Sibilancias',[['No',0],['Final de la espiración',1],['Toda la espiración',2],['Inspiración y espiración',3]]],
  ['Tiraje',[['No',0],['Subcostal',1],['+ supraclavicular y aleteo',2],['+ intercostal y supraesternal',3]]],
  ['Frecuencia respiratoria',[['Menos de 30',0],['31 a 45',1],['46 a 60',2],['Más de 60',3]]],['Frecuencia cardíaca',[['Menos de 120',0],['Más de 120',1]]],
  ['Ventilación',[['Buena, simétrica',0],['Regular, simétrica',1],['Muy disminuida',2],['Tórax silente',3]]],['Cianosis',[['No',0],['Sí',1]]]],
  r:t=>t<=3?'Leve':t<=7?'Moderada':'GRAVE: hospitalizar'},
 {id:'deshid', n:'Deshidratación — AIEPI / OMS (Plan A, B, C)', e:['pedia','general','gastro'], q2:[
  ['Estado general',[['Alerta',0],['Inquieto, irritable',1],['Letárgico o inconsciente',2]]],['Ojos',[['Normales',0],['Hundidos',1]]],
  ['Sed / bebe',[['Bebe normal',0],['Bebe ávidamente, con sed',1],['Bebe mal o no puede beber',2]]],['Signo del pliegue',[['Desaparece de inmediato',0],['Lento',1],['Muy lento (más de 2 s)',2]]]],
  r:(t,v)=>{ const g=[v[0]===2,v[1]===1,v[2]===2,v[3]===2].filter(Boolean).length, b=[v[0]>=1,v[1]===1,v[2]>=1,v[3]>=1].filter(Boolean).length;
    return g>=2&&(v[0]===2||v[2]===2||v[3]===2)?'DESHIDRATACIÓN GRAVE → Plan C (líquidos IV)':b>=2?'Algún grado de deshidratación → Plan B (SRO en el servicio)':'Sin deshidratación → Plan A (manejo en casa)'; }},
 {id:'aiepiPeligro', n:'AIEPI — Signos generales de peligro (2 meses a 5 años)', e:['pedia','general'], o:Y, q:[
  'No puede beber o tomar el pecho','Vomita todo','Ha tenido convulsiones en esta enfermedad','Está letárgico o inconsciente','Está convulsionando ahora'],
  r:t=>t?'🔴 Tiene signo general de peligro: tratamiento urgente y REFERIR al hospital':'Sin signos generales de peligro'},
 {id:'glasgowPed', n:'Glasgow pediátrico (menores de 2 años)', e:['pedia','neuro'], q2:[
  ['Apertura ocular',[['Espontánea',4],['Al hablarle',3],['Al dolor',2],['Ninguna',1]]],
  ['Respuesta verbal',[['Balbucea, sonríe',5],['Llanto irritable consolable',4],['Llora al dolor',3],['Se queja al dolor',2],['Ninguna',1]]],
  ['Respuesta motora',[['Movimientos espontáneos',6],['Se retira al tacto',5],['Se retira al dolor',4],['Flexión anormal',3],['Extensión',2],['Ninguna',1]]]],
  r:t=>t>=13?'Leve':t>=9?'Moderado':'GRAVE (≤8): proteger vía aérea'},
 {id:'flacc', n:'FLACC — Dolor en niños que no hablan', e:['pedia','dolor','geriatria'], q2:[
  ['Cara',[['Sin expresión o sonriente',0],['Mueca ocasional, retraído',1],['Mandíbula apretada, temblor del mentón',2]]],['Piernas',[['Relajadas',0],['Inquietas, tensas',1],['Patadas o encogidas',2]]],
  ['Actividad',[['Tranquilo',0],['Se retuerce, tenso',1],['Arqueado, rígido, sacudidas',2]]],['Llanto',[['No llora',0],['Gime, se queja',1],['Llanto constante, gritos',2]]],
  ['Consolabilidad',[['Contento, relajado',0],['Se calma al tocarlo o hablarle',1],['Difícil de consolar',2]]]],
  r:t=>t===0?'Sin dolor':t<=3?'Dolor leve':t<=6?'Dolor moderado':'Dolor SEVERO'},
 {id:'kramer', n:'Kramer — Ictericia neonatal (zonas)', e:['pedia'], cl:[
  ['Zona 1','Cabeza y cuello · bilirrubina ≈ 5 mg/dL'],['Zona 2','Hasta el ombligo · ≈ 10 mg/dL'],['Zona 3','Hasta las rodillas · ≈ 12 mg/dL'],
  ['Zona 4','Hasta tobillos y antebrazos · ≈ 15 mg/dL'],['Zona 5','Palmas y plantas · más de 15 mg/dL: bilirrubina sérica urgente']]},
 {id:'centor', n:'Centor / McIsaac — Faringoamigdalitis estreptocócica', e:['pedia','general','orl'], q2:[
  ['Fiebre mayor de 38 °C',[['No',0],['Sí',1]]],['Ausencia de tos',[['No (tiene tos)',0],['Sí (no tiene tos)',1]]],['Adenopatías cervicales anteriores dolorosas',[['No',0],['Sí',1]]],
  ['Exudado o inflamación amigdalar',[['No',0],['Sí',1]]],['Edad',[['3 a 14 años',1],['15 a 44 años',0],['45 años o más',-1]]]],
  r:t=>t<=1?'Riesgo bajo: no antibiótico':t<=3?'Riesgo intermedio: prueba rápida o cultivo':'Riesgo alto: considerar antibiótico empírico'},
 /* ---------- Ginecología y obstetricia ---------- */
 {id:'riesgoObst', n:'Clasificación de riesgo obstétrico (OMS / MINSA)', e:['gineco','general'], o:Y, q:[
  'Muerte fetal o neonatal previa','3 o más abortos espontáneos consecutivos','Peso del último recién nacido menor de 2500 g o mayor de 4500 g',
  'Hospitalización previa por hipertensión o preeclampsia/eclampsia','Cirugía previa del tracto reproductivo (cesárea, miomectomía, cerclaje)',
  'Embarazo múltiple confirmado o sospechado','Edad menor de 16 o mayor de 35 años','Isoinmunización Rh','Sangrado vaginal','Masa pélvica',
  'Presión diastólica de 90 mmHg o más','Diabetes','Enfermedad renal','Enfermedad cardíaca','Abuso de sustancias (incluye alcohol)','Otra enfermedad o condición médica severa'],
  r:t=>t?'⚠ ALTO RIESGO OBSTÉTRICO (ARO): control por especialista':'Bajo riesgo: control prenatal de rutina'},
 {id:'bishop', n:'Bishop — Maduración cervical', e:['gineco'], q2:[
  ['Dilatación',[['0 cm',0],['1–2 cm',1],['3–4 cm',2],['5 cm o más',3]]],['Borramiento',[['0–30 %',0],['40–50 %',1],['60–70 %',2],['80 % o más',3]]],
  ['Estación',[['−3',0],['−2',1],['−1 / 0',2],['+1 / +2',3]]],['Consistencia',[['Firme',0],['Media',1],['Blanda',2]]],['Posición',[['Posterior',0],['Media',1],['Anterior',2]]]],
  r:t=>t>=8?'Cuello favorable para inducción':t>=7?'Intermedio':'Cuello desfavorable: maduración cervical previa'},
 {id:'preeclampsia', n:'Criterios de preeclampsia', e:['gineco','interna'], o:Y, q:[
  'PA 140/90 o más después de las 20 semanas (requisito)','Proteinuria (≥300 mg/24 h, relación P/C ≥0.3 o tira ≥2+)','Plaquetas menores de 100,000',
  'Creatinina mayor de 1.1 o el doble de la basal','Transaminasas el doble de lo normal o dolor en hipocondrio derecho/epigastrio','Edema pulmonar','Cefalea o alteraciones visuales nuevas'],
  r:(t,v)=>!v[0]?'No cumple (requiere hipertensión después de las 20 semanas)':(t-v[0])>=1?(v.slice(2).some(Boolean)?'PREECLAMPSIA CON CRITERIOS DE SEVERIDAD: manejo hospitalario':'PREECLAMPSIA'):'Hipertensión gestacional (sin proteinuria ni daño de órgano)'},
 {id:'ferriman', n:'Ferriman-Gallwey modificado — Hirsutismo', e:['gineco','diabetes','derma'],
  o:[['0',0],['1',1],['2',2],['3',3],['4',4]], d:'0 = sin vello terminal · 4 = vello abundante como en hombre.', q:['Labio superior','Mentón','Tórax','Espalda alta','Espalda baja','Abdomen superior','Abdomen inferior','Brazos','Muslos'],
  r:t=>t>=8?'HIRSUTISMO (≥8): estudiar andrógenos / SOP':'Normal'},
 {id:'rotterdam', n:'Criterios de Rotterdam — Síndrome de ovario poliquístico', e:['gineco','diabetes'], o:Y, q:[
  'Oligo o anovulación (ciclos irregulares)','Hiperandrogenismo clínico (hirsutismo, acné) o bioquímico','Ovarios poliquísticos por ultrasonido (≥20 folículos o volumen ≥10 mL)'],
  r:t=>t>=2?'Cumple criterios de SOP (descartar otras causas: tiroides, prolactina, HSC)':'No cumple (requiere 2 de 3)'},
 {id:'bethesda', n:'Papanicolaou — Sistema Bethesda', e:['gineco','onco'], cl:[
  ['Negativo para lesión intraepitelial o malignidad','Control de rutina'],['ASC-US','Atipias de significado indeterminado: VPH o repetir citología'],
  ['ASC-H','No se descarta lesión de alto grado: colposcopía'],['LSIL','Lesión de bajo grado: colposcopía o seguimiento según edad'],
  ['HSIL','Lesión de alto grado: colposcopía y biopsia'],['AGC','Atipia de células glandulares: colposcopía y estudio endometrial'],['Carcinoma','Referir a oncología ginecológica']]},
 {id:'orads', n:'O-RADS US — Masa anexial por ultrasonido', e:['gineco','radiologia','onco'], cl:[
  ['O-RADS 0','Estudio incompleto'],['O-RADS 1','Ovario normal (folículo, cuerpo lúteo)'],['O-RADS 2','Casi seguramente benigno (<1 % malignidad): quiste simple, hemorrágico típico, dermoide típico'],
  ['O-RADS 3','Bajo riesgo (1–10 %): seguimiento o valoración por ginecólogo'],['O-RADS 4','Riesgo intermedio (10–50 %): ginecólogo con apoyo oncológico'],['O-RADS 5','Alto riesgo (≥50 %): oncología ginecológica']]},
 /* ---------- Medicina interna, neumología, gastroenterología ---------- */
 {id:'curb65', n:'CURB-65 — Neumonía adquirida en la comunidad', e:['interna','neumo','general','geriatria'], o:Y, q:[
  'Confusión nueva','Urea mayor de 42 mg/dL (BUN mayor de 19)','Frecuencia respiratoria de 30 o más','PA sistólica menor de 90 o diastólica de 60 o menos','Edad de 65 años o más'],
  r:t=>t<=1?'Riesgo bajo: manejo ambulatorio':t===2?'Riesgo intermedio: hospitalización corta o vigilancia estrecha':'Riesgo ALTO: hospitalizar (valorar UCI si 4–5)'},
 {id:'qsofa', n:'qSOFA — Sospecha de sepsis', e:['interna','general','cirugia'], o:Y, q:['Frecuencia respiratoria de 22 o más','Alteración del estado mental','PA sistólica de 100 o menos'],
  r:t=>t>=2?'qSOFA POSITIVO: alto riesgo de mala evolución, buscar disfunción orgánica (SOFA) y tratar sepsis':'qSOFA negativo (no descarta sepsis)'},
 {id:'wellsTVP', n:'Wells — Trombosis venosa profunda', e:['interna','vascular','general','orto'], q2:[
  ['Cáncer activo',[['No',0],['Sí',1]]],['Parálisis, paresia o yeso reciente en piernas',[['No',0],['Sí',1]]],['Encamado más de 3 días o cirugía mayor en 12 semanas',[['No',0],['Sí',1]]],
  ['Dolor en el trayecto venoso profundo',[['No',0],['Sí',1]]],['Edema de toda la pierna',[['No',0],['Sí',1]]],['Pantorrilla 3 cm más gruesa que la otra',[['No',0],['Sí',1]]],
  ['Edema con fóvea en la pierna sintomática',[['No',0],['Sí',1]]],['Venas superficiales colaterales',[['No',0],['Sí',1]]],['TVP previa',[['No',0],['Sí',1]]],
  ['Otro diagnóstico igual o más probable',[['No',0],['Sí',-2]]]],
  r:t=>t>=2?'TVP PROBABLE: ultrasonido Doppler':'TVP improbable: dímero D (si negativo, descarta)'},
 {id:'wellsTEP', n:'Wells — Tromboembolia pulmonar', e:['interna','neumo','cardio'], q2:[
  ['Signos clínicos de TVP',[['No',0],['Sí',3]]],['TEP es el diagnóstico más probable',[['No',0],['Sí',3]]],['FC mayor de 100',[['No',0],['Sí',1.5]]],
  ['Inmovilización o cirugía en 4 semanas',[['No',0],['Sí',1.5]]],['TVP o TEP previa',[['No',0],['Sí',1.5]]],['Hemoptisis',[['No',0],['Sí',1]]],['Cáncer activo',[['No',0],['Sí',1]]]],
  r:t=>t>4?'TEP PROBABLE: angiotomografía':'TEP improbable: dímero D'},
 {id:'padua', n:'Padua — Riesgo de trombosis en hospitalizados', e:['interna','geriatria','onco'], q2:[
  ['Cáncer activo',[['No',0],['Sí',3]]],['TEV previa',[['No',0],['Sí',3]]],['Movilidad reducida (3 días o más)',[['No',0],['Sí',3]]],['Trombofilia conocida',[['No',0],['Sí',3]]],
  ['Trauma o cirugía reciente (1 mes)',[['No',0],['Sí',2]]],['Edad de 70 o más',[['No',0],['Sí',1]]],['Insuficiencia cardíaca o respiratoria',[['No',0],['Sí',1]]],
  ['Infarto o ACV agudo',[['No',0],['Sí',1]]],['Infección aguda o enfermedad reumatológica',[['No',0],['Sí',1]]],['Obesidad (IMC 30 o más)',[['No',0],['Sí',1]]],['Tratamiento hormonal',[['No',0],['Sí',1]]]],
  r:t=>t>=4?'RIESGO ALTO: tromboprofilaxis indicada':'Riesgo bajo'},
 {id:'childpugh', n:'Child-Pugh — Cirrosis', e:['gastro','interna'], q2:[
  ['Bilirrubina total (mg/dL)',[['Menor de 2',1],['2 a 3',2],['Mayor de 3',3]]],['Albúmina (g/dL)',[['Mayor de 3.5',1],['2.8 a 3.5',2],['Menor de 2.8',3]]],
  ['INR',[['Menor de 1.7',1],['1.7 a 2.3',2],['Mayor de 2.3',3]]],['Ascitis',[['Ausente',1],['Leve',2],['Moderada a severa',3]]],['Encefalopatía',[['Ausente',1],['Grado I–II',2],['Grado III–IV',3]]]],
  r:t=>t<=6?'Clase A (compensada)':t<=9?'Clase B (compromiso funcional significativo)':'Clase C (descompensada)'},
 {id:'meld', n:'MELD — Gravedad de la enfermedad hepática', e:['gastro','interna'], calc:[{k:'bili', n:'Bilirrubina (mg/dL)'},{k:'inr', n:'INR'},{k:'cr', n:'Creatinina (mg/dL)'}],
  f:x=>{ if(!x.bili||!x.inr||!x.cr) return null; const b=Math.max(1,x.bili), i=Math.max(1,x.inr), c=Math.min(4,Math.max(1,x.cr));
    const m=Math.round(3.78*Math.log(b)+11.2*Math.log(i)+9.57*Math.log(c)+6.43); return {t:m, txt:`MELD ${m} — mortalidad a 3 meses ${m<10?'≈2 %':m<20?'≈6 %':m<30?'≈20 %':m<40?'≈53 %':'≈71 %'}`}; }},
 {id:'blatchford', n:'Glasgow-Blatchford — Hemorragia digestiva alta', e:['gastro','interna','general'], q2:[
  ['BUN (mg/dL)',[['Menor de 18.2',0],['18.2 a 22.3',2],['22.4 a 28',3],['28 a 70',4],['Mayor de 70',6]]],
  ['Hemoglobina (g/dL)',[['H ≥13 / M ≥12',0],['H 12–12.9 / M 10–11.9',1],['H 10–11.9',3],['Menor de 10',6]]],
  ['PA sistólica',[['110 o más',0],['100 a 109',1],['90 a 99',2],['Menor de 90',3]]],['FC de 100 o más',[['No',0],['Sí',1]]],['Melena',[['No',0],['Sí',1]]],
  ['Síncope',[['No',0],['Sí',2]]],['Enfermedad hepática',[['No',0],['Sí',2]]],['Insuficiencia cardíaca',[['No',0],['Sí',2]]]],
  r:t=>t===0?'Riesgo muy bajo: puede manejarse ambulatorio':'Requiere hospitalización y endoscopía'},
 {id:'alvarado', n:'Alvarado — Apendicitis', e:['cirugia','general','pedia','gastro'], q2:[
  ['Dolor migratorio a fosa ilíaca derecha',[['No',0],['Sí',1]]],['Anorexia',[['No',0],['Sí',1]]],['Náuseas o vómitos',[['No',0],['Sí',1]]],['Dolor en fosa ilíaca derecha',[['No',0],['Sí',2]]],
  ['Rebote',[['No',0],['Sí',1]]],['Fiebre mayor de 37.3 °C',[['No',0],['Sí',1]]],['Leucocitosis mayor de 10,000',[['No',0],['Sí',2]]],['Neutrofilia mayor de 75 %',[['No',0],['Sí',1]]]],
  r:t=>t<=4?'Apendicitis improbable':t<=6?'Posible: observar / imagen':t<=8?'Probable: valoración quirúrgica':'Muy probable: cirugía'},
 {id:'bisap', n:'BISAP — Pancreatitis aguda', e:['gastro','interna','cirugia'], o:Y, q:['BUN mayor de 25 mg/dL','Alteración del estado mental','SIRS (2 o más criterios)','Edad mayor de 60','Derrame pleural'],
  r:t=>t>=3?'Mayor riesgo de mortalidad: manejo en unidad de cuidados':'Riesgo bajo'},
 {id:'trueloveW', n:'Truelove-Witts — Brote de colitis ulcerosa', e:['gastro','colo'], o:Y, q:[
  '6 o más deposiciones al día con sangre (requisito para grave)','Temperatura mayor de 37.8 °C','FC mayor de 90','Hemoglobina menor de 10.5 g/dL','VSG mayor de 30 mm/h'],
  r:(t,v)=>v[0]&&(t-v[0])>=1?'Brote GRAVE: hospitalizar':v[0]?'Brote moderado':'Brote leve'},
 {id:'gold', n:'GOLD — Grupo de EPOC (A, B, E)', e:['neumo','interna'], q2:[
  ['Exacerbaciones el último año',[['0 a 1 sin hospitalización',0],['2 o más, o 1 con hospitalización',1]]],['Síntomas',[['mMRC 0–1 y CAT menor de 10',0],['mMRC 2 o más, o CAT 10 o más',1]]]],
  r:(t,v)=>v[0]?'Grupo E: LABA + LAMA (considerar corticoide inhalado si eosinófilos ≥300)':v[1]?'Grupo B: LABA + LAMA':'Grupo A: broncodilatador'},
 {id:'act', n:'ACT — Control del asma (últimas 4 semanas)', e:['neumo','pedia','interna','alergia'], q2:[
  ['¿Cuánto le impidió el asma hacer sus actividades?',[['Siempre',1],['Casi siempre',2],['A veces',3],['Pocas veces',4],['Nunca',5]]],
  ['¿Con qué frecuencia le faltó el aire?',[['Más de 1 vez al día',1],['1 vez al día',2],['3 a 6 veces por semana',3],['1 o 2 veces por semana',4],['Nunca',5]]],
  ['¿Lo despertaron los síntomas en la noche?',[['4 o más noches por semana',1],['2 o 3 noches por semana',2],['1 vez por semana',3],['1 o 2 veces',4],['Nunca',5]]],
  ['¿Usó el inhalador de rescate?',[['3 o más veces al día',1],['1 o 2 veces al día',2],['2 o 3 veces por semana',3],['1 vez por semana o menos',4],['Nunca',5]]],
  ['¿Cómo califica el control de su asma?',[['Nada controlada',1],['Mal controlada',2],['Algo controlada',3],['Bien controlada',4],['Completamente controlada',5]]]],
  r:t=>t>=20?'Asma CONTROLADA':t>=16?'Parcialmente controlada':'NO controlada: ajustar tratamiento'},
 {id:'stopbang', n:'STOP-BANG — Apnea del sueño', e:['neumo','interna','cardio','orl'], o:Y, q:['Ronca fuerte','Cansancio o somnolencia de día','Le han observado pausas respiratorias al dormir','Presión alta','IMC mayor de 35','Edad mayor de 50','Cuello mayor de 40 cm','Sexo masculino'],
  r:t=>t<=2?'Riesgo bajo':t<=4?'Riesgo intermedio':'Riesgo ALTO: polisomnografía'},
 {id:'epworth', n:'Epworth — Somnolencia diurna', e:['neumo','neuro','psiquiatria'], o:[['Nunca',0],['Ligera',1],['Moderada',2],['Alta',3]], d:'Probabilidad de dormirse…', q:[
  'Sentado leyendo','Viendo televisión','Sentado inactivo en un lugar público','De pasajero en un carro por una hora','Acostado en la tarde para descansar','Sentado conversando',
  'Sentado tranquilo después del almuerzo (sin alcohol)','En el carro, detenido unos minutos en el tráfico'],
  r:t=>t<=10?'Normal':t<=15?'Somnolencia excesiva moderada':'Somnolencia excesiva SEVERA'},
 {id:'ckdepi', n:'CKD-EPI 2021 — Filtrado glomerular y estadio KDIGO', e:['nefro','interna','diabetes','geriatria'], calc:[
  {k:'cr', n:'Creatinina (mg/dL)'},{k:'edad', n:'Edad (años)'},{k:'sexo', n:'Sexo', o:[['Masculino',0],['Femenino',1]]}],
  f:x=>{ if(!x.cr||!x.edad) return null; const f=x.sexo===1, k=f?0.7:0.9, a=f?-0.241:-0.302;
    const g=Math.round(142*Math.pow(Math.min(x.cr/k,1),a)*Math.pow(Math.max(x.cr/k,1),-1.2)*Math.pow(0.9938,x.edad)*(f?1.012:1));
    return {t:g, txt:`TFG ${g} mL/min/1.73m² — ${g>=90?'G1 normal':g>=60?'G2 leve':g>=45?'G3a leve-moderada':g>=30?'G3b moderada-severa':g>=15?'G4 severa':'G5 falla renal'}`}; }},
 {id:'imc', n:'IMC — Clasificación OMS', e:['nutricion','general','diabetes','interna'], calc:[{k:'peso', n:'Peso (kg)'},{k:'talla', n:'Talla (m)'}],
  f:x=>{ if(!x.peso||!x.talla) return null; const t=x.talla>3? x.talla/100 : x.talla, i=Math.round(x.peso/(t*t)*10)/10;
    return {t:i, txt:`IMC ${i} — ${i<18.5?'Bajo peso':i<25?'Normal':i<30?'Sobrepeso':i<35?'Obesidad grado I':i<40?'Obesidad grado II':'Obesidad grado III'}`}; }},
 /* ---------- Cardiología y neurología ---------- */
 {id:'nyha', n:'NYHA — Clase funcional de insuficiencia cardíaca', e:['cardio','interna','geriatria'], cl:[
  ['Clase I','Sin limitación de la actividad física'],['Clase II','Limitación leve: síntomas con actividad ordinaria'],['Clase III','Limitación marcada: síntomas con actividad menor a la ordinaria'],['Clase IV','Síntomas en reposo']]},
 {id:'killip', n:'Killip-Kimball — Infarto agudo', e:['cardio','interna'], cl:[
  ['Killip I','Sin signos de insuficiencia cardíaca · mortalidad ≈6 %'],['Killip II','Estertores, S3, ingurgitación yugular · ≈17 %'],['Killip III','Edema agudo de pulmón · ≈38 %'],['Killip IV','Choque cardiogénico · ≈67 %']]},
 {id:'glasgow', n:'Escala de coma de Glasgow', e:['neuro','interna','general','cirugia'], q2:[
  ['Apertura ocular',[['Espontánea',4],['A la voz',3],['Al dolor',2],['Ninguna',1]]],['Respuesta verbal',[['Orientada',5],['Confusa',4],['Palabras inapropiadas',3],['Sonidos incomprensibles',2],['Ninguna',1]]],
  ['Respuesta motora',[['Obedece órdenes',6],['Localiza el dolor',5],['Retira al dolor',4],['Flexión anormal',3],['Extensión',2],['Ninguna',1]]]],
  r:t=>t>=13?'Trauma/alteración leve':t>=9?'Moderado':'GRAVE (≤8): intubación / proteger vía aérea'},
 {id:'nihss', n:'NIHSS — Severidad del ACV', e:['neuro','interna','geriatria'], q2:[
  ['1a. Nivel de conciencia',[['Alerta',0],['Somnoliento',1],['Estuporoso',2],['Coma',3]]],['1b. Preguntas (mes y edad)',[['Ambas correctas',0],['Una correcta',1],['Ninguna',2]]],
  ['1c. Órdenes (ojos y mano)',[['Ambas',0],['Una',1],['Ninguna',2]]],['2. Mirada',[['Normal',0],['Parálisis parcial',1],['Desviación forzada',2]]],
  ['3. Campos visuales',[['Normal',0],['Hemianopsia parcial',1],['Hemianopsia completa',2],['Bilateral',3]]],['4. Parálisis facial',[['Normal',0],['Menor',1],['Parcial',2],['Completa',3]]],
  ['5a. Brazo izquierdo',[['Sin caída',0],['Cae antes de 10 s',1],['Esfuerzo contra gravedad',2],['No vence gravedad',3],['Sin movimiento',4]]],
  ['5b. Brazo derecho',[['Sin caída',0],['Cae antes de 10 s',1],['Esfuerzo contra gravedad',2],['No vence gravedad',3],['Sin movimiento',4]]],
  ['6a. Pierna izquierda',[['Sin caída',0],['Cae antes de 5 s',1],['Esfuerzo contra gravedad',2],['No vence gravedad',3],['Sin movimiento',4]]],
  ['6b. Pierna derecha',[['Sin caída',0],['Cae antes de 5 s',1],['Esfuerzo contra gravedad',2],['No vence gravedad',3],['Sin movimiento',4]]],
  ['7. Ataxia',[['Ausente',0],['Un miembro',1],['Dos miembros',2]]],['8. Sensibilidad',[['Normal',0],['Pérdida leve a moderada',1],['Pérdida severa',2]]],
  ['9. Lenguaje',[['Normal',0],['Afasia leve a moderada',1],['Afasia severa',2],['Mutismo / afasia global',3]]],['10. Disartria',[['Normal',0],['Leve a moderada',1],['Severa',2]]],
  ['11. Extinción / inatención',[['No',0],['Una modalidad',1],['Profunda',2]]]],
  r:t=>t===0?'Sin déficit':t<=4?'ACV menor':t<=15?'ACV moderado':t<=20?'ACV moderado-severo':'ACV SEVERO'},
 {id:'abcd2', n:'ABCD² — Riesgo de ACV tras AIT', e:['neuro','interna','cardio'], q2:[
  ['Edad de 60 o más',[['No',0],['Sí',1]]],['PA 140/90 o más al llegar',[['No',0],['Sí',1]]],['Clínica',[['Otra',0],['Alteración del habla sin debilidad',1],['Debilidad unilateral',2]]],
  ['Duración',[['Menos de 10 min',0],['10 a 59 min',1],['60 min o más',2]]],['Diabetes',[['No',0],['Sí',1]]]],
  r:t=>t<=3?'Riesgo bajo':t<=5?'Riesgo moderado: estudio pronto':'Riesgo ALTO: hospitalizar'},
 /* ---------- Reumatología ---------- */
 {id:'das28', n:'DAS28-VSG — Actividad de artritis reumatoide', e:['reuma'], calc:[{k:'tjc', n:'Articulaciones dolorosas (0–28)'},{k:'sjc', n:'Articulaciones inflamadas (0–28)'},{k:'vsg', n:'VSG (mm/h)'},{k:'gh', n:'Salud global del paciente (0–100)'}],
  f:x=>{ if(isNaN(x.tjc)||isNaN(x.sjc)||!x.vsg||isNaN(x.gh)) return null; const d=Math.round((0.56*Math.sqrt(x.tjc)+0.28*Math.sqrt(x.sjc)+0.70*Math.log(x.vsg)+0.014*x.gh)*100)/100;
    return {t:d, txt:`DAS28 ${d} — ${d>5.1?'actividad ALTA':d>=3.2?'actividad moderada':d>=2.6?'actividad baja':'remisión'}`}; }},
 {id:'jones', n:'Criterios de Jones — Fiebre reumática', e:['reuma','pedia','cardio'], o:Y, q:[
  'MAYOR: Carditis','MAYOR: Poliartritis','MAYOR: Corea','MAYOR: Eritema marginado','MAYOR: Nódulos subcutáneos',
  'menor: Poliartralgia','menor: Fiebre de 38.5 °C o más','menor: VSG ≥60 o PCR ≥3','menor: PR prolongado','Evidencia de infección estreptocócica previa (ASO, cultivo)'],
  r:(t,v)=>{ const M=v.slice(0,5).filter(Boolean).length, m=v.slice(5,9).filter(Boolean).length;
    return !v[9]?`Mayores ${M}, menores ${m} — falta evidencia de infección estreptocócica`:(M>=2||(M>=1&&m>=2))?`FIEBRE REUMÁTICA (mayores ${M}, menores ${m})`:`No cumple (mayores ${M}, menores ${m})`; }},
 /* ---------- Ortopedia y traumatología (clasificaciones) ---------- */
 {id:'kellgren', n:'Kellgren-Lawrence — Artrosis en radiografía', e:['orto','reuma','radiologia','rehab'], cl:[
  ['Grado 0','Sin cambios'],['Grado 1','Dudoso: posible osteofito'],['Grado 2','Leve: osteofitos definidos, espacio articular conservado'],
  ['Grado 3','Moderado: osteofitos múltiples, disminución del espacio, esclerosis'],['Grado 4','Severo: osteofitos grandes, espacio muy reducido, deformidad']]},
 {id:'salter', n:'Salter-Harris — Fracturas de cartílago de crecimiento', e:['orto','pedia','radiologia'], cl:[
  ['Tipo I','A través de la fisis'],['Tipo II','Fisis + metáfisis (la más frecuente)'],['Tipo III','Fisis + epífisis (intraarticular)'],['Tipo IV','Metáfisis, fisis y epífisis'],['Tipo V','Compresión de la fisis (peor pronóstico)']]},
 {id:'garden', n:'Garden — Fractura del cuello femoral', e:['orto','radiologia','geriatria'], cl:[
  ['Garden I','Incompleta o impactada en valgo'],['Garden II','Completa sin desplazamiento'],['Garden III','Completa, desplazamiento parcial'],['Garden IV','Completa, desplazamiento total']]},
 {id:'weber', n:'Danis-Weber — Fractura de tobillo (peroné)', e:['orto','radiologia'], cl:[
  ['Weber A','Debajo de la sindesmosis: estable, generalmente conservador'],['Weber B','A nivel de la sindesmosis: posible lesión sindesmal'],['Weber C','Por encima de la sindesmosis: inestable, quirúrgica']]},
 {id:'gustilo', n:'Gustilo-Anderson — Fracturas expuestas', e:['orto','cirugia'], cl:[
  ['Tipo I','Herida menor de 1 cm, limpia'],['Tipo II','Herida de 1 a 10 cm, daño moderado de partes blandas'],['Tipo IIIA','Herida grande, cobertura ósea adecuada'],
  ['Tipo IIIB','Pérdida de partes blandas con exposición ósea: requiere colgajo'],['Tipo IIIC','Lesión arterial que requiere reparación']]},
 /* ---------- Radiología e imagen ---------- */
 {id:'birads', n:'BI-RADS — Mama (mamografía / ultrasonido)', e:['radiologia','gineco','onco'], cl:[
  ['BI-RADS 0','Incompleto: estudios adicionales'],['BI-RADS 1','Negativo: control de rutina'],['BI-RADS 2','Hallazgo benigno: control de rutina'],
  ['BI-RADS 3','Probablemente benigno (<2 %): control en 6 meses'],['BI-RADS 4A','Baja sospecha (2–10 %): biopsia'],['BI-RADS 4B','Sospecha moderada (10–50 %): biopsia'],
  ['BI-RADS 4C','Alta sospecha (50–95 %): biopsia'],['BI-RADS 5','Altamente sugestivo de malignidad (>95 %): biopsia'],['BI-RADS 6','Malignidad confirmada por biopsia']]},
 {id:'tirads', n:'ACR TI-RADS — Nódulo tiroideo', e:['radiologia','diabetes','onco','orl'], q2:[
  ['Composición',[['Quístico o espongiforme',0],['Mixto quístico-sólido',1],['Sólido o casi sólido',2]]],
  ['Ecogenicidad',[['Anecoico',0],['Hiperecoico o isoecoico',1],['Hipoecoico',2],['Muy hipoecoico',3]]],['Forma',[['Más ancho que alto',0],['Más alto que ancho',3]]],
  ['Márgenes',[['Lisos o mal definidos',0],['Lobulados o irregulares',2],['Extensión extratiroidea',3]]],
  ['Focos ecogénicos',[['Ninguno o cola de cometa grande',0],['Macrocalcificaciones',1],['Calcificaciones periféricas',2],['Focos puntiformes',3]]]],
  r:t=>t===0?'TR1 benigno: sin PAAF':t<=2?'TR2 no sospechoso: sin PAAF':t===3?'TR3 levemente sospechoso: PAAF si ≥2.5 cm, seguimiento si ≥1.5 cm':t<=6?'TR4 moderadamente sospechoso: PAAF si ≥1.5 cm, seguimiento si ≥1 cm':'TR5 altamente sospechoso: PAAF si ≥1 cm, seguimiento si ≥0.5 cm'},
 {id:'bosniak', n:'Bosniak — Quistes renales', e:['radiologia','uro','nefro'], cl:[
  ['Bosniak I','Quiste simple: benigno, sin seguimiento'],['Bosniak II','Mínimamente complicado: benigno'],['Bosniak IIF','Requiere seguimiento por imagen'],
  ['Bosniak III','Indeterminado (~50 % malignidad): cirugía o vigilancia activa'],['Bosniak IV','Componente sólido realzante: probablemente maligno, cirugía']]},
 {id:'fleischner', n:'Fleischner — Nódulo pulmonar sólido incidental', e:['radiologia','neumo','onco'], q2:[
  ['Tamaño',[['Menor de 6 mm',0],['6 a 8 mm',1],['Mayor de 8 mm',2]]],['Riesgo del paciente',[['Bajo (no fumador, sin factores)',0],['Alto (fumador, exposición, antecedentes)',10]]]],
  r:(t,v)=>({0:'Sin seguimiento de rutina',10:'TC opcional a los 12 meses',1:'TC a los 6–12 meses, luego considerar a los 18–24',11:'TC a los 6–12 meses y a los 18–24',2:'Considerar TC a los 3 meses, PET-TC o biopsia',12:'Considerar TC a los 3 meses, PET-TC o biopsia'})[v[0]+v[1]]},
 {id:'lungrads', n:'Lung-RADS — Tamizaje de cáncer de pulmón', e:['radiologia','neumo','onco'], cl:[
  ['Lung-RADS 0','Incompleto'],['Lung-RADS 1','Negativo: TC de baja dosis en 12 meses'],['Lung-RADS 2','Benigno: TC en 12 meses'],
  ['Lung-RADS 3','Probablemente benigno: TC en 6 meses'],['Lung-RADS 4A','Sospechoso: TC en 3 meses o PET-TC'],['Lung-RADS 4B / 4X','Muy sospechoso: TC con contraste, PET-TC o biopsia']]},
 {id:'pirads', n:'PI-RADS — Próstata (resonancia)', e:['radiologia','uro','onco'], cl:[
  ['PI-RADS 1','Muy baja probabilidad de cáncer clínicamente significativo'],['PI-RADS 2','Baja probabilidad'],['PI-RADS 3','Intermedia (equívoco)'],['PI-RADS 4','Alta probabilidad: biopsia'],['PI-RADS 5','Muy alta probabilidad: biopsia']]},
 {id:'lirads', n:'LI-RADS — Hígado en paciente de riesgo', e:['radiologia','gastro','onco'], cl:[
  ['LR-1','Definitivamente benigno'],['LR-2','Probablemente benigno'],['LR-3','Probabilidad intermedia de CHC'],['LR-4','Probablemente CHC'],['LR-5','Definitivamente CHC'],
  ['LR-M','Maligno, no específico de CHC'],['LR-TIV','Tumor en vena']]},
 {id:'cadrads', n:'CAD-RADS — Angiotomografía coronaria', e:['radiologia','cardio'], cl:[
  ['CAD-RADS 0','Sin placa (0 %)'],['CAD-RADS 1','Estenosis mínima (1–24 %)'],['CAD-RADS 2','Leve (25–49 %)'],['CAD-RADS 3','Moderada (50–69 %): considerar prueba funcional'],
  ['CAD-RADS 4','Severa (70–99 %) o tronco ≥50 %: considerar cateterismo'],['CAD-RADS 5','Oclusión total (100 %)']]},
 {id:'graf', n:'Graf — Ultrasonido de cadera infantil (displasia)', e:['radiologia','pedia','orto'], cl:[
  ['Tipo Ia / Ib','Cadera madura (alfa ≥60°)'],['Tipo IIa','Inmadura fisiológica (menos de 3 meses, alfa 50–59°): control'],['Tipo IIb','Retraso de osificación (más de 3 meses): tratamiento'],
  ['Tipo IIc','Crítica (alfa 43–49°): tratamiento'],['Tipo D','Descentrándose: tratamiento'],['Tipo III','Excéntrica: tratamiento'],['Tipo IV','Luxada: tratamiento']]},
 /* ---------- Coloproctología ---------- */
 {id:'goligher', n:'Goligher — Hemorroides internas', e:['colo','cirugia','gastro'], cl:[
  ['Grado I','Sangran, no prolapsan: manejo médico'],['Grado II','Prolapsan y se reducen solas: ligadura con banda'],['Grado III','Prolapsan, reducción manual: ligadura o cirugía'],['Grado IV','Prolapso irreductible: cirugía']]},
 {id:'hinchey', n:'Hinchey — Diverticulitis complicada', e:['colo','cirugia','radiologia'], cl:[
  ['Hinchey I','Absceso pericólico: antibiótico ± drenaje'],['Hinchey II','Absceso pélvico o a distancia: drenaje percutáneo'],['Hinchey III','Peritonitis purulenta: cirugía'],['Hinchey IV','Peritonitis fecal: cirugía urgente']]},
 {id:'parks', n:'Parks — Fístula anal', e:['colo','cirugia'], cl:[
  ['Interesfinteriana','La más frecuente'],['Transesfinteriana','Atraviesa ambos esfínteres'],['Supraesfinteriana','Por encima del puborrectal'],['Extraesfinteriana','Fuera del complejo esfinteriano']]},
 /* ---------- Urología, diabetes, geriatría, enfermería ---------- */
 {id:'ipss', n:'IPSS — Síntomas prostáticos', e:['uro','interna','geriatria'],
  o:[['Nunca',0],['Menos de 1 de cada 5 veces',1],['Menos de la mitad',2],['La mitad de las veces',3],['Más de la mitad',4],['Casi siempre',5]], d:'En el último mes:', q:[
  'Sensación de no vaciar la vejiga por completo','Orinar de nuevo antes de 2 horas','Chorro que se corta y vuelve a empezar','Dificultad para aguantar las ganas',
  'Chorro débil','Tener que pujar para empezar','Levantarse a orinar en la noche (0 = nunca … 5 = 5 o más veces)'],
  r:t=>t<=7?'Síntomas leves':t<=19?'Síntomas moderados':'Síntomas SEVEROS'},
 {id:'wagner', n:'Wagner — Pie diabético', e:['diabetes','vascular','cirugia','enfermeria'], cl:[
  ['Grado 0','Pie de riesgo, sin úlcera'],['Grado 1','Úlcera superficial'],['Grado 2','Úlcera profunda hasta tendón o cápsula'],['Grado 3','Úlcera profunda con absceso u osteomielitis'],
  ['Grado 4','Gangrena localizada (antepié o talón)'],['Grado 5','Gangrena de todo el pie']]},
 {id:'katz', n:'Katz — Actividades básicas', e:['geriatria','rehab','enfermeria'], o:[['Independiente',1],['Necesita ayuda',0]], q:['Bañarse','Vestirse','Usar el inodoro','Moverse (cama/silla)','Continencia','Alimentarse'],
  r:t=>t===6?'A: independiente en todo':t===5?'B: dependiente en 1 función':t===4?'C: dependiente en 2':t===3?'D: dependiente en 3':t===2?'E: dependiente en 4':t===1?'F: dependiente en 5':'G: dependiente en todas'},
 {id:'morse', n:'Morse — Riesgo de caídas', e:['geriatria','enfermeria','interna','rehab'], q2:[
  ['Caídas previas',[['No',0],['Sí',25]]],['Más de un diagnóstico',[['No',0],['Sí',15]]],['Ayuda para caminar',[['Ninguna / reposo',0],['Bastón, muletas o andador',15],['Se apoya en los muebles',30]]],
  ['Vía intravenosa',[['No',0],['Sí',20]]],['Marcha',[['Normal / reposo',0],['Débil',10],['Alterada',20]]],['Estado mental',[['Conoce sus limitaciones',0],['Olvida sus limitaciones',15]]]],
  r:t=>t<25?'Riesgo bajo':t<45?'Riesgo moderado':'Riesgo ALTO de caída: medidas de prevención'},
 {id:'braden', n:'Braden — Riesgo de úlceras por presión', e:['enfermeria','geriatria','interna'], q2:[
  ['Percepción sensorial',[['Completamente limitada',1],['Muy limitada',2],['Ligeramente limitada',3],['Sin limitación',4]]],['Humedad',[['Constantemente húmeda',1],['Muy húmeda',2],['Ocasionalmente húmeda',3],['Rara vez húmeda',4]]],
  ['Actividad',[['En cama',1],['En silla',2],['Camina ocasionalmente',3],['Camina con frecuencia',4]]],['Movilidad',[['Inmóvil',1],['Muy limitada',2],['Ligeramente limitada',3],['Sin limitación',4]]],
  ['Nutrición',[['Muy pobre',1],['Probablemente inadecuada',2],['Adecuada',3],['Excelente',4]]],['Fricción y deslizamiento',[['Problema',1],['Problema potencial',2],['Sin problema',3]]]],
  r:t=>t<=12?'Riesgo ALTO':t<=14?'Riesgo moderado':t<=18?'Riesgo bajo':'Sin riesgo'},
 {id:'cage', n:'CAGE — Abuso de alcohol', e:['psiquiatria','psicologia','general','interna'], o:Y, q:[
  '¿Ha sentido que debería beber menos?','¿Le ha molestado que la gente critique su forma de beber?','¿Se ha sentido culpable por su forma de beber?','¿Ha bebido en la mañana para calmar los nervios o la resaca?'],
  r:t=>t>=2?'Sugiere abuso o dependencia de alcohol':'Negativo'},
 /* ---------- Oncología ---------- */
 {id:'ecog', n:'ECOG — Estado funcional', e:['onco','interna','geriatria'], cl:[
  ['ECOG 0','Totalmente activo, sin restricciones'],['ECOG 1','Restringido en actividad intensa, ambulatorio, trabajo ligero'],
  ['ECOG 2','Ambulatorio, se cuida solo, no puede trabajar; levantado más del 50 % del día'],['ECOG 3','Cuidado limitado; en cama o silla más del 50 % del día'],
  ['ECOG 4','Totalmente incapacitado, en cama o silla'],['ECOG 5','Fallecido']]},
 {id:'karnofsky', n:'Karnofsky — Estado funcional', e:['onco','geriatria'], cl:[
  ['100 %','Normal, sin quejas'],['90 %','Actividad normal, síntomas menores'],['80 %','Actividad normal con esfuerzo'],['70 %','Se cuida solo, no puede trabajar'],
  ['60 %','Requiere ayuda ocasional'],['50 %','Requiere ayuda considerable y atención médica frecuente'],['40 %','Incapacitado, requiere cuidados especiales'],
  ['30 %','Severamente incapacitado, hospitalización indicada'],['20 %','Muy enfermo, tratamiento de soporte activo'],['10 %','Moribundo']]},
 {id:'esas', n:'ESAS — Síntomas en paciente oncológico / paliativo', e:['onco','dolor','geriatria'],
  o:[['0',0],['1–3',2],['4–6',5],['7–10',8]], d:'0 = nada · 10 = lo peor imaginable', q:['Dolor','Cansancio','Náuseas','Depresión','Ansiedad','Somnolencia','Apetito (falta de)','Bienestar (malestar)','Falta de aire'],
  r:t=>t>=40?'Carga de síntomas ALTA: ajustar manejo paliativo':t>=20?'Carga moderada':'Carga baja'},
 {id:'mascc', n:'MASCC — Neutropenia febril', e:['onco','interna','hemato'], q2:[
  ['Síntomas',[['Sin síntomas o leves',5],['Moderados',3],['Severos',0]]],['Sin hipotensión (PAS mayor de 90)',[['Sí',5],['No',0]]],['Sin EPOC',[['Sí',4],['No',0]]],
  ['Tumor sólido o sin infección fúngica previa',[['Sí',4],['No',0]]],['Sin deshidratación',[['Sí',3],['No',0]]],['Paciente ambulatorio al iniciar la fiebre',[['Sí',3],['No',0]]],['Edad menor de 60',[['Sí',2],['No',0]]]],
  r:t=>t>=21?'BAJO riesgo: considerar manejo ambulatorio':'ALTO riesgo: hospitalizar y antibiótico IV'},
 {id:'khorana', n:'Khorana — Trombosis en pacientes con cáncer', e:['onco','interna','hemato'], q2:[
  ['Sitio del cáncer',[['Otro',0],['Pulmón, linfoma, ginecológico, vejiga o testículo',1],['Estómago o páncreas',2]]],['Plaquetas de 350,000 o más',[['No',0],['Sí',1]]],
  ['Hemoglobina menor de 10 o uso de eritropoyetina',[['No',0],['Sí',1]]],['Leucocitos mayores de 11,000',[['No',0],['Sí',1]]],['IMC de 35 o más',[['No',0],['Sí',1]]]],
  r:t=>t===0?'Riesgo bajo':t<=2?'Riesgo intermedio':'Riesgo ALTO: considerar tromboprofilaxis'}
];
MAS_ESCALAS.forEach(E=>ESCALAS.push(E));
