// Programación II · Unidad 4 (Patrones de diseño), proyecto integrador y banco del simulacro.
const c = String.raw;

export default [
{ id:'cs13', title:'Patrones de creación y estructura', level:'Avanzado', mins:36,
 goal:'Vas a implementar Singleton, Factory Method, Builder, Adapter, Decorator y Composite, y sobre todo a reconocer cuál pide cada enunciado.',
 body:[
 ['p','Un <b>patrón</b> es una solución con nombre para un problema que se repite. El libro clásico (Gamma, Helm, Johnson y Vlissides, 1994) los agrupa en <b>creacionales</b>, <b>estructurales</b> y <b>de comportamiento</b>.'],
 ['table',['Patrón','Categoría','La pista en el enunciado'],[['Singleton','Creacional','"Una única instancia, con acceso global"'],['Factory Method','Creacional','"Que la subclase decida qué objeto crear"'],['Builder','Creacional','"Muchos parámetros opcionales, se arma por pasos"'],['Adapter','Estructural','"La librería existente tiene otra interfaz"'],['Decorator','Estructural','"Agregar funciones combinables sin crear subclases"'],['Composite','Estructural','"Tratar igual a un elemento y a un grupo"']]],
 ['h','Singleton'],
 ['code','cs',c`Config.Instancia.Tema = "oscuro";
Console.WriteLine(Config.Instancia.Tema);
Console.WriteLine(ReferenceEquals(Config.Instancia, Config.Instancia));

class Config
{
    private static Config instancia;
    public string Tema = "claro";
    private Config() { }                                    // privado: nadie de afuera hace new
    public static Config Instancia => instancia ??= new Config();   // la crea solo la primera vez
}`,{title:'Constructor privado + acceso static',run:true}],
 ['h','Factory Method y Builder'],
 ['code','cs',c`foreach (App a in new App[] { new AppPdf(), new AppPlanilla() }) Console.WriteLine(a.Nuevo());
Console.WriteLine(new ConsultaBuilder("empleados").Donde("salario > 50000").Donde("depto = 2").Limite(3).Construir());

interface IDoc { string Abrir(); }
class Pdf : IDoc { public string Abrir() => "PDF abierto"; }
class Planilla : IDoc { public string Abrir() => "Planilla abierta"; }
abstract class App
{
    protected abstract IDoc CrearDoc();                 // el factory method
    public string Nuevo() => CrearDoc().Abrir();        // usa el producto sin saber cuál es
}
class AppPdf : App { protected override IDoc CrearDoc() => new Pdf(); }
class AppPlanilla : App { protected override IDoc CrearDoc() => new Planilla(); }

class ConsultaBuilder
{
    private string tabla, lim = ""; private List<string> filtros = new();
    public ConsultaBuilder(string t) { tabla = t; }
    public ConsultaBuilder Donde(string f) { filtros.Add(f); return this; }   // return this: encadenar
    public ConsultaBuilder Limite(int n) { lim = " LIMIT " + n; return this; }
    public string Construir() => "SELECT * FROM " + tabla
        + (filtros.Count > 0 ? " WHERE " + string.Join(" AND ", filtros) : "") + lim;
}`,{title:'La subclase decide / se arma por pasos',run:true}],
 ['h','Decorator y Adapter'],
 ['code','cs',c`IBebida x = new Doble(new Leche(new Cafe()));
IBebida y = new Leche(new Doble(new Cafe()));
Console.WriteLine($"{x.Precio()} contra {y.Precio()}");      // el orden de las capas importa
Console.WriteLine(new Leche(new AdaptadorMaquina(new MaquinaVieja())).Precio());

interface IBebida { double Precio(); }
class Cafe : IBebida { public double Precio() => 1000; }

abstract class Extra : IBebida                    // ES una bebida y TIENE una bebida
{
    protected IBebida b;
    public Extra(IBebida b) { this.b = b; }
    public abstract double Precio();
}
class Leche : Extra { public Leche(IBebida b) : base(b) { } public override double Precio() => b.Precio() + 200; }
class Doble : Extra { public Doble(IBebida b) : base(b) { } public override double Precio() => b.Precio() * 2; }

class MaquinaVieja { public int GetCostCents() => 90000; }   // no la podés modificar
class AdaptadorMaquina : IBebida                             // traduce
{
    private MaquinaVieja m;
    public AdaptadorMaquina(MaquinaVieja m) { this.m = m; }
    public double Precio() => m.GetCostCents() / 100.0;
}`,{title:'Capas y traductores',run:true}],
 ['key','<b>Adapter</b> cambia la interfaz y deja el comportamiento. <b>Decorator</b> deja la interfaz y agrega comportamiento. <b>Composite</b> arma un árbol donde ramas y hojas cumplen la misma interfaz, aunque cada una <b>responde a su manera</b>: la rama recorre a sus hijos.']
 ],
 tasks:[
 {t:'mcq',q:'Tu sistema espera <code>Pagar(double pesos)</code>, pero el SDK del banco ofrece <code>MakePayment(int cents, string currency)</code> y no lo podés modificar. ¿Qué patrón va?',opts:['Adapter','Decorator','Composite','Singleton'],a:0,why:'Una clase con tu interfaz que por dentro llama al SDK y convierte los datos.'},
 {t:'mcq',q:'¿Conviene usar Builder para una clase cuyo constructor tiene uno o dos parámetros?',opts:['No: ahí sobra; sirve cuando hay muchos, sobre todo opcionales','Sí, siempre','Sí, si son opcionales','No: solo sirve si no hay parámetros'],a:0,why:'Con dos parámetros, new alcanza. El patrón cuesta una clase más: tiene que valer la pena.'},
 {t:'predict',q:'¿Qué imprime? (una línea)',code:c`IF d = new Mas1(new Por3(new Mas1(new Id())));
Console.WriteLine(d.F(2));

interface IF { int F(int x); }
class Id : IF { public int F(int x) => x; }
class Mas1(IF i) : IF { public int F(int x) => i.F(x) + 1; }
class Por3(IF i) : IF { public int F(int x) => i.F(x) * 3; }`,a:['10'],hint:'La capa de afuera llama primero, pero termina última.',why:'Id da 2, Mas1 lo lleva a 3, Por3 a 9 y el Mas1 de afuera a 10.'},
 {t:'predict',q:'¿Qué imprime? (dos líneas)',code:c`var a = Contador.Get(); a.N = 5;
var b = Contador.Get(); b.N++;
Console.WriteLine($"{a.N} {b.N}");
Console.WriteLine(Contador.Creados);

class Contador
{
    private static Contador inst;
    public static int Creados;
    public int N;
    private Contador() { Creados++; }
    public static Contador Get() { if (inst == null) inst = new Contador(); return inst; }
}`,a:['6 6\n1'],hint:'¿Cuántos objetos hay en memoria?',why:'a y b son dos referencias al mismo objeto.'},
 {t:'cs',q:'Implementá <b>Composite</b>: <code>Archivo(int kb)</code> y <code>Carpeta(params IElemento[] hijos)</code> cumplen <code>IElemento</code>. <code>Contar()</code> da la cantidad de <b>archivos</b>, sin contar carpetas.',starter:c`interface IElemento
{
    int Tam();
    int Contar();
}
// Archivo, Carpeta`,solution:c`interface IElemento
{
    int Tam();
    int Contar();
}
class Archivo : IElemento
{
    private int kb;
    public Archivo(int kb) { this.kb = kb; }
    public int Tam() => kb;
    public int Contar() => 1;
}
class Carpeta : IElemento
{
    private IElemento[] hijos;
    public Carpeta(params IElemento[] hijos) { this.hijos = hijos; }
    public int Tam() { int t = 0; foreach (var h in hijos) t += h.Tam(); return t; }
    public int Contar() { int t = 0; foreach (var h in hijos) t += h.Contar(); return t; }
}`,casos:[['new Archivo(5).Tam()','5'],['new Carpeta(new Archivo(1), new Carpeta(new Archivo(2), new Archivo(3)), new Carpeta()).Tam()','6'],['new Carpeta(new Archivo(1), new Carpeta(new Archivo(2), new Archivo(3)), new Carpeta()).Contar()','3'],['new Carpeta().Contar()','0']],hints:['Carpeta le pide Tam() a cada hijo, sin preguntar si es archivo o carpeta.'],why:'La recursión no está en un if: aparece sola, porque un hijo también puede ser Carpeta.'},
 {t:'cs',q:'Hacé <code>PizzaBuilder</code> encadenable: <code>Grande()</code>, <code>Con(string gusto)</code> y <code>Construir()</code>, que devuelve por ejemplo <code>"grande: muzza, jamón"</code> o <code>"chica: sin gustos"</code>.',starter:c`class PizzaBuilder
{
    // tamaño por defecto: chica
}`,solution:c`class PizzaBuilder
{
    private string tam = "chica";
    private List<string> gustos = new List<string>();
    public PizzaBuilder Grande() { tam = "grande"; return this; }
    public PizzaBuilder Con(string g) { gustos.Add(g); return this; }
    public string Construir() => tam + ": " + (gustos.Count > 0 ? string.Join(", ", gustos) : "sin gustos");
}`,casos:[['new PizzaBuilder().Grande().Con("muzza").Con("jamón").Construir()','"grande: muzza, jamón"'],['new PizzaBuilder().Construir()','"chica: sin gustos"'],['new PizzaBuilder().Con("rúcula").Grande().Construir()','"grande: rúcula"']],hints:['¿Qué tiene que devolver Con() para que se pueda escribir .Con("a").Con("b")?'],why:'Los pasos intermedios guardan y devuelven this. Solo Construir() arma el resultado, así que da igual en qué momento llames a Grande().'}
 ],
 recap:{remember:['Singleton: constructor privado + static.','Factory Method: la subclase elige qué crear.','Adapter traduce; Decorator agrega; Composite agrupa.','Builder: pasos que devuelven this.'],pitfalls:['Singleton con constructor público.','Confundir Adapter con Decorator.','Usar Singleton para todo: es una variable global con traje.']}
},
{ id:'cs14', title:'Patrones de comportamiento', level:'Avanzado', mins:34,
 goal:'Vas a usar Observer, Strategy, Template Method y Chain of Responsibility, y a distinguir los dos que más se confunden.',
 body:[
 ['table',['Patrón','Qué resuelve','La pista en el enunciado'],[['Strategy','Intercambiar algoritmos','"Elegir la forma de calcular en ejecución"'],['Template Method','Esqueleto fijo, pasos en las subclases','"El proceso es siempre igual, pero cada tipo hace distinto el paso 2"'],['Observer','Avisar a muchos cuando algo cambia','"Que se enteren todos los interesados"'],['Chain of Responsibility','Pasar un pedido hasta que alguien lo resuelva','"Si uno no puede, que lo intente el siguiente"']]],
 ['h','Strategy contra Template Method'],
 ['p','Los dos cambian parte de un algoritmo. <b>Strategy</b> usa <b>composición</b>: el objeto recibe la estrategia y puede cambiarla andando. <b>Template Method</b> usa <b>herencia</b>: la madre fija el orden y la hija completa los pasos.'],
 ['code','cs',c`var r = new Ruta(new MasCorta());
Console.WriteLine(r.Ir());
r.Estrategia = new SinPeajes();          // se cambia con el objeto vivo
Console.WriteLine(r.Ir());
Console.WriteLine(new ReporteVentas().Generar());

interface IEstrategia { string Calcular(); }
class MasCorta : IEstrategia { public string Calcular() => "12 km con peaje"; }
class SinPeajes : IEstrategia { public string Calcular() => "19 km sin peaje"; }
class Ruta
{
    public IEstrategia Estrategia { get; set; }
    public Ruta(IEstrategia e) { Estrategia = e; }
    public string Ir() => Estrategia.Calcular();
}

abstract class Reporte
{
    public string Generar() => Titulo() + " | " + Cuerpo() + " | " + Pie();   // orden fijo
    protected abstract string Titulo();
    protected abstract string Cuerpo();
    protected virtual string Pie() => "fin";      // paso opcional ("hook")
}
class ReporteVentas : Reporte
{
    protected override string Titulo() => "VENTAS";
    protected override string Cuerpo() => "5000";
}`,{title:'Composición o herencia',run:true}],
 ['h','Observer'],
 ['code','cs',c`var p = new Producto("Mate", 10);
var pantalla = new Pantalla();
p.Suscribir(pantalla);
p.Suscribir(new Compras());
p.Vender(3);
p.Desuscribir(pantalla);
p.Vender(4);

interface IObservador { void Actualizar(Producto p); }     // recibe al observado
class Producto
{
    public string Nombre { get; }
    public int Stock { get; private set; }
    private List<IObservador> obs = new();
    public Producto(string n, int s) { Nombre = n; Stock = s; }
    public void Suscribir(IObservador o) => obs.Add(o);
    public void Desuscribir(IObservador o) => obs.Remove(o);
    public void Vender(int n)
    {
        Stock -= n;                                  // primero cambia…
        foreach (var o in obs) o.Actualizar(this);   // …después avisa
    }
}
class Pantalla : IObservador { public void Actualizar(Producto p) => Console.WriteLine($"{p.Nombre}: {p.Stock}"); }
class Compras : IObservador { public void Actualizar(Producto p) { if (p.Stock < 5) Console.WriteLine("¡Reponer " + p.Nombre + "!"); } }`,{title:'El observado no sabe quiénes lo miran',run:true}],
 ['p','El observador necesita llegar al objeto observado para saber qué cambió: acá lo recibe como parámetro. El campus pregunta si puede actuar sin ninguna referencia al observado, y la respuesta es que no.'],
 ['h','Chain of Responsibility'],
 ['p','Un "pasamanos": cada eslabón decide si resuelve o pasa el pedido al siguiente. Se parece a Decorator porque los objetos se encadenan, pero en Decorator <b>todas</b> las capas actúan; acá actúa <b>la que corresponde</b>.']
 ],
 tasks:[
 {t:'mcq',q:'¿Qué patrón fija el esqueleto de un algoritmo y deja que las subclases redefinan algunos pasos?',opts:['Template Method','Strategy','Observer','Chain of Responsibility'],a:0,why:'"Esqueleto" y "subclases" son las palabras clave.'},
 {t:'mcq',q:'Una calculadora de cuotas deja elegir sistema francés o alemán <b>mientras</b> el usuario la usa. ¿Qué patrón va?',opts:['Strategy','Template Method','Singleton','Composite'],a:0,hint:'¿Hay que cambiar de algoritmo sin crear otro objeto?',why:'Con herencia habría que crear otra calculadora para cambiar de sistema.'},
 {t:'predict',q:'¿Qué imprime? (una línea)',code:c`Console.WriteLine(new B().Correr());

abstract class A
{
    protected string log = "";
    public string Correr() { Uno(); Dos(); Fin(); return log; }
    protected virtual void Uno() { log += "a"; }
    protected abstract void Dos();
    protected virtual void Fin() { log += "z"; }
}
class B : A
{
    protected override void Dos() { log += "b"; }
    protected override void Fin() { Uno(); base.Fin(); }
}`,a:['abaz'],hint:'¿Qué Fin() se ejecuta, y qué hace primero?',why:'Uno pone a, Dos de B pone b, Fin de B llama a Uno (otra a) y después al Fin de la madre (z).'},
 {t:'predict',q:'Un observador dispara otro aviso. ¿Qué imprime? (una línea por aviso)',code:c`var c = new Canal();
c.Subs.Add(m => { Console.WriteLine("1:" + m); if (m == "hola") c.Emitir("chau"); });
c.Subs.Add(m => Console.WriteLine("2:" + m));
c.Emitir("hola");

class Canal
{
    public List<Action<string>> Subs = new();   // Action<string>: una función que recibe un string
    public void Emitir(string m) { foreach (var f in Subs) f(m); }
}`,a:['1:hola\n1:chau\n2:chau\n2:hola'],hint:'Emitir("chau") se ejecuta completo antes de volver al foreach de "hola".',why:'Es una llamada normal: termina entera antes de que el segundo se entere de "hola". Por eso ve los mensajes al revés.'},
 {t:'cs',q:'Implementá <b>Chain of Responsibility</b>. Cada <code>Nivel</code> tiene nombre, dificultad máxima y siguiente. <code>Soporte.Atender(int[])</code> usa la cadena N1 (hasta 3), N2 (hasta 7), Ingeniería (hasta 9) y devuelve quién resolvió cada una, o <code>"sin solución"</code>.',starter:c`class Nivel
{
    private string nombre; private int max; private Nivel siguiente;
    public Nivel(string nombre, int max, Nivel siguiente = null)
    {
        this.nombre = nombre; this.max = max; this.siguiente = siguiente;
    }
    public string Atender(int dificultad)
    {
        // ¿puedo? ¿hay siguiente?
        return "";
    }
}
static class Soporte
{
    public static List<string> Atender(int[] ds)
    {
        return new List<string>();
    }
}`,solution:c`class Nivel
{
    private string nombre; private int max; private Nivel siguiente;
    public Nivel(string nombre, int max, Nivel siguiente = null)
    {
        this.nombre = nombre; this.max = max; this.siguiente = siguiente;
    }
    public string Atender(int dificultad)
    {
        if (dificultad <= max) return nombre;
        if (siguiente == null) return "sin solución";
        return siguiente.Atender(dificultad);
    }
}
static class Soporte
{
    public static List<string> Atender(int[] ds)
    {
        var cadena = new Nivel("N1", 3, new Nivel("N2", 7, new Nivel("Ingeniería", 9)));
        var r = new List<string>();
        foreach (int d in ds) r.Add(cadena.Atender(d));
        return r;
    }
}`,casos:[['Soporte.Atender([1, 3, 4, 9, 10])','["N1", "N1", "N2", "Ingeniería", "sin solución"]'],['Soporte.Atender([7])','["N2"]']],hints:['La cadena es una lista enlazada: cada nivel solo conoce al siguiente.','Se arma anidando los new, de adentro hacia afuera.'],why:'Nadie tiene la lista completa ni un if con todos los niveles. Agregar uno es insertarlo en la cadena.'},
 {t:'cs',q:'Hacé un <b>Observer</b>: <code>Dolar</code> arranca en 0 y con <code>Actualizar(int nuevo)</code> avisa a sus <code>IObservador</code> <b>solo si cambió</b>. <code>Historial</code> es un observador que anota <code>"viejo->nuevo"</code> en su lista <code>Notas</code>.',starter:c`interface IObservador { void Cambio(int viejo, int nuevo); }

class Dolar
{
    private int precio = 0;
    // Suscribir(IObservador o), Actualizar(int nuevo)
}
class Historial : IObservador
{
    public List<string> Notas = new List<string>();
    public void Cambio(int viejo, int nuevo) { }
}`,solution:c`interface IObservador { void Cambio(int viejo, int nuevo); }

class Dolar
{
    private int precio = 0;
    private List<IObservador> obs = new List<IObservador>();
    public void Suscribir(IObservador o) { obs.Add(o); }
    public void Actualizar(int nuevo)
    {
        if (nuevo == precio) return;
        int viejo = precio;
        precio = nuevo;
        foreach (IObservador o in obs) o.Cambio(viejo, nuevo);
    }
}
class Historial : IObservador
{
    public List<string> Notas = new List<string>();
    public void Cambio(int viejo, int nuevo) { Notas.Add($"{viejo}->{nuevo}"); }
}`,extra:c`static class Prueba { public static List<string> Precios(params int[] ps) { var d = new Dolar(); var h = new Historial(); d.Suscribir(h); foreach (int p in ps) d.Actualizar(p); return h.Notas; } }`,casos:[['Prueba.Precios(10, 10, 12)','["0->10", "10->12"]'],['Prueba.Precios(0)','[]'],['Prueba.Precios(5, 3, 5)','["0->5", "5->3", "3->5"]']],hints:['Guardá el valor viejo antes de pisarlo.','Primero actualizá, después avisá.'],why:'Dolar no sabe qué hace cada observador. Avisar solo si hubo cambio evita trabajo inútil y, a veces, bucles infinitos.'}
 ],
 recap:{remember:['Strategy = composición, se cambia andando.','Template Method = herencia, orden fijo.','Observer: el observador recibe o conoce al observado.','Chain: actúa el que corresponde; Decorator: actúan todos.'],pitfalls:['Elegir Template Method cuando hay que cambiar en ejecución.','Avisar antes de actualizar el estado.','Olvidar el "sin solución" al final de la cadena.']}
},
{ id:'cs15', title:'Proyecto integrador: el kiosco', level:'Integrador', mins:60,
 goal:'Vas a construir un sistema de ventas en cuatro etapas, juntando clases, excepciones, colecciones, SOLID y patrones.',
 body:[
 ['p','Antes de escribir cada etapa, contestate tres preguntas: <b>qué entra, qué tiene que salir y qué puede salir mal</b>.'],
 ['ul',['<b>Etapa 1.</b> Entidad con reglas propias (encapsulamiento y excepciones).','<b>Etapa 2.</b> Repositorio genérico (interfaces y colecciones).','<b>Etapa 3.</b> Ventas con promociones (Strategy y fábrica).','<b>Etapa 4.</b> Reporte (Dictionary y LINQ).']],
 ['tip','Las mismas ideas aparecen en tablas en el integrador de Base de Datos I. Hacer los dos seguidos ayuda a ver qué va en el código y qué en la base.']
 ],
 tasks:[
 {t:'cs',q:'<b>Etapa 1.</b> <code>Producto(string nombre, double precio, int stock)</code>: lanza ArgumentException si el precio es ≤ 0. <code>Vender(int n)</code> lanza <code>StockException</code> con mensaje <code>"faltan X"</code> si no alcanza; si no, descuenta y devuelve el importe (double). <code>Stock</code> se lee, pero no se escribe de afuera.',starter:c`class StockException : Exception
{
    public StockException(string m) : base(m) { }
}
class Producto
{
    // completá
}`,solution:c`class StockException : Exception
{
    public StockException(string m) : base(m) { }
}
class Producto
{
    public string Nombre { get; }
    public double Precio { get; }
    public int Stock { get; private set; }
    public Producto(string nombre, double precio, int stock)
    {
        if (precio <= 0) throw new ArgumentException("El precio tiene que ser positivo");
        Nombre = nombre; Precio = precio; Stock = stock;
    }
    public double Vender(int n)
    {
        if (n > Stock) throw new StockException("faltan " + (n - Stock));
        Stock -= n;
        return n * Precio;
    }
}`,extra:c`static class Prueba { public static List<string> Vender(double precio, int stock, params int[] ventas) { var r = new List<string>(); try { var p = new Producto("Alfajor", precio, stock); foreach (int v in ventas) try { r.Add(p.Vender(v).ToString()); } catch (StockException e) { r.Add(e.Message); } r.Add("stock " + p.Stock); } catch (ArgumentException) { r.Add("precio inválido"); } return r; } }`,casos:[['Prueba.Vender(900, 5, 2, 4, 3)','["1800", "faltan 1", "2700", "stock 0"]'],['Prueba.Vender(0, 5, 1)','["precio inválido"]'],['Prueba.Vender(100, 0, 1)','["faltan 1", "stock 0"]']],hints:['Validá antes de descontar: una venta rechazada no toca el stock.','Prueba.Vender(900, 5, 2, 4, 3) es: precio 900, stock 5, y tres ventas de 2, 4 y 3.'],why:'El objeto nunca queda en un estado inválido, porque las reglas viven en él y no en quien lo usa.'},
 {t:'cs',q:'<b>Etapa 2.</b> <code>Repo&lt;T&gt;</code> con <code>Alta(T x)</code> (asigna el id desde 1 y lo devuelve), <code>Baja(int id)</code> (bool), <code>Buscar(int id)</code> (null si no está) y <code>Listar()</code> (<code>List&lt;T&gt;</code> ordenada por id). Los ids <b>no se reutilizan</b>.',starter:c`interface IEntidad { int Id { get; set; } }

class Repo<T> where T : IEntidad        // T tiene que tener Id
{
    private Dictionary<int, T> datos = new Dictionary<int, T>();
    // completá. Tip: default es null para las clases
}`,solution:c`interface IEntidad { int Id { get; set; } }

class Repo<T> where T : IEntidad        // T tiene que tener Id
{
    private Dictionary<int, T> datos = new Dictionary<int, T>();
    private int proximo = 1;
    public int Alta(T x)
    {
        x.Id = proximo++;
        datos[x.Id] = x;
        return x.Id;
    }
    public bool Baja(int id) => datos.Remove(id);
    public T Buscar(int id) => datos.TryGetValue(id, out T x) ? x : default;
    public List<T> Listar() => datos.Values.OrderBy(x => x.Id).ToList();
}`,extra:c`class Prod : IEntidad { public int Id { get; set; } public string Nombre = ""; }
static class Prueba { public static List<string> Usar(params string[] ops) { var r = new Repo<Prod>(); foreach (var o in ops) if (o[0] == '+') r.Alta(new Prod { Nombre = o.Substring(1) }); else r.Baja(int.Parse(o.Substring(1))); return r.Listar().Select(p => p.Id + ":" + p.Nombre).ToList(); } }`,casos:[['Prueba.Usar("+Mate", "+Yerba", "-1", "+Termo")','["2:Yerba", "3:Termo"]'],['Prueba.Usar("-9")','[]'],['Prueba.Usar("+A", "-1", "+B")','["2:B"]'],['new Repo<Prod>().Buscar(1) == null','true'],['new Repo<Prod>().Baja(1)','false']],hints:['Si el id sale de Count + 1, después de una baja vas a repetir ids.','Remove ya devuelve true o false.','En las pruebas, "+Mate" es un alta y "-1" es la baja del id 1.'],why:'Es lo mismo que hace una columna IDENTITY en PostgreSQL: el contador solo avanza, aunque borres filas.'},
 {t:'cs',q:'<b>Etapa 3.</b> <code>IPromo</code> con <code>double Descuento(double precio, int cant)</code>. <code>DosPorUno</code>: de cada 2 se paga 1. <code>Porcentaje(p)</code>: p% del total. <code>Ninguna</code>: 0. <code>Promos.Crear(codigo)</code> recibe "2x1", "10%", "25%" (cualquier porcentaje) o "". <code>Ventas.Total(items)</code> devuelve lo que se cobra.',starter:c`interface IPromo { double Descuento(double precio, int cant); }
// clases

static class Promos
{
    public static IPromo Crear(string codigo)
    {
        return null;
    }
}
static class Ventas
{
    public static double Total(params (double precio, int cant, string promo)[] items)
    {
        return 0;
    }
}`,solution:c`interface IPromo { double Descuento(double precio, int cant); }
class Ninguna : IPromo { public double Descuento(double precio, int cant) => 0; }
class DosPorUno : IPromo { public double Descuento(double precio, int cant) => cant / 2 * precio; }
class Porcentaje : IPromo
{
    private double p;
    public Porcentaje(double p) { this.p = p; }
    public double Descuento(double precio, int cant) => precio * cant * p / 100;
}

static class Promos
{
    public static IPromo Crear(string codigo)
    {
        if (codigo == "2x1") return new DosPorUno();
        if (codigo.EndsWith("%")) return new Porcentaje(double.Parse(codigo.TrimEnd('%')));
        return new Ninguna();
    }
}
static class Ventas
{
    public static double Total(params (double precio, int cant, string promo)[] items)
    {
        double t = 0;
        foreach (var i in items)
            t += i.precio * i.cant - Promos.Crear(i.promo).Descuento(i.precio, i.cant);
        return t;
    }
}`,casos:[['Ventas.Total((100, 3, "2x1"), (200, 1, "10%"))','380'],['Ventas.Total((50, 4, ""))','200'],['Ventas.Total((80, 1, "2x1"), (400, 2, "25%"))','680'],['(object)Promos.Crear("7%") is Porcentaje','true']],hints:['Llevando 3 en 2x1 se pagan 2. La división entera cant / 2 te da las gratis.','TrimEnd(\'%\') saca el símbolo del final.'],why:'Acá la división entera, que siempre es una trampa, es justo lo que hace falta. Total no tiene ningún if de promociones.'},
 {t:'cs',q:'<b>Etapa 4.</b> <code>Reportes.PorProducto(ventas)</code> devuelve textos <code>"producto: recaudado"</code>, de mayor a menor recaudación (empate: alfabético). <code>Reportes.Mejor(ventas)</code>, el nombre del primero, o null si no hay ventas.',starter:c`class Venta
{
    public string Prod { get; }
    public int Cant { get; }
    public double Precio { get; }
    public Venta(string p, int c, double precio) { Prod = p; Cant = c; Precio = precio; }
}
static class Reportes
{
    public static List<string> PorProducto(params Venta[] vs)
    {
        return new List<string>();
    }
    public static string Mejor(params Venta[] vs)
    {
        return null;
    }
}`,solution:c`class Venta
{
    public string Prod { get; }
    public int Cant { get; }
    public double Precio { get; }
    public Venta(string p, int c, double precio) { Prod = p; Cant = c; Precio = precio; }
}
static class Reportes
{
    private static List<KeyValuePair<string, double>> Ranking(Venta[] vs)
    {
        var acum = new Dictionary<string, double>();
        foreach (Venta v in vs)
        {
            acum.TryGetValue(v.Prod, out double antes);   // si no está, antes = 0
            acum[v.Prod] = antes + v.Cant * v.Precio;
        }
        return acum.OrderByDescending(p => p.Value).ThenBy(p => p.Key).ToList();
    }
    public static List<string> PorProducto(params Venta[] vs) => Ranking(vs).Select(p => $"{p.Key}: {p.Value}").ToList();
    public static string Mejor(params Venta[] vs)
    {
        var r = Ranking(vs);
        return r.Count > 0 ? r[0].Key : null;
    }
}`,casos:[['Reportes.PorProducto(new Venta("Mate", 1, 500), new Venta("Alfajor", 3, 100), new Venta("Alfajor", 2, 100))','["Alfajor: 500", "Mate: 500"]'],['Reportes.Mejor(new Venta("A", 1, 1), new Venta("B", 1, 2))','"B"'],['Reportes.Mejor()','null']],hints:['Las dos funciones necesitan el mismo ranking: hacé un método privado.'],why:'Es el mismo reporte que en SQL se escribe con SUM, GROUP BY y ORDER BY. En el integrador de Base de Datos lo hacés en cinco líneas.'}
 ],
 recap:{remember:['Las reglas viven en la entidad.','El id lo asigna el repositorio y nunca se repite.','Strategy + fábrica sacan los if del cálculo.'],pitfalls:['Descontar antes de validar.','Calcular el id con Count + 1.','Repetir el mismo cálculo en dos métodos.']}
}
];

