// Temas que se desbloquean al terminar las materias: Redes, Ciberseguridad y Docker.
const c = String.raw;
const cs = (q, starter, solution, casos, pasos, why, mas = {}) => ({ t: 'cs', q, starter, solution, casos, pasos, hints: [], why, ...mas });
const pr = (q, code, a, pasos, why) => ({ t: 'predict', q, code, a: [a], pasos, hints: [], why });
const mc = (q, opts, pasos, why) => ({ t: 'mcq', q, opts, a: 0, pasos, hints: [], why });
const sql = (ds, q, starter, solution, pasos, why, mas = {}) => ({ t: 'sql', ds, q, starter, solution, pasos, hints: [], why, ...mas });
// cmd: escribir un comando. acepta = expresiones regulares; a = la respuesta que se muestra
const cmd = (q, a, acepta, pasos, why) => ({ t: 'cmd', q, a, acepta, pasos, hints: [], why });

const redes = [
{ id: 'red1', title: 'Direcciones IP y subredes', level: 'Inicial', mins: 30, goal: 'Vas a saber leer una dirección IP y decidir si dos equipos están en la misma red.', body: [
 ['p', 'Cada equipo de una red tiene una <b>dirección IP</b>: cuatro números de 0 a 255, como <code>192.168.0.15</code>. Por adentro son 32 bits, 8 por número.'],
 ['p', 'La <b>máscara</b> dice qué parte es "la calle" (la red) y qué parte es "el número de la casa" (el equipo). <code>255.255.255.0</code>, que también se escribe <code>/24</code>, significa: los primeros 24 bits son la red.'],
 ['table', ['Máscara', 'Prefijo', 'Direcciones', 'Equipos'], [['255.255.255.0', '/24', '256', '254'], ['255.255.255.128', '/25', '128', '126'], ['255.255.255.192', '/26', '64', '62'], ['255.255.255.252', '/30', '4', '2']]],
 ['key', 'Se pierden dos: la primera dirección es el <b>nombre de la red</b>, y la última es el <b>broadcast</b> (hablarle a todos). Por eso equipos = 2<sup>bits libres</sup> − 2.'],
 ['code', 'cs', c`uint Num(string ip) => ip.Split('.').Aggregate(0u, (a, x) => a * 256 + uint.Parse(x));
string Texto(uint n) => $"{n >> 24}.{(n >> 16) & 255}.{(n >> 8) & 255}.{n & 255}";

uint ip = Num("192.168.0.70");
uint mascara = Num("255.255.255.192");      // /26
uint red = ip & mascara;                    // Y bit a bit: deja solo la parte de red
Console.WriteLine($"Red:       {Texto(red)}");
Console.WriteLine($"Broadcast: {Texto(red | ~mascara)}");
Console.WriteLine($"Equipos:   {~mascara - 1}");`, { title: 'Calcular la red', run: true }],
 ['h', 'Privadas y públicas'],
 ['p', 'Las de tu casa (<code>192.168.x.x</code>, <code>10.x.x.x</code>, <code>172.16</code> a <code>172.31</code>) son <b>privadas</b>: se repiten en millones de casas y no andan por internet. El router las cambia por la única pública que te da el proveedor. Eso es <b>NAT</b>.']],
 tasks: [
 cs('Escribí <code>Red.Equipos(int prefijo)</code>: cuántos equipos entran en una red con ese prefijo, de /1 a /30.', c`static class Red
{
    public static long Equipos(int prefijo)
    {
        return 0;
    }
}`, c`static class Red
{
    public static long Equipos(int prefijo)
    {
        int libres = 32 - prefijo;
        return (1L << libres) - 2;
    }
}`, [['Red.Equipos(24)', '254'], ['Red.Equipos(26)', '62'], ['Red.Equipos(30)', '2'], ['Red.Equipos(16)', '65534']], ['Una IP tiene 32 bits. Los que no son de la red quedan libres para equipos.', 'Con n bits se forman 2ⁿ combinaciones. En C#, <code>1L &lt;&lt; n</code> es 2ⁿ.', 'Restá las dos que no se usan: red y broadcast.'], 'La L hace que el 1 sea long: con int, un prefijo chico se pasaría del máximo.'),
 cs('Escribí <code>Red.Misma(string a, string b, string mascara)</code>: true si las dos IP están en la misma red.', c`static class Red
{
    public static bool Misma(string a, string b, string mascara)
    {
        return false;
    }
}`, c`static class Red
{
    public static bool Misma(string a, string b, string mascara)
    {
        string[] x = a.Split('.'), y = b.Split('.'), m = mascara.Split('.');
        for (int i = 0; i < 4; i++)
            if ((int.Parse(x[i]) & int.Parse(m[i])) != (int.Parse(y[i]) & int.Parse(m[i]))) return false;
        return true;
    }
}`, [['Red.Misma("192.168.0.10", "192.168.0.200", "255.255.255.0")', 'true'], ['Red.Misma("192.168.0.10", "192.168.1.10", "255.255.255.0")', 'false'], ['Red.Misma("192.168.0.10", "192.168.0.200", "255.255.255.128")', 'false'], ['Red.Misma("10.1.2.3", "10.9.8.7", "255.0.0.0")', 'true']], ['Separá cada IP en sus cuatro números con <code>Split(\'.\')</code>.', 'Para cada posición, <code>numero &amp; mascara</code> deja solo la parte de red.', 'Si en alguna posición las partes de red son distintas, no están en la misma. Si las cuatro coinciden, sí.'], 'Es lo que hace tu PC antes de mandar algo: si el destino está en la misma red, le habla directo; si no, se lo da al router.'),
 mc('Tu PC tiene <code>192.168.0.15/24</code> y la impresora <code>192.168.1.20/24</code>, conectadas al mismo switch. No se ven. ¿Por qué?', ['Están en redes distintas: hace falta un router o cambiar una IP', 'La impresora necesita una IP pública', 'El switch solo deja pasar una IP por vez', 'La máscara /24 permite un solo equipo'], ['Con /24, la red son los tres primeros números.', '192.168.<b>0</b> contra 192.168.<b>1</b>: ¿es la misma calle?', 'Que compartan el cable no alcanza: importa la red.'], 'Es una falla clásica de soporte: alguien le puso la IP a mano a la impresora y se equivocó en el tercer número.')],
 recap: { remember: ['La máscara separa red y equipo.', 'Equipos = 2^bits libres − 2.', 'IP & máscara = red.'], pitfalls: ['Usar la dirección de red o la de broadcast en un equipo.', 'Creer que compartir el switch es estar en la misma red.'] } },
{ id: 'red2', title: 'Puertos, TCP, UDP y DNS', level: 'Básico', mins: 25, goal: 'Vas a entender cómo llega un dato al programa correcto, y qué pasa cuando escribís una dirección en el navegador.', body: [
 ['p', 'La IP lleva el dato hasta la máquina. El <b>puerto</b> (0 a 65535) lo lleva hasta el <b>programa</b>: es el número de departamento del edificio.'],
 ['table', ['Puerto', 'Servicio'], [['22', 'SSH: consola remota segura'], ['53', 'DNS: traducir nombres'], ['80 / 443', 'HTTP / HTTPS'], ['3389', 'Escritorio remoto de Windows'], ['5432', 'PostgreSQL']]],
 ['h', 'TCP o UDP'],
 ['p', '<b>TCP</b> es una carta certificada: confirma cada parte, la reenvía si se pierde y respeta el orden. Se usa en webs, mails y bases de datos. <b>UDP</b> es gritar por la ventana: rápido y sin confirmar. Se usa en videollamadas y juegos, donde un dato viejo ya no sirve.'],
 ['p', 'Antes de mandar nada, TCP se presenta en tres pasos: <b>SYN</b> ("¿hablamos?"), <b>SYN-ACK</b> ("dale, ¿me escuchás?"), <b>ACK</b> ("sí").'],
 ['h', 'DNS: la agenda de internet'],
 ['ol', ['Escribís <code>ejemplo.com</code>.', 'Tu PC se fija si ya lo tiene anotado (caché).', 'Si no, le pregunta al servidor DNS, que averigua la IP.', 'Recién ahí se abre la conexión TCP a esa IP, puerto 443.']],
 ['warn', 'Si <code>ping 8.8.8.8</code> anda y <code>ping google.com</code> no, internet funciona: lo que está roto es el <b>DNS</b>.']],
 tasks: [
 mc('Corrés tu app en el puerto 5432 y dice "address already in use". ¿Qué pasó?', ['Otro programa ya está escuchando en ese puerto', 'La IP está repetida en la red', 'El puerto 5432 está prohibido por Windows', 'Falta configurar el DNS'], ['Un puerto en una IP es de un solo programa a la vez.', '¿Quién suele usar el 5432? Mirá la tabla.', 'Se arregla cerrando el otro programa o eligiendo otro puerto.'], 'Pasa todo el tiempo cuando ya tenés PostgreSQL instalado y levantás otro en Docker.'),
 mc('Una videollamada pierde un pedacito de audio. ¿Por qué no conviene TCP, que lo reenviaría?', ['Porque el audio reenviado llegaría tarde y frenaría lo que sigue', 'Porque TCP no puede transportar audio', 'Porque UDP confirma más rápido', 'Porque TCP no usa puertos'], ['TCP entrega todo <b>en orden</b>: si falta algo, lo que sigue espera.', '¿Te sirve escuchar ahora una palabra de hace dos segundos?'], 'Se prefiere un ruidito a una pausa. Cada protocolo elige qué sacrificar.'),
 cs('Escribí <code>Dns.Resolver(Dictionary&lt;string,string&gt; tabla, string nombre)</code>. Si el valor empieza con <code>-></code> es un <b>alias</b> y hay que seguirlo. Devolvé la IP, o null si no existe o si da vueltas en círculo.', c`static class Dns
{
    public static string Resolver(Dictionary<string, string> tabla, string nombre)
    {
        return null;
    }
}`, c`static class Dns
{
    public static string Resolver(Dictionary<string, string> tabla, string nombre)
    {
        var vistos = new HashSet<string>();
        while (vistos.Add(nombre) && tabla.TryGetValue(nombre, out string v))
        {
            if (!v.StartsWith("->")) return v;
            nombre = v.Substring(2);
        }
        return null;
    }
}`, [['Dns.Resolver(new() { ["a.com"] = "1.2.3.4" }, "a.com")', '"1.2.3.4"'], ['Dns.Resolver(new() { ["www.a.com"] = "->a.com", ["a.com"] = "1.2.3.4" }, "www.a.com")', '"1.2.3.4"'], ['Dns.Resolver(new() { ["a.com"] = "1.2.3.4" }, "b.com")', 'null'], ['Dns.Resolver(new() { ["x"] = "->y", ["y"] = "->x" }, "x")', 'null']], ['Buscá el nombre con TryGetValue. Si no está, null.', 'Si el valor no empieza con <code>-></code>, es la IP: devolvela.', 'Si es un alias, el nombre a buscar pasa a ser lo que sigue: <code>Substring(2)</code>. Y volvés a empezar.', 'Para no quedarte dando vueltas, anotá los nombres vistos en un HashSet. Si se repite uno, cortá.'], 'Los alias reales se llaman registros CNAME. Y los visitados son el mismo truco que en un grafo con ciclos.')],
 recap: { remember: ['IP = máquina, puerto = programa.', 'TCP confirma y ordena; UDP es rápido.', 'DNS traduce nombre a IP.'], pitfalls: ['Culpar a internet cuando falla el DNS.', 'Querer usar un puerto ocupado.'] } },
{ id: 'red3', title: 'HTTP: cómo hablan el navegador y el servidor', level: 'Intermedio', mins: 30, goal: 'Vas a leer un pedido y una respuesta HTTP, y a elegir el método y el código correctos. Es la base de la aplicación final.', body: [
 ['p', 'HTTP es una conversación de texto. El navegador hace un <b>pedido</b>:'],
 ['code', 'txt', 'POST /api/productos HTTP/1.1\nHost: localhost:5087\nContent-Type: application/json\n\n{"nombre":"Alfajor","precio":900}', { title: 'Pedido: método, ruta, encabezados y cuerpo' }],
 ['p', 'y el servidor contesta con una <b>respuesta</b>:'],
 ['code', 'txt', 'HTTP/1.1 201 Created\nContent-Type: application/json\n\n{"id":7,"nombre":"Alfajor","precio":900}', { title: 'Respuesta: código, encabezados y cuerpo' }],
 ['table', ['Método', 'Para qué', 'En SQL sería'], [['GET', 'Traer, sin cambiar nada', 'SELECT'], ['POST', 'Crear', 'INSERT'], ['PUT / PATCH', 'Modificar', 'UPDATE'], ['DELETE', 'Borrar', 'DELETE']]],
 ['table', ['Código', 'Qué quiere decir'], [['2xx', 'Salió bien (200 OK, 201 Creado)'], ['3xx', 'Está en otro lado'], ['4xx', 'Te equivocaste <b>vos</b> (400 pedido mal hecho, 401 no te identificaste, 403 no tenés permiso, 404 no existe)'], ['5xx', 'Se equivocó el <b>servidor</b> (500 error interno)']]],
 ['key', 'HTTP no tiene memoria: cada pedido llega solo. Para que el servidor sepa quién sos, hay que mandárselo cada vez, con una cookie o un token.']],
 tasks: [
 cs('Escribí <code>Http.Leer(string linea)</code>, que recibe la primera línea de un pedido (<code>"GET /productos?orden=precio HTTP/1.1"</code>) y devuelve <code>[método, ruta, consulta]</code>. Si no hay <code>?</code>, la consulta es "". Si la línea no tiene tres partes, lanzá <code>FormatException</code>.', c`static class Http
{
    public static string[] Leer(string linea)
    {
        return ["", "", ""];
    }
}`, c`static class Http
{
    public static string[] Leer(string linea)
    {
        string[] p = linea.Split(' ');
        if (p.Length != 3) throw new FormatException("pedido inválido");
        string[] r = p[1].Split('?', 2);
        return [p[0], r[0], r.Length == 2 ? r[1] : ""];
    }
}`, [['Http.Leer("GET /productos?orden=precio HTTP/1.1")', '["GET", "/productos", "orden=precio"]'], ['Http.Leer("POST /ventas HTTP/1.1")', '["POST", "/ventas", ""]'], ['Http.Leer("GET /buscar?q=a?b HTTP/1.1")', '["GET", "/buscar", "q=a?b"]'], ['Prueba.Falla("hola")', 'true']], ['Separá por espacios: tienen que quedar exactamente tres partes.', 'La del medio trae la ruta y, quizás, la consulta después del <code>?</code>.', '<code>Split(\'?\', 2)</code> corta solo en el primero: devuelve una o dos partes.'], 'Es, en chiquito, lo primero que hace cualquier servidor web.', { extra: 'static class Prueba { public static bool Falla(string l) { try { Http.Leer(l); return false; } catch (FormatException) { return true; } } }' }),
 mc('Alguien pide <code>GET /api/productos/999</code> y ese producto no existe. ¿Qué código corresponde?', ['404', '500', '400', '200 con un texto que diga "error"'], ['¿Falló el servidor? No, funcionó perfecto.', '¿El pedido está mal escrito? Tampoco.', 'Pidió algo que no está.'], 'Devolver 200 con un mensaje de error engaña a los programas que miran el código para saber si salió bien.'),
 mc('¿Por qué es mala idea borrar con <code>GET /borrar?id=5</code>?', ['Porque un GET no debería cambiar nada: un buscador o una precarga lo podrían disparar', 'Porque GET no acepta parámetros', 'Porque el id se vería en minúscula', 'Porque GET es más lento que DELETE'], ['Los navegadores a veces piden enlaces por adelantado, y los buscadores los visitan todos.', 'Suponen que un GET es inofensivo.', '¿Qué pasa si visitan ese?'], 'Pasó de verdad: buscadores que "borraron" sitios enteros siguiendo enlaces de eliminar.')],
 recap: { remember: ['Pedido: método + ruta. Respuesta: código + cuerpo.', '4xx es culpa del que pide; 5xx, del servidor.', 'HTTP no recuerda quién sos.'], pitfalls: ['Cambiar datos con GET.', 'Contestar 200 cuando algo falló.'] } },
{ id: 'red4', title: 'Diagnosticar una red que no anda', level: 'Intermedio', mins: 25, goal: 'Vas a tener un método para encontrar en qué eslabón se corta la conexión, con los comandos de Windows.', body: [
 ['p', 'Cuando "no anda internet", no pruebes cosas al azar. Avanzá de lo cercano a lo lejano: el primer paso que falla te dice dónde está el problema.'],
 ['ol', ['<code>ipconfig</code>: ¿tengo IP? Si empieza con <b>169.254</b>, no la recibió del router.', '<code>ping 127.0.0.1</code>: ¿mi placa funciona?', '<code>ping</code> a la puerta de enlace: ¿llego al router?', '<code>ping 8.8.8.8</code>: ¿salgo a internet?', '<code>ping google.com</code>: ¿anda el DNS?']],
 ['table', ['Comando', 'Para qué'], [['ipconfig /all', 'IP, máscara, puerta de enlace y DNS'], ['ipconfig /flushdns', 'Vaciar la agenda de nombres guardada'], ['tracert ejemplo.com', 'Ver cada salto del camino'], ['nslookup ejemplo.com', 'Preguntarle al DNS'], ['netstat -ano', 'Qué puertos están abiertos, y qué proceso los usa']]],
 ['tip', 'Un ping que no contesta no siempre es una falla: muchos servidores lo bloquean a propósito.']],
 tasks: [
 cmd('Escribí el comando de Windows que muestra tu IP <b>y también</b> los servidores DNS.', 'ipconfig /all', ['^ipconfig\\s*/all$'], ['El comando que muestra la configuración IP es <code>ipconfig</code>.', 'Solo, no muestra los DNS. Hay que pedirle <b>todo</b>, en inglés y con una barra.'], 'Sin /all te da IP, máscara y puerta de enlace, que alcanza la mayoría de las veces.'),
 cmd('Cambiaste el servidor de un sitio y tu PC sigue yendo al viejo. Escribí el comando que <b>vacía</b> la caché de DNS.', 'ipconfig /flushdns', ['^ipconfig\\s*/flushdns$'], ['Es el mismo programa del ejercicio anterior con otra opción.', 'Vaciar, en inglés, es <i>flush</i>.'], 'Los nombres se guardan un tiempo para no preguntar cada vez. Ese tiempo se llama TTL.'),
 mc('<code>ipconfig</code> muestra <code>169.254.33.7</code>. ¿Qué significa?', ['No recibió IP del router, y Windows se inventó una', 'Está conectada a internet con una IP pública', 'El DNS está mal configurado', 'Hay un virus'], ['Las IP las reparte el router con un servicio llamado DHCP.', '169.254 es lo que se pone sola una PC cuando nadie le contesta.', 'Mirá el cable, el Wi-Fi o el router.'], 'Probá <code>ipconfig /renew</code>. Si sigue igual, el problema está entre la PC y el router.'),
 mc('Hacés ping a la puerta de enlace y contesta. A <code>8.8.8.8</code>, no. ¿Dónde buscás?', ['Entre el router y el proveedor', 'En la placa de red de la PC', 'En el DNS', 'En el navegador'], ['Hasta el router, llegás: tu PC y tu Wi-Fi funcionan.', '8.8.8.8 es un número: el DNS todavía no interviene.', '¿Qué hay entre tu router y el resto del mundo?'], 'Reiniciá el módem, y si sigue, llamá al proveedor ya sabiendo qué decirle.')],
 recap: { remember: ['De cerca a lejos: placa, router, internet, DNS.', '169.254 = sin DHCP.', 'netstat -ano: quién usa cada puerto.'], pitfalls: ['Reiniciar todo antes de saber qué falla.', 'Creer que sin ping no hay servicio.'] } },
];

