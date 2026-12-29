/* CONTENIDO — los textos y valores iniciales viven acá, separados del código.
   Si querés cambiar un hábito, un objetivo o la carta, tocás este archivo y nada más. */

const AREAS = {
  cuerpo:   {n:'Cuerpo',   ic:'corazon', frase:'Dormir, moverte, aflojar la espalda'},
  mente:    {n:'Mente',    ic:'cerebro', frase:'Ánimo, respiración, diario'},
  estudio:  {n:'Estudio',  ic:'libro',   frase:'Programación II y Base de Datos I'},
  carrera:  {n:'Carrera',  ic:'maletin', frase:'Proyectos cerrados y trabajo remoto'},
  idiomas:  {n:'Idiomas',  ic:'globo',   frase:'Inglés para entrevistas, ruso desde cero'},
  vinculos: {n:'Vínculos', ic:'gente',   frase:'La gente que te hace bien'},
};

/* tipo: 'si' (se marca), 'cuenta' (se suma), 'sueno' y 'foco' (se marcan solos con otros datos) */
const HABITOS = [
  {id:'dormir', n:'Dormir 7 horas o más', area:'cuerpo', tipo:'sueno', meta:7, min:'Acostarte 20 minutos antes',
   porque:'Para un adulto, 7 horas es el piso que recomienda la Academia Americana de Medicina del Sueño. Además, lo que estudiás se termina de guardar mientras dormís: cortar sueño para estudiar más sale caro.', activo:true},
  {id:'mover', n:'Moverme 30 minutos', area:'cuerpo', tipo:'si', min:'5 minutos de caminata',
   porque:'La OMS recomienda entre 150 y 300 minutos por semana de actividad moderada, más dos días de fuerza. Caminar cuenta. Si trabajás o estudiás sentado, este es de los que más se notan.', activo:true},
  {id:'agua', n:'Agua', area:'cuerpo', tipo:'cuenta', meta:6, uni:'vasos', min:'Un vaso ahora',
   porque:'Un vaso cada vez que te levantás de la silla. La cantidad justa depende del calor y de vos: tomá los 6 como guía, no como examen.', activo:true},
  {id:'codigo', n:'Escribir código a mano, sin IA', area:'estudio', tipo:'si', min:'Una sola función',
   porque:'Veinte minutos con el editor vacío. Es el hábito que más va a cambiar tu 2027: pedirle código a una IA te da un programa, escribirlo te da un programador.', activo:true},
  {id:'bloque', n:'Un bloque de estudio', area:'estudio', tipo:'foco', meta:25, min:'5 minutos con el apunte abierto',
   porque:'Se marca solo cuando hacés 25 minutos de Foco en Estudio. Mejor uno por día que siete el domingo: lo espaciado dura más en la memoria.', activo:true},
  {id:'idioma', n:'10 minutos de inglés o ruso', area:'idiomas', tipo:'si', min:'Una letra del cirílico',
   porque:'En idiomas gana la frecuencia. Diez minutos todos los días le ganan a una hora los sábados.', activo:true},
  {id:'gente', n:'Hablar con alguien que quiero', area:'vinculos', tipo:'si', min:'Mandar un audio',
   porque:'No por trabajo ni para resolver nada. Tener gente cerca es de lo que más protege la salud, y es lo primero que se cae cuando uno está tapado de cosas.', activo:true},
  {id:'calma', n:'5 minutos de calma', area:'mente', tipo:'si', min:'Tres suspiros largos',
   porque:'Respirar lento, sin teléfono en la mano. En Mente tenés las guías.', activo:false},
  {id:'espalda', n:'Pausa de espalda y ojos', area:'cuerpo', tipo:'si', min:'Pararte y mirar lejos',
   porque:'Cinco minutos guiados en Cuerpo, pensados para el que vive frente a una pantalla.', activo:false},
  {id:'leer', n:'Leer 10 páginas', area:'mente', tipo:'si', min:'Una página',
   porque:'De lo que quieras, en papel si se puede. No tiene que servir para nada.', activo:false},
];

const OBJETIVOS = [
  {id:'prog2', n:'Llegar a Programación II con ventaja', area:'estudio', fecha:'2027-03-14',
   porque:'Son los temas habituales de la materia en C#. Ajustalos con el programa de tu cátedra.',
   hitos:['Tipos, condicionales y bucles en C#','Métodos y List<T>','Clases, objetos y constructores','Encapsulamiento y propiedades','Herencia','Polimorfismo: virtual y override','Interfaces y clases abstractas','Excepciones','Mini proyecto propio terminado']},
  {id:'bd1', n:'Base de Datos I sin sustos', area:'estudio', fecha:'2027-03-14',
   porque:'Es de lo que más se usa en el trabajo real. Se aprende escribiendo consultas, no leyéndolas.',
   hitos:['Dibujar un modelo entidad-relación','Claves primarias y foráneas','Normalizar hasta 3FN','SELECT, WHERE y ORDER BY','JOIN sin mirar el apunte','GROUP BY y HAVING','Subconsultas','Transacciones']},
  {id:'ingles', n:'Inglés de entrevista', area:'idiomas', fecha:'2027-07-01',
   porque:'Lo que falta casi siempre es soltarse: hablar imperfecto y en voz alta.',
   hitos:['Presentarme en 1 minuto sin leer','Aprender los 16 términos de Aprender','Leer una documentación entera en inglés','Una charla real de 15 minutos']},
  {id:'moto', n:'Juntar para algo que quiero', area:'carrera', tipo:'numero', uni:'$', actual:0, meta:0,
   porque:'Poné cuánto sale y andá anotando lo que juntás.', hitos:[]},
];

