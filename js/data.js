/* Lysvik – contenido noruego (bokmål) */
'use strict';

// [sustantivo, género, español, emoji, forma definida, plural, plural definido] (ku y kjøkken sin plural: tienen dos formas válidas)
const NOUNS = [
  ['bil','en','auto','🚗','bilen','biler','bilene'],['båt','en','barco','⛵','båten','båter','båtene'],['fisk','en','pez / pescado','🐟','fisken','fisker','fiskene'],
  ['hund','en','perro','🐕','hunden','hunder','hundene'],['katt','en','gato','🐈','katten','katter','kattene'],['stol','en','silla','🪑','stolen','stoler','stolene'],
  ['kopp','en','taza','☕','koppen','kopper','koppene'],['skole','en','escuela','🏫','skolen','skoler','skolene'],['butikk','en','tienda','🏪','butikken','butikker','butikkene'],
  ['buss','en','colectivo / bus','🚌','bussen','busser','bussene'],['sykkel','en','bicicleta','🚲','sykkelen','sykler','syklene'],['telefon','en','teléfono','📱','telefonen','telefoner','telefonene'],
  ['nøkkel','en','llave','🔑','nøkkelen','nøkler','nøklene'],['sko','en','zapato','👟','skoen','sko','skoene'],['genser','en','suéter','🧶','genseren','gensere','genserne'],
  ['fugl','en','pájaro','🐦','fuglen','fugler','fuglene'],['måne','en','luna','🌙','månen','måner','månene'],['blomst','en','flor','🌷','blomsten','blomster','blomstene'],
  ['kniv','en','cuchillo','🔪','kniven','kniver','knivene'],['sekk','en','mochila','🎒','sekken','sekker','sekkene'],['ost','en','queso','🧀','osten','oster','ostene'],
  ['hest','en','caballo','🐴','hesten','hester','hestene'],['vei','en','camino','🛣️','veien','veier','veiene'],['stjerne','en','estrella','⭐','stjernen','stjerner','stjernene'],
  ['bok','ei','libro','📖','boka','bøker','bøkene'],['dør','ei','puerta','🚪','døra','dører','dørene'],['klokke','ei','reloj','⏰','klokka','klokker','klokkene'],
  ['jakke','ei','campera','🧥','jakka','jakker','jakkene'],['sol','ei','sol','☀️','sola','soler','solene'],['hytte','ei','cabaña','🛖','hytta','hytter','hyttene'],
  ['seng','ei','cama','🛏️','senga','senger','sengene'],['flaske','ei','botella','🍾','flaska','flasker','flaskene'],['ku','ei','vaca','🐄','kua'],
  ['øy','ei','isla','🏝️','øya','øyer','øyene'],['bru','ei','puente','🌉','brua','bruer','bruene'],['pære','ei','pera','🍐','pæra','pærer','pærene'],
  ['lampe','ei','lámpara','💡','lampa','lamper','lampene'],['veske','ei','cartera / bolso','👜','veska','vesker','veskene'],['jente','ei','nena','👧','jenta','jenter','jentene'],
  ['mus','ei','ratón','🐭','musa','mus','musene'],['hånd','ei','mano','✋','hånda','hender','hendene'],['elv','ei','río','🏞️','elva','elver','elvene'],
  ['hus','et','casa','🏠','huset','hus','husene'],['eple','et','manzana','🍎','eplet','epler','eplene'],['vindu','et','ventana','🪟','vinduet','vinduer','vinduene'],
  ['tre','et','árbol','🌲','treet','trær','trærne'],['fjell','et','montaña','⛰️','fjellet','fjell','fjellene'],['egg','et','huevo','🥚','egget','egg','eggene'],
  ['brev','et','carta','✉️','brevet','brev','brevene'],['bilde','et','cuadro / foto','🖼️','bildet','bilder','bildene'],['kart','et','mapa','🗺️','kartet','kart','kartene'],
  ['tog','et','tren','🚆','toget','tog','togene'],['fly','et','avión','✈️','flyet','fly','flyene'],['barn','et','niño/a','👶','barnet','barn','barna'],
  ['hjerte','et','corazón','❤️','hjertet','hjerter','hjertene'],['glass','et','vaso','🥛','glasset','glass','glassene'],['skip','et','buque','🚢','skipet','skip','skipene'],
  ['øye','et','ojo','👁️','øyet','øyne','øynene'],['bål','et','fogata','🔥','bålet','bål','bålene'],['telt','et','carpa','⛺','teltet','telt','teltene'],
  ['piano','et','piano','🎹','pianoet','pianoer','pianoene'],['lys','et','luz / vela','🕯️','lyset','lys','lysene'],['kjøkken','et','cocina','🍳','kjøkkenet']
].map(a => ({ no: a[0], g: a[1], es: a[2], e: a[3], def: a[4], pl: a[5], dpl: a[6] }));

// [artículo, singular, plural, español, emoji]
const CAFE = [
  ['en','kaffe','kaffe','un café','☕'],['en','te','te','un té','🍵'],['en','bolle','boller','un bollo dulce','🧁'],
  ['en','vaffel','vafler','un waffle','🧇'],['et','rundstykke','rundstykker','un pancito','🥖'],['et','eple','epler','una manzana','🍎'],
  ['en','brus','brus','una gaseosa','🥤'],['et','glass melk','glass melk','un vaso de leche','🥛'],['en','is','is','un helado','🍦'],
  ['et','kakestykke','kakestykker','una porción de torta','🍰'],['en','sjokolade','sjokolader','un chocolate','🍫'],
  ['en','banan','bananer','una banana','🍌'],['en','juice','juice','un jugo','🧃'],['en','suppe','supper','una sopa','🍲'],
  ['et','smørbrød','smørbrød','un sándwich abierto','🥪'],['et','egg','egg','un huevo','🥚'],['en','pølse','pølser','una salchicha','🌭'],
  ['en','flaske vann','flasker vann','una botella de agua','💧'],['en','kjeks','kjeks','una galletita','🍪'],
  ['en','pannekake','pannekaker','un panqueque','🥞']
].map(a => ({ g: a[0], sg: a[1], pl: a[2], es: a[3], e: a[4] }));

const CAFE_ORDERS = [
  'Hei! Jeg vil gjerne ha {x}, takk.',
  'God dag! Kan jeg få {x}?',
  'Hei hei! Jeg tar {x}, takk.',
  'Jeg skal ha {x}, takk.',
  'Kunne jeg fått {x}?',
  'Hei! Jeg har lyst på {x}.',
  'God morgen! Jeg vil ha {x}, takk.'
];
const CUSTOMERS = ['👩‍🦰','👨‍🦳','👧','🧔','👵','🧑‍🎤','👩‍🏫','👨‍🚒','🧑‍🌾','👩‍⚕️','🧒','👴'];