const ciber = [
{ id: 'seg1', title: 'Contraseñas: hash y sal', level: 'Básico', mins: 30, goal: 'Vas a guardar contraseñas de forma que ni vos las puedas leer, y a entender por qué hace falta.', body: [
 ['p', 'Algún día, alguien se lleva una copia de tu base. Si las contraseñas están escritas tal cual, perdieron todos tus usuarios, y también sus mails, porque la gente las repite.'],
 ['p', 'Un <b>hash</b> es una picadora: de la carne sale la hamburguesa, pero no al revés. Guardás el hash, y para comprobar, picás lo que escribió el usuario y comparás.'],
 ['code', 'cs', c`using System.Security.Cryptography;
using System.Text;

string Hash(string s) => Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(s)))[..16];
Console.WriteLine(Hash("gato123"));
Console.WriteLine(Hash("gato124"));     // cambia una letra y cambia todo
Console.WriteLine(Hash("gato123"));     // lo mismo da siempre lo mismo`, { title: 'Un hash', run: true }],
 ['h', 'El problema: dos iguales dan igual'],
 ['p', 'Si Ana y Beto usan "gato123", tienen el mismo hash. Y hay listas ya calculadas de millones de contraseñas comunes. La solución es la <b>sal</b>: un texto al azar, distinto por usuario, que se mezcla antes de picar y se guarda al lado.'],
 ['key', 'Para contraseñas no se usa SHA-256 solo: es <b>demasiado rápido</b>, y permite probar miles de millones por segundo. Se usa algo lento a propósito: <b>PBKDF2</b>, bcrypt o Argon2.'],
 ['code', 'cs', c`using System.Security.Cryptography;

byte[] sal = RandomNumberGenerator.GetBytes(16);
byte[] h = Rfc2898DeriveBytes.Pbkdf2("gato123", sal, 100_000, HashAlgorithmName.SHA256, 32);
// Al iniciar sesión: mismo proceso, con la sal guardada
byte[] intento = Rfc2898DeriveBytes.Pbkdf2("gato123", sal, 100_000, HashAlgorithmName.SHA256, 32);
Console.WriteLine(CryptographicOperations.FixedTimeEquals(h, intento));`, { title: 'Como se hace en serio', run: true }]],
 tasks: [
 mc('Un sitio te manda <b>tu contraseña</b> por mail cuando hacés clic en "la olvidé". ¿Qué aprendiste del sitio?', ['Que la guarda de forma que se puede leer: es inseguro', 'Que usa un hash muy bueno', 'Que usa sal', 'Nada: es lo normal'], ['Si guardara un hash, ¿podría volver a la contraseña original?', 'Un sitio bien hecho solo puede ofrecerte <b>crear otra</b>.'], 'Si te pasa, cambiá esa contraseña en todos los lugares donde la repetiste.'),
 cs('Escribí <code>Clave.Fuerza(string c)</code>, de 0 a 4: un punto si tiene <b>12 o más</b> caracteres, uno si mezcla mayúsculas y minúsculas, uno si tiene algún número y uno si tiene algún símbolo (ni letra ni número).', c`static class Clave
{
    public static int Fuerza(string c)
    {
        return 0;
    }
}`, c`static class Clave
{
    public static int Fuerza(string c)
    {
        int p = 0;
        if (c.Length >= 12) p++;
        if (c.Any(char.IsUpper) && c.Any(char.IsLower)) p++;
        if (c.Any(char.IsDigit)) p++;
        if (c.Any(x => !char.IsLetterOrDigit(x))) p++;
        return p;
    }
}`, [['Clave.Fuerza("gato123")', '1'], ['Clave.Fuerza("Gato-verde-2026")', '4'], ['Clave.Fuerza("")', '0'], ['Clave.Fuerza("cuatro palabras al azar")', '2']], ['Un contador en 0 y cuatro if <b>separados</b>, sin else: los puntos se suman.', '<code>c.Any(char.IsUpper)</code> pregunta si algún carácter cumple.', 'Mezclar mayúsculas y minúsculas son dos condiciones a la vez: <code>&amp;&amp;</code>.', 'Símbolo: algún carácter que <b>no</b> sea letra ni número.'], 'El largo es lo que más pesa en la realidad: cuatro palabras al azar son más difíciles de adivinar que "G4t0!".'),
 mc('Dos usuarios tienen la misma contraseña, y en la base sus hashes son <b>distintos</b>. ¿Por qué?', ['Cada uno tiene su propia sal', 'El hash está roto', 'Uno de los dos la escribió mal', 'Se guardaron en días distintos'], ['El mismo texto da siempre el mismo hash.', 'Entonces lo que se picó no era exactamente lo mismo.', '¿Qué se le agrega a cada contraseña?'], 'La sal no es secreta: se guarda al lado. Su trabajo es obligar al atacante a empezar de cero con cada usuario.')],
 recap: { remember: ['Hash: ida sin vuelta.', 'Sal distinta por usuario.', 'Para claves, un algoritmo lento: PBKDF2, bcrypt, Argon2.'], pitfalls: ['Guardar contraseñas legibles.', 'Usar SHA-256 solo.'] } },
{ id: 'seg2', title: 'Inyección SQL', level: 'Intermedio', mins: 30, goal: 'Vas a ver por qué pegar textos en una consulta es peligroso, y cómo se evita siempre.', body: [
 ['p', 'Un login arma la consulta pegando lo que escribe el usuario:'],
 ['code', 'txt', 'sql = "SELECT * FROM usuarios WHERE nombre = \'" + nombre + "\' AND clave = \'" + clave + "\'"', { title: 'Código vulnerable' }],
 ['p', 'Para la base, todo lo que llega es parte de la consulta. Si el usuario escribe una comilla, <b>sale del texto</b> y empieza a escribir SQL. Mirá qué pasa cuando, en vez de una clave, llega <code>\' OR \'1\'=\'1</code>:'],
 ['code', 'sql', "CREATE TABLE usuarios (nombre TEXT, clave TEXT);\nINSERT INTO usuarios VALUES ('ana', 'x1'), ('beto', 'y2');\n\n-- Lo que el programa quería\nSELECT nombre FROM usuarios WHERE nombre = 'ana' AND clave = 'mala';\n\n-- Lo que terminó mandando\nSELECT nombre FROM usuarios WHERE nombre = 'ana' AND clave = '' OR '1'='1';", { title: 'Entrar sin saber la clave', ds: 'vacia', run: true }],
 ['h', 'La solución: parámetros'],
 ['p', 'La consulta viaja con un hueco, y el dato viaja <b>aparte</b>. La base ya entendió la consulta antes de ver el dato, así que el dato no la puede cambiar.'],
 ['code', 'sql', "CREATE TABLE usuarios (nombre TEXT, clave TEXT);\nINSERT INTO usuarios VALUES ('ana', 'x1'), ('beto', 'y2');\n\nPREPARE entrar(TEXT, TEXT) AS\nSELECT nombre FROM usuarios WHERE nombre = $1 AND clave = $2;\n\nEXECUTE entrar('ana', ''' OR ''1''=''1');\nEXECUTE entrar('ana', 'x1');", { title: 'Con parámetros', ds: 'vacia', run: true }],
 ['key', 'La regla no tiene excepciones: <b>nunca</b> armes SQL pegando datos. En C# es <code>WHERE nombre = @nombre</code> más el parámetro aparte. En la aplicación final lo vas a hacer así.'],
 ['warn', 'Probá esto solo en tus propias bases. Hacerlo en un sistema ajeno sin permiso es un delito, aunque sea "para ver".']],
 tasks: [
 mc('¿Por qué <code>AND clave = \'\' OR \'1\'=\'1\'</code> deja pasar a cualquiera?', ['AND se evalúa antes que OR, y lo que queda del OR es siempre verdadero', 'Porque la clave vacía es válida', 'Porque OR se evalúa primero', 'Porque la base ignora las comillas'], ['Recordá el orden: AND primero.', 'Queda: (nombre y clave correctos) <b>o</b> (\'1\' igual a \'1\').', '¿Cuándo es falsa la segunda parte?'], 'Es la misma trampa de paréntesis del tema de consultas, usada a propósito.'),
 sql('casa', 'Escribí con <code>PREPARE</code> la consulta <code>por_rubro(TEXT)</code>, que devuelve <code>detalle</code> y <code>monto</code> de los gastos de ese rubro usando un <b>parámetro</b>.', 'PREPARE por_rubro(TEXT) AS\n', 'PREPARE por_rubro(TEXT) AS\nSELECT detalle, monto FROM gastos WHERE rubro = $1;', ['Después del AS va una consulta común.', 'Donde iría el dato, va <code>$1</code>, sin comillas: es el primer parámetro.'], 'Si pusieras \'$1\' entre comillas, buscaría literalmente ese texto.', { probe: ["EXECUTE por_rubro('Salud')", "EXECUTE por_rubro('x'' OR ''1''=''1')"], need: [['\\$1', 'Usá el parámetro $1.']] }),
 mc('Para defenderse, un programador borra todas las comillas de lo que escribe el usuario. ¿Alcanza?', ['No: hay ataques sin comillas, y además rompe apellidos como O\'Connor', 'Sí, sin comillas no hay inyección', 'Sí, si también borra los espacios', 'No, hay que borrar también los números'], ['En <code>WHERE id = </code> más un dato no hay comillas que cerrar: con <code>1 OR 1=1</code> alcanza.', 'Y además estarías modificando datos legítimos.', 'La solución no es limpiar, es separar.'], 'Las listas de cosas prohibidas siempre se olvidan de algo. Los parámetros resuelven el problema de raíz.')],
 recap: { remember: ['Nunca pegar datos en el SQL.', 'Parámetros: la consulta y el dato viajan por separado.'], pitfalls: ['Limpiar comillas a mano.', 'Creer que "nadie va a probar eso".'] } },
{ id: 'seg3', title: 'XSS, permisos y validación', level: 'Intermedio', mins: 25, goal: 'Vas a proteger la otra punta: lo que mostrás en pantalla y lo que cada usuario puede hacer.', body: [
 ['p', '<b>XSS</b> es la misma idea que la inyección SQL, pero en el navegador. Si alguien se pone de nombre <code>&lt;script>…&lt;/script></code> y vos lo mostrás tal cual, su código se ejecuta en la pantalla de los demás.'],
 ['p', 'La defensa es <b>escapar</b> al mostrar: cambiar <code>&lt;</code> por <code>&amp;lt;</code>. Se ve igual, pero deja de ser una etiqueta. En JavaScript, usar <code>textContent</code> en lugar de <code>innerHTML</code>.'],
 ['h', 'Autenticación y autorización'],
 ['table', ['', 'Pregunta', 'Si falla'], [['Autenticación', '¿Quién sos?', '401'], ['Autorización', '¿Podés hacer <b>esto</b>?', '403']]],
 ['p', 'El error más común: esconder el botón "Borrar" y creer que con eso alcanza. Cualquiera puede mandar el pedido a mano. <b>El servidor tiene que comprobarlo siempre.</b>'],
 ['key', 'Validar en la página es <b>amabilidad</b> (avisa rápido). Validar en el servidor es <b>seguridad</b>. Hacen falta las dos.'],
 ['p', '<b>Mínimo privilegio</b>: cada uno con lo justo. Si la app solo lee productos, su usuario de la base no tiene por qué poder borrar tablas.']],
 tasks: [
 cs('Escribí <code>Html.Escapar(string s)</code>, que reemplaza <code>&amp;</code> por <code>&amp;amp;</code>, <code>&lt;</code> por <code>&amp;lt;</code> y <code>></code> por <code>&amp;gt;</code>.', c`static class Html
{
    public static string Escapar(string s)
    {
        return s;
    }
}`, c`static class Html
{
    public static string Escapar(string s)
    {
        return s.Replace("&", "&amp;").Replace("<", "&lt;").Replace(">", "&gt;");
    }
}`, [['Html.Escapar("<b>hola</b>")', '"&lt;b&gt;hola&lt;/b&gt;"'], ['Html.Escapar("Tom & Jerry")', '"Tom &amp; Jerry"'], ['Html.Escapar("a < b & c")', '"a &lt; b &amp; c"'], ['Html.Escapar("")', '""']], ['Son tres <code>Replace</code> encadenados. Cada uno devuelve un texto nuevo.', 'El orden importa: los reemplazos <b>agregan</b> símbolos &amp;.', 'Si cambiás el &amp; al final, volverías a cambiar los que acabás de poner. Va primero.'], 'Con el & al final, "<" terminaría como "&amp;lt;", y se vería escrito en la pantalla.'),
 mc('Cambiás <code>/pedidos/41</code> por <code>/pedidos/42</code> en la dirección y ves el pedido de otra persona. ¿Qué falta?', ['Autorización: comprobar que el pedido 42 sea tuyo', 'Autenticación: no iniciaste sesión', 'Usar números más largos y nada más', 'Escapar el HTML'], ['El sistema sabe quién sos: ya iniciaste sesión.', 'Lo que no preguntó es si <b>ese pedido</b> te corresponde.'], 'Se llama IDOR y es de las fallas más comunes. Un id difícil de adivinar ayuda, pero no reemplaza la comprobación.'),
 cs('Escribí <code>Permisos.Puede(string rol, string accion)</code>. <b>admin</b> puede todo; <b>vendedor</b>, "ver" y "vender"; <b>invitado</b>, solo "ver". Cualquier rol desconocido, <b>nada</b>.', c`static class Permisos
{
    public static bool Puede(string rol, string accion)
    {
        return true;
    }
}`, c`static class Permisos
{
    private static readonly Dictionary<string, HashSet<string>> reglas = new()
    {
        ["vendedor"] = new() { "ver", "vender" },
        ["invitado"] = new() { "ver" },
    };
    public static bool Puede(string rol, string accion)
    {
        if (rol == "admin") return true;
        return reglas.TryGetValue(rol, out var ok) && ok.Contains(accion);
    }
}`, [['Permisos.Puede("admin", "borrar")', 'true'], ['Permisos.Puede("vendedor", "vender")', 'true'], ['Permisos.Puede("vendedor", "borrar")', 'false'], ['Permisos.Puede("invitado", "ver")', 'true'], ['Permisos.Puede("hacker", "ver")', 'false']], ['Un Dictionary une cada rol con su conjunto de acciones.', 'admin es un caso aparte: siempre true.', 'Si el rol no está, <b>false</b>. Ante la duda, se niega.'], '"Negar por defecto" es la regla: olvidarte de cargar un permiso molesta; olvidarte de prohibir algo es un agujero.')],
 recap: { remember: ['Escapar al mostrar.', '401: no sé quién sos. 403: sé quién sos y no podés.', 'Negar por defecto.'], pitfalls: ['Validar solo en la página.', 'Esconder un botón y creer que eso es seguridad.'] } },
{ id: 'seg4', title: 'Defenderse en el día a día', level: 'Básico', mins: 25, goal: 'Vas a reconocer un engaño, a cuidar tus cuentas y a detectar un ataque mirando registros.', body: [
 ['p', 'La mayoría de los ataques no rompen nada: <b>convencen</b> a alguien. El <b>phishing</b> se hace pasar por tu banco, tu jefe o un amigo.'],
 ['ul', ['<b>Apuro:</b> "tu cuenta se cierra en 2 horas".', '<b>Dirección rara:</b> <code>banco-seguro.info</code> no es <code>banco.com</code>. Lo que manda es lo que está <b>justo antes</b> de la primera barra.', '<b>Te pide una clave o un código.</b> Nadie serio lo hace.', '<b>Un adjunto que no esperabas.</b>']],
 ['h', 'Lo que más te protege'],
 ['ol', ['Un <b>gestor de contraseñas</b>, con una distinta por sitio.', '<b>Segundo factor</b> (2FA): aunque te roben la clave, falta el código.', '<b>Actualizar</b>: muchos ataques usan fallas ya corregidas.', '<b>Copias de seguridad</b>, y una desconectada: el ransomware cifra también lo que esté enchufado.']],
 ['key', 'Regla 3-2-1: <b>3</b> copias, en <b>2</b> medios distintos, <b>1</b> fuera de tu casa u oficina.'],
 ['h', 'Mirar los registros'],
 ['p', 'Cien claves erróneas desde la misma IP en un minuto no es alguien olvidadizo: es <b>fuerza bruta</b>. Se frena limitando intentos.']],
 tasks: [
 mc('¿Cuál de estas direcciones es realmente de <code>mibanco.com</code>?', ['https://ayuda.mibanco.com/clave', 'https://mibanco.com.seguridad-ar.net/', 'https://mibanco-online.com/', 'https://seguro.info/mibanco.com'], ['Buscá la primera barra después de <code>https://</code>. Lo que importa es lo que está justo antes.', 'De derecha a izquierda: el dominio son las últimas dos partes.', 'Lo que va <b>adelante</b> del dominio lo puede poner cualquiera en el suyo.'], 'El candadito solo dice que la conexión va cifrada. Un sitio falso también puede tenerlo.'),
 cs('Escribí <code>Alarma.Sospechosas(string[] log, int max)</code>. Cada línea es <code>"ip resultado"</code>, con OK o FALLO. Devolvé las IP con <b>más de</b> max fallos <b>seguidos</b> (un OK reinicia su cuenta), en el orden en que se pasaron.', c`static class Alarma
{
    public static List<string> Sospechosas(string[] log, int max)
    {
        return new List<string>();
    }
}`, c`static class Alarma
{
    public static List<string> Sospechosas(string[] log, int max)
    {
        var fallos = new Dictionary<string, int>();
        var malas = new List<string>();
        foreach (string linea in log)
        {
            string[] p = linea.Split(' ');
            fallos.TryGetValue(p[0], out int n);
            fallos[p[0]] = p[1] == "OK" ? 0 : n + 1;
            if (fallos[p[0]] > max && !malas.Contains(p[0])) malas.Add(p[0]);
        }
        return malas;
    }
}`, [['Alarma.Sospechosas(["1.1.1.1 FALLO", "2.2.2.2 FALLO", "1.1.1.1 FALLO", "1.1.1.1 FALLO"], 2)', '["1.1.1.1"]'], ['Alarma.Sospechosas(["1.1.1.1 FALLO", "1.1.1.1 OK", "1.1.1.1 FALLO"], 1)', '[]'], ['Alarma.Sospechosas([], 3)', '[]'], ['Alarma.Sospechosas(["a FALLO", "a FALLO", "b FALLO", "b FALLO", "a FALLO"], 1)', '["a", "b"]']], ['Un Dictionary cuenta los fallos seguidos de cada IP.', 'Separá la línea en IP y resultado.', 'OK vuelve la cuenta a 0; FALLO suma 1.', 'Si pasó el máximo y todavía no estaba en la lista, agregala.'], 'Un sistema real, además, espera cada vez más tiempo entre intento e intento.'),
 mc('Te llaman de "soporte de Microsoft": tu PC tiene un virus y necesitan que instales un programa de acceso remoto. ¿Qué hacés?', ['Cortar: Microsoft no llama por eso', 'Instalarlo, pero mirar lo que hacen', 'Darles solo la clave de Windows', 'Pedirles que te manden un mail'], ['¿Vos los llamaste, o te llamaron?', 'Acceso remoto es darles la PC.', 'Si dudás, cortá y llamá vos al número oficial.'], 'La regla sirve para todo: ante un contacto que no pediste, cortás y te comunicás vos por el canal que ya conocés.')],
 recap: { remember: ['Apuro + pedido de clave = engaño.', 'Gestor de claves + 2FA.', 'Copias 3-2-1.'], pitfalls: ['Confiar en el candadito.', 'Tener la única copia enchufada.'] } },
];