const PROYECTOS = [];

/* 12 semanas, del lunes 21/12/2026 al domingo 14/3/2027. Alterna C# y SQL a propósito (intercalado). */
const PLAN_INICIO = '2026-12-21';
const PLAN = [
  {t:'Fiestas y primer commit', c:'Instalar el SDK de .NET y correr un Hola mundo', b:'Nada. Descansá', e:'Un repositorio "verano-2027" con un commit', n:'Semana de fiestas: con esto alcanza y sobra.'},
  {t:'De C++ a C#', c:'Tipos, if, bucles y arrays, comparados con C++', b:'Qué es una tabla y qué es una clave primaria', e:'5 ejercicios de vectores de tu guía, pasados a C#'},
  {t:'Métodos y modelos', c:'Métodos, parámetros y List<T>', b:'Modelo entidad-relación', e:'El dibujo de las tablas de un sistema de stock'},
  {t:'Clases', c:'Clases, objetos y constructores', b:'Claves foráneas y cardinalidad', e:'Clases Producto y Deposito que funcionen'},
  {t:'Cuidar los datos', c:'Encapsulamiento y propiedades', b:'Normalización: 1FN, 2FN y 3FN', e:'Que tu Producto no acepte stock negativo'},
  {t:'Herencia', c:'Herencia y base', b:'SELECT, WHERE y ORDER BY', e:'10 consultas escritas sin mirar'},
  {t:'Polimorfismo', c:'virtual, override y listas de la clase base', b:'INNER JOIN y LEFT JOIN', e:'Un ejemplo tuyo donde el polimorfismo ahorre un if'},
  {t:'Contratos', c:'Interfaces y clases abstractas', b:'GROUP BY y HAVING', e:'Un reporte de ventas por mes', n:'Lunes y martes son feriado de carnaval: descansá.'},
  {t:'Cuando algo falla', c:'Excepciones y archivos', b:'Subconsultas', e:'Tu programa no se cae con datos mal cargados'},
  {t:'Consultar en los dos mundos', c:'Colecciones y LINQ', b:'INSERT, UPDATE, DELETE y transacciones', e:'La misma consulta en LINQ y en SQL'},
  {t:'C# habla con SQL', c:'Conectar tu programa a una base', b:'Un ABM completo', e:'Alta, baja y modificación funcionando'},
  {t:'Cerrar', c:'Pulir, comentar y escribir el README', b:'Repasar lo que más costó', e:'Mini proyecto terminado y explicado en voz alta'},
];

const CARTA = [
  ['p','Rumbo sirve para ordenar el día y aprender algo de paso. No hace falta usar todo: empezá por dos o tres cosas.'],
  ['h','Un día normal'],
  ['l',['A la mañana, en Hoy, marcá cómo venís y elegí una sola tarea importante.','Hacé un bloque de Foco de 25 minutos. Si cuesta, probá con el de 5.','Leé la cápsula de Para saber hoy. Mañana te la pregunta.','A la noche, anotá una línea en el diario.']],
  ['h','Qué suma puntos'],
  ['l',['Hábitos, tareas, foco, clases y repaso. El fondo de la portada pasa de azul a cálido a medida que avanzás.','Con el desafío de 7 días sumás una barra por día cumplido. El costo por día fallado lo elegís vos, y la app solo lleva la cuenta.']],
  ['h','Lo que conviene saber'],
  ['l',['Todo se guarda en este navegador. En Tus datos podés bajar una copia y recuperarla en otro teléfono.','Para que los avisos suenen con la app cerrada, pasalos al Calendario desde Avisos.','Si un día no podés con nada, activá el día liviano y hacé una sola cosa. Ir despacio también es ir.']],
];