// Trollbrua: w = orden correcto, f = cuántas piezas vienen ya colocadas
const TROLL = [
  // nivå 1
  { l:1, es:'Hoy como pescado.', w:['I dag','spiser','jeg','fisk'], f:1, tip:'Regla V2: el verbo va SIEMPRE en segundo lugar. Si empezás con «I dag», el sujeto pasa detrás del verbo.' },
  { l:1, es:'Ahora vivimos en Noruega.', w:['Nå','bor','vi','i Norge'], f:1, tip:'«Nå» ocupa el primer lugar → verbo → sujeto.' },
  { l:1, es:'A ella no le gusta el café.', w:['Hun','liker','ikke','kaffe'], f:1, tip:'En oración principal, «ikke» va después del verbo.' },
  { l:1, es:'¿De dónde sos?', w:['Hvor','kommer','du','fra'], f:1, q:1, tip:'Palabra interrogativa + verbo + sujeto.' },
  { l:1, es:'Mañana vamos a ir de excursión.', w:['I morgen','skal','vi','gå','på tur'], f:1, tip:'«skal» (verbo conjugado) va segundo; el infinitivo «gå» queda después del sujeto.' },
  { l:1, es:'En invierno hace frío en Noruega.', w:['Om vinteren','er','det','kaldt','i Norge'], f:1, tip:'Tiempo primero → verbo → «det».' },
  { l:1, es:'¿Hablás noruego?', w:['Snakker','du','norsk'], f:0, q:1, tip:'Pregunta de sí/no: el verbo va primero.' },
  { l:1, es:'A las siete me levanto.', w:['Klokka sju','står','jeg','opp'], f:1, tip:'«står opp» se separa: verbo segundo, «opp» al final.' },
  { l:1, es:'Tomamos café todos los días.', w:['Vi','drikker','kaffe','hver dag'], f:1, alt:[['Vi','drikker','hver dag','kaffe']], tip:'Orden normal: sujeto + verbo + objeto + tiempo.' },
  { l:1, es:'Me llamo Kari y vengo de Bergen.', w:['Jeg','heter','Kari','og','kommer','fra Bergen'], f:1, alt:[['Jeg','kommer','fra Bergen','og','heter','Kari']], tip:'Dos verbos unidos por «og»: no hace falta repetir «jeg».' },
  // nivå 2
  { l:2, es:'Hoy no puedo ir.', w:['Jeg','kan','ikke','komme','i dag'], f:1, tip:'Modal + ikke + infinitivo: «kan ikke komme».' },
  { l:2, es:'Después del trabajo ella va directo a casa.', w:['Etter jobb','drar','hun','rett','hjem'], f:1, tip:'Empieza con tiempo → inversión: «drar hun».' },
  { l:2, es:'¿Por qué aprendés noruego?', w:['Hvorfor','lærer','du','norsk'], f:1, q:1, tip:'Hvorfor + verbo + sujeto.' },
  { l:2, es:'El finde fuimos a esquiar.', w:['I helgen','gikk','vi','på ski'], f:1, tip:'«gikk» es el pretérito de «å gå».' },
  { l:2, es:'Él nunca estuvo en Bergen.', w:['Han','har','aldri','vært','i Bergen'], f:1, tip:'«aldri» va donde iría «ikke»: entre «har» y el participio.' },
  { l:2, es:'¿Podés ayudarme?', w:['Kan','du','hjelpe','meg'], f:0, q:1, tip:'Pregunta con modal: Kan + sujeto + infinitivo.' },
  { l:2, es:'Ayer no estuve en el trabajo.', w:['I går','var','jeg','ikke','på jobb'], f:1, tip:'Con inversión: verbo + sujeto + ikke.' },
  { l:2, es:'Tenemos que comprar leche en la tienda.', w:['Vi','må','kjøpe','melk','i butikken'], f:1, tip:'El lugar suele ir al final.' },
  { l:2, es:'¿No te gusta el pescado?', w:['Liker','du','ikke','fisk'], f:0, q:1, tip:'En preguntas, «ikke» va después del sujeto.' },
  { l:2, es:'A veces cocino la cena en casa.', w:['Noen ganger','lager','jeg','middag','hjemme'], f:1, tip:'«Noen ganger» primero → «lager jeg».' },
  { l:2, es:'Normalmente me levanto temprano.', w:['Vanligvis','står','jeg','tidlig','opp'], f:1, alt:[['Vanligvis','står','jeg','opp','tidlig']], tip:'Adverbio primero → verbo → sujeto.' },
  // nivå 3
  { l:3, es:'Me quedo en casa porque estoy enfermo.', w:['Jeg','blir','hjemme','fordi','jeg','er','syk'], f:1, tip:'Después de «fordi» el orden es sujeto + verbo (sin inversión).' },
  { l:3, es:'Ella dice que no puede venir.', w:['Hun','sier','at','hun','ikke','kan','komme'], f:1, tip:'¡Ojo! En la subordinada, «ikke» va ANTES del verbo: «at hun ikke kan».' },
  { l:3, es:'Si llueve, nos quedamos en casa.', w:['Hvis det regner,','blir','vi','hjemme'], f:1, tip:'La subordinada ocupa el primer lugar → después viene el verbo: «blir vi».' },
  { l:3, es:'Cuando estoy cansado, tomo café.', w:['Når jeg er trøtt,','drikker','jeg','kaffe'], f:1, tip:'Subordinada primero = inversión en la principal.' },
  { l:3, es:'No sé dónde vive él.', w:['Jeg','vet','ikke','hvor','han','bor'], f:1, tip:'Pregunta indirecta: sujeto + verbo, sin inversión («hvor han bor»).' },
  { l:3, es:'Salimos de excursión aunque llueva.', w:['Vi','går','på tur','selv om','det','regner'], f:1, tip:'«selv om» = aunque.' },
  { l:3, es:'Él pregunta si querés café.', w:['Han','spør','om','du','vil','ha','kaffe'], f:1, tip:'«om» = si (en preguntas indirectas).' },
  { l:3, es:'Cuando era chico, vivíamos en el campo.', w:['Da jeg var liten,','bodde','vi','på landet'], f:1, tip:'«da» = cuando (una vez, en el pasado). Después: verbo + sujeto.' },
  { l:3, es:'Espero que no estés enojado.', w:['Jeg','håper','at','du','ikke','er','sint'], f:1, tip:'Subordinada con «at»: sujeto + ikke + verbo.' },
  { l:3, es:'¿Sabés cuándo sale el bus?', w:['Vet','du','når','bussen','går'], f:0, q:1, tip:'Pregunta indirecta: «når bussen går» (sin inversión).' },
  { l:3, es:'Ella no vino porque no tenía tiempo.', w:['Hun','kom','ikke','fordi','hun','ikke','hadde','tid'], f:1, tip:'Principal: verbo + ikke. Subordinada: ikke + verbo.' },
  // nivå 4 (B1): sin tablas fijas y con una tabla trampa (d) que sobra
  { l:4, es:'Cuando llego a casa, hago la cena.', w:['Når','jeg','kommer','hjem,','lager','jeg','middag'], f:0, d:'komme', tip:'Subordinada primero (Når jeg kommer hjem,) → la principal arranca con el verbo: «lager jeg».' },
  { l:4, es:'Me pregunto si ella tiene tiempo mañana.', w:['Jeg','lurer på','om','hun','har','tid','i morgen'], f:0, d:'hvis', tip:'«Si» en una pregunta indirecta es «om». «Hvis» es solo para condiciones (si llueve…).' },
  { l:4, es:'Dijo que nunca había estado en Tromsø.', w:['Han','sa','at','han','aldri','hadde','vært','i Tromsø'], f:0, d:'har', tip:'En la subordinada, «aldri» (como ikke) va ANTES del verbo. Y pasado + pasado anterior: sa … hadde vært.' },
  { l:4, es:'El libro que estoy leyendo ahora es muy emocionante.', w:['Boka','som','jeg','leser','nå,','er','veldig','spennende'], f:0, d:'det', tip:'«som jeg leser nå» describe a «boka»; después viene el verbo principal «er».' },
  { l:4, es:'Si tuviera más tiempo, viajaría más.', w:['Hvis','jeg','hadde','mer tid,','ville','jeg','reist','mer'], f:0, d:'vil', tip:'Hipótesis: «hvis … hadde», «ville + participio». Y como la subordinada va primero, la principal se invierte: «ville jeg».' },
  { l:4, es:'No fue fácil encontrar un departamento en Oslo.', w:['Det','var','ikke','lett','å','finne','en leilighet','i Oslo'], f:0, d:'til', tip:'Adjetivo + «å» + infinitivo: lett å finne, vanskelig å forstå.' },
  { l:4, es:'Vivimos acá desde que nos mudamos de España.', w:['Vi','har bodd','her','siden','vi','flyttet','fra Spania'], f:0, d:'for', tip:'«siden» = desde que. Algo que empezó y sigue → «har bodd».' },
  { l:4, es:'Ayer me olvidé de llamarte.', w:['I går','glemte','jeg','å','ringe','deg'], f:0, d:'av', tip:'«å glemme å» + infinitivo, sin preposición (en español: olvidarse DE).' },
  { l:4, es:'Aunque hacía frío, nos bañamos en el mar.', w:['Selv om','det','var','kaldt,','badet','vi','i sjøen'], f:0, d:'kald', tip:'«Selv om …» primero → inversión: «badet vi». Con «det var» el adjetivo va en neutro: kaldt.' },
  { l:4, es:'¿Me podés decir dónde queda la estación?', w:['Kan','du','si','meg','hvor','stasjonen','ligger'], f:0, q:1, d:'er', tip:'Pregunta indirecta: «hvor stasjonen ligger», sin inversión. Para lugares fijos: «ligger».' },
  { l:4, es:'Después de comer, salimos a caminar.', w:['Etter at','vi','hadde','spist,','gikk','vi','en tur'], f:0, d:'gått', tip:'«Etter at» + pasado anterior (hadde spist); la principal en pretérito simple: «gikk vi».' },
  { l:4, es:'Él lava su (propio) auto todos los sábados.', w:['Han','vasker','bilen','sin','hver lørdag'], f:0, d:'hans', tip:'«sin» = su propio (del sujeto). «bilen hans» sería el auto de OTRO hombre.' },
  { l:4, es:'No tengo ganas de salir esta noche.', w:['Jeg','har','ikke','lyst','til','å','gå ut','i kveld'], f:0, d:'på', tip:'«lyst til å» + verbo; «lyst på» + sustantivo (lyst på kaffe).' }
];