const docker = [
{ id: 'dk1', title: 'Imágenes y contenedores', level: 'Básico', mins: 25, goal: 'Vas a entender qué problema resuelve Docker y a manejar los comandos de todos los días.', body: [
 ['p', '"En mi máquina anda." Docker resuelve eso: empaqueta tu programa <b>junto con todo lo que necesita</b>, y corre igual en tu PC, en la de un compañero o en un servidor.'],
 ['table', ['Docker', 'Programación II'], [['<b>Imagen</b>: la receta empaquetada, no cambia', 'La clase'], ['<b>Contenedor</b>: una imagen funcionando', 'El objeto, creado con new'], ['<b>Registro</b> (Docker Hub): de dónde se bajan', 'La biblioteca de clases']]],
 ['p', 'No es una máquina virtual: no trae un sistema operativo entero. Comparte el núcleo con la PC, y por eso arranca en segundos.'],
 ['code', 'sh', 'docker run -d --name web -p 8080:80 nginx   # crear y arrancar\ndocker ps                                   # qué está corriendo\ndocker logs web                             # qué dijo\ndocker exec -it web sh                      # entrar a mirar\ndocker stop web                             # frenar\ndocker rm web                               # borrar', { title: 'Los comandos de todos los días' }],
 ['key', '<code>-p 8080:80</code> se lee <b>afuera:adentro</b>. El puerto 8080 de tu PC lleva al 80 del contenedor. Sin <code>-p</code>, el contenedor está encerrado y no lo ves.'],
 ['info', 'En Windows hace falta <b>Docker Desktop</b>. Cursada no ejecuta estos comandos: copialos en una terminal.']],
 tasks: [
 cmd('Escribí el comando que arranca un contenedor de la imagen <code>nginx</code>, <b>en segundo plano</b>, y lo publica en el puerto <b>3000</b> de tu PC (adentro usa el 80).', 'docker run -d -p 3000:80 nginx', ['^docker\\s+(container\\s+)?run\\s+(?=.*(-d|--detach)\\b)(?=.*(-p|--publish)[\\s=]*3000:80\\b).*\\bnginx(:\\S+)?$', '^docker\\s+run\\s+-dp\\s*3000:80\\s+nginx$'], ['Crear y arrancar es <code>docker run</code>.', 'Segundo plano: <code>-d</code>.', 'Puerto: <code>-p afuera:adentro</code>. La imagen va al final.'], 'Las opciones van antes de la imagen: lo que escribas después se lo pasa al programa de adentro.'),
 mc('Corrés tres veces <code>docker run -d nginx</code>. ¿Qué tenés?', ['Una imagen y tres contenedores', 'Tres imágenes y tres contenedores', 'Un contenedor que se reinició tres veces', 'Tres imágenes y un contenedor'], ['La imagen se baja una sola vez.', 'Cada run es como hacer <code>new</code>.'], 'Igual que en Programación II: una clase, muchos objetos independientes.'),
 cmd('El contenedor <code>web</code> se cierra apenas arranca. Escribí el comando para ver <b>qué mensajes dejó</b>.', 'docker logs web', ['^docker\\s+(container\\s+)?logs\\s+(-\\S+\\s+)*web$'], ['No sirve <code>exec</code>: no se puede entrar a algo que ya se apagó.', 'Los registros, en inglés, son <i>logs</i>.'], 'Es siempre lo primero que se mira. Para seguirlos en vivo: <code>docker logs -f web</code>.'),
 mc('Editaste un archivo <b>adentro</b> de un contenedor, lo borraste con <code>docker rm</code> y creaste otro. ¿Está el cambio?', ['No: el contenedor nuevo parte de la imagen original', 'Sí: los cambios quedan en la imagen', 'Sí, si usaste -d', 'Solo si tiene el mismo nombre'], ['La imagen nunca cambia.', 'Lo que se escribe adentro vive en <b>ese</b> contenedor.', 'Si se borra el objeto, se van sus datos.'], 'Para lo que tiene que sobrevivir están los volúmenes, dentro de dos lecciones.')],
 recap: { remember: ['Imagen = clase, contenedor = objeto.', '-p afuera:adentro.', 'Si algo falla: docker logs.'], pitfalls: ['Dar vuelta los puertos.', 'Guardar datos adentro del contenedor.'] } },
{ id: 'dk2', title: 'Escribir un Dockerfile', level: 'Intermedio', mins: 30, goal: 'Vas a escribir la receta de tu propia imagen, y a ordenarla para que construya rápido.', body: [
 ['p', 'Un <b>Dockerfile</b> es una receta de cocina: de qué partís, qué agregás y qué se ejecuta al final.'],
 ['code', 'docker', '# Etapa 1: compilar, con el SDK completo (pesado)\nFROM mcr.microsoft.com/dotnet/sdk:8.0 AS compilar\nWORKDIR /src\nCOPY *.csproj .\nRUN dotnet restore\nCOPY . .\nRUN dotnet publish -c Release -o /app\n\n# Etapa 2: solo lo necesario para correr (liviano)\nFROM mcr.microsoft.com/dotnet/aspnet:8.0\nWORKDIR /app\nCOPY --from=compilar /app .\nEXPOSE 8080\nENTRYPOINT ["dotnet", "MiApp.dll"]', { title: 'Dockerfile de una app de C#' }],
 ['h', 'Capas y caché'],
 ['p', 'Cada instrucción crea una <b>capa</b>, y Docker reutiliza las que no cambiaron. Pero cuando una cambia, <b>todas las que siguen</b> se rehacen.'],
 ['key', 'Por eso se copia primero el <code>.csproj</code> y se hace <code>restore</code>: las dependencias cambian poco. El código, que cambia siempre, va después.'],
 ['p', 'El archivo <code>.dockerignore</code> dice qué no copiar: <code>bin</code>, <code>obj</code>, <code>.git</code> y, sobre todo, los archivos con claves.'],
 ['code', 'sh', 'docker build -t miapp:1.0 .      # construir (el punto es la carpeta actual)\ndocker run -p 8080:8080 miapp:1.0', { title: 'Construir y correr' }]],
 tasks: [
 mc('Este Dockerfile hace <code>COPY . .</code> y <b>después</b> <code>RUN dotnet restore</code>. Cambiás una letra en un .cs. ¿Qué pasa al construir?', ['Vuelve a bajar todas las dependencias, aunque no cambiaron', 'Solo recompila ese archivo', 'Da error', 'No detecta el cambio'], ['El cambio está en lo que copia COPY: esa capa se rehace.', 'Y todas las que siguen, también.', '¿Dónde quedó el restore?'], 'Copiando primero el .csproj, el restore queda antes del cambio y sale de la caché.'),
 mc('¿Para qué sirven las <b>dos etapas</b>?', ['La imagen final no incluye el SDK ni el código: queda más chica y segura', 'Para poder usar dos puertos', 'Para que compile dos veces y sea más confiable', 'Es obligatorio en C#'], ['Compilar necesita herramientas pesadas. Ejecutar, no.', '<code>COPY --from=compilar</code> trae solo el resultado.', '¿Qué pasa con todo lo demás de la primera etapa?'], 'También hay menos cosas para atacar: sin compilador ni código fuente adentro.'),
 cmd('Escribí el comando que construye la imagen de la carpeta actual y la llama <code>kiosco</code>.', 'docker build -t kiosco .', ['^docker\\s+(image\\s+|buildx\\s+)?build\\s+(-t|--tag)[\\s=]+kiosco(:\\S+)?\\s+\\.$', '^docker\\s+build\\s+\\.\\s+(-t|--tag)\\s+kiosco(:\\S+)?$'], ['Construir, en inglés, es <i>build</i>.', 'El nombre se pone con <code>-t</code>.', 'Falta decir qué carpeta: la actual se escribe con un punto.'], 'El punto se olvida siempre. No es adorno: es la carpeta que Docker puede copiar.'),
 mc('¿Qué problema tiene <code>COPY . .</code> si en la carpeta hay un archivo <code>.env</code> con contraseñas y no hay .dockerignore?', ['Las contraseñas quedan adentro de la imagen, para cualquiera que la baje', 'El build falla', 'Docker cifra el archivo solo', 'Ninguno: .env se ignora siempre'], ['El punto copia <b>todo</b>.', 'La imagen se comparte: se sube a un registro.', 'Borrarlo en una capa posterior no sirve: sigue en la anterior.'], 'Los secretos se pasan al arrancar, como variables de entorno, nunca adentro de la imagen.')],
 recap: { remember: ['Lo que cambia poco, arriba.', 'Dos etapas: compilar y correr.', '.dockerignore siempre.'], pitfalls: ['Olvidar el punto en docker build.', 'Meter claves en la imagen.'] } },
{ id: 'dk3', title: 'Volúmenes, redes y Compose', level: 'Intermedio', mins: 30, goal: 'Vas a levantar una app y su base de datos juntas con un solo comando, sin perder los datos.', body: [
 ['p', 'Un <b>volumen</b> es un disco externo: lo enchufás a un contenedor, y si el contenedor se borra, el volumen queda.'],
 ['p', 'Con varios contenedores, escribir los comandos a mano cansa. <b>Docker Compose</b> los describe en un archivo:'],
 ['code', 'yaml', 'services:\n  web:\n    build: .\n    ports:\n      - "8080:8080"\n    environment:\n      DB_HOST: db\n    depends_on:\n      - db\n  db:\n    image: postgres:17\n    environment:\n      POSTGRES_PASSWORD: ${CLAVE_DB}\n    volumes:\n      - datos:/var/lib/postgresql/data\n\nvolumes:\n  datos:', { title: 'compose.yaml' }],
 ['key', 'Compose crea una red, y cada servicio encuentra a los otros <b>por su nombre</b>. Desde <code>web</code>, la base está en <code>db</code>, no en <code>localhost</code>.'],
 ['p', '<code>${CLAVE_DB}</code> se lee de un archivo <code>.env</code> que no se sube a Git.'],
 ['code', 'sh', 'docker compose up -d --build   # construir y levantar todo\ndocker compose logs -f web      # mirar un servicio\ndocker compose down             # bajar todo (los datos quedan)\ndocker compose down -v          # bajar y BORRAR los datos', { title: 'El día a día' }],
 ['warn', '<code>depends_on</code> espera a que la base <b>arranque</b>, no a que esté <b>lista</b>. La app tiene que reintentar, o hay que agregar un <code>healthcheck</code>.']],
 tasks: [
 mc('La app en Docker busca la base en <code>localhost:5432</code> y no la encuentra, aunque el contenedor de la base anda. ¿Por qué?', ['Adentro del contenedor, localhost es el propio contenedor', 'PostgreSQL no funciona en Docker', 'Falta reiniciar la PC', 'El puerto 5432 está cerrado en internet'], ['Cada contenedor es como una máquina aparte.', 'localhost quiere decir "yo mismo".', '¿Con qué nombre se ven los servicios de Compose?'], 'Es el error más común de quien empieza. Se arregla poniendo el nombre del servicio: <code>db</code>.'),
 mc('Corrés <code>docker compose down</code> y después <code>up</code>. La base tiene un volumen. ¿Están los datos?', ['Sí: down borra los contenedores, no los volúmenes', 'No: down borra todo', 'Solo si usaste -d', 'Solo los últimos'], ['El volumen vive fuera del contenedor.', 'Para borrarlo hay que pedirlo con una opción más.'], 'Esa opción es -v. Conviene leer dos veces antes de escribirla.'),
 cmd('Escribí el comando que levanta <b>en segundo plano</b> todos los servicios del compose.yaml de la carpeta.', 'docker compose up -d', ['^docker(\\s+|-)compose\\s+up\\s+(--build\\s+)?(-d|--detach)(\\s+--build)?$'], ['Empieza con <code>docker compose</code>.', 'Levantar, en inglés, es <i>up</i>.', 'Segundo plano es la misma opción que en docker run.'], 'Si cambiaste el código, agregale --build para que reconstruya la imagen.'),
 cs('Escribí <code>Compose.Orden(Dictionary&lt;string, string[]&gt; deps)</code>: recibe de qué servicios depende cada uno, y devuelve un orden de arranque válido (alfabético cuando hay varios posibles). Es lo que hace <code>depends_on</code>.', c`static class Compose
{
    public static List<string> Orden(Dictionary<string, string[]> deps)
    {
        return new List<string>();
    }
}`, c`static class Compose
{
    public static List<string> Orden(Dictionary<string, string[]> deps)
    {
        var listos = new List<string>();
        while (listos.Count < deps.Count)
        {
            string s = deps.Keys.Where(k => !listos.Contains(k) && deps[k].All(listos.Contains)).OrderBy(k => k).FirstOrDefault();
            if (s == null) throw new InvalidOperationException("dependencia circular");
            listos.Add(s);
        }
        return listos;
    }
}`, [['Compose.Orden(new() { ["web"] = ["db", "cache"], ["db"] = [], ["cache"] = [] })', '["cache", "db", "web"]'], ['Compose.Orden(new() { ["a"] = ["b"], ["b"] = ["c"], ["c"] = [] })', '["c", "b", "a"]'], ['Compose.Orden(new() { })', '[]'], ['Prueba.Circulo()', 'true']], ['Un servicio puede arrancar cuando todos los que necesita ya arrancaron.', 'En cada vuelta, buscá uno que no esté listo y con <b>todas</b> sus dependencias listas.', 'Si hay varios, el primero en orden alfabético. Agregalo y repetí.', 'Si no hay ninguno y todavía faltan, se esperan entre ellos: lanzá <code>InvalidOperationException</code>.'], 'Se llama orden topológico. También lo usan las planillas de cálculo y los compiladores.', { extra: 'static class Prueba { public static bool Circulo() { try { Compose.Orden(new() { ["a"] = ["b"], ["b"] = ["a"] }); return false; } catch (InvalidOperationException) { return true; } } }' })],
 recap: { remember: ['Volumen: los datos sobreviven.', 'Entre servicios se usa el nombre, no localhost.', 'down conserva; down -v borra.'], pitfalls: ['localhost adentro de un contenedor.', 'Escribir la clave en el compose.yaml.'] } },
{ id: 'dk4', title: 'Proyecto: tu sitio y tu base en Docker', level: 'Avanzado', mins: 45, goal: 'Vas a armar un proyecto Docker desde cero, tipeando cada archivo, y a guardarlo en tu PC para levantarlo.', body: [
 ['p', 'Son tres piezas: una página web servida por <b>nginx</b>, una base <b>PostgreSQL</b> con un volumen, y <b>Adminer</b>, una pantalla para mirar la base desde el navegador.'],
 ['armar', 'docker'],
 ['h', 'Levantarlo'],
 ['ol', ['Instalá Docker Desktop y abrilo.', 'Arriba, tocá <b>Guardar en mi PC</b>. Se crea la carpeta <code>Documentos\\Cursada\\MiSitioDocker</code>.', 'Abrí esa carpeta, hacé clic derecho, "Abrir en Terminal", y escribí <code>docker compose up -d --build</code>.', 'Entrá a <code>http://localhost:8080</code> (tu sitio) y a <code>http://localhost:8081</code> (Adminer).', 'En Adminer elegí PostgreSQL. Servidor: <code>db</code>. Usuario: <code>postgres</code>. La clave es la del archivo .env.', 'Para apagarlo: <code>docker compose down</code>.']],
 ['tip', 'Si dice que el puerto está ocupado, cambiá el número de la <b>izquierda</b> en compose.yaml.']],
 tasks: [
 mc('En Adminer, ¿por qué el servidor es <code>db</code> y no <code>localhost</code>?', ['Adminer corre en su propio contenedor, y encuentra a la base por el nombre del servicio', 'Porque db es más corto', 'Porque PostgreSQL no acepta localhost', 'Porque está en el puerto 8081'], ['¿Desde dónde se conecta Adminer: desde tu navegador o desde su contenedor?', 'Para su contenedor, localhost es él mismo.'], 'Tu navegador solo muestra la pantalla. Quien se conecta a la base es el contenedor.'),
 mc('En el compose, la base <b>no</b> tiene <code>ports</code>. ¿Es un olvido?', ['No: solo la usan los otros contenedores, y así no queda expuesta', 'Sí: sin ports no funciona', 'No: PostgreSQL no usa puertos', 'Sí, pero Adminer lo arregla'], ['ports publica <b>hacia afuera</b>, a tu PC.', 'Entre contenedores se ven por la red interna.', '¿Quién de afuera necesita la base?'], 'Mínimo privilegio, otra vez: lo que no hace falta mostrar, no se muestra.'),
 cmd('Cambiaste el <code>index.html</code>. Escribí el comando para reconstruir y levantar en segundo plano.', 'docker compose up -d --build', ['^docker(\\s+|-)compose\\s+up\\s+(-d|--detach)\\s+--build$', '^docker(\\s+|-)compose\\s+up\\s+--build\\s+(-d|--detach)$'], ['La página se copió adentro de la imagen: hay que construirla otra vez.', 'Es el mismo comando de siempre, con la opción de construir.'], 'Sin --build, Compose reutiliza la imagen vieja y no ves el cambio.')],
 recap: { remember: ['Un archivo por responsabilidad: Dockerfile, compose.yaml, .env.', 'La base no se publica.'], pitfalls: ['Subir el .env a Git.', 'Olvidar --build después de un cambio.'] } },
];

const mat = (id, nombre, lenguaje, requiere, lecciones) => ({ id, nombre, corto: nombre, lenguaje, extra: true, requiere, unidades: [{ n: 1, nombre, lecciones }] });
export const EXTRAS = {
  red: mat('red', 'Redes', 'C# y la terminal', ['bd'], redes),
  seg: mat('seg', 'Ciberseguridad', 'C# y SQL', ['bd'], ciber),
  dk: mat('dk', 'Docker', 'la terminal', ['p2'], docker),
};
