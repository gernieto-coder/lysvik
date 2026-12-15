/* Nytt liv – contenido del mundo (lugares, gente, comida, trabajos, charlas) */
window.NL = (() => {
'use strict';

const DAYS = ['mandag', 'tirsdag', 'onsdag', 'torsdag', 'fredag', 'lørdag', 'søndag'];
const DAYS_ES = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];

/* x, y en % del mapa del pueblo */
const PLACES = {
  hjem:   { no: 'Hjemme', es: 'Tu casa', e: '🏠', sub: 'Fjordveien 12', x: 16, y: 72, sky: 'home' },
  butikk: { no: 'Matbua', es: 'el supermercado', e: '🛒', sub: 'Åpent 07–23', x: 40, y: 50 },
  kafe:   { no: 'Kafé Måken', es: 'el café del centro', e: '☕', sub: 'Åpent tirsdag–søndag 08–17', x: 66, y: 58 },
  bibl:   { no: 'Biblioteket', es: 'la biblioteca', e: '📚', sub: 'Aviser, jobbtavle og gratis wifi', x: 58, y: 22 },
  park:   { no: 'Parken', es: 'el parque junto al fiordo', e: '🌲', sub: 'Turstien langs fjorden', x: 80, y: 82 },
  lege:   { no: 'Legekontoret', es: 'el consultorio médico', e: '🩺', sub: 'Bare med avtale · ring først', x: 30, y: 18 }
};

const NPCS = {
  ingrid: { n: 'Ingrid', e: '👩🏼‍🍳', es: 'dueña del Kafé Måken' },
  ahmed:  { n: 'Ahmed', e: '🧑🏽', es: 'compañero en el café' },
  kari:   { n: 'Kari', e: '👵🏼', es: 'tu vecina del segundo piso' },
  jonas:  { n: 'Jonas', e: '🧔🏻', es: 'vecino que corre en el parque' },
  hanne:  { n: 'Hanne', e: '👩🏻‍💼', es: 'recepcionista del consultorio' },
  berg:   { n: 'Doktor Berg', e: '👩🏽‍⚕️', es: 'tu médica de cabecera (fastlege)' },
  leif:   { n: 'Leif', e: '👷🏻‍♂️', es: 'electricista' },
  kasse:  { n: 'Kassereren', e: '🧑🏼‍💼', es: 'cajero/a' }
};

/* ---------- Kafé Måken ---------- */
const MENU = [
  { id: 'kaffe', no: 'kaffe', pl: 'kaffe', e: '☕', p: 39, cup: 'kopp' },
  { id: 'latte', no: 'latte', pl: 'latte', e: '🥛', p: 52 },
  { id: 'cappuccino', no: 'cappuccino', pl: 'cappuccino', e: '☕', p: 52 },
  { id: 'te', no: 'te', pl: 'te', e: '🍵', p: 35, cup: 'kopp' },
  { id: 'kakao', no: 'kakao', pl: 'kakao', e: '🍫', p: 45, cup: 'kopp' },
  { id: 'juice', no: 'juice', pl: 'juice', e: '🧃', p: 39, cup: 'glass' },
  { id: 'vaffel', no: 'vaffel', pl: 'vafler', e: '🧇', p: 49 },
  { id: 'kanelbolle', no: 'kanelbolle', pl: 'kanelboller', e: '🥐', p: 42 },
  { id: 'skolebolle', no: 'skolebolle', pl: 'skoleboller', e: '🍩', p: 45 },
  { id: 'gulrotkake', no: 'gulrotkake', pl: 'gulrotkaker', e: '🍰', p: 59, piece: true },
  { id: 'suppe', no: 'tomatsuppe', pl: 'tomatsupper', e: '🍅', p: 89 },
  { id: 'baguette', no: 'baguette', pl: 'baguetter', e: '🥖', p: 95 }
];
/* modificaciones que piden algunos clientes (nivel 3) */
const MODS = [
  { no: 'med havremelk', kw: 'havremelk', es: 'con leche de avena' },
  { no: 'uten sukker', kw: 'sukker', es: 'sin azúcar' },
  { no: 'med laktosefri melk', kw: 'laktosefri', es: 'con leche sin lactosa' },
  { no: 'ekstra varm', kw: 'varm', es: 'bien caliente' }
];
const CUSTOMERS = [
  ['Siri', '👩🏻'], ['Per', '👨🏼'], ['Astrid', '👵🏻'], ['Odd', '👴🏽'], ['Amina', '🧕🏽'], ['Lars', '🧔🏼'],
  ['Emma', '👱🏻‍♀️'], ['Tor', '👨🏻‍🦰'], ['Liv', '👩🏼‍🦳'], ['Sander', '🧑🏻‍🎓'], ['Nora', '👩🏽‍🦱'], ['Bjørn', '👷🏽‍♂️'],
  ['Marte', '👩🏼'], ['Erik', '🧓🏻'], ['Fatima', '👩🏾'], ['Jonas', '🧑🏼']
];
/* cosas que te preguntan los clientes: ch = elegir, w = escribir */
const CAFE_TALK = [
  { l: 1, q: 'Har dere wifi her?', es: '¿Tienen wifi?', ch: [
    { no: 'Ja, passordet står på veggen der borte.', es: 'Sí, la contraseña está en la pared de allá.', ok: 1 },
    { no: 'Ja, jeg har en bror.', es: 'Sí, tengo un hermano.', ok: 0, why: 'No tiene nada que ver: te preguntaron por el wifi.' },
    { no: 'Nei, vi har ikke kaffe.', es: 'No, no tenemos café.', ok: 0, why: '¡Es un café! Y te preguntaron por el wifi.' }] },
  { l: 1, q: 'Unnskyld, hvor er toalettet?', es: 'Disculpá, ¿dónde está el baño?', ch: [
    { no: 'Det er der borte, til venstre.', es: 'Está allá, a la izquierda.', ok: 1 },
    { no: 'Det er klokka tre.', es: 'Son las tres.', ok: 0, why: '«Hvor» = dónde. Te preguntaron un lugar, no la hora.' },
    { no: 'Jeg er toalettet.', es: 'Yo soy el baño.', ok: 0, why: 'Jaja, no. «Hvor er…?» = ¿dónde está…?' }] },
  { l: 1, q: 'Kan jeg få et glass vann?', es: '¿Me das un vaso de agua?', w: {
    es: 'Decile que sí, claro.', acc: ['ja selvfølgelig', 'ja klart', 'ja selvsagt', 'selvfølgelig', 'ja gjerne', 'ja det kan du', 'ja det kan du få'], kw: [['ja', 'selvfølgelig', 'klart', 'selvsagt', 'gjerne']], model: 'Ja, selvfølgelig!' } },
  { l: 1, q: 'Så god kaffe!', es: '¡Qué buen café!', w: {
    es: 'Agradecé.', acc: ['takk', 'tusen takk', 'takk skal du ha', 'mange takk'], kw: [['takk']], model: 'Tusen takk!' } },
  { l: 2, q: 'Er det ledig her?', es: '¿Está libre acá?', ch: [
    { no: 'Ja, bare sett deg.', es: 'Sí, sentate nomás.', ok: 1 },
    { no: 'Nei, jeg er ikke ledig.', es: 'No, yo no estoy libre.', ok: 0, why: 'Preguntaban por la mesa, no por vos.' },
    { no: 'Ja, det er gratis.', es: 'Sí, es gratis.', ok: 0, why: '«Ledig» = libre (desocupado), no «gratis».' }] },
  { l: 2, q: 'Hvor lenge har dere åpent i dag?', es: '¿Hasta qué hora abren hoy?', ch: [
    { no: 'Vi stenger klokka fem.', es: 'Cerramos a las cinco.', ok: 1 },
    { no: 'Vi stenger klokka sju.', es: 'Cerramos a las siete.', ok: 0, why: 'Mirá el cartel: Kafé Måken abre de 08 a 17. Cierra a las cinco.' },
    { no: 'Vi har åpent i to år.', es: 'Abrimos hace dos años.', ok: 0, why: '«Hvor lenge… i dag» = hasta cuándo hoy.' }] },
  { l: 2, q: 'Kan jeg betale med Vipps?', es: '¿Puedo pagar con Vipps (la app de pagos)?', ch: [
    { no: 'Ja, nummeret står ved kassa.', es: 'Sí, el número está en la caja.', ok: 1 },
    { no: 'Ja, jeg betaler for deg.', es: 'Sí, yo te pago.', ok: 0, why: '¡Muy generoso! Pero no: te preguntaron cómo pueden pagar.' },
    { no: 'Nei, vi har bare vann.', es: 'No, solo tenemos agua.', ok: 0, why: 'No tiene sentido.' }] },
  { l: 2, q: 'Skal jeg betale nå eller etterpå?', es: '¿Pago ahora o después?', ch: [
    { no: 'Du kan betale nå, takk.', es: 'Podés pagar ahora, gracias.', ok: 1 },
    { no: 'Jeg betaler etterpå.', es: 'Yo pago después.', ok: 0, why: 'El que paga es el cliente, no vos.' },
    { no: 'Nå er det mandag.', es: 'Ahora es lunes.', ok: 0, why: '«Nå» = ahora, pero la pregunta es cuándo pagar.' }] },
  { l: 2, q: 'Har dere noe uten gluten?', es: '¿Tienen algo sin gluten?', w: {
    es: 'Decile que sí: la sopa de tomate (tomatsuppen) es sin gluten.', acc: ['ja tomatsuppen er glutenfri', 'ja tomatsuppen er uten gluten', 'ja suppen er glutenfri', 'tomatsuppen er glutenfri', 'tomatsuppen er uten gluten'],
    kw: [['suppe', 'suppen', 'tomatsuppe', 'tomatsuppen'], ['glutenfri', 'gluten']], model: 'Ja, tomatsuppen er glutenfri.' } },
  { l: 3, q: 'Kan jeg få kvittering, takk?', es: '¿Me das el ticket?', w: {
    es: 'Decile «Sí, acá tenés» (vær så god).', acc: ['ja vær så god', 'vær så god', 'ja her er den', 'her er den', 'værsågod', 'ja værsågod'], kw: [['vær så god', 'værsågod', 'her er']], model: 'Ja, vær så god!' } },
  { l: 3, q: 'Jeg har vært her før. Er du ny?', es: 'Ya vine antes. ¿Sos nuevo/a?', w: {
    es: 'Decile que sí, que empezaste hace poco.', acc: ['ja jeg begynte nylig', 'ja jeg er ny', 'ja jeg begynte for noen dager siden', 'ja jeg er ny her', 'ja jeg begynte denne uka'],
    kw: [['ja'], ['ny', 'begynte', 'nylig']], model: 'Ja, jeg begynte for noen dager siden.' } },
  { l: 3, q: 'Det er altfor kaldt her inne!', es: '¡Hace demasiado frío acá adentro!', w: {
    es: 'Pedí perdón y decile que vas a cerrar la puerta.', acc: ['unnskyld jeg lukker døra', 'unnskyld jeg skal lukke døra', 'beklager jeg lukker døra', 'unnskyld jeg lukker døren', 'beklager jeg skal lukke døra'],
    kw: [['unnskyld', 'beklager'], ['lukke', 'lukker'], ['døra', 'døren', 'dør']], model: 'Unnskyld! Jeg lukker døra.' } }
];
/* la jefa te pide algo mientras trabajás: elegís la acción */
const BOSS_TASKS = [
  { no: 'Kan du tørke av bord tre?', es: '¿Podés limpiar la mesa tres?', a: '🧽' },
  { no: 'Vi trenger flere kopper. Kan du ta oppvasken?', es: 'Necesitamos más tazas. ¿Lavás los platos?', a: '🧼' },
  { no: 'Melka er tom. Kan du fylle på?', es: 'Se acabó la leche. ¿Reponés?', a: '🥛' },
  { no: 'Søpla er full. Kan du ta den ut?', es: 'La basura está llena. ¿La sacás?', a: '🗑️' },
  { no: 'Kan du lage en ny kanne kaffe?', es: '¿Podés hacer una jarra nueva de café?', a: '☕' },
  { no: 'Det er mye smuler på gulvet. Kan du feie?', es: 'Hay muchas migas en el piso. ¿Barrés?', a: '🧹' }
];
const BOSS_ICONS = ['🧽', '🧼', '🥛', '🗑️', '☕', '🧹'];

/* ---------- Matbua ---------- */
const SECTIONS = [['meieri', 'Meieri', '🥛'], ['brod', 'Brød og frokost', '🍞'], ['frukt', 'Frukt og grønt', '🥕'], ['kjott', 'Kjøtt og fisk', '🥩'], ['torr', 'Tørrvarer', '🥫'], ['ferdig', 'Ferdigmat og snacks', '🍕']];
const PRODUCTS = [
  ['melk', 'melk', 'leche', '🥛', 25, 'meieri'], ['ost', 'ost', 'queso', '🧀', 89, 'meieri'], ['smor', 'smør', 'manteca', '🧈', 45, 'meieri'],
  ['egg', 'egg', 'huevos (12)', '🥚', 49, 'meieri'], ['yoghurt', 'yoghurt', 'yogur', '🥣', 20, 'meieri'], ['romme', 'rømme', 'crema agria', '🫙', 25, 'meieri'],
  ['brod', 'brød', 'pan', '🍞', 39, 'brod'], ['havregryn', 'havregryn', 'avena', '🌾', 28, 'brod'], ['kaffepose', 'kaffe', 'café (paquete)', '☕', 69, 'brod'],
  ['tomater', 'tomater', 'tomates', '🍅', 30, 'frukt'], ['agurk', 'agurk', 'pepino', '🥒', 19, 'frukt'], ['lok', 'løk', 'cebolla', '🧅', 15, 'frukt'],
  ['poteter', 'poteter', 'papas', '🥔', 29, 'frukt'], ['gulrotter', 'gulrøtter', 'zanahorias', '🥕', 22, 'frukt'], ['salat', 'salat', 'lechuga', '🥬', 29, 'frukt'],
  ['epler', 'epler', 'manzanas', '🍎', 35, 'frukt'], ['bananer', 'bananer', 'bananas', '🍌', 28, 'frukt'], ['paprika', 'paprika', 'morrón', '🫑', 18, 'frukt'],
  ['kjottdeig', 'kjøttdeig', 'carne picada', '🥩', 59, 'kjott'], ['kylling', 'kyllingfilet', 'pechuga de pollo', '🍗', 99, 'kjott'], ['laks', 'laks', 'salmón', '🐟', 129, 'kjott'],
  ['pasta', 'pasta', 'fideos', '🍝', 22, 'torr'], ['ris', 'ris', 'arroz', '🍚', 32, 'torr'], ['tomatsaus', 'tomatsaus', 'salsa de tomate', '🥫', 25, 'torr'],
  ['tacolefser', 'tacolefser', 'tortillas para taco', '🌮', 32, 'torr'], ['tacokrydder', 'tacokrydder', 'condimento para taco', '🌶️', 15, 'torr'], ['mais', 'mais', 'choclo (lata)', '🌽', 19, 'torr'],
  ['pizza', 'frossenpizza', 'pizza congelada', '🍕', 49, 'ferdig'], ['sjokolade', 'sjokolade', 'chocolate', '🍫', 25, 'ferdig'], ['potetgull', 'potetgull', 'papas fritas (bolsa)', '🍟', 29, 'ferdig']
].map(([id, no, es, e, p, s]) => ({ id, no, es, e, p, s }));

/* ---------- cocina ---------- */
const ACTIONS = {
  kok: ['🫕', 'koke', 'hervir'], stek: ['🍳', 'steke', 'freír / dorar'], kutt: ['🔪', 'kutte', 'cortar'], bland: ['🥄', 'røre / vispe', 'mezclar / batir'],
  krydre: ['🧂', 'krydre / strø', 'condimentar / espolvorear'], hell: ['🫗', 'helle', 'verter'], skrell: ['🥔', 'skrelle', 'pelar'], varm: ['🔥', 'varme', 'calentar'],
  vent: ['⏲️', 'vente / småkoke', 'esperar / hervir a fuego bajo'], knekk: ['🥚', 'knekke', 'romper (huevos)'], server: ['🍽️', 'servere', 'servir']
};
const RECIPES = [
  { id: 'pasta', no: 'Pasta med tomatsaus', es: 'Fideos con salsa de tomate', e: '🍝', need: ['pasta', 'tomatsaus', 'lok'], opt: ['ost'], food: 45, steps: [
    ['Kok opp vann i en stor kjele.', 'Hacé hervir agua en una olla grande.', 'kok'],
    ['Kutt løken i små biter.', 'Cortá la cebolla en trocitos.', 'kutt'],
    ['Stek løken i litt olje.', 'Dorá la cebolla en un poco de aceite.', 'stek'],
    ['Hell tomatsausen over løken.', 'Echá la salsa de tomate sobre la cebolla.', 'hell'],
    ['Kok pastaen i ti minutter.', 'Herví los fideos diez minutos.', 'kok'],
    ['Server pastaen med revet ost.', 'Serví los fideos con queso rallado.', 'server']] },
  { id: 'omelett', no: 'Omelett', es: 'Omelette', e: '🍳', need: ['egg', 'ost'], opt: ['tomater', 'paprika'], food: 35, steps: [
    ['Knekk fire egg i en bolle.', 'Rompé cuatro huevos en un bol.', 'knekk'],
    ['Visp eggene med litt salt og pepper.', 'Batí los huevos con sal y pimienta.', 'bland'],
    ['Kutt tomaten og paprikaen i biter.', 'Cortá el tomate y el morrón en pedazos.', 'kutt'],
    ['Stek omeletten i en panne på middels varme.', 'Cociná la omelette en una sartén a fuego medio.', 'stek'],
    ['Strø revet ost over omeletten.', 'Espolvoreá queso rallado sobre la omelette.', 'krydre'],
    ['Server med en skive brød.', 'Serví con una rodaja de pan.', 'server']] },
  { id: 'taco', no: 'Fredagstaco', es: 'Taco de los viernes (¡tradición noruega!)', e: '🌮', need: ['tacolefser', 'kjottdeig', 'tacokrydder', 'salat'], opt: ['mais', 'tomater', 'agurk', 'ost', 'romme'], food: 55, steps: [
    ['Stek kjøttdeigen i en stor panne.', 'Dorá la carne picada en una sartén grande.', 'stek'],
    ['Ha i tacokrydder og litt vann.', 'Agregá el condimento para taco y un poco de agua.', 'krydre'],
    ['La det småkoke i fem minutter.', 'Dejalo a fuego bajo cinco minutos.', 'vent'],
    ['Kutt salat, tomat og agurk.', 'Cortá lechuga, tomate y pepino.', 'kutt'],
    ['Varm tacolefsene i ovnen.', 'Calentá las tortillas en el horno.', 'varm'],
    ['Sett alt på bordet. Kos dere!', 'Poné todo en la mesa. ¡Disfruten!', 'server']] },
  { id: 'laks', no: 'Laks med poteter', es: 'Salmón con papas', e: '🐟', need: ['laks', 'poteter', 'gulrotter'], opt: ['smor'], food: 55, steps: [
    ['Skrell potetene.', 'Pelá las papas.', 'skrell'],
    ['Kok potetene i tjue minutter.', 'Herví las papas veinte minutos.', 'kok'],
    ['Kutt gulrøttene i staver.', 'Cortá las zanahorias en bastones.', 'kutt'],
    ['Krydre laksen med salt og pepper.', 'Condimentá el salmón con sal y pimienta.', 'krydre'],
    ['Stek laksen i fire minutter på hver side.', 'Cociná el salmón cuatro minutos de cada lado.', 'stek'],
    ['Server med smør og sitron.', 'Serví con manteca y limón.', 'server']] },
  { id: 'kylling', no: 'Kylling med ris', es: 'Pollo con arroz', e: '🍗', need: ['kylling', 'ris', 'paprika'], opt: ['lok'], food: 50, steps: [
    ['Kok risen i tjue minutter.', 'Herví el arroz veinte minutos.', 'kok'],
    ['Kutt kyllingen i strimler.', 'Cortá el pollo en tiras.', 'kutt'],
    ['Stek kyllingen til den er gjennomstekt.', 'Cociná el pollo hasta que esté bien hecho.', 'stek'],
    ['Krydre med salt, pepper og litt soyasaus.', 'Condimentá con sal, pimienta y un poco de salsa de soja.', 'krydre'],
    ['Server kyllingen med ris.', 'Serví el pollo con arroz.', 'server']] },
  { id: 'grot', no: 'Havregrøt', es: 'Avena cocida (desayuno)', e: '🥣', need: ['havregryn', 'melk'], opt: ['epler', 'bananer'], food: 35, steps: [
    ['Hell havregryn og melk i en kjele.', 'Echá la avena y la leche en una olla.', 'hell'],
    ['Rør godt.', 'Revolvé bien.', 'bland'],
    ['Kok opp grøten.', 'Llevá la avena a hervor.', 'kok'],
    ['La grøten småkoke i fem minutter.', 'Dejala a fuego bajo cinco minutos.', 'vent'],
    ['Server med epler og kanel.', 'Serví con manzana y canela.', 'server']] }
];
/* cosas para picar sin cocinar */
const SNACKS = [
  { need: ['brod', 'ost'], no: 'brødskiver med ost', es: 'pan con queso', food: 25 },
  { need: ['brod', 'smor'], no: 'brødskiver med smør', es: 'pan con manteca', food: 20 },
  { need: ['yoghurt'], no: 'en yoghurt', es: 'un yogur', food: 12 },
  { need: ['bananer'], no: 'en banan', es: 'una banana', food: 8 },
  { need: ['epler'], no: 'et eple', es: 'una manzana', food: 8 },
  { need: ['sjokolade'], no: 'litt sjokolade', es: 'un poco de chocolate', food: 8, mood: 5 },
  { need: ['potetgull'], no: 'potetgull', es: 'papas fritas', food: 10, mood: 4 }
];

/* ---------- trabajos ---------- */
const JOBS = [
  { id: 'kafe', firm: 'Kafé Måken', e: '☕', title: 'Servitør (deltid)', from: 1,
    text: ['Vi søker en blid og serviceinnstilt servitør.', 'Arbeidstid: dagtid, også lørdager.', 'Du må kunne litt norsk. Erfaring er en fordel, men ikke et krav.', 'Søknadsfrist: snarest.'],
    es: 'Buscan camarero/a amable, medio tiempo, de día y también sábados. Algo de noruego. La experiencia suma, pero no es requisito. Postulación: cuanto antes.' },
  { id: 'hotell', firm: 'Fjordhotellet', e: '🏨', title: 'Resepsjonist (nattskift)', from: 1,
    text: ['Vi søker resepsjonist til nattskift.', 'Krav: flytende norsk og engelsk, muntlig og skriftlig.', 'Minst to års erfaring fra resepsjon.'],
    es: 'Recepcionista de noche. Requisitos: noruego e inglés fluidos, hablados y escritos. Mínimo dos años de experiencia.' },
  { id: 'lager', firm: 'Nordlager AS', e: '📦', title: 'Lagermedarbeider', from: 1,
    text: ['Vi søker lagermedarbeider fra 1. januar.', 'Krav: førerkort klasse B og truckførerbevis.', 'Arbeidstid: 06–14.'],
    es: 'Empleado/a de depósito desde el 1 de enero. Requisitos: licencia de conducir B y carnet de autoelevador. Horario: 6 a 14.' },
  { id: 'matbua', firm: 'Matbua Lysvik', e: '🛒', title: 'Butikkmedarbeider (100 %)', from: 13,
    text: ['Vi søker en butikkmedarbeider i full stilling.', 'Du snakker godt norsk og liker å hjelpe kunder.', 'Vi tilbyr fast stilling og gode kolleger.', 'Intervjuer holdes i januar.'],
    es: 'Empleado/a de supermercado, tiempo completo. Buen noruego y ganas de ayudar a clientes. Puesto fijo. Entrevistas en enero.' }
];

/* ---------- noticias ---------- */
const NEWS = [
  ['Julemarked på torget i helgen', 'Mercado navideño en la plaza este fin de semana'],
  ['Ny bussrute til sentrum fra januar', 'Nueva línea de colectivo al centro desde enero'],
  ['Biblioteket har gratis norskkafé hver torsdag', 'La biblioteca hace «café de noruego» gratis todos los jueves'],
  ['Strømprisen går opp denne vinteren', 'El precio de la luz sube este invierno'],
  ['Lysvik IL vant 3–1 i helgen', 'El club Lysvik ganó 3 a 1 el fin de semana'],
  ['Mange syke: influensaen er her', 'Muchos enfermos: llegó la gripe'],
  ['Matbua: laks på tilbud denne uka', 'Matbua: salmón en oferta esta semana'],
  ['Kommunen trenger frivillige til dugnad', 'El municipio necesita voluntarios para una jornada comunitaria (dugnad)'],
  ['Husk refleks i mørket!', '¡Acordate de usar reflectante en la oscuridad!'],
  ['Skisporet i Lysvikmarka er åpent', 'La pista de esquí de fondo del bosque de Lysvik está abierta'],
  ['Fergen er innstilt på grunn av vind', 'El ferry está suspendido por el viento'],
  ['Nordlys kan sees i natt', 'Esta noche se puede ver la aurora boreal']
];
const WEATHER = [
  { k: 'snø', e: '🌨️', no: 'Det snør', es: 'nieva' },
  { k: 'sol', e: '☀️', no: 'Sol og kaldt', es: 'sol y frío' },
  { k: 'skyet', e: '☁️', no: 'Overskyet', es: 'nublado' },
  { k: 'vind', e: '💨', no: 'Mye vind', es: 'mucho viento' },
  { k: 'sludd', e: '🌧️', no: 'Sludd', es: 'aguanieve' }
];

/* ---------- charlas con los vecinos (una por vez, sin repetir enseguida) ---------- */
const TALK = {
  kari: [
    [{ say: 'kari', no: 'Så kaldt det er i dag! Det er minus åtte ute.', es: '¡Qué frío hace hoy! Hace ocho bajo cero.' },
     { ch: [{ no: 'Ja, jeg fryser! Det er mye kaldere enn hjemme.', es: '¡Sí, me congelo! Hace mucho más frío que en mi país.', ok: 1 },
            { no: 'Ja, det er veldig varmt.', es: 'Sí, hace mucho calor.', ok: 0, why: '«Kaldt» = frío. «Varmt» = calor.' },
            { no: 'Nei, jeg er åtte.', es: 'No, yo tengo ocho.', ok: 0, why: 'Hablaba de la temperatura: minus åtte = -8 °C.' }] },
     { say: 'kari', no: 'Husk ull! Ull er det beste mot kulda.', es: '¡Acordate de la lana! La lana es lo mejor contra el frío.' }],
    [{ say: 'kari', no: 'Har dere funnet dere til rette i leiligheten?', es: '¿Ya se acomodaron en el departamento?' },
     { ch: [{ no: 'Ja, takk, vi trives veldig godt.', es: 'Sí, gracias, estamos muy a gusto.', ok: 1 },
            { no: 'Nei, vi har ikke funnet leiligheten.', es: 'No, no encontramos el departamento.', ok: 0, why: '«Finne seg til rette» = acomodarse, adaptarse. No es «encontrar».' },
            { no: 'Ja, jeg fant den på gata.', es: 'Sí, la encontré en la calle.', ok: 0, why: 'Jaja. «Finne seg til rette» = sentirse cómodo en un lugar nuevo.' }] },
     { say: 'kari', no: 'Så fint! Bare si ifra hvis dere trenger noe.', es: '¡Qué bien! Avisen si necesitan algo.' }],
    [{ say: 'kari', no: 'Skal dere feire jul i Norge i år?', es: '¿Van a pasar la Navidad en Noruega este año?' },
     { w: { es: 'Contale si van a pasar la Navidad acá o no.', acc: ['ja vi skal feire jul i lysvik', 'ja vi skal feire jul her', 'ja vi skal feire jul i norge', 'nei vi skal reise hjem', 'ja vi skal være her'],
            kw: [['ja', 'nei'], ['skal', 'feire', 'jul', 'reise', 'være']], model: 'Ja, vi skal feire jul i Lysvik i år.' } },
     { say: 'kari', no: 'Da må du smake ribbe og pinnekjøtt! Det er norsk julemat.', es: '¡Entonces tenés que probar ribbe y pinnekjøtt! Es la comida navideña noruega.' }],
    [{ say: 'kari', no: 'Barnebarnet mitt bor i Spania. Snakker du spansk?', es: 'Mi nieto vive en España. ¿Hablás español?' },
     { w: { es: 'Decile que sí, que el español es tu lengua materna (morsmålet mitt).', acc: ['ja spansk er morsmålet mitt', 'ja det er morsmålet mitt', 'ja jeg snakker spansk', 'ja spansk er mitt morsmål'],
            kw: [['ja'], ['spansk', 'morsmål', 'morsmålet']], model: 'Ja, spansk er morsmålet mitt.' } },
     { say: 'kari', no: 'Så spennende! Da kan du lære meg litt spansk, og jeg lærer deg norsk.', es: '¡Qué lindo! Entonces vos me enseñás español y yo te enseño noruego.' }],
    [{ say: 'kari', no: 'Husk å måke trappa hvis det snør i natt. Det er din tur denne uka.', es: '' , hide: 1 },
     { q: '¿Qué te pidió Kari?', ch: [{ es: 'Palear la nieve de la escalera si nieva esta noche: esta semana te toca.', ok: 1 },
            { es: 'Que la ayudes a subir la escalera esta noche.', ok: 0, why: '«Måke» = palear nieve. «Din tur» = te toca a vos.' },
            { es: 'Que no hagas ruido en la escalera de noche.', ok: 0, why: '«Måke trappa» = sacar la nieve de la escalera.' }] },
     { me: 'Ja, det skal jeg gjøre!' }]
  ],
  jonas: [
    [{ say: 'jonas', no: 'Liker du å gå på ski?', es: '¿Te gusta esquiar?' },
     { w: { es: 'Decile que nunca probaste, pero que te gustaría aprender.', acc: ['jeg har aldri prøvd men jeg vil gjerne lære', 'nei jeg har aldri prøvd', 'jeg har aldri prøvd', 'jeg har ikke prøvd men jeg vil gjerne lære'],
            kw: [['aldri', 'ikke'], ['prøvd', 'prøve', 'gått']], model: 'Jeg har aldri prøvd, men jeg vil gjerne lære!' } },
     { say: 'jonas', no: 'Da må vi ta deg med i skisporet! Nordmenn er født med ski på beina, sier de.', es: '¡Entonces te llevamos a la pista! Dicen que los noruegos nacen con esquíes puestos.' }],
    [{ say: 'jonas', no: 'Har du hørt uttrykket «ut på tur, aldri sur»?', es: '', hide: 1 },
     { q: '¿Qué significa «ut på tur, aldri sur»?', ch: [{ es: 'Cuando salís de excursión, nunca estás de mal humor.', ok: 1 },
            { es: 'Nunca salgas de excursión si hace frío.', ok: 0, why: '«Sur» = de mal humor (o agrio). Es el lema noruego de las caminatas.' },
            { es: 'Las excursiones nunca son aburridas.', ok: 0, why: 'Cerca, pero «sur» = de mal humor.' }] },
     { say: 'jonas', no: 'Akkurat! Det er nesten et nasjonalt motto.', es: '¡Exacto! Es casi un lema nacional.' }],
    [{ say: 'jonas', no: 'Det er fotball på TV i kveld. Liker du fotball?', es: 'Esta noche hay fútbol en la tele. ¿Te gusta el fútbol?' },
     { w: { es: 'Respondé si te gusta o no.', acc: ['ja jeg elsker fotball', 'ja jeg liker fotball', 'nei jeg liker ikke fotball', 'ja veldig'],
            kw: [['ja', 'nei', 'elsker', 'liker']], model: 'Ja, jeg elsker fotball!' } },
     { say: 'jonas', no: 'Kom gjerne og se kampen med oss en gang!', es: '¡Vení a ver un partido con nosotros alguna vez!' }],
    [{ say: 'jonas', no: 'Hva gjorde du i går?', es: '¿Qué hiciste ayer?' },
     { w: { es: 'Contale algo que hiciste ayer (en pasado: jobbet, handlet, gikk, lagde…).', acc: [],
            kw: [['var', 'jobbet', 'gikk', 'spiste', 'handlet', 'så', 'sov', 'lagde', 'besøkte', 'hadde', 'leste', 'snakket', 'kjøpte', 'laget']], model: 'I går jobbet jeg, og så lagde jeg middag.' } },
     { say: 'jonas', no: 'Høres bra ut! Jeg løp ti kilometer i snøen. Helt sprøtt!', es: '¡Suena bien! Yo corrí diez kilómetros en la nieve. ¡Una locura!' }],
    [{ say: 'jonas', no: 'Har du fått deg refleks? Det er mørkt nesten hele dagen nå.', es: '¿Ya tenés reflectante? Ahora está oscuro casi todo el día.' },
     { ch: [{ no: 'Nei, hva er det?', es: 'No, ¿qué es eso?', ok: 1 },
            { no: 'Ja, jeg er mørk.', es: 'Sí, soy oscuro/a.', ok: 0, why: '«Mørkt» habla de la oscuridad del invierno.' }] },
     { say: 'jonas', no: 'En refleks er en liten ting du henger på jakka, så bilene ser deg i mørket. Du får en av meg!', es: 'Un reflectante es una cosita que colgás en la campera para que los autos te vean en la oscuridad. ¡Te regalo uno!' }]
  ],
  ahmed: [
    [{ say: 'ahmed', no: 'Hvor kommer du fra, egentlig?', es: '¿De dónde sos, en realidad?' },
     { w: { es: 'Decile de dónde venís.', acc: [], kw: [['kommer fra', 'fra']], model: 'Jeg kommer fra Argentina.' } },
     { say: 'ahmed', no: 'Kult! Jeg kommer fra Syria. Norsk var vanskelig i begynnelsen, men det blir bedre for hver dag.', es: '¡Genial! Yo soy de Siria. Al principio el noruego era difícil, pero mejora cada día.' }],
    [{ say: 'ahmed', no: 'Har du bestilt skattekort?', es: '', hide: 1 },
     { ch: [{ no: 'Nei, hva er det?', es: 'No, ¿qué es eso?', ok: 1 },
            { no: 'Ja, jeg har et kort med skatt.', es: 'Sí, tengo una tarjeta con impuestos.', ok: 0, why: 'Si no sabés qué es, ¡preguntá!' }] },
     { say: 'ahmed', no: 'Du trenger skattekort for å betale riktig skatt av lønna. Du bestiller det på nettsidene til Skatteetaten.', es: '', hide: 1 },
     { q: '¿Qué te explicó Ahmed?', ch: [{ es: 'Que necesitás la tarjeta de impuestos para pagar el impuesto correcto sobre el sueldo, y se pide en la web de Skatteetaten.', ok: 1 },
            { es: 'Que con la tarjeta pagás menos en el supermercado.', ok: 0, why: '«Skatt» = impuesto. «Lønna» = el sueldo.' },
            { es: 'Que hay que ir a buscarla al banco.', ok: 0, why: 'Dijo «på nettsidene» = en el sitio web.' }] }],
    [{ say: 'ahmed', no: 'Et tips: nordmenn sier «takk for sist» når de møter noen de har sett før.', es: '', hide: 1 },
     { q: '¿Cuándo se dice «takk for sist»?', ch: [{ es: 'Cuando volvés a ver a alguien: «gracias por la última vez».', ok: 1 },
            { es: 'Cuando te despedís para siempre.', ok: 0, why: '«Sist» = última vez. Se dice al reencontrarse.' },
            { es: 'Cuando alguien te paga la última cuenta.', ok: 0, why: 'No tiene que ver con plata.' }] }],
    [{ say: 'ahmed', no: 'Skal vi ta en kaffe etter jobb en dag?', es: '¿Tomamos un café después del trabajo algún día?' },
     { w: { es: 'Decile que sí, con gusto.', acc: ['ja gjerne', 'ja det vil jeg gjerne', 'gjerne', 'ja det høres hyggelig ut', 'ja gjerne det'],
            kw: [['ja', 'gjerne', 'hyggelig']], model: 'Ja, gjerne! Det høres hyggelig ut.' } },
     { say: 'ahmed', no: 'Topp! Jeg vet om et sted med verdens beste kanelboller. Nesten like gode som våre.', es: '¡Bárbaro! Conozco un lugar con los mejores rollos de canela. Casi tan buenos como los nuestros.' }],
    [{ say: 'ahmed', no: 'Ingrid er streng, men hun er rettferdig. Hvis du gjør en feil, bare si unnskyld og fortsett.', es: '', hide: 1 },
     { q: '¿Qué te dice Ahmed de Ingrid?', ch: [{ es: 'Es estricta pero justa. Si te equivocás, pedí perdón y seguí.', ok: 1 },
            { es: 'Es injusta y no le gustan los errores.', ok: 0, why: '«Rettferdig» = justa.' },
            { es: 'Es buena onda y nunca se enoja.', ok: 0, why: '«Streng» = estricta.' }] }]
  ],
  ingrid: [
    [{ say: 'ingrid', no: 'Hei! Hva kan jeg gi deg i dag?', es: '¡Hola! ¿Qué te sirvo hoy?' },
     { w: { es: 'Pedí un café (o lo que quieras del menú) con «Jeg vil gjerne ha…».', acc: [], kw: [['kaffe', 'te', 'kakao', 'latte', 'cappuccino', 'juice', 'vaffel', 'kanelbolle', 'skolebolle']], model: 'Jeg vil gjerne ha en kaffe, takk.' } },
     { say: 'ingrid', no: 'Det blir trettini kroner. Vær så god!', es: 'Son treinta y nueve coronas. ¡Acá tenés!', fx: 'buyCoffee' }]
  ]
};

/* temas para charlar con tu pareja a la noche */
const PTALK = [
  [{ say: 'P', no: 'Jeg savner familien min litt i kveld.', es: 'Esta noche extraño un poco a mi familia.' },
   { ch: [{ no: 'Skal vi ringe dem etter middag?', es: '¿Los llamamos después de cenar?', ok: 1 },
          { no: 'Jeg savner ikke middag.', es: 'Yo no extraño la cena.', ok: 0, why: '«Savne» = extrañar. Respondé algo que consuele.' }] },
   { say: 'P', no: 'Ja, det gjør vi. Takk.', es: 'Sí, hagamos eso. Gracias.' }],
  [{ say: 'P', no: 'Jeg lærte et nytt ord i dag: «koselig». Vet du hva det betyr?', es: 'Hoy aprendí una palabra nueva: «koselig». ¿Sabés qué significa?' },
   { q: '¿Qué significa «koselig»?', ch: [{ es: 'Acogedor, agradable, cálido (como una tarde con velas y amigos).', ok: 1 },
          { es: 'Caro.', ok: 0, why: 'Caro es «dyrt».' }, { es: 'Cansado.', ok: 0, why: 'Cansado es «sliten».' }] },
   { say: 'P', no: 'Riktig! Nordmenn sier det hele tiden. Det er koselig her hjemme, synes jeg.', es: '¡Bien! Los noruegos lo dicen todo el tiempo. Me parece que acá en casa es koselig.' }],
  [{ say: 'P', no: 'Hva skal vi gjøre i helgen?', es: '¿Qué hacemos el fin de semana?' },
   { w: { es: 'Proponé un plan (Vi kan… = podemos…).', acc: [], kw: [['vi kan', 'skal vi', 'vi skal', 'kan vi', 'jeg vil', 'la oss']], model: 'Vi kan gå på julemarkedet på lørdag!' } },
   { say: 'P', no: 'God idé! Det gjør vi.', es: '¡Buena idea! Hagamos eso.' }],
  [{ say: 'P', no: 'En kollega spurte om vi vil komme på middag på lørdag. Hun bor rett ved parken.', es: '', hide: 1 },
   { q: '¿Qué te contó?', ch: [{ es: 'Una compañera los invitó a cenar el sábado; vive al lado del parque.', ok: 1 },
          { es: 'Una compañera quiere venir a cenar el sábado a casa.', ok: 0, why: '«Komme på middag» = ir a cenar (a lo de ella).' },
          { es: 'Una compañera se mudó al parque.', ok: 0, why: '«Bor rett ved parken» = vive justo al lado del parque.' }] },
   { w: { es: 'Decí que te parece lindo (Så hyggelig / Det høres koselig ut).', acc: ['så hyggelig', 'det høres koselig ut', 'så koselig', 'det høres hyggelig ut', 'så fint'], kw: [['hyggelig', 'koselig', 'fint', 'gøy']], model: 'Så hyggelig! Det høres koselig ut.' } }],
  [{ say: 'P', no: 'Det er så mørkt nå. Sola går ned før klokka tre!', es: 'Está tan oscuro ahora. ¡El sol se pone antes de las tres!' },
   { ch: [{ no: 'Ja, men vi kan tenne lys og ha det koselig.', es: 'Sí, pero podemos prender velas y estar cómodos.', ok: 1 },
          { no: 'Ja, klokka er tre.', es: 'Sí, son las tres.', ok: 0, why: 'Hablaba de lo temprano que oscurece.' }] }]
];

/* ---------- libros cortitos de la biblioteca (lectura + comprensión) ---------- */
const BOKER = [
  { t: 'Dugnad', no: ['I Norge er det vanlig med dugnad.', 'Det betyr at naboene jobber sammen, gratis.', 'De rydder i hagen, maler gjerdet eller vasker trappa.', 'Etterpå drikker alle kaffe og spiser vafler sammen.'],
    es: 'En Noruega es común la «dugnad»: los vecinos trabajan juntos, gratis. Ordenan el jardín, pintan la cerca o limpian la escalera. Después todos toman café y comen waffles juntos.',
    q: [['¿Qué es una dugnad?', 'Trabajo entre vecinos, sin cobrar.', 'Una fiesta con baile.', 'Un impuesto del municipio.'], ['¿Qué hacen al final?', 'Toman café y comen waffles.', 'Se van a dormir temprano.', 'Pagan una cuota.']],
    w: 'Hos oss hjelper naboene også hverandre.' },
  { t: 'Allemannsretten', no: ['I Norge har alle rett til å gå på tur i skogen og på fjellet.', 'Det gjelder også på privat land.', 'Du kan telte én natt, men ikke for nær hus og hytter.', 'Husk å ta med søpla di hjem!'],
    es: 'En Noruega todos tienen derecho a caminar por el bosque y la montaña, también en tierras privadas. Podés acampar una noche, pero no muy cerca de casas o cabañas. ¡Acordate de llevarte tu basura!',
    q: [['¿Qué podés hacer en el bosque?', 'Caminar y acampar una noche, aunque sea privado.', 'Nada: es todo privado.', 'Construir una cabaña.'], ['¿Qué tenés que llevarte a casa?', 'Tu basura.', 'Una piedra de recuerdo.', 'La carpa del vecino.']],
    w: 'Hjemme kan man ikke telte overalt.' },
  { t: 'Den syttende mai', no: ['Den syttende mai er Norges nasjonaldag.', 'Barna går i tog gjennom byen med flagg.', 'Mange har på seg bunad, en tradisjonell drakt.', 'Alle spiser is og pølser hele dagen.'],
    es: 'El 17 de mayo es el día nacional de Noruega. Los chicos desfilan por el pueblo con banderas. Muchos se ponen el «bunad», un traje tradicional. Todos comen helado y salchichas todo el día.',
    q: [['¿Qué se celebra el 17 de mayo?', 'El día nacional de Noruega.', 'La Navidad.', 'El fin de las clases.'], ['¿Qué come todo el mundo?', 'Helado y salchichas.', 'Salmón y papas.', 'Torta de zanahoria.']],
    w: 'Vår nasjonaldag er i mai også.' },
  { t: 'Matpakka', no: ['Mange nordmenn tar med matpakke på jobb og skole.', 'Det er ofte to eller tre brødskiver.', 'På brødet har de ost, leverpostei eller brunost.', 'Matpakka er pakket inn i matpapir.'],
    es: 'Muchos noruegos llevan vianda al trabajo y a la escuela. Suelen ser dos o tres rodajas de pan, con queso, paté de hígado o queso marrón. La vianda va envuelta en papel para alimentos.',
    q: [['¿Qué es la «matpakke»?', 'Una vianda con pan que llevan al trabajo o la escuela.', 'Un restaurante barato.', 'Un paquete del correo.'], ['¿Qué ponen arriba del pan?', 'Queso, paté o queso marrón.', 'Dulce de leche.', 'Carne asada.']],
    w: 'Jeg spiser ofte varm mat til lunsj.' },
  { t: 'Mørketida', no: ['Om vinteren er det mørkt nesten hele dagen i Nord-Norge.', 'Det heter mørketid.', 'Mange tenner stearinlys og koser seg inne.', 'Når du går ute, er det viktig å bruke refleks.'],
    es: 'En invierno, en el norte de Noruega, está oscuro casi todo el día. Se llama «mørketid» (época oscura). Muchos prenden velas y se quedan cómodos adentro. Si caminás afuera, es importante usar reflectante.',
    q: [['¿Qué es la «mørketid»?', 'La época del invierno en que casi no hay luz.', 'Un chocolate oscuro.', 'La hora de dormir de los chicos.'], ['¿Qué es importante al caminar afuera?', 'Usar reflectante.', 'Llevar paraguas.', 'Caminar rápido.']],
    w: 'Hjemme er det lyst om vinteren.' },
  { t: 'Hytta', no: ['Mange nordmenn har en hytte på fjellet eller ved sjøen.', 'På hytta er det ofte ikke strøm eller vann i springen.', 'Likevel drar folk dit i helgene og i ferien.', 'De går på ski, fisker og slapper av.'],
    es: 'Muchos noruegos tienen una cabaña («hytte») en la montaña o junto al mar. Muchas veces no tiene luz eléctrica ni agua de canilla. Igual van los fines de semana y en vacaciones: esquían, pescan y descansan.',
    q: [['¿Qué es una «hytte»?', 'Una cabaña en la montaña o junto al mar.', 'Un hotel de lujo.', 'Un barco de pesca.'], ['¿Qué suele faltar en la hytte?', 'Luz eléctrica o agua de canilla.', 'Camas.', 'Ventanas.']],
    w: 'Vi drar ofte til stranda i ferien.' }
];
/* feria de cosas usadas en el parque (sábados) */
const LOPPE = [
  { no: 'en lusekofte', es: 'un pulóver noruego tejido (lusekofte)', e: '🧶', p: 250 },
  { no: 'et par ski', es: 'un par de esquís', e: '🎿', p: 400 },
  { no: 'en gammel radio', es: 'una radio vieja', e: '📻', p: 150 },
  { no: 'en kokebok', es: 'un libro de recetas noruegas', e: '📕', p: 80 },
  { no: 'ei kaffekanne av kobber', es: 'una cafetera de cobre', e: '☕', p: 120 },
  { no: 'en spark', es: 'un trineo-silla para empujar sobre la nieve (spark)', e: '🛷', p: 300 }
];

return { DAYS, DAYS_ES, PLACES, NPCS, MENU, MODS, CUSTOMERS, CAFE_TALK, BOSS_TASKS, BOSS_ICONS, SECTIONS, PRODUCTS, ACTIONS, RECIPES, SNACKS, JOBS, NEWS, WEATHER, TALK, PTALK, BOKER, LOPPE };
})();