const LANDMARKS = [
  { no:'kirken', es:'la iglesia', e:'⛪' }, { no:'butikken', es:'la tienda', e:'🏪' }, { no:'skolen', es:'la escuela', e:'🏫' },
  { no:'kafeen', es:'el café', e:'☕' }, { no:'biblioteket', es:'la biblioteca', e:'📚' }, { no:'banken', es:'el banco', e:'🏦' },
  { no:'sykehuset', es:'el hospital', e:'🏥' }, { no:'hotellet', es:'el hotel', e:'🏨' }, { no:'parken', es:'el parque', e:'🌳' }
];
// [base, forma definida/plural, español, color]
const COLORS = [
  ['rød','røde','rojo','#d9453b'],['gul','gule','amarillo','#f2c437'],['blå','blå','azul','#3f7fe0'],
  ['grønn','grønne','verde','#3fae62'],['hvit','hvite','blanco','#f4f4f0'],['svart','svarte','negro','#2b2b33'],
  ['brun','brune','marrón','#8a5a36'],['rosa','rosa','rosa','#f29ac0'],['oransje','oransje','naranja','#f08a2c'],
  ['lilla','lilla','violeta','#9a62d6']
].map(a => ({ no: a[0], def: a[1], es: a[2], hex: a[3] }));
const PEOPLE = [['Anna','Hun'],['Ola','Han'],['Kari','Hun'],['Lars','Han'],['Ingrid','Hun'],['Magnus','Han'],['Solveig','Hun'],['Erik','Han'],['Nora','Hun'],['Jonas','Han'],['Marit','Hun'],['Håkon','Han']];
const POST_T = [
  'Dette brevet er til {n}. {p} bor i {d}.',
  'Jeg har en pakke til {n}. {p} bor i {d}.',
  'Kan du gå til {n}? {p} bor i {d}.',
  'Her er et postkort til {n}. {p} bor i {d}.'
];