/* Mensajes de la portada. Se eligen por hora, por avance del día y por cómo dijiste que venís. */
const MENSAJES = {
  manana:['Elegí una sola cosa que hoy valga la pena. El resto es extra.','Antes de abrir el correo, abrí el editor.','No hace falta tener ganas. Hace falta arrancar cinco minutos.','La ruta es la misma de ayer. Vos ya sabés un poco más.','Un vaso de agua, luz del día y después la pantalla.'],
  tarde:['Todavía queda día. Un bloque de 25 minutos cambia cómo lo vas a recordar.','Si la mañana se te escapó, la tarde no tiene la culpa.','Parate, mirá lejos, volvé. La espalda también cursa.','Lo que te da fiaca suele tardar menos de lo que lo venís pateando.','Cerrá una pestaña y terminá una cosa.'],
  noche:['Anotá qué salió bien, aunque sea chico, y soltá el resto.','Lo que estudiaste hoy se guarda mientras dormís. Andá a guardarlo.','Mañana hay otra vuelta. Dejá elegida la primera tarea y listo.','Si hoy no salió nada, mañana arrancás de cero, no de menos.'],
  arranque:['Ya rompiste la inercia, que es lo más caro.','El primer paso está. Los que siguen salen más baratos.'],
  avanzado:['Venís bárbaro. Fijate que el ritmo sea uno que puedas repetir mañana.','Más de la mitad. No hace falta que quede perfecto.'],
  completo:['Llegaste. Lo que sigue hoy es descansar, y también cuenta.','Día hecho. Cerrá la compu con la conciencia tranquila.'],
  bajon:['Hoy alcanza con poco. Una cosa chica y un vaso de agua ya es seguir.','Los días así también pasan. No tomes decisiones grandes hoy.','No tenés que arreglar todo. Elegí lo más chico de la lista.'],
  liviano:['Día liviano: tres cosas mínimas y nada más. Ir despacio también es ir.','Bajaste un cambio, no abandonaste.'],
};

const SUGERENCIAS = [
  {t:'Elegir mis 2 proyectos activos', l:'proyectos', d:'Dos. Los demás quedan en pausa sin culpa.'},
  {t:'Leer el programa de la próxima materia y marcar lo que ya sé', l:'facultad', d:'Media hora ahora te ahorra una semana después.'},
  {t:'Escribir el README de un proyecto terminado', l:'proyectos', d:'Qué hace, cómo se corre, una captura. Media hora.'},
  {t:'Sacar turno para un control médico anual', l:'personal', d:'De rutina. Es de esas cosas que se patean por años.'},
  {t:'Invitar a alguien a comer o a tomar unos mates', l:'personal', d:'Con fecha y hora, si no queda en "tenemos que vernos".'},
];

const LISTAS = [
  {id:'facultad', n:'Facultad', c:'var(--estudio)'},{id:'laburo', n:'Laburo', c:'var(--carrera)'},{id:'proyectos', n:'Proyectos', c:'var(--mente)'},{id:'casa', n:'Casa', c:'var(--idiomas)'},{id:'personal', n:'Personal', c:'var(--vinculos)'},
];

const ANIMOS = ['','Muy abajo','Flojo','Normal','Bien','Muy bien'];
const ETIQUETAS = ['Dormí mal','Cansado','Laburo','Estudio','Salí un rato','Entrené','Amigos','Familia','Me trabé','Algo me salió'];
const PREGUNTAS = ['¿Qué fue lo más difícil de hoy y qué hiciste con eso?','¿Qué aprendiste hoy que ayer no sabías?','¿Qué estás postergando y de qué tenés miedo ahí?','¿Quién te hizo bien esta semana? ¿Lo sabe?','Si un amigo estuviera en tu lugar, ¿qué le dirías?','¿Qué parte de hoy repetirías?','¿Qué podés dejar de hacer sin que pase nada?'];

const RESPIROS = [
  {id:'suspiro', n:'Suspiro largo', d:'Dos inhalaciones seguidas por la nariz y una exhalación larga por la boca. Para bajar rápido.', f:[['Inhalá',2.2,1.55],['Un poco más',1,1.95],['Soltá largo',6.3,1]]},
  {id:'calma', n:'Calma 4-6', d:'Exhalar más largo de lo que inhalás. Para antes de dormir o de un parcial.', f:[['Inhalá',4,1.95],['Exhalá',6,1]]},
  {id:'caja', n:'Caja 4-4-4-4', d:'Parejo y ordenado. Para antes de sentarte a estudiar.', f:[['Inhalá',4,1.95],['Sostené',4,1.95],['Exhalá',4,1],['Sostené',4,1]]},
];

const PAUSA = [
  ['Ojos lejos','Mirá algo que esté a más de 6 metros. Parpadeá lento.',30],
  ['Hombros','Subilos hasta las orejas, sostené dos segundos y soltalos de golpe. Repetí.',35],
  ['Cuello','Oreja al hombro, sin forzar. Mitad del tiempo de cada lado.',40],
  ['Muñecas','Brazo estirado, palma al frente; con la otra mano llevá los dedos hacia vos. Cambiá a la mitad.',40],
  ['Pecho abierto','Manos entrelazadas atrás, abrí el pecho y respirá hondo.',35],
  ['Cadera','Un paso largo adelante, rodilla de atrás casi al piso. Cambiá de pierna a la mitad.',50],
  ['Sentadillas','Lentas, a la altura que te quede cómoda. Usá la silla si querés.',40],
  ['Caminar','Andá a buscar agua. En serio.',30],
];

const AYUDA = [
  ['0800-999-0091','08009990091','Urgencias de salud mental. Gratis, todo el país, las 24 horas'],
  ['135','135','Centro de Asistencia al Suicida. Gratis desde CABA y Gran Buenos Aires'],
  ['0800-345-1435','08003451435','La misma línea, desde el resto del país'],
  ['911','911','Emergencias'],
];
