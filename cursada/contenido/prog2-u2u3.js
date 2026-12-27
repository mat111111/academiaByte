// Programación II · Unidad 2 (SOLID) y Unidad 3 (Estructuras de datos).
const c = String.raw;
const LISTA = c`class Nodo { public int Dato; public Nodo Sig; public Nodo(int d, Nodo s = null) { Dato = d; Sig = s; } }

class Lista
{
    private Nodo cabeza;
    public Lista(params int[] xs) { for (int i = xs.Length - 1; i >= 0; i--) cabeza = new Nodo(xs[i], cabeza); }
    public List<int> Ver() { var r = new List<int>(); for (var n = cabeza; n != null; n = n.Sig) r.Add(n.Dato); return r; }
`;

export default [
{ id:'cs9', title:'SOLID (1): responsabilidad única y abierto/cerrado', level:'Intermedio', mins:26,
 goal:'Vas a detectar clases que hacen demasiado y a lograr que agregar un caso nuevo no obligue a tocar código que ya anda.',
 body:[
 ['p','SOLID son cinco principios para que <b>un cambio chico toque poco código</b>. No se memorizan por la definición: se reconocen por el dolor que evitan.'],
 ['table',['Letra','Principio','Señal de que no se cumple'],[['S','Responsabilidad única (SRP)','La clase cambia por motivos que no tienen relación'],['O','Abierto/cerrado (OCP)','Cada caso nuevo agrega un <code>else if</code> al código viejo'],['L','Sustitución de Liskov (LSP)','Una hija rompe lo que la madre prometía'],['I','Segregación de interfaces (ISP)','Métodos que lanzan "no soportado"'],['D','Inversión de dependencias (DIP)','La lógica hace <code>new</code> de la base de datos']]],
 ['h','S: una sola razón para cambiar'],
 ['p','Un <code>Producto</code> con <code>CalcularPrecio()</code>, <code>ActualizarStock()</code> e <code>ImprimirEtiqueta()</code> cambia si cambian las reglas de negocio <b>o</b> si cambia el diseño de la etiqueta. Imprimir va en otra clase. "Responsabilidad" no quiere decir "un solo método": quiere decir un solo motivo.'],
 ['h','O: agregar sin modificar'],
 ['code','cs',c`IDescuento[] promos = [ new SinDescuento(), new Porcentaje(20), new MontoFijo(1500) ];
foreach (var d in promos)
    Console.WriteLine($"{d.GetType().Name}: {Caja.Cobrar(1000, d)}");

interface IDescuento { double Aplicar(double monto); }
class SinDescuento : IDescuento { public double Aplicar(double m) => m; }
class Porcentaje(double p) : IDescuento { public double Aplicar(double m) => m * (1 - p / 100); }
// ¿Promo nueva? Una clase nueva. Caja no se toca.
class MontoFijo(double f) : IDescuento { public double Aplicar(double m) => Math.Max(0, m - f); }

static class Caja { public static double Cobrar(double m, IDescuento d) => d.Aplicar(m); }`,{title:'Abierto a extensión, cerrado a modificación',run:true}],
 ['p','<code>class Porcentaje(double p)</code> es un <b>constructor primario</b> (C# 12): el parámetro queda disponible en toda la clase. Es una forma corta de lo que ya sabés escribir.'],
 ['key','El mecanismo de abierto/cerrado es <b>interfaz + polimorfismo</b>. Corregir un error en una clase existente no lo viola: "cerrado" se refiere a agregar funcionalidad.'],
 ['warn','No partas todo desde el día uno. Un <code>switch</code> de tres casos que nunca cambió no es un problema. El principio paga cuando los casos <b>crecen</b>.']
 ],
 tasks:[
 {t:'mcq',q:'La clase <code>Texto</code> tiene <code>Reemplazar()</code>, <code>Contiene()</code> e <code>ImprimirEnConsola()</code>. ¿Qué principio viola y por qué?',opts:['SRP: mezcla manipular texto con presentarlo','SRP: tiene más de un método','OCP: no usa interfaces','LSP: no hereda de nadie'],a:0,why:'Dos motivos de cambio: las operaciones sobre el texto y la forma de mostrarlo.'},
 {t:'mcq',q:'Para guardar facturas en la nube, agregás <code>GuardarEnNube()</code> a una clase <code>Persistencia</code> que ya tenía <code>GuardarEnArchivo()</code>. ¿Qué principio se viola?',opts:['Abierto/cerrado: había que extender con una interfaz y clases nuevas','Liskov','Segregación de interfaces','Ninguno: solo se agregó un método'],a:0,hint:'¿Agregaste o modificaste?',why:'Cada destino nuevo obliga a tocar la misma clase. Con IPersistencia y una clase por destino, no.'},
 {t:'mcq',q:'"Corregir un error dentro de una clase existente viola abierto/cerrado". ¿Es cierto?',opts:['No: corregir errores es la excepción aceptada','Sí: está cerrada a toda modificación','Sí, salvo que sea abstracta','No, pero solo en clases static'],a:0,why:'Lo que hay que evitar es modificarla para sumar funcionalidad.'},
 {t:'cs',q:'Este código crece con un <code>else if</code> por transporte. Refactorizalo: interfaz <code>IEnvio</code> con <code>Costo(double kg)</code>, una clase por transporte y un <code>Dictionary</code> de nombre a objeto. Tiene que seguir dando lo mismo.',starter:c`static class Envios
{
    public static double Costo(string tipo, double kg)
    {
        if (tipo == "moto") return 500;
        else if (tipo == "correo") return 300 + 50 * kg;
        else if (tipo == "retiro") return 0;
        return -1;
    }
}`,solution:c`interface IEnvio { double Costo(double kg); }
class Moto : IEnvio { public double Costo(double kg) => 500; }
class Correo : IEnvio { public double Costo(double kg) => 300 + 50 * kg; }
class Retiro : IEnvio { public double Costo(double kg) => 0; }

static class Envios
{
    static readonly Dictionary<string, IEnvio> tipos = new Dictionary<string, IEnvio>
    {
        ["moto"] = new Moto(),
        ["correo"] = new Correo(),
        ["retiro"] = new Retiro(),
    };
    public static double Costo(string tipo, double kg)
    {
        return tipos.TryGetValue(tipo, out IEnvio e) ? e.Costo(kg) : -1;
    }
}`,casos:[['Envios.Costo("moto", 3)','500'],['Envios.Costo("correo", 2)','400'],['Envios.Costo("retiro", 9)','0'],['Envios.Costo("dron", 1)','-1']],need:[['interface\\s+IEnvio','Falta la interfaz IEnvio.'],[':\\s*IEnvio','Al menos una clase tiene que implementar IEnvio.']],no:[['else\\s+if','Todavía hay un else if: esa cadena es lo que queremos sacar.']],hints:['El código ya anda. El ejercicio es que siga dando lo mismo con otra forma.','TryGetValue resuelve el "no existe" sin excepciones.'],why:'Un transporte nuevo es una clase y una línea en el diccionario. Costo no cambia nunca más.'}
 ],
 recap:{remember:['S: un motivo para cambiar.','O: caso nuevo = clase nueva.','Interfaz + polimorfismo es el mecanismo.','Corregir errores sí se puede.'],pitfalls:['Leer SRP como "un solo método".','Abstraer lo que nunca cambia.','Crear la interfaz y dejar el else if.']}
},
{ id:'cs10', title:'SOLID (2): Liskov, interfaces e inversión de dependencias', level:'Avanzado', mins:30,
 goal:'Vas a reconocer herencias que compilan pero están mal, partir interfaces gordas y escribir lógica que se pueda probar sin base de datos.',
 body:[
 ['h','L: la hija cumple lo que prometió la madre'],
 ['p','Si una función trabaja con <code>Rectangulo</code>, tiene que seguir funcionando con cualquier hija. "Hereda" no alcanza: hay que <b>respetar el comportamiento</b>.'],
 ['code','cs',c`Agrandar(new Rectangulo());
Agrandar(new Cuadrado());

static void Agrandar(Rectangulo r)      // escrita pensando en Rectangulo
{
    r.Ancho = 5; r.Alto = 4;
    Console.WriteLine($"esperaba 20 y dio {r.Area}");
}
class Rectangulo
{
    public virtual int Ancho { get; set; }
    public virtual int Alto { get; set; }
    public int Area => Ancho * Alto;
}
class Cuadrado : Rectangulo
{
    public override int Ancho { set { base.Ancho = value; base.Alto = value; } }
    public override int Alto  { set { base.Ancho = value; base.Alto = value; } }
}`,{title:'Compila perfecto, y está mal',run:true}],
 ['p','Formas de violarlo: <b>lanzar una excepción</b> donde la madre no lo hacía, <b>pedir más</b> de lo que pedía (precondición más exigente) o <b>garantizar menos</b> al devolver (postcondición más débil).'],
 ['h','I: contratos chicos'],
 ['p','Si <code>ITrabajador</code> obliga a <code>Trabajar()</code>, <code>Comer()</code> y <code>Dormir()</code>, la clase <code>Robot</code> termina con dos métodos que lanzan <code>NotSupportedException</code>. Partila en interfaces chicas: cada clase implementa solo las que usa.'],
 ['h','D: depender de la idea, no del detalle'],
 ['code','cs',c`var repo = new RepoMemoria();                 // en la app real: new RepoPostgres()
new Servicio(repo).Registrar("  Ana ");
Console.WriteLine(string.Join(",", repo.Datos));

interface IRepositorio { void Guardar(string x); }
class RepoMemoria : IRepositorio
{
    public List<string> Datos = new List<string>();
    public void Guardar(string x) { Datos.Add(x); }
}
class Servicio
{
    private readonly IRepositorio repo;                       // una abstracción…
    public Servicio(IRepositorio repo) { this.repo = repo; }  // …que llega de afuera
    public void Registrar(string nombre)
    {
        if (nombre.Trim() == "") throw new ArgumentException("nombre vacío");
        repo.Guardar(nombre.Trim());
    }
}`,{title:'Inyección por constructor',run:true}],
 ['key','La <b>inversión</b> es el principio (depender de abstracciones). La <b>inyección</b> es la técnica más usada para cumplirlo (recibir la dependencia en lugar de crearla).'],
 ['tip','¿Qué ganás? Si cambia la implementación concreta, el servicio no se toca. Y lo podés probar con un repositorio de mentira, como acá.']
 ],
 tasks:[
 {t:'mcq',q:'<code>Lector.Leer(ruta)</code> devuelve el contenido, y falla si el archivo no existe. Una hija devuelve <code>""</code> cuando no existe. ¿Qué rompe?',opts:['La postcondición: el resultado ya no garantiza que el archivo existía','Nada: la hace más robusta','La precondición: pide más que la madre','El tipo de retorno'],a:0,hint:'Quien usa la madre, ¿qué puede dar por seguro si Leer volvió sin error?',why:'Antes, volver sin excepción significaba "existe". Ahora hay que desconfiar de "". Parece más amable y es una violación de Liskov.'},
 {t:'mcq',q:'<code>Pinguino : Ave</code> y su <code>Volar()</code> lanza una excepción. ¿Cuál es el mejor arreglo?',opts:['Sacar Volar() de Ave y ponerlo en IVolador, que implementan solo las que vuelan','Dejar Volar() vacío','Rodear cada llamada con try/catch','Preguntar if (ave is Pinguino) antes de llamar'],a:0,why:'Ave prometía algo que no todas cumplen. Así arreglás Liskov y, de paso, segregás la interfaz.'},
 {t:'mcq',q:'¿Cuál respeta la inversión de dependencias?',opts:['public Pedidos(IBaseDatos db) { this.db = db; }','public Pedidos() { db = new Postgres(); }','public Pedidos(Postgres db) { this.db = db; }','static Postgres db = new Postgres();'],a:0,hint:'Dos condiciones: ¿la recibe? ¿es una abstracción?',why:'La tercera inyecta, pero sigue atada a la clase concreta: inyección sin inversión.'},
 {t:'predict',q:'¿Qué imprime? (dos líneas)',code:c`Vaciar(new Cuenta(100));
Vaciar(new ConComision(100));

static void Vaciar(Cuenta c)
{
    bool ok = c.Extraer(c.Saldo);
    Console.WriteLine($"{ok} {c.Saldo}");
}
class Cuenta
{
    public double Saldo { get; protected set; }
    public Cuenta(double s) { Saldo = s; }
    public virtual bool Extraer(double m)
    {
        if (m > Saldo) return false;
        Saldo -= m;
        return true;
    }
}
class ConComision : Cuenta
{
    public ConComision(double s) : base(s) { }
    public override bool Extraer(double m) => base.Extraer(m + 10);
}`,a:['True 0\nFalse 100'],hint:'¿Cuánto intenta sacar la hija cuando le piden 100?',why:'La hija exige más de lo que la madre prometía: tener 10 extra. El código que confiaba en la madre falla.'},
 {t:'cs',q:'<code>Alarma</code> hace <code>new Reloj()</code> adentro y así no se puede probar. Aplicá inversión de dependencias: interfaz <code>IReloj</code> con <code>int Hora()</code>, que Alarma reciba por constructor. Escribí también <code>RelojFijo(int hora)</code> para las pruebas.',starter:c`class Reloj
{
    public int Hora() => DateTime.Now.Hour;
}
class Alarma
{
    private Reloj reloj = new Reloj();
    public bool Suena() => reloj.Hora() >= 7 && reloj.Hora() <= 8;
}`,solution:c`interface IReloj { int Hora(); }
class Reloj : IReloj
{
    public int Hora() => DateTime.Now.Hour;
}
class RelojFijo : IReloj
{
    private int hora;
    public RelojFijo(int hora) { this.hora = hora; }
    public int Hora() => hora;
}
class Alarma
{
    private readonly IReloj reloj;
    public Alarma(IReloj reloj) { this.reloj = reloj; }
    public bool Suena() => reloj.Hora() >= 7 && reloj.Hora() <= 8;
}`,casos:[['new Alarma(new RelojFijo(7)).Suena()','true'],['new Alarma(new RelojFijo(8)).Suena()','true'],['new Alarma(new RelojFijo(9)).Suena()','false'],['(object)new Reloj() is IReloj','true']],need:[['interface\\s+IReloj','Falta la interfaz IReloj.']],hints:['Reloj también tiene que implementar IReloj: es la versión real.'],why:'Antes, para probar la alarma había que esperar a las 7 de la mañana. Ahora la hora se elige.'},
 {t:'cs',q:'Partí la interfaz gorda en <code>IImpresora</code>, <code>IEscaner</code> e <code>IFax</code>, cada una con su método. <code>Basica</code> solo imprime; <code>Multi</code> imprime y escanea (<code>"escanea " + d</code>).',starter:c`interface IMaquina
{
    string Imprimir(string d);
    string Escanear(string d);
    string Fax(string d);
}
class Basica : IMaquina
{
    public string Imprimir(string d) => "imprime " + d;
    public string Escanear(string d) => throw new NotSupportedException();
    public string Fax(string d) => throw new NotSupportedException();
}`,solution:c`interface IImpresora { string Imprimir(string d); }
interface IEscaner { string Escanear(string d); }
interface IFax { string Fax(string d); }

class Basica : IImpresora
{
    public string Imprimir(string d) => "imprime " + d;
}
class Multi : IImpresora, IEscaner
{
    public string Imprimir(string d) => "imprime " + d;
    public string Escanear(string d) => "escanea " + d;
}`,casos:[['((IImpresora)new Basica()).Imprimir("x")','"imprime x"'],['((IEscaner)new Multi()).Escanear("y")','"escanea y"'],['(object)new Basica() is IEscaner','false'],['(object)new Multi() is IImpresora','true'],['(object)new Multi() is IFax','false']],no:[['NotSupported','Ya no tendría que hacer falta ningún NotSupportedException.']],hints:['Una clase puede implementar varias interfaces separadas por coma.'],why:'Ahora el compilador te impide pedirle un escaneo a Basica. Antes te enterabas al ejecutar.'}
 ],
 recap:{remember:['L: no pedir más, no garantizar menos, no lanzar sorpresas.','I: varias interfaces chicas.','D: depender de abstracciones que llegan de afuera.','Inversión = principio; inyección = técnica.'],pitfalls:['Creer que si compila cumple Liskov.','Inyectar una clase concreta.','Dejar métodos vacíos para cumplir un contrato.']}
},
{ id:'cs11', title:'Memoria, nodos y lista enlazada', level:'Avanzado', mins:38,
 goal:'Vas a entender qué guarda una variable de tipo objeto y, con eso, a construir una lista enlazada desde cero.',
 body:[
 ['table',['','Stack (pila)','Heap (montón)'],[['Qué guarda','Variables locales y llamadas a funciones','Los objetos creados con <code>new</code>'],['Orden','LIFO: se apilan las llamadas','Sin orden'],['Cuándo se libera','Al volver la función','Cuando nadie lo referencia (recolector de basura)']]],
 ['p','Los tipos por <b>valor</b> (<code>int</code>, <code>double</code>, <code>bool</code>, <code>struct</code>) guardan el dato y se <b>copian</b>. Los tipos por <b>referencia</b> (<code>class</code>, arreglos, <code>List</code>) guardan la dirección: copiar la variable no copia el objeto. Es como los punteros de C++, sin el asterisco.'],
 ['code','cs',c`Caja a = new Caja { V = 1 };
Caja b = a;                     // dos referencias, UNA caja
b.V = 50;
Console.WriteLine(a.V);
Reemplazar(a); Console.WriteLine(a.V);   // la función recibió una COPIA de la referencia…
Modificar(a);  Console.WriteLine(a.V);   // …que apunta al mismo objeto

static void Reemplazar(Caja x) { x = new Caja { V = 999 }; }
static void Modificar(Caja x) { x.V = 999; }
class Caja { public int V; }`,{title:'Referencias',run:true}],
 ['h','Estructura estática o dinámica'],
 ['p','Un arreglo tiene tamaño fijo. Una <b>estructura dinámica</b> crece y se achica mientras el programa corre. La más simple es la <b>lista enlazada</b>: cada nodo guarda un dato y la referencia al siguiente; el último apunta a <code>null</code>.'],
 ['lista',[
  {txt:'La lista tiene 10 y 20. Solo guardamos la cabeza.',nodos:[10,20],ptr:{cabeza:0}},
  {txt:'Queremos agregar 5 adelante. Creamos el nodo: todavía está suelto.',nodos:[10,20],suelto:5,ptr:{cabeza:0}},
  {txt:'nuevo.Sig = cabeza. El nuevo ya apunta al 10, pero la lista todavía empieza en el 10.',nodos:[5,10,20],ptr:{nuevo:0,cabeza:1}},
  {txt:'cabeza = nuevo. Recién ahora el 5 es el primero.',nodos:[5,10,20],ptr:{cabeza:0}},
  {txt:'Para recorrer: actual arranca en la cabeza…',nodos:[5,10,20],ptr:{cabeza:0,actual:0}},
  {txt:'…y avanza con actual = actual.Sig…',nodos:[5,10,20],ptr:{cabeza:0,actual:1}},
  {txt:'…hasta que actual es null. Ahí termina el while.',nodos:[5,10,20],ptr:{cabeza:0,actual:3}}]],
 ['code','cs',c`var l = new Lista<int>();
l.AgregarAtras(10); l.AgregarAtras(20); l.AgregarAdelante(5);
Console.WriteLine(l);
l.Clear();
Console.WriteLine(l);

class Nodo<T>                              // <T>: sirve para cualquier tipo
{
    public T Dato; public Nodo<T> Sig;
    public Nodo(T dato, Nodo<T> sig = null) { Dato = dato; Sig = sig; }
}
class Lista<T>
{
    private Nodo<T> cabeza;                // arranca en null: lista vacía

    public void AgregarAdelante(T d) { cabeza = new Nodo<T>(d, cabeza); }
    public void AgregarAtras(T d)
    {
        if (cabeza == null) { cabeza = new Nodo<T>(d); return; }   // caso borde
        Nodo<T> actual = cabeza;
        while (actual.Sig != null) actual = actual.Sig;            // frena EN el último
        actual.Sig = new Nodo<T>(d);
    }
    public void Clear() { cabeza = null; }   // los nodos quedan sin dueño: los junta el recolector
    public override string ToString()
    {
        string s = "";
        for (Nodo<T> n = cabeza; n != null; n = n.Sig) s += n.Dato + " -> ";
        return s + "null";
    }
}`,{title:'Lista enlazada completa',run:true}],
 ['key','<code>n != null</code> recorre <b>todos</b> los nodos. <code>actual.Sig != null</code> frena <b>en el último</b>. Confundirlas es el error número uno.'],
 ['p','Leer una lista no la modifica: es <b>no destructiva</b>. En una pila o una cola, para leer se saca el elemento: es <b>destructiva</b>. Lo vas a ver en la próxima lección.']
 ],
 tasks:[
 {t:'predict',q:'¿Qué imprime? (tres líneas)',code:c`N c = new N(3), b = new N(2, c), a = new N(1, b);
b.Sig = null;
Ver(a);
a.Sig = c;
Ver(a);
Console.WriteLine($"{b.Sig == null} {a.Sig == b}");

static void Ver(N n)
{
    string s = "";
    while (n != null) { s += n.V; n = n.Sig; }
    Console.WriteLine(s);
}
class N { public int V; public N Sig; public N(int v, N s = null) { V = v; Sig = s; } }`,a:['12\n13\nTrue False'],hint:'Dibujá las tres cajas y redibujá una flecha por línea.',why:'Mover n dentro de Ver no afecta a a: la función recibió una copia de la referencia.'},
 {t:'predict',q:'Una es struct y la otra class. ¿Qué imprime? (una línea)',code:c`PS s1 = new PS { X = 1 }; PS s2 = s1; s2.X = 9;
PC c1 = new PC { X = 1 }; PC c2 = c1; c2.X = 9;
int[] v = [1, 2]; Tocar(v, s1);
Console.WriteLine($"{s1.X} {c1.X} {v[0]}");

static void Tocar(int[] a, PS s) { a[0] = 7; s.X = 7; }
struct PS { public int X; }
class PC { public int X; }`,a:['1 9 7'],hint:'¿Quién se copia entero al asignarlo o pasarlo?',why:'El struct se copia: s2 y el parámetro s son otros. La clase y el arreglo se comparten.'},
 {t:'mcq',q:'En <code>AgregarAtras</code> cambian el while por <code>while (actual != null) actual = actual.Sig;</code>. ¿Qué pasa después?',opts:['actual quedó en null: actual.Sig = … lanza NullReferenceException','Funciona igual, con una vuelta más','El nuevo queda adelante','Se pierde el último nodo'],a:0,why:'Para enganchar necesitás estar parado EN el último.'},
 {t:'mcq',q:'Una función crea un objeto con <code>new</code>, lo guarda en una variable local y no lo devuelve. Al terminar…',opts:['La referencia desaparece del Stack y el objeto queda sin dueño en el Heap, hasta que lo junte el recolector','El objeto se destruye en el acto, como en C++','Queda para siempre: hay que hacer delete','El objeto pasa al Stack'],a:0,why:'No sabés cuándo lo junta, pero sí que ya no lo puede usar nadie.'},
 {t:'cs',q:'Escribí <code>Invertir()</code> <b>girando las flechas</b>, sin crear nodos ni usar otra colección.',starter:LISTA+c`
    public Lista Invertir()
    {
        Nodo previo = null, actual = cabeza;
        // mientras haya nodo: guardá el siguiente, girá la flecha, avanzá

        return this;
    }
}`,solution:LISTA+c`
    public Lista Invertir()
    {
        Nodo previo = null, actual = cabeza;
        while (actual != null)
        {
            Nodo siguiente = actual.Sig;   // 1) no perder el resto
            actual.Sig = previo;           // 2) girar la flecha
            previo = actual;               // 3) avanzar los dos
            actual = siguiente;
        }
        cabeza = previo;
        return this;
    }
}`,casos:[['new Lista(1, 2, 3).Invertir().Ver()','[3, 2, 1]'],['new Lista().Invertir().Ver()','[]'],['new Lista(7).Invertir().Ver()','[7]'],['new Lista(4, 4, 9).Invertir().Invertir().Ver()','[4, 4, 9]']],no:[['\\.\\s*Reverse\\s*\\(','No vale Reverse(): la idea es mover las flechas.']],hints:['Si hacés actual.Sig = previo sin guardar antes el siguiente, perdés el resto de la lista.','¿Quién es la cabeza cuando termina el while?'],why:'previo siempre es la cabeza de la parte ya invertida. Al final hay que actualizar cabeza: si te olvidás, la lista parece tener un solo elemento.'},
 {t:'cs',q:'Escribí <code>Eliminar(int d)</code>: saca la <b>primera</b> aparición y devuelve si la encontró.',starter:LISTA+c`
    public bool Eliminar(int d)
    {
        return false;
    }
}`,solution:LISTA+c`
    public bool Eliminar(int d)
    {
        if (cabeza == null) return false;
        if (cabeza.Dato == d) { cabeza = cabeza.Sig; return true; }
        Nodo previo = cabeza;
        while (previo.Sig != null && previo.Sig.Dato != d) previo = previo.Sig;
        if (previo.Sig == null) return false;
        previo.Sig = previo.Sig.Sig;
        return true;
    }
}`,extra:c`static class Prueba { public static List<int> Sacar(int d, params int[] xs) { var l = new Lista(xs); l.Eliminar(d); return l.Ver(); } }`,casos:[['Prueba.Sacar(2, 1, 2, 3)','[1, 3]'],['Prueba.Sacar(1, 1, 2)','[2]'],['Prueba.Sacar(3, 1, 2, 3)','[1, 2]'],['Prueba.Sacar(5, 5, 5)','[5]'],['new Lista(1).Eliminar(9)','false'],['new Lista().Eliminar(1)','false']],hints:['Para sacar un nodo hay que estar parado en el ANTERIOR.','El primero no tiene anterior: es un caso aparte.'],why:'previo.Sig = previo.Sig.Sig saltea el nodo. El orden del && importa: primero null, después Dato. (Prueba.Sacar(2, …) arma la lista con el resto de los números y elimina el 2.)'}
 ],
 recap:{remember:['Valor se copia; referencia se comparte.','Todos: n != null. Frenar en el último: actual.Sig != null.','Para borrar, pararse en el anterior.','Probá: vacía, uno, primero, último.'],pitfalls:['Pisar una flecha antes de guardar el siguiente.','Olvidarse de actualizar la cabeza.','Preguntar Dato antes de preguntar null.']}
},
{ id:'cs12', title:'Pila, cola y ordenamiento con listas', level:'Avanzado', mins:32,
 goal:'Vas a implementar pila y cola con nodos, y a ordenar una lista insertando en orden, como en el ejemplo que toma el campus.',
 body:[
 ['table',['','Pila (stack)','Cola (queue)'],[['Orden','LIFO: último en entrar, primero en salir','FIFO: primero en entrar, primero en salir'],['Agregar','<code>Push</code>, en el tope','<code>Enqueue</code>, al final'],['Sacar','<code>Pop</code>, del tope','<code>Dequeue</code>, del principio'],['Ejemplo','Deshacer (Ctrl+Z), llamadas a funciones','Turnos, impresora'],['Leer','Destructivo: se saca','Destructivo: se saca']]],
 ['code','cs',c`var pila = new Stack<string>();      // .NET ya las trae hechas
pila.Push("escribir"); pila.Push("borrar"); pila.Push("pegar");
Console.WriteLine($"deshago: {pila.Pop()}, después: {pila.Pop()}");

var cola = new Queue<string>();
cola.Enqueue("Ana"); cola.Enqueue("Beto");
Console.WriteLine($"atiendo a {cola.Dequeue()}, quedan {cola.Count}");
Console.WriteLine($"después viene {cola.Peek()}");   // Peek mira sin sacar`,{title:'Las de .NET',run:true}],
 ['p','El campus toma la lectura como destructiva: para usar el dato hay que sacarlo. <code>Peek</code> es un agregado de .NET que permite espiar sin sacar.'],
 ['h','Por dentro'],
 ['code','cs',c`var p = new Pila<int>();
p.Push(1); p.Push(2); p.Push(3);
Console.WriteLine($"{p.Pop()} {p.Pop()} {p.Pop()}");
try { p.Pop(); } catch (InvalidOperationException e) { Console.WriteLine(e.Message); }

class Pila<T>
{
    private class Nodo { public T Dato; public Nodo Sig; }   // detalle interno
    private Nodo tope;
    public void Push(T d) { tope = new Nodo { Dato = d, Sig = tope }; }
    public T Pop()
    {
        if (tope == null) throw new InvalidOperationException("Pila vacía");
        T d = tope.Dato;          // guardar antes de soltar
        tope = tope.Sig;
        return d;
    }
}`,{title:'Una pila es una lista donde solo tocás la cabeza',run:true}],
 ['h','Ordenar una lista enlazada'],
 ['p','La idea: una lista auxiliar vacía; mientras la original tenga elementos, <b>sacás el primero</b> (<code>RemoveFirst</code>) y lo <b>insertás en orden</b> (<code>InsertOrdered</code>) en la auxiliar. Es como acomodar cartas en la mano: ordenamiento por inserción.'],
 ['lista',[
  {txt:'Auxiliar ordenada: 2 y 9. Llega el 5.',nodos:[2,9],suelto:5,ptr:{cabeza:0}},
  {txt:'Buscamos el último nodo menor que 5. Es el 2: ahí frena "previo".',nodos:[2,9],suelto:5,ptr:{cabeza:0,previo:0}},
  {txt:'nuevo.Sig = previo.Sig y después previo.Sig = nuevo. En ese orden.',nodos:[2,5,9],ptr:{cabeza:0,previo:0,nuevo:1}}]],
 ['key','Insertar en orden tiene dos casos: va <b>primero</b> (lista vacía o menor que la cabeza) o va <b>después de alguien</b>.']
 ],
 tasks:[
 {t:'predict',q:'¿Qué imprime? (una línea)',code:c`var p = new Stack<int>();
var q = new Queue<int>();
for (int i = 1; i <= 4; i++) { p.Push(i); q.Enqueue(i); }
q.Enqueue(p.Pop());
p.Push(q.Dequeue());
q.Enqueue(p.Pop() * 10);
Console.WriteLine($"{p.Peek()} | {string.Join(" ", q)}");`,a:['3 | 2 3 4 4 10'],hint:'Escribí el contenido de las dos después de cada línea.',why:'La pila queda 1 2 3 y el 4 va a la cola. Sale el 1 de la cola, se apila, y vuelve a salir como 10. Tope: 3.'},
 {t:'predict',q:'Una cola hecha con dos pilas. ¿Qué imprime? (una línea)',code:c`var c = new Cola();
c.Meter(1); c.Meter(2); c.Meter(3);
Console.Write(c.Sacar());
c.Meter(4);
Console.WriteLine($"{c.Sacar()}{c.Sacar()}{c.Sacar()}");

class Cola
{
    private Stack<int> a = new(), b = new();
    public void Meter(int x) => a.Push(x);
    public int Sacar()
    {
        if (b.Count == 0) while (a.Count > 0) b.Push(a.Pop());
        return b.Pop();
    }
}`,a:['1234'],hint:'Pasar una pila a otra invierte el orden.',why:'Al invertir dos veces, el orden vuelve a ser el de llegada. El 4 espera en a hasta que b se vacía.'},
 {t:'mcq',q:'¿Qué estructura usa un navegador para el botón "Atrás"?',opts:['Una pila: la última página visitada es la primera a la que volvés','Una cola: volvés primero a la más vieja','Un HashSet: no repite páginas','Un arreglo de tamaño fijo'],a:0,why:'LIFO, igual que deshacer.'},
 {t:'cs',q:'Implementá <code>Cola</code> con nodos, guardando <code>frente</code> y <code>fondo</code> para que <code>Enqueue</code> no recorra. <code>Dequeue</code> sobre una cola vacía lanza InvalidOperationException. No uses <code>Queue</code>. (En las pruebas, "-" es un Dequeue y cualquier otro texto se encola.)',starter:c`class Cola
{
    private class Nodo { public string Dato; public Nodo Sig; }
    private Nodo frente, fondo;

    public void Enqueue(string d)
    {
        // ojo cuando está vacía
    }
    public string Dequeue()
    {
        // ojo cuando se va el último
        return null;
    }
}`,solution:c`class Cola
{
    private class Nodo { public string Dato; public Nodo Sig; }
    private Nodo frente, fondo;

    public void Enqueue(string d)
    {
        var n = new Nodo { Dato = d };
        if (fondo == null) frente = n;
        else fondo.Sig = n;
        fondo = n;
    }
    public string Dequeue()
    {
        if (frente == null) throw new InvalidOperationException("Cola vacía");
        string d = frente.Dato;
        frente = frente.Sig;
        if (frente == null) fondo = null;
        return d;
    }
}`,extra:c`static class Prueba { public static List<string> Usar(params string[] ops) { var c = new Cola(); var r = new List<string>(); foreach (var o in ops) if (o != "-") c.Enqueue(o); else try { r.Add(c.Dequeue()); } catch (InvalidOperationException) { r.Add("vacía"); } return r; } }`,casos:[['Prueba.Usar("Ana", "Beto", "-", "-")','["Ana", "Beto"]'],['Prueba.Usar("Ana", "-", "Beto", "-", "-")','["Ana", "Beto", "vacía"]'],['Prueba.Usar("-")','["vacía"]'],['Prueba.Usar("a", "b", "-", "c", "-", "-")','["a", "b", "c"]']],no:[['Queue\\s*<','La idea es hacerla con nodos, sin Queue.']],hints:['Con la cola vacía, el nodo nuevo es a la vez frente y fondo.','Cuando sale el último, fondo sigue apuntando al nodo viejo. ¿Qué pasa en el próximo Enqueue?'],why:'La segunda prueba busca ese error: si no ponés fondo en null, Beto se engancha a un nodo que ya no está en la cola.'},
 {t:'cs',q:'Escribí <code>InsertOrdered(int d)</code> y <code>Sort()</code>, que usa <code>RemoveFirst()</code> e <code>InsertOrdered</code> con una lista auxiliar. Las dos devuelven <code>this</code>.',starter:LISTA+c`    public bool Vacia => cabeza == null;
    public int RemoveFirst() { int d = cabeza.Dato; cabeza = cabeza.Sig; return d; }

    public Lista InsertOrdered(int d)
    {
        return this;
    }
    public Lista Sort()
    {
        return this;
    }
}`,solution:LISTA+c`    public bool Vacia => cabeza == null;
    public int RemoveFirst() { int d = cabeza.Dato; cabeza = cabeza.Sig; return d; }

    public Lista InsertOrdered(int d)
    {
        if (cabeza == null || d <= cabeza.Dato)
        {
            cabeza = new Nodo(d, cabeza);
            return this;
        }
        Nodo previo = cabeza;
        while (previo.Sig != null && previo.Sig.Dato < d) previo = previo.Sig;
        previo.Sig = new Nodo(d, previo.Sig);
        return this;
    }
    public Lista Sort()
    {
        Lista aux = new Lista();
        while (!Vacia) aux.InsertOrdered(RemoveFirst());
        cabeza = aux.cabeza;
        return this;
    }
}`,casos:[['new Lista(2, 9).InsertOrdered(5).Ver()','[2, 5, 9]'],['new Lista(2, 9).InsertOrdered(1).Ver()','[1, 2, 9]'],['new Lista(2, 9).InsertOrdered(10).Ver()','[2, 9, 10]'],['new Lista().InsertOrdered(3).Ver()','[3]'],['new Lista(5, 2, 8, 2, 1).Sort().Ver()','[1, 2, 2, 5, 8]'],['new Lista().Sort().Ver()','[]']],no:[['OrderBy','Sin OrderBy: con nodos.']],hints:['Primero que funcione InsertOrdered; Sort sale en dos líneas con ella.','Al terminar, la original quedó vacía: hay que quedarse con la cabeza de la auxiliar.'],why:'aux.cabeza es private, pero estamos dentro de la misma clase: private protege entre clases, no entre objetos.'}
 ],
 recap:{remember:['Pila: Push/Pop en el tope. Cola: Enqueue y Dequeue en extremos opuestos.','Leer una pila o cola es destructivo; una lista, no.','Sort = RemoveFirst + InsertOrdered en una auxiliar.','Insertar: primero la flecha del nuevo.'],pitfalls:['No poner fondo en null al vaciar la cola.','Olvidar el caso "va primero".','Sacar de una pila vacía.']}
}
];