const CITIES = ['Tromsø','Bergen','Oslo','Trondheim','Bodø','Alta','Narvik','Ålesund','Stavanger','Lillehammer'];
const DELAYS = [[5,'fem minutter'],[10,'ti minutter'],[15,'et kvarter'],[20,'tjue minutter'],[30,'en halv time']];
const BUS_T = ['Bussen til {c} går klokka {t}.', 'Neste buss til {c} går klokka {t}.', 'Vi kjører til {c} klokka {t}.'];

// ropa: [id, género, indefinido con artículo, definido, español, emoji, ¿admite color?]
const CLOTHES = [
  ['lue','ei','ei lue','lua','gorro','🧢',1],['skjerf','et','et skjerf','skjerfet','bufanda','🧣',1],
  ['votter','pl','votter','vottene','manoplas','🧤',1],['jakke','ei','ei jakke','jakka','campera','🧥',1],
  ['støvler','pl','støvler','støvlene','botas','🥾',1],['bukse','ei','ei bukse','buksa','pantalón','👖',1],
  ['genser','en','en genser','genseren','suéter','👚',1],['sokker','pl','sokker','sokkene','medias','🧦',1],
  ['sko','pl','sko','skoene','zapatos','👟',1],['t-skjorte','ei','ei t-skjorte','t-skjorta','remera','👕',1],
  ['solbriller','pl','solbriller','solbrillene','anteojos de sol','🕶️',0],['paraply','en','en paraply','paraplyen','paraguas','☂️',0]
].map(a => ({ id: a[0], g: a[1], ind: a[2], def: a[3], es: a[4], e: a[5], col: a[6] }));
const WEATHER = [
  { no:'Det snør i dag.', es:'Hoy nieva.', e:'❄️', pool:['lue','skjerf','votter','jakke','støvler'] },
  { no:'Det regner ute.', es:'Afuera llueve.', e:'🌧️', pool:['paraply','støvler','jakke','bukse'] },
  { no:'Sola skinner i dag!', es:'¡Hoy brilla el sol!', e:'☀️', pool:['solbriller','t-skjorte','sko','bukse'] },
  { no:'Det er veldig kaldt. Minus ti grader!', es:'Hace mucho frío. ¡Diez bajo cero!', e:'🥶', pool:['lue','votter','genser','jakke','skjerf','sokker'] },
  { no:'Det blåser mye i dag.', es:'Hoy hay mucho viento.', e:'💨', pool:['jakke','lue','skjerf','bukse','genser'] }
];
const WCOLORS = ['rød','blå','gul','grønn'];

const INGRID_TIPS = [
  ['Det finnes ikke dårlig vær, bare dårlige klær!', 'No existe el mal tiempo, solo la mala ropa. (refrán noruego)'],
  ['Øvelse gjør mester.', 'La práctica hace al maestro.'],
  ['Litt hver dag er bedre enn mye én gang.', 'Un poco cada día es mejor que mucho una sola vez.'],
  ['Borte bra, men hjemme best.', 'Afuera se está bien, pero en casa mejor.'],
  ['Ut på tur, aldri sur!', '¡De excursión, nunca de mal humor!'],
  ['Kos deg i Lysvik!', '¡Disfrutá en Lysvik!'],
  ['Den som spør, lærer.', 'El que pregunta, aprende.']
];

