// Programación II · Unidad 1 (POO), segunda mitad.
const c = String.raw;

export default [
{ id:'cs5', title:'Clases abstractas e interfaces', level:'Intermedio', mins:30,
 goal:'Vas a definir contratos y a decidir con criterio entre una clase abstracta y una interfaz.',
 body:[
 ['p','¿Cuál es el área de "una figura"? No se sabe: depende de cuál. Una <b>clase abstracta</b> dice "toda figura tiene área" sin decir cómo se calcula. No se puede hacer <code>new</code> de ella, y puede mezclar métodos <b>con y sin</b> implementación.'],
 ['code','cs',c`Figura[] fs = [ new Circulo(1), new Rect(2, 3) ];
foreach (Figura f in fs) f.Mostrar();
// new Figura();                          // ❌ no se puede instanciar

abstract class Figura
{
    public abstract double Area();                     // sin cuerpo: la hija está obligada
    public void Mostrar()                              // con cuerpo: se hereda
    {
        Console.WriteLine($"{GetType().Name}: {Area():F2}");
    }
}
class Circulo : Figura
{
    private double r;
    public Circulo(double r) { this.r = r; }
    public override double Area() => Math.PI * r * r;
}
class Rect : Figura
{
    private double a, b;
    public Rect(double a, double b) { this.a = a; this.b = b; }
    public override double Area() => a * b;
}`,{title:'Lo común en la madre, lo propio en la hija',run:true}],
 ['h','Interfaz: un contrato'],
 ['p','Una <b>interfaz</b> define las firmas que una clase se compromete a implementar. No importa la familia: un Usuario y un Producto no tienen nada que ver, pero los dos pueden ser exportables.'],
 ['code','cs',c`IExportable[] cosas = [ new Usuario("Ana"), new Producto(101) ];
foreach (IExportable x in cosas) Console.WriteLine(x.Exportar());

interface IExportable
{
    string Exportar();                  // público por definición, sin cuerpo
}
interface IBorrable { void Borrar(); }

class Usuario : IExportable, IBorrable        // puede cumplir varias
{
    private string nombre;
    public Usuario(string n) { nombre = n; }
    public string Exportar() => "usuario;" + nombre;     // sin override: es una interfaz
    public void Borrar() { }
}
class Producto : IExportable
{
    private int id;
    public Producto(int id) { this.id = id; }
    public string Exportar() => "producto;" + id;
}`,{title:'Objetos sin parentesco, tratados igual',run:true}],
 ['table',['','Clase abstracta','Interfaz'],[['Relación','"Es un"','"Puede hacer"'],['Cuántas','Una sola','Las que quieras'],['Campos y constructor','Sí','No'],['Métodos con cuerpo','Sí','Solo por defecto (caso avanzado)'],['new','No','No'],['Al implementar','<code>override</code>','sin <code>override</code>']]],
 ['key','¿Comparten <b>código y datos</b>? Clase abstracta. ¿Comparten solo <b>lo que saben hacer</b>? Interfaz. Ante la duda, interfaz: ata menos.'],
 ['p','Por convención, en C# las interfaces empiezan con <b>I</b>.']
 ],
 tasks:[
 {t:'mcq',q:'¿Compila?',code:c`interface IVolador { void Volar(); }
class Pato : IVolador
{
    void Volar() { Console.WriteLine("cuac"); }
}`,chk:'CS0737',opts:['No: el método que cumple una interfaz tiene que ser public','Sí','No: falta override','No: una interfaz no puede tener métodos void'],a:0,hint:'¿Qué visibilidad tiene un miembro si no ponés nada?',why:'Sin modificador es private, y la interfaz promete un método público.'},
 {t:'mcq',q:'Una clase hereda de una abstracta con dos métodos abstractos y solo implementa uno. ¿Qué pasa?',opts:['No compila, salvo que la hija también sea abstracta','Compila, y el que falta no hace nada','Compila, y falla al llamarlo','El que falta se hereda vacío'],a:0,why:'O completás todo, o seguís siendo abstracta y le pasás la deuda a tu hija.'},
 {t:'predict',q:'¿Qué imprime? (dos líneas)',code:c`Auto a = new Auto();
a.Bocina();
Console.WriteLine(a.Encender());

abstract class Vehiculo
{
    protected bool prendido;
    public abstract bool Encender();
    public void Bocina() { Console.WriteLine(prendido ? "TUUU" : "tu"); }
}
class Auto : Vehiculo
{
    public override bool Encender()
    {
        bool antes = prendido;
        prendido = true;
        return antes;
    }
}`,a:['tu\nFalse'],hint:'Una clase abstracta puede tener campos y métodos comunes. ¿Cuánto vale un bool sin asignar?',why:'prendido arranca en false. Encender devuelve cómo estaba antes. C# imprime True y False con mayúscula.'},
 {t:'mcq',q:'<code>Usuario</code>, <code>Factura</code> y <code>Foto</code> tienen que poder comprimirse, cada una a su manera, y no comparten ningún dato. ¿Qué usás?',opts:['Una interfaz ICompresible','Una clase abstracta Compresible','Una clase concreta con un switch','Un método static en cada una'],a:0,why:'No hay "es un" ni código común. Además, si Factura ya hereda de Documento, no podría heredar de otra clase más.'},
 {t:'cs',q:'Definí la interfaz <code>ICanal</code> con <code>string Enviar(string msg)</code>. <code>Email</code> da <code>"email: "</code> + msg; <code>Sms</code> da <code>"sms: "</code> + los primeros 10 caracteres. <code>Avisos.Enviar(canales, msg)</code> devuelve la lista de lo enviado.',starter:c`interface ICanal
{
    // firma
}
// Email, Sms

static class Avisos
{
    public static List<string> Enviar(List<ICanal> canales, string msg)
    {
        return new List<string>();
    }
}`,solution:c`interface ICanal
{
    string Enviar(string msg);
}
class Email : ICanal
{
    public string Enviar(string msg) => "email: " + msg;
}
class Sms : ICanal
{
    public string Enviar(string msg) => "sms: " + (msg.Length > 10 ? msg.Substring(0, 10) : msg);
}

static class Avisos
{
    public static List<string> Enviar(List<ICanal> canales, string msg)
    {
        var r = new List<string>();
        foreach (ICanal c in canales) r.Add(c.Enviar(msg));
        return r;
    }
}`,casos:[['Avisos.Enviar([new Email(), new Sms()], "Mañana hay parcial")','["email: Mañana hay parcial", "sms: Mañana hay"]'],['Avisos.Enviar([new Sms()], "ok")','["sms: ok"]'],['Avisos.Enviar([], "x")','[]']],hints:['Substring(0, 10) falla si el texto tiene menos de 10 caracteres.'],why:'Substring lanza ArgumentOutOfRangeException si pedís de más. La segunda prueba busca justo eso.'},
 {t:'cs',q:'Clase abstracta <code>Impuesto</code> con <code>protected abstract double Tasa(double monto)</code> y el método común <code>Total(double monto)</code> = monto + monto × tasa. Hijas: <code>Iva</code> (21% siempre) y <code>Lujo</code> (10% hasta 1000 inclusive, 35% si es más).',starter:c`abstract class Impuesto
{
    // Tasa y Total
}
// Iva, Lujo`,solution:c`abstract class Impuesto
{
    protected abstract double Tasa(double monto);
    public double Total(double monto) => monto + monto * Tasa(monto);
}
class Iva : Impuesto
{
    protected override double Tasa(double monto) => 0.21;
}
class Lujo : Impuesto
{
    protected override double Tasa(double monto) => monto <= 1000 ? 0.10 : 0.35;
}`,casos:[['new Iva().Total(100)','121'],['new Lujo().Total(1000)','1100'],['new Lujo().Total(2000)','2700'],['((Impuesto)new Iva()).Total(200)','242']],need:[['abstract\\s+class\\s+Impuesto','Impuesto tiene que ser abstracta.']],hints:['Total se escribe una sola vez, en la madre, y llama a un método que todavía no tiene cuerpo.'],why:'La madre fija la fórmula y la hija completa un paso. Ya estás usando el patrón Template Method, de la Unidad 4.'}
 ],
 recap:{remember:['Abstracta: no se instancia, mezcla métodos con y sin cuerpo.','Interfaz: contrato de firmas; se cumplen varias.','Código común → abstracta. Capacidad común → interfaz.','Los métodos de interfaz se implementan public y sin override.'],pitfalls:['Olvidar el public.','Poner una abstracta donde no hay "es un".','Creer que una abstracta no puede tener constructor: sí puede.']}
},
{ id:'cs6', title:'Composición y agregación', level:'Intermedio', mins:22,
 goal:'Vas a distinguir herencia, composición y agregación mirando quién crea el objeto y qué pasa cuando el otro desaparece.',
 body:[
 ['table',['Relación','Se lee','Ciclo de vida','En código'],[['Herencia','es un','—','<code>class Perro : Animal</code>'],['Composición (fuerte)','tiene un, y es suyo','La parte muere con el todo','La crea adentro: <code>motor = new Motor()</code>'],['Agregación (débil)','tiene un, pero existe aparte','La parte sigue viva','La recibe de afuera: <code>Equipo(Jugador j)</code>']]],
 ['code','cs',c`var messi = new Jugador("Lionel");
var a = new Equipo("Inter", [messi]);
var b = new Equipo("Selección", [messi]);     // agregación: compartido
a = null;                                     // el equipo desaparece; el jugador, no
Console.WriteLine(messi.Nombre + " sigue en " + b.Nombre);
new Auto("V8").Manejar();

class Jugador { public string Nombre; public Jugador(string n) { Nombre = n; } }
class Equipo
{
    public string Nombre;
    private List<Jugador> plantel;
    public Equipo(string n, List<Jugador> js) { Nombre = n; plantel = js; }   // los recibe
}
class Motor
{
    private string tipo;
    public Motor(string t) { tipo = t; }
    public void Arrancar() { Console.WriteLine("Arranca el " + tipo); }
}
class Auto
{
    private Motor motor;                                     // private: nadie más lo tiene
    public Auto(string tipo) { motor = new Motor(tipo); }    // composición: lo crea él
    public void Manejar() { motor.Arrancar(); Console.WriteLine("Andando"); }
}`,{title:'¿Quién hace el new?',run:true}],
 ['key','Preguntá: <b>si destruyo el todo, ¿la parte tiene sentido sola?</b> Una habitación sin casa, no: composición. Un alumno sin curso, sí: agregación.'],
 ['p','Que Auto llame a <code>motor.Arrancar()</code> es <b>delegación</b>, no polimorfismo. El campus pone un ejemplo así y pregunta si ilustra polimorfismo: no, porque hay un solo tipo y nada se redefine.'],
 ['h','Preferí componer antes que heredar'],
 ['p','Si <code>Pila</code> hereda de <code>List</code> para reutilizar <code>Add</code>, también hereda <code>Insert</code> y <code>RemoveAt</code>: cualquiera puede meter algo en el medio, y deja de ser una pila. Si <b>tiene</b> una lista privada, muestra solo lo que corresponde.']
 ],
 tasks:[
 {t:'mcq',q:'<code>Pedido</code> crea sus <code>RenglonPedido</code> en el método <code>Agregar(producto, cant)</code>. ¿Qué relación tiene con los renglones y cuál con los productos?',opts:['Composición con los renglones; agregación con los productos','Agregación con los dos','Herencia con los renglones; composición con los productos','Composición con los dos'],a:0,hint:'Borrás el pedido. ¿Qué sobrevive?',why:'El renglón no existe sin el pedido. El producto sigue en el catálogo.'},
 {t:'mcq',q:'<code>Auto</code> tiene un <code>Motor</code> privado y en <code>Manejar()</code> llama a <code>motor.Arrancar()</code>. ¿Esto muestra polimorfismo?',opts:['No: es composición con delegación','Sí, polimorfismo por composición','Sí, porque Auto redefine Arrancar','No: es herencia'],a:0,why:'Habría polimorfismo si Motor fuera una interfaz con varias implementaciones que respondan distinto.'},
 {t:'predict',q:'Dos cursos comparten una lista. ¿Qué imprime? (una línea)',code:c`var lista = new List<string> { "Ana" };
var a = new Curso(lista);
var b = new Curso(lista);
a.Inscribir("Beto");
lista.Add("Caro");
Console.WriteLine($"{a.Total} {b.Total}");

class Curso
{
    private List<string> alumnos;
    public int Total => alumnos.Count;
    public Curso(List<string> xs) { alumnos = xs; }
    public void Inscribir(string n) { alumnos.Add(n); }
}`,a:['3 3'],hint:'¿Cuántas listas existen?',why:'Hay una sola lista con tres referencias. Si cada curso debe tener la suya, el constructor tiene que copiarla: new List<string>(xs).'},
 {t:'cs',q:'Hacé <code>Pedido</code> por <b>composición</b>: <code>Agregar(string producto, int cant, double precio)</code> crea un <code>Renglon</code>; si el producto ya estaba, suma la cantidad. Propiedades <code>Total</code> (double) y <code>Renglones</code> (int, cuántos hay).',starter:c`class Renglon
{
    public string Producto { get; }
    public int Cantidad { get; set; }
    public double Precio { get; }
    public Renglon(string p, int c, double precio) { Producto = p; Cantidad = c; Precio = precio; }
}

class Pedido
{
    private List<Renglon> renglones = new List<Renglon>();
    // Agregar, Total, Renglones
}`,solution:c`class Renglon
{
    public string Producto { get; }
    public int Cantidad { get; set; }
    public double Precio { get; }
    public Renglon(string p, int c, double precio) { Producto = p; Cantidad = c; Precio = precio; }
}

class Pedido
{
    private List<Renglon> renglones = new List<Renglon>();
    public int Renglones => renglones.Count;
    public double Total
    {
        get
        {
            double t = 0;
            foreach (Renglon r in renglones) t += r.Cantidad * r.Precio;
            return t;
        }
    }
    public void Agregar(string producto, int cant, double precio)
    {
        foreach (Renglon r in renglones)
            if (r.Producto == producto) { r.Cantidad += cant; return; }
        renglones.Add(new Renglon(producto, cant, precio));
    }
}`,extra:c`static class Prueba { public static double[] TotalYRenglones(params (string, int, double)[] xs) { var p = new Pedido(); foreach (var (n, c, v) in xs) p.Agregar(n, c, v); return [p.Total, p.Renglones]; } }`,casos:[['Prueba.TotalYRenglones(("Mate", 2, 100), ("Yerba", 1, 50))','[250, 2]'],['Prueba.TotalYRenglones(("Mate", 2, 100), ("Mate", 1, 100))','[300, 1]'],['Prueba.TotalYRenglones()','[0, 0]']],hints:['Buscá primero si ya hay un renglón con ese producto; solo si no lo encontraste, creá uno.'],why:'La lista es private: de afuera nadie puede meter un renglón suelto ni borrar uno. Total se calcula en el momento, así nunca queda desactualizado.'}
 ],
 recap:{remember:['Composición: la crea y muere con ella.','Agregación: la recibe y vive aparte.','Delegar no es polimorfismo.','Preferí componer antes que heredar.'],pitfalls:['Heredar solo para reutilizar.','Compartir una lista sin querer.','Exponer la lista interna con un get público.']}
},
{ id:'cs7', title:'Colecciones: List, Dictionary y HashSet', level:'Intermedio', mins:30,
 goal:'Vas a elegir la colección correcta según lo que necesitás, y a entender por qué un HashSet puede dejar entrar "repetidos".',
 body:[
 ['p','Son las tres colecciones de .NET que nombra el campus. Se diferencian por <b>cómo buscás</b>.'],
 ['table',['Colección','Para qué','Repetidos','Buscar'],[['<code>List&lt;T&gt;</code>','Secuencia con orden, por posición','Sí','Recorre todo'],['<code>Dictionary&lt;K, V&gt;</code>','Encontrar un valor por su clave','Claves no, valores sí','Directo'],['<code>HashSet&lt;T&gt;</code>','Saber si algo está, sin repetir','No','Directo']]],
 ['code','cs',c`var stock = new Dictionary<string, int> { ["mate"] = 3 };
stock["yerba"] = 10;             // si no existe, la crea
stock["mate"] += 2;              // si existe, la modifica
// stock.Add("mate", 1);         // ❌ ArgumentException: la clave ya existe
// Console.WriteLine(stock["termo"]);  // ❌ KeyNotFoundException
if (stock.TryGetValue("termo", out int n)) Console.WriteLine(n);
else Console.WriteLine("no hay termo");
foreach (var par in stock) Console.WriteLine($"{par.Key}: {par.Value}");

var vistos = new HashSet<int>();
Console.WriteLine($"{vistos.Add(5)} {vistos.Add(5)} {vistos.Count}");   // Add avisa si entró`,{title:'Dictionary y HashSet',run:true}],
 ['h','¿Cuándo son "iguales" dos objetos?'],
 ['p','Con números y textos compara el contenido. Con objetos de tus clases, por defecto compara la <b>referencia</b>: dos objetos con los mismos datos son distintos. Es una pregunta directa del campus.'],
 ['code','cs',c`var a = new HashSet<Punto> { new Punto(1, 2), new Punto(1, 2) };
Console.WriteLine(a.Count);       // dos objetos: dos referencias
var b = new HashSet<PuntoIgual> { new PuntoIgual(1, 2), new PuntoIgual(1, 2) };
Console.WriteLine(b.Count);       // ahora compara el contenido

class Punto { public int X, Y; public Punto(int x, int y) { X = x; Y = y; } }
class PuntoIgual
{
    public int X, Y;
    public PuntoIgual(int x, int y) { X = x; Y = y; }
    public override bool Equals(object o) => o is PuntoIgual p && p.X == X && p.Y == Y;
    public override int GetHashCode() => HashCode.Combine(X, Y);   // van siempre los dos juntos
}`,{title:'Referencia o contenido',run:true}],
 ['h','LINQ: consultar colecciones'],
 ['code','cs',c`int[] xs = [5, 12, 8, 3];
Console.WriteLine(xs.Where(x => x > 4).Sum());                       // filtrar y sumar
Console.WriteLine(string.Join(" ", xs.OrderByDescending(x => x)));   // xs no cambia
Console.WriteLine(string.Join(" ", xs.Select(x => x * 2)));          // transformar
var consulta = xs.Where(x => x > 6);   // todavía NO se ejecutó
xs[0] = 100;
Console.WriteLine(consulta.Count());   // se ejecuta recién acá`,{title:'Where, Select, OrderBy: el SQL de C#',run:true}],
 ['warn','No se puede agregar ni sacar de una <code>List</code> <b>mientras la recorrés con foreach</b>: lanza InvalidOperationException. Usá <code>RemoveAll(x => …)</code> o un <code>for</code> de atrás para adelante.']
 ],
 tasks:[
 {t:'predict',q:'¿Qué imprime? (tres líneas)',code:c`var d = new Dictionary<string, List<int>>();
foreach (int n in new[] { 3, 8, 5, 10 })
{
    string k = n % 2 == 0 ? "par" : "impar";
    if (!d.ContainsKey(k)) d[k] = new List<int>();
    d[k].Add(n);
}
Console.WriteLine(d.Count);
Console.WriteLine(string.Join(",", d["par"]));
var otra = d["impar"];
otra.Clear();
Console.WriteLine(d["impar"].Count);`,a:['2\n8,10\n0'],hint:'d["impar"], ¿devuelve una copia de la lista?',why:'Devuelve la referencia: vaciar otra vacía la que está en el diccionario.'},
 {t:'predict',q:'Sacar elementos con un <code>for</code> hacia adelante. ¿Qué imprime? (una línea)',code:c`var xs = new List<int> { 2, 4, 5, 6, 8 };
for (int i = 0; i < xs.Count; i++)
    if (xs[i] % 2 == 0) xs.RemoveAt(i);
Console.WriteLine(string.Join(" ", xs));`,a:['4 5 8'],hint:'Al sacar el de la posición i, el siguiente pasa a ocupar su lugar… y después i avanza.',why:'Cada vez que borra se saltea uno. De atrás para adelante, o con RemoveAll, queda solo el 5.'},
 {t:'mcq',q:'Un <code>HashSet&lt;Persona&gt;</code> recibe dos objetos distintos con el mismo DNI. Persona no redefine nada. ¿Qué pasa?',opts:['Entran los dos: compara referencias','Entra uno solo: compara el DNI','Lanza una excepción por duplicado','Entra uno solo: compara todos los campos'],a:0,why:'Para que compare por DNI hay que redefinir Equals y GetHashCode.'},
 {t:'mcq',q:'Tenés 100.000 productos y buscás por código miles de veces por segundo. ¿Qué usás?',opts:['Dictionary<string, Producto> con el código como clave','List<Producto> y un foreach','HashSet<Producto>','Producto[] ordenado por nombre'],a:0,why:'Llega directo por la clave. La lista haría hasta 100.000 comparaciones por búsqueda: es la misma idea que un índice en una base de datos.'},
 {t:'cs',q:'Escribí <code>Ventas.Top(List&lt;string&gt; ventas, int n)</code>: hay un elemento por cada unidad vendida. Devolvé los n productos más vendidos, de mayor a menor; si empatan, en orden alfabético.',starter:c`static class Ventas
{
    public static List<string> Top(List<string> ventas, int n)
    {
        // 1) contar con un Dictionary   2) ordenar   3) quedarse con n
        return new List<string>();
    }
}`,solution:c`static class Ventas
{
    public static List<string> Top(List<string> ventas, int n)
    {
        var cuenta = new Dictionary<string, int>();
        foreach (string v in ventas)
        {
            if (!cuenta.ContainsKey(v)) cuenta[v] = 0;
            cuenta[v]++;
        }
        return cuenta.OrderByDescending(p => p.Value).ThenBy(p => p.Key).Take(n).Select(p => p.Key).ToList();
    }
}`,casos:[['Ventas.Top(["mate", "pan", "mate", "agua", "pan", "mate"], 2)','["mate", "pan"]'],['Ventas.Top(["b", "a", "c"], 2)','["a", "b"]'],['Ventas.Top([], 3)','[]'],['Ventas.Top(["x"], 5)','["x"]']],hints:['cuenta[v]++ falla si la clave no existe: inicializala antes.','OrderByDescending(…).ThenBy(…): el segundo solo desempata.'],why:'Es SELECT producto … GROUP BY … ORDER BY COUNT(*) DESC … LIMIT, escrito en C#. Take no falla si hay menos de n.'},
 {t:'cs',q:'Escribí <code>Listas.Comunes(int[] a, int[] b)</code>: los valores que están en los dos arreglos, sin repetir, en el orden en que aparecen en <code>a</code>. Usá <code>HashSet</code> para no recorrer <code>b</code> cada vez.',starter:c`static class Listas
{
    public static List<int> Comunes(int[] a, int[] b)
    {
        return new List<int>();
    }
}`,solution:c`static class Listas
{
    public static List<int> Comunes(int[] a, int[] b)
    {
        var enB = new HashSet<int>(b);
        var ya = new HashSet<int>();
        var r = new List<int>();
        foreach (int x in a)
            if (enB.Contains(x) && ya.Add(x)) r.Add(x);
        return r;
    }
}`,casos:[['Listas.Comunes([4, 1, 4, 3], [3, 4, 9])','[4, 3]'],['Listas.Comunes([1], [2])','[]'],['Listas.Comunes([], [1])','[]']],need:[['HashSet','La idea es resolverlo con HashSet.']],hints:['Uno para lo que hay en b; otro para lo que ya agregaste.','Add devuelve false si ya estaba: sirve como condición.'],why:'El && corta: solo intenta agregar a "ya" lo que está en b.'}
 ],
 recap:{remember:['Posición → List. Clave → Dictionary. ¿Está? → HashSet.','Clave inexistente con [ ]: excepción. TryGetValue: no.','Objetos propios: se comparan por referencia salvo Equals + GetHashCode.','LINQ se ejecuta cuando pedís el resultado.'],pitfalls:['Modificar una lista dentro de un foreach.','Sacar elementos con un for hacia adelante.','Usar Add en un Dictionary con una clave repetida.']}
},
{ id:'cs8', title:'Excepciones: try, catch y finally', level:'Intermedio', mins:26,
 goal:'Vas a seguir el recorrido de una excepción línea por línea, crear las tuyas y decidir cuándo atraparlas.',
 body:[
 ['p','Una excepción <b>corta</b> la ejecución y sube por las llamadas hasta que alguien la atrapa. Sirve para que el lugar que detecta el problema no tenga que decidir qué hacer con él.'],
 ['code','cs',c`foreach (string s in new[] { "10", "0", "x" })
{
    try
    {
        int n = int.Parse(s);
        Console.WriteLine(100 / n);
        Console.WriteLine("salió bien");          // si algo falla arriba, no se ejecuta
    }
    catch (DivideByZeroException) { Console.WriteLine("dividiste por cero"); }
    catch (Exception e) { Console.WriteLine("otro error: " + e.GetType().Name); }
    finally { Console.WriteLine("-- finally: siempre"); }
}
Console.WriteLine("el programa sigue");`,{title:'Tres recorridos distintos',run:true}],
 ['key','Después del bloque try/catch el programa <b>sigue normalmente</b> si la excepción fue atrapada. <code>finally</code> corre siempre: hubo error, no hubo, o hubo un <code>return</code>.'],
 ['h','Lanzar y crear las tuyas'],
 ['code','cs',c`var c = new Cuenta(100);
try { c.Extraer(130); }
catch (SaldoInsuficienteException e) { Console.WriteLine($"{e.Message} (faltan {e.Falta})"); }

class SaldoInsuficienteException : Exception
{
    public double Falta { get; }
    public SaldoInsuficienteException(double falta) : base("Saldo insuficiente") { Falta = falta; }
}
class Cuenta
{
    private double saldo;
    public Cuenta(double s) { saldo = s; }
    public void Extraer(double m)
    {
        if (m <= 0) throw new ArgumentException("El monto tiene que ser positivo");
        if (m > saldo) throw new SaldoInsuficienteException(m - saldo);
        saldo -= m;
    }
}`,{title:'Una excepción propia con datos',run:true}],
 ['p','El objeto que recibe el <code>catch</code> trae información: <code>Message</code>, <code>StackTrace</code> (por qué métodos pasó) e <code>InnerException</code>.'],
 ['warn','Los catch van del <b>más específico al más general</b>. Si ponés <code>catch (Exception)</code> primero, los de abajo son inalcanzables y no compila. Un catch vacío esconde el problema: es peor que no tenerlo.'],
 ['tip','Para volver a lanzar usá <code>throw;</code> solo. <code>throw e;</code> borra el rastro de dónde nació el error.']
 ],
 tasks:[
 {t:'predict',q:'¿Qué imprime? (en una sola línea)',code:c`Console.WriteLine(F() + "!");

static string F()
{
    try
    {
        Console.Write("a");
        G();
        Console.Write("b");
        return "r1";
    }
    catch (ArgumentException) { Console.Write("c"); return "r2"; }
    finally { Console.Write("f"); }
}
static void G()
{
    try { throw new ArgumentException(); }
    finally { Console.Write("g"); }
}`,a:['agcfr2!'],hint:'G no tiene catch, pero sí finally. Y el return de F espera a su finally.',why:'a; G lanza, su finally escribe g y la excepción sube; b se saltea; c; antes de volver, f; y recién ahí se imprime "r2!".'},
 {t:'predict',q:'¿Qué imprime? (dos líneas)',code:c`try
{
    try { int[] v = new int[2]; int i = 2; v[i] = 1; Console.WriteLine("ok"); }
    catch (DivideByZeroException) { Console.WriteLine("cero"); }
    finally { Console.WriteLine("adentro"); }
    Console.WriteLine("sigo");
}
catch (Exception e) { Console.WriteLine(e.GetType().Name); }`,a:['adentro\nIndexOutOfRangeException'],hint:'¿El catch de adentro sirve para este error?',why:'El de adentro no coincide, así que la excepción sigue subiendo. Corre el finally, "sigo" se saltea, y la atrapa el de afuera.'},
 {t:'mcq',q:'¿Compila?',code:c`try { int.Parse("x"); }
catch (Exception e) { Console.WriteLine(e.Message); }
catch (FormatException) { Console.WriteLine("formato"); }`,chk:'CS0160',opts:['No: el primer catch ya atrapa todo, el segundo es inalcanzable','Sí, imprime "formato"','Sí, imprime los dos','No: falta el finally'],a:0,why:'FormatException es una Exception. Hay que invertir el orden.'},
 {t:'mcq',q:'Un <code>try/catch</code> atrapa una excepción y el catch termina sin return ni throw. ¿Qué pasa con el código que viene después?',opts:['Se ejecuta normalmente','No se ejecuta: la función termina','Se ejecuta solo si hay finally','Se vuelve a ejecutar el try'],a:0,why:'Atrapada quiere decir resuelta: el programa sigue en la línea de abajo.'},
 {t:'cs',q:'Escribí <code>Cajero.Procesar(double saldo, double[] retiros)</code>. Por cada retiro llamá a <code>Retirar</code>, que <b>lanza</b> ArgumentException si el monto es ≤ 0 y <code>SinSaldoException</code> si no alcanza. Devolvé <code>[saldo final, sin saldo, inválidos]</code>.',starter:c`class SinSaldoException : Exception { }

static class Cajero
{
    static double Retirar(double saldo, double monto)
    {
        // validá y lanzá
        return saldo - monto;
    }
    public static double[] Procesar(double saldo, double[] retiros)
    {
        return [saldo, 0, 0];
    }
}`,solution:c`class SinSaldoException : Exception { }

static class Cajero
{
    static double Retirar(double saldo, double monto)
    {
        if (monto <= 0) throw new ArgumentException("monto inválido");
        if (monto > saldo) throw new SinSaldoException();
        return saldo - monto;
    }
    public static double[] Procesar(double saldo, double[] retiros)
    {
        int sin = 0, inv = 0;
        foreach (double r in retiros)
        {
            try { saldo = Retirar(saldo, r); }
            catch (SinSaldoException) { sin++; }
            catch (ArgumentException) { inv++; }
        }
        return [saldo, sin, inv];
    }
}`,casos:[['Cajero.Procesar(1000, [200, 900, -5, 800])','[0, 1, 1]'],['Cajero.Procesar(100, [0, 101, 100])','[0, 1, 1]'],['Cajero.Procesar(50, [])','[50, 0, 0]']],need:[['\\bthrow\\b','Retirar tiene que lanzar excepciones.'],['\\bcatch\\b','Procesar tiene que atraparlas.']],hints:['El try va adentro del foreach: si va afuera, el primer error corta todos los demás retiros.'],why:'Si Retirar lanza, la asignación a saldo no llega a hacerse. Por eso el saldo queda intacto sin que hagas nada.'}
 ],
 recap:{remember:['Atrapada = resuelta: el programa sigue.','finally corre siempre, incluso con return.','Catch: del específico al general.','throw; conserva el rastro.'],pitfalls:['catch vacío.','Poner el try afuera del bucle.','Usar excepciones para lo que es normal: ahí va un if o TryParse.']}
}
];