// Banco del simulacro, escrito sobre los temas de las autoevaluaciones. u = unidad del campus.
export const SIM = [
 {u:1,t:'vf',q:'El encapsulamiento permite usar una función sabiendo qué hace, sin conocer cómo lo hace.',a:0,why:'Lo de adentro puede cambiar sin afectar a quien la usa. En el campus aparece dado vuelta: leelo con cuidado.'},
 {u:1,t:'mc',q:'¿Qué nivel de visibilidad permite que cualquier clase use un miembro?',opts:['public','private','protected','Sin modificador'],a:0,why:'En C#, un miembro sin modificador es private.'},
 {u:1,t:'mc',q:'¿Para qué sirve principalmente un constructor?',opts:['Hacer las asignaciones obligatorias al crear el objeto','Declarar la visibilidad de los miembros','Definir los atributos estáticos','Liberar la memoria'],a:0,why:'Deja al objeto en un estado válido desde el primer momento.'},
 {u:1,t:'mc',q:'En Java y TypeScript, ¿qué palabra reservada marca la herencia de clases?',opts:['extends','inherits','implements','new'],a:0,why:'En C# son dos puntos. implements es para interfaces.'},
 {u:1,t:'mc',q:'¿Quién resuelve qué versión de una función sobrecargada se ejecuta en TypeScript, a diferencia de Java?',opts:['El código que escribe el programador adentro de la función','El compilador, solo','Nadie: TypeScript no permite sobrecarga','Una palabra reservada distinta en cada versión'],a:0,why:'Al ejecutar no quedan tipos para elegir. En C# y Java la elige el compilador según los parámetros.'},
 {u:1,t:'mc',q:'¿Qué es una instancia?',opts:['Un objeto concreto, con su espacio en memoria','La especificación general de un tipo','Un archivo con código','Un tipo primitivo'],a:0,why:'La especificación general es la clase.'},
 {u:1,t:'vf',q:'De cada clase se puede crear un solo objeto.',a:1,why:'Todos los que quieras, salvo que apliques Singleton.'},
 {u:1,t:'mc',q:'¿Para qué sirve el upcasting?',opts:['Tratar objetos distintos de un modo más genérico','Cambiar los miembros de la clase base','Crear una copia del objeto','Obligar a implementar interfaces'],a:0,why:'Un Pago[] puede tener tarjetas, transferencias y efectivo.'},
 {u:1,t:'vf',q:'El downcasting permite convertir un objeto a cualquier tipo, aunque no sea el de la instancia.',a:1,why:'Solo funciona si el objeto realmente es de ese tipo. Si no, InvalidCastException.'},
 {u:1,t:'vf',q:'Una clase abstracta puede tener métodos con implementación.',a:0,why:'Con y sin. Lo que no se puede es hacer new de ella.'},
 {u:1,t:'mc',q:'Una interfaz define…',opts:['Las firmas de los métodos que una clase se compromete a implementar','La taxonomía de los objetos','Un conjunto de valores constantes','La lógica de negocio'],a:0,why:'Es un contrato.'},
 {u:1,t:'vf',q:'Las clases que implementan una interfaz tienen que ser de la misma jerarquía.',a:1,why:'Justamente sirve para tratar igual a objetos sin parentesco.'},
 {u:1,t:'vf',q:'Todas las subclases están obligadas a sobrescribir los métodos virtuales de la base.',a:1,why:'virtual permite; abstract obliga.'},
 {u:1,t:'mc',q:'Un Auto no puede funcionar sin su Motor, que crea él mismo. ¿Qué relación hay?',opts:['Composición','Agregación','Herencia','Sobrecarga'],a:0,why:'Relación fuerte: el motor no tiene vida propia fuera del auto.'},
 {u:1,t:'mc',q:'Sobre miembros estáticos y no estáticos:',opts:['Un método no estático puede usar uno estático, pero no al revés','Un método estático puede usar uno no estático, pero no al revés','Ninguno puede usar al otro','Los dos pueden usarse sin restricciones'],a:0,why:'El estático no tiene this.'},
 {u:1,t:'vf',q:'Un Dictionary de .NET admite claves repetidas.',a:1,why:'Los valores pueden repetirse; las claves no.'},
 {u:1,t:'mc',q:'¿Cómo decide un HashSet si dos objetos de una clase propia son el mismo, por defecto?',opts:['Por la referencia en memoria','Comparando todos sus campos','Por el nombre de la clase','No controla repetidos'],a:0,why:'Para comparar contenido hay que redefinir Equals y GetHashCode.'},
 {u:1,t:'vf',q:'El bloque finally se ejecuta solamente si hubo una excepción.',a:1,why:'Se ejecuta haya error o no.'},
 {u:1,t:'mc',q:'¿Qué palabra clave lanza una excepción?',opts:['throw','catch','raise','finally'],a:0,why:'throw new TipoException("mensaje");'},
 {u:1,t:'mc',q:'¿Qué información útil trae el parámetro de un catch?',opts:['El mensaje y el stack trace, entre otros datos','El nombre del programador','La cantidad de RAM usada','La fecha de compilación'],a:0,why:'El stack trace dice por qué métodos pasó el error.'},
 {u:2,t:'vf',q:'Según el SRP, conviene que una clase tenga varias razones para cambiar, así es más versátil.',a:1,why:'Una sola razón. Si tiene dos motivos, conviene dividirla.'},
 {u:2,t:'mc',q:'¿Qué mecanismo permite extender sin modificar?',opts:['Interfaces y nuevas implementaciones','Un switch con todos los casos','Los namespaces','Los métodos private'],a:0,why:'Es la base de abierto/cerrado.'},
 {u:2,t:'vf',q:'Si una clase hereda de otra, automáticamente cumple Liskov.',a:1,why:'También tiene que respetar el comportamiento que prometía la madre.'},
 {u:2,t:'mc',q:'<code>class Servicio { private Logger l = new Logger(); }</code> ¿Cómo aplicarías DIP?',opts:['Recibiendo un ILogger por constructor','Haciendo static a Logger','Cambiando Console por Debug','Heredando de Logger'],a:0,why:'Abstracción, y que venga de afuera.'},
 {u:2,t:'mc',q:'Una interfaz obliga a Robot a implementar Comer(). ¿Qué principio se viola?',opts:['Segregación de interfaces','Responsabilidad única','Abierto/cerrado','Inversión de dependencias'],a:0,why:'Nadie debería depender de métodos que no usa.'},
 {u:2,t:'vf',q:'Con DIP, si cambia la implementación concreta, la clase de alto nivel no necesita modificarse.',a:0,why:'Porque depende de la abstracción.'},
 {u:2,t:'mc',q:'¿Cuál es FALSA sobre SOLID?',opts:['Produce código menos reutilizable','Mejora la mantenibilidad','Ayuda a reducir errores','Facilita trabajar en equipo'],a:0,why:'Es al revés.'},
 {u:2,t:'mc',q:'¿Cuál es el objetivo de Liskov?',opts:['Poder usar cualquier subclase donde se espera la base sin afectar al código cliente','Limitar la profundidad de la herencia','Que las subclases sean idénticas a la base','Eliminar las interfaces'],a:0,why:'Sustituir sin sorpresas.'},
 {u:3,t:'vf',q:'Las variables locales del Stack se destruyen cuando la función retorna.',a:0,why:'Se desapila la llamada completa.'},
 {u:3,t:'mc',q:'¿Qué distingue a una estructura dinámica de un vector?',opts:['Puede crecer o achicarse durante la ejecución','Solo guarda números','Su tamaño es fijo','No usa memoria'],a:0,why:'El vector fija su tamaño al crearse.'},
 {u:3,t:'mc',q:'Leer un elemento de una lista enlazada es una operación…',opts:['No destructiva','Destructiva','Destructiva solo para el primero','Imposible sin vaciarla'],a:0,why:'En pilas y colas, en cambio, para leer se saca.'},
 {u:3,t:'mc',q:'¿Dónde inserta <code>Push</code> en una pila?',opts:['En el tope','En el final','En cualquier posición','En orden'],a:0,why:'Y Pop saca del mismo lugar.'},
 {u:3,t:'mc',q:'¿Qué operación agrega un elemento al final de una cola?',opts:['Enqueue','Push','Pop','Dequeue'],a:0,why:'Dequeue saca el del principio.'},
 {u:3,t:'mc',q:'En el campus, <code>Sort</code> de una lista enlazada…',opts:['Saca el primero y lo inserta en orden en una lista auxiliar','Intercambia nodos al azar','Convierte la lista en un árbol','Solo funciona con números'],a:0,why:'RemoveFirst + InsertOrdered, hasta vaciar la original.'},
 {u:3,t:'mc',q:'Se apilan A, B, C; sale uno; se apila D; salen dos. ¿Qué queda?',opts:['A','B','D','C'],a:0,why:'Sale C, entra D, salen D y B.'},
 {u:3,t:'mc',q:'Para una función "Deshacer", ¿qué estructura conviene?',opts:['Pila','Cola','Lista enlazada','HashSet'],a:0,why:'Lo último que hiciste es lo primero que se deshace.'},
 {u:4,t:'vf',q:'En Singleton, el constructor tiene que ser público.',a:1,why:'Privado: si no, cualquiera crea otra instancia.'},
 {u:4,t:'mc',q:'¿Cuál es una categoría de patrones del libro clásico?',opts:['Creacionales','De seguridad','De conexión','De depuración'],a:0,why:'Creacionales, estructurales y de comportamiento.'},
 {u:4,t:'vf',q:'Builder separa la construcción de un objeto de la propia clase del objeto.',a:0,why:'La delega en un objeto constructor.'},
 {u:4,t:'vf',q:'Decorator agrega funcionalidad en forma dinámica y es una alternativa flexible a crear subclases.',a:0,why:'Las capas se combinan en ejecución. Con herencia haría falta una clase por combinación.'},
 {u:4,t:'vf',q:'En Observer, el observador puede actuar sin tener ninguna referencia al observado.',a:1,why:'La necesita, guardada o recibida como parámetro, para saber qué cambió.'},
 {u:4,t:'mc',q:'¿Qué diferencia a Chain of Responsibility de Decorator?',opts:['En la cadena actúa el que corresponde; en Decorator actúan todas las capas','Ninguna','Decorator no usa interfaces','La cadena es un patrón creacional'],a:0,why:'Los dos encadenan objetos, con intenciones distintas.'},
 {u:4,t:'vf',q:'En Composite, ramas y hojas tienen exactamente el mismo comportamiento.',a:1,why:'Comparten la interfaz, pero la hoja responde y la rama recorre a sus hijos.'},
 {u:4,t:'mc',q:'¿Qué patrón traduce la interfaz de una clase que no podés modificar?',opts:['Adapter','Builder','Observer','Template Method'],a:0,why:'Como un adaptador de enchufe.'}
];