// Praten: conversaciones. a[0] es la respuesta natural; las otras llevan su porqué.
const PRAT = [
  { l:1, who:'🧔', name:'Lars', title:'Ny nabo · el vecino nuevo', kultur:'«Vi snakkes» / «Vi ses»: las despedidas noruegas son cortas y sin vueltas.', turns:[
    { n:'Hei! Jeg heter Lars. Hva heter du?', es:'¡Hola! Me llamo Lars. ¿Cómo te llamás?', a:['Hei, Lars! Jeg heter Alex. Hyggelig å hilse på deg!','Jeg er heter Alex.','Bare bra, takk!'], esA:'¡Hola, Lars! Me llamo Alex. ¡Un gusto saludarte!', why:['No se combinan «er» y «heter»: Jeg heter …','Eso responde a «Hvordan går det?», no a «Hva heter du?».'] },
    { n:'Hyggelig! Hvor kommer du fra?', es:'¡Un gusto! ¿De dónde sos?', a:['Jeg kommer fra Argentina, men nå bor jeg i Lysvik.','Jeg kommer til Argentina.','Jeg bor fra Argentina.'], esA:'Vengo de Argentina, pero ahora vivo en Lysvik.', why:['«fra» = de (origen). «til» = a / hacia.','«bor» va con «i»: Jeg bor i … El origen es «kommer fra».'] },
    { n:'Så spennende! Hvor gammel er du?', es:'¡Qué interesante! ¿Cuántos años tenés?', a:['Jeg er trettito år gammel.','Jeg har trettito år.','Jeg er trettito år siden.'], esA:'Tengo treinta y dos años.', why:['Error típico del español: en noruego la edad va con «er» (ser), no con «har».','«siden» = hace / desde. La edad es «… år gammel».'] },
    { n:'Snakker du norsk?', es:'¿Hablás noruego?', a:['Ja, litt. Jeg lærer norsk nå.','Ja, jeg snakke litt norsk.','Jo, litt.'], esA:'Sí, un poco. Ahora estoy aprendiendo noruego.', why:['Falta la -r del presente: jeg snakker.','«Jo» solo se usa para contradecir una pregunta negativa. Acá va «Ja».'] },
    { n:'Du er flink! Vi snakkes, ha det bra!', es:'¡Lo hacés bien! Nos hablamos, ¡chau!', a:['Takk! Ha det bra, vi ses!','Vær så god!','God morgen!'], esA:'¡Gracias! Chau, ¡nos vemos!', why:['«Vær så god» = «acá tenés / de nada» al dar algo. Para despedirse: Ha det bra!','«God morgen» es un saludo de llegada, no una despedida.'] } ] },
  { l:1, who:'👩‍🍳', name:'Kari', title:'Kaffe hos Kari · café con Kari', kultur:'«Takk for maten»: en Noruega siempre se agradece la comida al terminar. ¡Infaltable!', turns:[
    { n:'Hei! Hvordan går det?', es:'¡Hola! ¿Cómo va?', a:['Bare bra, takk! Og med deg?','Jeg går til jobb.','Jeg er bra.'], esA:'¡Todo bien, gracias! ¿Y vos?', why:['«Hvordan går det?» = ¿cómo va? No pregunta adónde caminás.','Calco del español. Se dice «Det går bra» o «Bare bra».'] },
    { n:'Bra, takk. Har du lyst på en kaffe?', es:'Bien, gracias. ¿Tenés ganas de un café?', a:['Ja, gjerne! Tusen takk.','Ja, jeg har lyst til en kaffe.','Ja, jeg er lyst.'], esA:'¡Sí, con gusto! Mil gracias.', why:['Con sustantivo: «lyst på» (lyst på kaffe). Con verbo: «lyst til å» (lyst til å drikke).','Es «å ha lyst»: Jeg har lyst på …'] },
    { n:'Vær så god! Liker du ikke melk i kaffen?', es:'¡Acá tenés! ¿No te gusta la leche en el café?', a:['Jo, jeg liker melk i kaffen.','Ja, jeg liker melk i kaffen.','Nei, jeg liker melk.'], esA:'Sí (que me gusta), me gusta la leche en el café.', why:['A una pregunta negativa se la contradice con «Jo», no con «Ja».','«Nei» confirma la negación; si te gusta, la respuesta es «Jo, …».'] },
    { n:'Her er en vaffel også. Den er helt fersk!', es:'Acá tenés un waffle también. ¡Está recién hecho!', a:['Å, så godt! Tusen takk!','Bare hyggelig!','Unnskyld!'], esA:'¡Oh, qué rico! ¡Mil gracias!', why:['«Bare hyggelig» = de nada. Lo dice quien recibe el agradecimiento.','«Unnskyld» = perdón. Acá corresponde agradecer.'] },
    { n:'Smakte det godt?', es:'¿Estaba rico?', a:['Ja, kjempegodt! Takk for maten!','Ja, det smakte bra. Takk for sist!','Ja, jeg er godt.'], esA:'¡Sí, riquísimo! ¡Gracias por la comida!', why:['«Takk for sist» se dice al reencontrarse («gracias por la última vez»). Después de comer: «Takk for maten».','No tiene sentido: se dice «Det var godt» / «Det smakte godt».'] } ] },
  { l:2, who:'👩‍✈️', name:'Solveig', title:'Invitasjon · una invitación', kultur:'«Jeg gleder meg»: la frase noruega para la ilusión por algo que viene. Se usa muchísimo.', turns:[
    { n:'Hei! Lenge siden sist! Hva driver du med for tiden?', es:'¡Hola! ¡Tanto tiempo! ¿En qué andás últimamente?', a:['Jeg jobber mye og går på norskkurs om kvelden.','Jeg driver med bil til jobb.','Jeg jobber mye og går på norskkurs i kvelden.'], esA:'Trabajo mucho y voy a un curso de noruego por las noches.', why:['«Hva driver du med?» = ¿en qué andás / a qué te dedicás? Manejar es «å kjøre».','Lo habitual: «om kvelden» (por las noches). «i kveld» = esta noche.'] },
    { n:'Så bra! Hvor lenge har du bodd i Norge?', es:'¡Qué bien! ¿Cuánto hace que vivís en Noruega?', a:['Jeg har bodd her i to år.','Jeg har bodd her for to år.','Jeg bor her to år siden.'], esA:'Vivo acá hace dos años.', why:['Duración = «i» + tiempo: i to år.','«for to år siden» = hace dos años, y va con pretérito: Jeg kom hit for to år siden.'] },
    { n:'Vil du komme på middag på lørdag?', es:'¿Querés venir a cenar el sábado?', a:['Ja, det vil jeg gjerne! Når skal jeg komme?','Ja, jeg kommer på middag i lørdag.','Ja, jeg gjerne vil det.'], esA:'¡Sí, me encantaría! ¿A qué hora voy?', why:['Con los días se usa «på»: på lørdag.','V2: el verbo va segundo → «det vil jeg gjerne».'] },
    { n:'Klokka seks. Er det noe du ikke spiser?', es:'A las seis. ¿Hay algo que no comas?', a:['Nei, jeg spiser alt. Skal jeg ta med noe?','Nei, jeg ikke spiser alt.','Ja, klokka seks.'], esA:'No, como de todo. ¿Llevo algo?', why:['En oración principal «ikke» va después del verbo: jeg spiser ikke …','Te preguntó por la comida, no por la hora.'] },
    { n:'Nei, bare kom! Vi gleder oss.', es:'No, ¡vení nomás! Tenemos muchas ganas.', a:['Jeg gleder meg også! Vi ses på lørdag.','Jeg gleder deg også!','Jeg er glad meg også.'], esA:'¡Yo también tengo muchas ganas! Nos vemos el sábado.', why:['Reflexivo: jeg gleder meg, du gleder deg, vi gleder oss.','«Å glede seg» (ilusión por algo que viene) ≠ «å være glad» (estar contento).'] } ] },
  { l:2, who:'🧔', name:'Lars', title:'På fjelltur · de excursión', kultur:'Matpakke + brunost: la vianda con pan y queso marrón dulce es sagrada en toda excursión noruega.', turns:[
    { n:'For et vær! Fryser du?', es:'¡Qué tiempo! ¿Tenés frío?', a:['Ja, litt. Jeg fryser på hendene.','Ja, jeg har kaldt.','Ja, det er kald.'], esA:'Sí, un poco. Tengo frío en las manos.', why:['Calco de «tengo frío». En noruego: «Jeg fryser» o «Jeg er kald».','Con «det» el adjetivo va en neutro: «Det er kaldt». Y para vos: «Jeg fryser».'] },
    { n:'Her, ta vottene mine. Er du sulten?', es:'Tomá, agarrá mis manoplas. ¿Tenés hambre?', a:['Ja, jeg er veldig sulten. Har du med matpakke?','Ja, jeg har sult.','Ja, jeg er veldig sult.'], esA:'Sí, tengo mucha hambre. ¿Trajiste vianda?', why:['Hambre, sed y sueño van con «er»: jeg er sulten / tørst / trøtt.','El adjetivo es «sulten».'] },
    { n:'Selvfølgelig! Brødskive med brunost. Har du smakt brunost før?', es:'¡Por supuesto! Pan con queso marrón. ¿Probaste brunost antes?', a:['Nei, jeg har aldri smakt det. Det ser godt ut!','Nei, jeg har smakt aldri det.','Nei, jeg har ikke smake det.'], esA:'No, nunca lo probé. ¡Tiene buena pinta!', why:['«aldri» va entre «har» y el participio: har aldri smakt.','Después de «har» va el participio: smakt.'] },
    { n:'Hva synes du?', es:'¿Qué te parece?', a:['Jeg synes det er kjempegodt! Litt søtt.','Jeg tror det er kjempegodt.','Jeg synes det er kjempegod.'], esA:'¡Me parece riquísimo! Un poco dulce.', why:['Opinión por experiencia propia = «synes». «Tror» = suponer algo que no sabés.','Con «det» va el neutro: godt.'] },
    { n:'Se der! Nordlyset! Er det ikke vakkert?', es:'¡Mirá ahí! ¡La aurora! ¿No es hermosa?', a:['Jo, det er helt fantastisk!','Ja, det er helt fantastisk!','Nei, det er helt fantastisk!'], esA:'¡Sí, es totalmente fantástica!', why:['Pregunta negativa + estás de acuerdo → «Jo».','«Nei» diría que no es hermosa. Acá va «Jo».'] } ] },
  { l:3, who:'👩‍⚕️', name:'Nora', title:'Hos legen · en el médico', kultur:'«God bedring!» = ¡que te mejores! Y al médico de cabecera se le dice «fastlegen».', turns:[
    { n:'God dag. Hva kan jeg hjelpe deg med?', es:'Buen día. ¿En qué te puedo ayudar?', a:['Jeg har hatt vondt i halsen i tre dager.','Jeg har vondt halsen for tre dager.','Halsen min gjør vondt siden tre dager.'], esA:'Hace tres días que me duele la garganta.', why:['«vondt i» + parte del cuerpo; duración con «i»: i tre dager.','Calco. Se dice «Jeg har hatt vondt i halsen i tre dager».'] },
    { n:'Har du feber?', es:'¿Tenés fiebre?', a:['Jeg tror det. Jeg føler meg varm og sliten.','Jeg synes det.','Jeg føler varm og sliten.'], esA:'Creo que sí. Me siento acalorado y agotado.', why:['Para una suposición: «Jeg tror det». «Synes» es para opiniones.','Es reflexivo: «å føle seg» → jeg føler meg.'] },
    { n:'Du må hvile og drikke mye vann. Er du allergisk mot noe?', es:'Tenés que descansar y tomar mucha agua. ¿Sos alérgico a algo?', a:['Nei, ikke som jeg vet om.','Nei, jeg er ikke allergisk til noe.','Nei, ikke som vet jeg om.'], esA:'No, no que yo sepa.', why:['La preposición es «mot»: allergisk mot.','En la subordinada no hay inversión: «som jeg vet om».'] },
    { n:'Fint. Kan du komme tilbake hvis du ikke blir bedre?', es:'Bien. ¿Podés volver si no mejorás?', a:['Ja, jeg ringer hvis jeg ikke blir bedre.','Ja, jeg ringer hvis jeg blir ikke bedre.','Ja, jeg ringer hvis blir jeg ikke bedre.'], esA:'Sí, llamo si no mejoro.', why:['En subordinada (hvis, at, fordi) «ikke» va ANTES del verbo: hvis jeg ikke blir.','Después de «hvis»: sujeto + ikke + verbo.'] },
    { n:'God bedring!', es:'¡Que te mejores!', a:['Tusen takk for hjelpen. Ha en fin dag!','I like måte!','Takk for maten!'], esA:'Mil gracias por la ayuda. ¡Que tengas un lindo día!', why:['«I like måte» = igualmente. La doctora no está enferma 😄','Eso se dice después de comer.'] } ] },
  { l:3, who:'👵', name:'Ingrid', title:'Dugnad · trabajo comunitario', kultur:'Dugnad: los vecinos trabajan juntos y gratis por el barrio… y después hay salchichas y cacao. Muy noruego.', turns:[
    { n:'På lørdag er det dugnad. Vet du hva en dugnad er?', es:'El sábado hay dugnad. ¿Sabés qué es un dugnad?', a:['Ja, det er når alle naboene jobber sammen, ikke sant?','Ja, jeg kjenner hva det er.','Ja, det er når jobber alle naboene sammen.'], esA:'Sí, es cuando todos los vecinos trabajan juntos, ¿no?', why:['Saber un dato = «å vite». «Å kjenne» = conocer personas o lugares.','Después de «når» (subordinada): sujeto + verbo.'] },
    { n:'Akkurat! Kan du hjelpe oss med å måke snø?', es:'¡Exacto! ¿Nos podés ayudar a palear nieve?', a:['Selvfølgelig! Jeg hjelper gjerne til.','Selvfølgelig! Jeg gjerne hjelper til.','Selvfølgelig! Jeg skal hjelper dere.'], esA:'¡Por supuesto! Ayudo con gusto.', why:['V2: verbo en segundo lugar → Jeg hjelper gjerne.','Después de un modal (skal, kan, må) va el infinitivo: skal hjelpe.'] },
    { n:'Så snilt! Kjenner du Magnus? Han kommer også.', es:'¡Qué amable! ¿Conocés a Magnus? Él también viene.', a:['Nei, jeg har ikke møtt ham ennå.','Nei, jeg vet ham ikke.','Nei, jeg ikke har møtt ham ennå.'], esA:'No, todavía no lo conocí.', why:['Conocer a una persona = «å kjenne»: Jeg kjenner ham ikke.','Oración principal: «har ikke møtt».'] },
    { n:'Etterpå spiser vi pølser og drikker kakao. Hva synes du om det?', es:'Después comemos salchichas y tomamos cacao. ¿Qué te parece?', a:['Det høres veldig koselig ut!','Det hører veldig koselig ut.','Det ser veldig koselig.'], esA:'¡Suena muy acogedor!', why:['«Det høres … ut» = suena … (con -s).','Falta «ut»: «det ser … ut» (parece) / «det høres … ut» (suena).'] },
    { n:'Da ses vi klokka ti. Husk varme klær!', es:'Entonces nos vemos a las diez. ¡Acordate de la ropa abrigada!', a:['Det skal jeg huske. Vi ses på lørdag!','Det jeg skal huske.','Jeg skal huske meg det.'], esA:'Me voy a acordar. ¡Nos vemos el sábado!', why:['V2: «Det skal jeg huske» — el verbo va segundo.','«Å huske» no es reflexivo: Jeg skal huske det.'] } ] },
  { l:4, who:'👨‍💼', name:'Magnus', title:'Jobbintervju · entrevista de trabajo', kultur:'Janteloven: en Noruega fanfarronear cae mal. En una entrevista se valora lo concreto y modesto… y al jefe se lo tutea.', turns:[
    { n:'Velkommen! Fortell litt om deg selv.', es:'¡Bienvenido/a! Contame un poco sobre vos.', a:['Jeg heter Alex og har jobbet som kokk i seks år.','Jeg heter Alex og jobber som kokk siden seks år.','Jeg heter Alex og har jobbet som en kokk for seks år.'], esA:'Me llamo Alex y trabajo de cocinero/a hace seis años.', why:['Algo que empezó y sigue: «har jobbet … i seks år». «siden» va con un momento (siden 2019), no con una duración.','Con profesiones no va artículo: «som kokk». Y «for seks år siden» = hace seis años (algo ya terminado).'] },
    { n:'Hvorfor søker du på denne stillingen?', es:'¿Por qué te postulás a este puesto?', a:['Fordi jeg liker å jobbe med mennesker, og jeg vil lære mer.','Fordi jeg liker å jobbe med mennesker, og jeg vil lærer mer.','Fordi liker jeg å jobbe med mennesker, og jeg vil lære mer.'], esA:'Porque me gusta trabajar con gente y quiero aprender más.', why:['Después de un modal (vil, kan, må) va el infinitivo: vil lære.','Después de «fordi» no hay inversión: fordi jeg liker.'] },
    { n:'Hva er dine sterke sider?', es:'¿Cuáles son tus puntos fuertes?', a:['Jeg er ganske strukturert, og jeg samarbeider godt med andre.','Jeg er den beste kokken i hele verden!','Jeg er ganske strukturert, og jeg samarbeider god med andre.'], esA:'Soy bastante organizado/a y trabajo bien en equipo.', why:['Janteloven 😅: en Noruega esto suena muy fanfarrón. Mejor algo concreto y modesto.','Para decir CÓMO hacés algo va el adverbio «godt», no «god».'] },
    { n:'Kan du jobbe i helgene?', es:'¿Podés trabajar los fines de semana?', a:['Ja, det kan jeg, men helst ikke hver helg.','Ja, det jeg kan, men helst ikke hver helg.','Ja, men jeg ikke kan jobbe hver helg.'], esA:'Sí, puedo, aunque preferiría que no fuera todos los fines de semana.', why:['V2: si empezás con «det», el verbo va segundo → «det kan jeg».','En oración principal «ikke» va después del verbo: jeg kan ikke.'] },
    { n:'Takk for at du kom. Vi tar kontakt i løpet av uka.', es:'Gracias por venir. Te contactamos durante la semana.', a:['Takk for meg! Jeg ser fram til å høre fra dere.','Takk for maten! Jeg ser fram til å høre fra dere.','Takk for meg! Jeg ser fram til å hører fra dere.'], esA:'¡Gracias a ustedes! Espero tener noticias suyas.', why:['«Takk for maten» es solo después de comer. Al irte de una visita o reunión: «Takk for meg».','Después de «å» va el infinitivo: å høre.'] } ] },
  { l:4, who:'👨‍🦳', name:'Erik', title:'Ring utleieren · llamar al dueño', kultur:'En Noruega el depósito (depositum) suele ser de hasta 6 meses y va a una cuenta a tu nombre. Pedí siempre la «husleiekontrakt» por escrito.', turns:[
    { n:'Hallo, det er Erik.', es:'Hola, habla Erik.', a:['Hei, det er Alex i andre etasje. Jeg ringer fordi ovnen ikke virker.','Hei, det er Alex i andre etasje. Jeg ringer fordi ovnen virker ikke.','Hei, det er Alex i andre etasje. Jeg ringer fordi virker ikke ovnen.'], esA:'Hola, soy Alex, del segundo piso. Llamo porque la estufa no funciona.', why:['En la subordinada (fordi, at, hvis) «ikke» va ANTES del verbo: fordi ovnen ikke virker.','Después de «fordi» no hay inversión: sujeto + ikke + verbo.'] },
    { n:'Å nei. Hvor lenge har den vært ødelagt?', es:'Uy, no. ¿Desde cuándo está rota?', a:['Siden i går kveld. Det er veldig kaldt i leiligheten.','Siden i går kveld. Det er veldig kald i leiligheten.','Siden i går kveld. Leiligheten har veldig kaldt.'], esA:'Desde anoche. Hace mucho frío en el departamento.', why:['Con «det er» el adjetivo va en neutro: kaldt.','Calco del español. En noruego: «Det er kaldt i leiligheten».'] },
    { n:'Jeg kan sende en elektriker i morgen. Passer det klokka ni?', es:'Puedo mandar un electricista mañana. ¿Te viene bien a las nueve?', a:['Det passer dessverre dårlig. Går det an etter klokka tre?','Det er dessverre ikke passende. Går det an etter klokka tre?','Det passer dessverre dårlig. Kan han kommer etter klokka tre?'], esA:'Lamentablemente no me viene bien. ¿Se puede después de las tres?', why:['«passende» = apropiado: suena a que la propuesta fue de mala educación. Lo natural: «Det passer dårlig».','Modal + infinitivo: kan han komme.'] },
    { n:'Ja, det går fint. Har du prøvd å skru den av og på?', es:'Sí, no hay problema. ¿Probaste apagarla y prenderla?', a:['Ja, flere ganger, men det hjalp ikke.','Ja, flere ganger, men det hjelpte ikke.','Ja, mange gang, men det hjalp ikke.'], esA:'Sí, varias veces, pero no sirvió.', why:['«å hjelpe» es irregular: el pasado es «hjalp».','Plural: mange ganger / flere ganger.'] },
    { n:'Beklager bryet! Han kommer i morgen ettermiddag.', es:'¡Perdón por la molestia! Él va mañana a la tarde.', a:['Supert, tusen takk for at du ordnet det så fort!','Supert, tusen takk for du ordnet det så fort!','Supert, tusen takk at du ordnet det så fort!'], esA:'¡Genial, mil gracias por arreglarlo tan rápido!', why:['Cuando sigue una oración se dice «takk for at …».','Falta «for»: takk for at …'] } ] }
];

// Prueba de nivel: ítems fijos por área y nivel (a[0] es la correcta; au = se escucha sin ver el texto)
const TEST = [
  { k:'post', l:1, q:'det gule huset', es:'¿Qué casa es?', a:['la casa amarilla','la casa verde','la casa roja','la casa azul'] },
  { k:'post', l:1, q:'det hvite huset', es:'¿Qué casa es?', a:['la casa blanca','la casa negra','la casa marrón','la casa violeta'] },
  { k:'post', l:2, q:'Butikken ligger overfor banken.', es:'¿Dónde está la tienda?', a:['Enfrente del banco.','Al lado del banco.','Detrás del banco.','Dentro del banco.'] },
  { k:'post', l:2, q:'Kafeen er mellom kirken og skolen.', es:'¿Dónde está el café?', a:['Entre la iglesia y la escuela.','Enfrente de la iglesia y de la escuela.','A la izquierda de la iglesia.','Lejos de la escuela.'] },
  { k:'post', l:3, q:'«la casita azul»', es:'¿Cuál es correcta?', a:['det lille blå huset','den lille blå huset','det lite blått huset','et lille blå huset'], tip:'Forma definida con adjetivo: det + adjetivo en -e + huset. «liten» → «lille».' },
  { k:'post', l:3, q:'«los autos rojos»', es:'¿Cuál es correcta?', a:['de røde bilene','de rød bilene','den røde bilen','de rødt bilene'], tip:'Plural definido: de + adjetivo en -e + bilene.' },
  { k:'post', l:4, q:'Hun bor i det grønne huset rett bak biblioteket, ikke det ved siden av banken.', es:'¿Dónde vive ella?', au:1, a:['En la casa verde detrás de la biblioteca.','En la casa verde al lado del banco.','En la casa gris enfrente de la biblioteca.','Entre la biblioteca y el banco.'] },
  { k:'post', l:4, q:'Pakken skal til huset på hjørnet, til høyre for det gamle hotellet.', es:'¿Adónde va el paquete?', au:1, a:['A la casa de la esquina, a la derecha del hotel viejo.','A la casa de la esquina, a la izquierda del hotel nuevo.','Al hotel viejo de la esquina.','A la casa enfrente del hotel viejo.'] },
  { k:'klaer', l:1, q:'Ta på deg lua!', es:'¿Qué te ponés?', a:['🧢','🧣','🧤','🥾'] },
  { k:'klaer', l:1, q:'Husk vottene!', es:'¿Qué no te tenés que olvidar?', a:['🧤','🧦','🧣','👖'] },
  { k:'klaer', l:2, q:'«la campera roja»', es:'¿Cuál es correcta?', a:['den røde jakka','det røde jakka','den rød jakka','den røde jakke'], tip:'den + adjetivo en -e + forma definida: den røde jakka.' },
  { k:'klaer', l:2, q:'«la bufanda azul» (et skjerf)', es:'¿Cuál es correcta?', a:['det blå skjerfet','den blå skjerfet','det blått skjerfet','det blå skjerf'], tip:'Palabra «et» → det … skjerfet. «blå» no cambia.' },
  { k:'klaer', l:3, q:'Det er minus tjue grader. Du trenger votter, men ikke solbriller.', es:'¿Qué llevás?', a:['🧤 sí · 🕶️ no','🕶️ sí · 🧤 no','🧤 y 🕶️','Ninguno de los dos'] },
  { k:'klaer', l:3, q:'«Tenés una bufanda linda.»', es:'¿Cuál es correcta?', a:['Du har et fint skjerf.','Du har en fin skjerf.','Du har et fin skjerf.','Du har fint skjerf.'], tip:'Indefinido neutro: et + adjetivo con -t: et fint skjerf.' },
  { k:'klaer', l:4, q:'Ta på deg de tykke ullsokkene, men la den nye jakka ligge – den er for tynn.', es:'¿Qué te dice Ingrid?', au:1, a:['Medias gruesas de lana, sin la campera nueva.','Medias finitas y la campera nueva.','La campera nueva y medias gruesas.','Ni medias ni campera.'] },
  { k:'klaer', l:4, q:'Hvis det slutter å regne, trenger du ikke paraplyen likevel.', es:'¿Qué te dice Ingrid?', au:1, a:['Si para de llover, al final no vas a necesitar el paraguas.','Si empieza a llover, necesitás el paraguas.','Aunque llueva, no necesitás paraguas.','Va a llover: llevá el paraguas igual.'] },
  { k:'troll', l:1, q:'«Hoy hace frío.»', es:'¿Cuál está bien ordenada?', a:['I dag er det kaldt.','I dag det er kaldt.','I dag kaldt er det.','Det i dag er kaldt.'], tip:'V2: el verbo va segundo → «I dag er det».' },
  { k:'troll', l:1, q:'«¿Dónde vivís?»', es:'¿Cuál está bien ordenada?', a:['Hvor bor du?','Hvor du bor?','Du bor hvor?','Bor hvor du?'] },
  { k:'troll', l:2, q:'«Mañana no puedo trabajar.»', es:'¿Cuál está bien ordenada?', a:['I morgen kan jeg ikke jobbe.','I morgen jeg kan ikke jobbe.','I morgen kan jeg jobbe ikke.','Jeg ikke kan jobbe i morgen.'], tip:'Inversión (kan jeg) + modal + ikke + infinitivo.' },
  { k:'troll', l:2, q:'«Él nunca tomó café.»', es:'¿Cuál está bien ordenada?', a:['Han har aldri drukket kaffe.','Han aldri har drukket kaffe.','Han har drukket aldri kaffe.','Aldri han har drukket kaffe.'], tip:'«aldri» va donde iría «ikke»: har aldri drukket.' },
  { k:'troll', l:3, q:'«Ella dice que no tiene tiempo.»', es:'¿Cuál está bien ordenada?', a:['Hun sier at hun ikke har tid.','Hun sier at hun har ikke tid.','Hun sier at ikke hun har tid.','Hun sier at har hun ikke tid.'], tip:'En la subordinada «ikke» va antes del verbo: at hun ikke har.' },
  { k:'troll', l:3, q:'«Si llueve, nos quedamos en casa.»', es:'¿Cuál está bien ordenada?', a:['Hvis det regner, blir vi hjemme.','Hvis det regner, vi blir hjemme.','Hvis regner det, blir vi hjemme.','Hvis det regner, blir hjemme vi.'], tip:'Subordinada primero → la principal empieza con el verbo.' },
  { k:'troll', l:4, q:'«Me pregunto si él ya llegó.»', es:'¿Cuál es correcta?', a:['Jeg lurer på om han allerede har kommet.','Jeg lurer på hvis han allerede har kommet.','Jeg lurer på om han har allerede kommet.','Jeg lurer på om har han allerede kommet.'], tip:'Pregunta indirecta con «om»; en la subordinada el adverbio va antes del verbo.' },
  { k:'troll', l:4, q:'«Él lava su (propio) auto.»', es:'¿Cuál es correcta?', a:['Han vasker bilen sin.','Han vasker bilen hans.','Han vasker sin bilen.','Han vasker hans bil sin.'], tip:'«sin» = su propio (del sujeto). «bilen hans» = el auto de otro.' }
];
