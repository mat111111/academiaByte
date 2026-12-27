// Programación II · Unidad 1 (POO), primera mitad. Todo el código es C#.
// Ejercicios "cs": se corrigen ejecutando cada expresión de "casos" y comparando con lo esperado.
// "extra" es código auxiliar de las pruebas: se compila junto con el tuyo, pero no se muestra.
const c = String.raw;

export default [
{ id:'cs1', title:'De C++ a C#: lo que cambia y lo que no', level:'Básico', mins:22,
 goal:'Vas a leer y escribir C# básico apoyándote en lo que ya sabés de C++, y a esquivar las diferencias que más confunden.',
 body:[
 ['p','C# se parece mucho a C++: mismas llaves, mismos <code>if</code>, <code>for</code> y <code>while</code>, mismos <code>int</code>, <code>double</code> y <code>bool</code>. La gran diferencia es que <b>no manejás la memoria</b>: hacés <code>new</code>, y del <code>delete</code> se ocupa el recolector de basura.'],
 ['code','cs',c`int edad = 20;
double precio = 1250.5;
string nombre = "Mati";        // string con minúscula y comillas dobles
char letra = 'M';              // char con comillas simples
var activo = true;             // var: el compilador deduce el tipo (bool), y queda fijo

Console.WriteLine($"{nombre} tiene {edad} años");   // $ permite meter variables entre llaves
Console.WriteLine(7 / 2);        // int / int = int, igual que en C++
Console.WriteLine(7 / 2.0);      // alcanza con que uno sea double
Console.WriteLine((double)7 / 2);
Console.WriteLine(precio.ToString("F2"));   // 2 decimales`,{title:'Variables y salida por consola',run:true}],
 ['table',['C++','C#','Ojo'],[['<code>cout &lt;&lt; x &lt;&lt; endl;</code>','<code>Console.WriteLine(x);</code>','<code>Write</code> no baja de línea'],['<code>int v[5];</code>','<code>int[] v = new int[5];</code>','Arranca en 0, y si te pasás de índice lanza un error'],['<code>vector&lt;int&gt;</code>','<code>List&lt;int&gt;</code>','<code>Add</code>, <code>Count</code>'],['<code>nullptr</code>','<code>null</code>',''],['<code>#include</code>','<code>using</code>','Los más comunes ya vienen incluidos']]],
 ['h','Arreglos, listas y foreach'],
 ['code','cs',c`int[] notas = [8, 4, 10];          // también: new int[] { 8, 4, 10 }
int suma = 0;
foreach (int n in notas) suma += n;
Console.WriteLine(suma / notas.Length);           // ¡división entera!
Console.WriteLine((double)suma / notas.Length);

List<string> alumnos = new List<string>();        // crece sola
alumnos.Add("Ana");
alumnos.Add("Beto");
alumnos.Insert(0, "Zoe");
Console.WriteLine(string.Join(", ", alumnos) + " -> " + alumnos.Count);`,{title:'Recorrer sin manejar índices',run:true}],
 ['key','En un arreglo el tamaño es <code>Length</code>; en una <code>List</code>, <code>Count</code>. Los arreglos no cambian de tamaño.'],
 ['h','Texto y conversiones'],
 ['code','cs',c`int n = int.Parse("42");                     // si no es un número, lanza FormatException
bool ok = int.TryParse("hola", out int r);   // no lanza: avisa con un bool
Console.WriteLine($"{n + 1} {ok} {r}");
Console.WriteLine(1 + 2 + "a" + 1 + 2);      // de izquierda a derecha
string s = "hola";
s.ToUpper();                                 // los string no cambian: devuelve uno NUEVO
Console.WriteLine(s + " " + s.ToUpper());`,{title:'Parse, TryParse y la trampa de los string',run:true}],
 ['tip','Acá los decimales se imprimen con punto. En tu PC, <code>dotnet run</code> puede mostrar <code>3,5</code> con coma, porque usa la configuración regional de Windows. No es un error.']
 ],
 tasks:[
 {t:'predict',q:'¿Qué imprime? (cuatro líneas)',code:c`int a = 7, b = 2;
double d = a / b;
Console.WriteLine(d);
Console.WriteLine(a % b + a / (double)b);
Console.WriteLine(a + b + "" + a + b);
Console.WriteLine('a' + 1);`,a:['3\n4.5\n972\n98'],hint:'La división se hace antes de guardar en d. Y un char es un número disfrazado.',why:'7 / 2 es división entre int: 3, y recién después pasa a double. 1 + 3.5 = 4.5. 7 + 2 = 9 y desde el "" todo se pega como texto. \'a\' vale 97, y char + int da int: 98.'},
 {t:'predict',q:'¿Qué imprime? (tres líneas)',code:c`string s = "abc";
string t = s;
t += "d";
Console.WriteLine(s);
int[] x = [1, 2, 3];
int[] y = x;
y[0] = 99;
Console.WriteLine(x[0]);
s.Replace("a", "z");
Console.WriteLine(s);`,a:['abc\n99\nabc'],hint:'Uno de los dos se comparte, y el otro no se puede modificar.',why:'t += crea un string nuevo, s queda igual. Un arreglo es un objeto: x e y apuntan al mismo. Replace devuelve un string nuevo que nadie guardó.'},
 {t:'mcq',q:'¿Compila este código?',code:c`var total = 10;
total = 12.5;`,chk:'CS0266',opts:['No: var dedujo int, y un double no entra en un int sin conversión','Sí: var acepta cualquier tipo','Sí, y total vale 12','No: a var hay que ponerle el tipo'],a:0,hint:'¿Cuándo se decide el tipo de var?',why:'var no significa "cualquier cosa": el tipo se fija al compilar, con el primer valor.'},
 {t:'mcq',q:'<code>int.Parse("12a")</code> y <code>int.TryParse("12a", out int n)</code>: ¿en qué se diferencian?',opts:['El primero lanza una excepción; el segundo devuelve false y deja n en 0','Los dos devuelven 12','El primero devuelve 0; el segundo lanza una excepción','Los dos lanzan una excepción'],a:0,why:'TryParse conviene cuando es esperable que el dato venga mal, como lo que escribe un usuario.'},
 {t:'cs',q:'En la clase <code>Solucion</code>, escribí <code>Promedio(int[] notas)</code>: devuelve el promedio como <code>double</code>. Si no hay notas, devuelve 0.',starter:c`static class Solucion
{
    public static double Promedio(int[] notas)
    {
        // tu código
        return 0;
    }
}`,solution:c`static class Solucion
{
    public static double Promedio(int[] notas)
    {
        if (notas.Length == 0) return 0;
        int suma = 0;
        foreach (int n in notas) suma += n;
        return (double)suma / notas.Length;
    }
}`,casos:[['Solucion.Promedio([7, 8, 9])','8'],['Solucion.Promedio([4, 5])','4.5'],['Solucion.Promedio([])','0'],['Solucion.Promedio([10, 7, 8, 8])','8.25']],hints:['Si te da 4 en lugar de 4.5, mirá de qué tipo son los dos lados de la división.','Convertí uno de los dos a double antes de dividir.'],why:'(double)suma convierte antes de dividir. Con (double)(suma / notas.Length) convertirías tarde, cuando los decimales ya se perdieron.'},
 {t:'cs',q:'Escribí <code>SumarValidos(string[] datos)</code>: suma los textos que son números enteros e ignora los demás.',starter:c`static class Solucion
{
    public static int SumarValidos(string[] datos)
    {
        return 0;
    }
}`,solution:c`static class Solucion
{
    public static int SumarValidos(string[] datos)
    {
        int suma = 0;
        foreach (string d in datos)
            if (int.TryParse(d, out int n)) suma += n;
        return suma;
    }
}`,casos:[['Solucion.SumarValidos(["3", "x", "4"])','7'],['Solucion.SumarValidos(["", "-5", "2.5"])','-5'],['Solucion.SumarValidos([])','0']],hints:['¿Parse o TryParse? Pensá cuál se cae con el primer texto malo.'],why:'out int n declara la variable ahí mismo y TryParse la completa. Es un segundo "valor de retorno".'}
 ],
 recap:{remember:['int / int = int.','Arreglo: Length. List: Count.','Los string no se modifican: los métodos devuelven otro.','var fija el tipo al compilar.'],pitfalls:['Convertir a double después de dividir.','Llamar a s.ToUpper() y no guardar el resultado.','Usar Parse con datos que pueden venir mal.']}
},
{ id:'cs2', title:'Clases, objetos y encapsulamiento', level:'Básico', mins:30,
 goal:'Vas a escribir clases con constructor, propiedades y miembros estáticos, donde los datos no se puedan romper desde afuera.',
 body:[
 ['p','La <b>clase</b> es el molde; el <b>objeto</b> (o instancia) es lo que se fabrica con <code>new</code> y ocupa memoria. <b>Encapsular</b> es esconder los datos y ofrecer operaciones: quien usa la clase sabe <b>qué</b> hace, sin necesidad de saber <b>cómo</b>.'],
 ['code','cs',c`Cuenta c = new Cuenta("Ana", 1000);
c.Depositar(500);
Console.WriteLine(c.Extraer(5000));     // no alcanza: devuelve False
Console.WriteLine($"{c.Titular}: {c.Saldo}");
// c.Saldo = 999999;                    // ❌ no compila: el set es privado
Console.WriteLine(Cuenta.Cantidad);     // static: se pide a la clase, no al objeto

class Cuenta
{
    public string Titular { get; }              // solo lectura: se asigna en el constructor
    public double Saldo { get; private set; }   // se lee de afuera, se cambia de adentro
    public static int Cantidad { get; private set; }   // una sola, compartida por todas

    public Cuenta(string titular, double saldo)
    {
        Titular = titular;
        Saldo = saldo;
        Cantidad++;
    }
    public void Depositar(double monto)
    {
        if (monto > 0) Saldo += monto;
    }
    public bool Extraer(double monto)
    {
        if (monto <= 0 || monto > Saldo) return false;
        Saldo -= monto;
        return true;
    }
}`,{title:'Una clase que cuida sus datos',run:true}],
 ['p','En C# las instrucciones sueltas van <b>arriba</b> y las clases <b>abajo</b>. En otros programas vas a ver <code>static void Main()</code>, que es lo mismo escrito completo.'],
 ['h','Propiedades: parecen atributos, son métodos'],
 ['code','cs',c`Producto p = new Producto { Nombre = "Mate", Precio = 100 };
p.Precio = -50;                       // llama al set, que lo rechaza
Console.WriteLine($"{p.Precio} {p.ConIva}");

class Producto
{
    private double precio;            // campo: el dato real, escondido
    public double Precio
    {
        get { return precio; }
        set { if (value >= 0) precio = value; }   // value = lo que asignaron
    }
    public string Nombre { get; set; } = "";      // automática: sin reglas
    public double ConIva => precio * 1.21;        // calculada: no guarda nada
}`,{title:'get, set y value',run:true}],
 ['table',['Modificador','Quién puede usarlo'],[['<code>public</code>','Cualquiera'],['<code>private</code>','Solo la propia clase (es lo que se asume si no ponés nada en un miembro)'],['<code>protected</code>','La clase y sus hijas'],['<code>internal</code>','Todo el mismo proyecto']]],
 ['h','this y static'],
 ['p','<code>this</code> es el objeto con el que se llamó al método. Hace falta cuando un parámetro se llama igual que un campo: <code>this.nombre = nombre;</code>. Un miembro <code>static</code> no tiene <code>this</code>, porque no pertenece a ningún objeto.'],
 ['key','Un método común puede usar miembros estáticos. Un método estático <b>no</b> puede usar los comunes: no sabría de qué objeto.'],
 ['warn','Si escribís <code>nombre = nombre;</code> sin <code>this</code>, el parámetro se asigna a sí mismo y el campo queda en <code>null</code>. Compila, con una advertencia.']
 ],
 tasks:[
 {t:'predict',q:'¿Qué imprime? (dos líneas)',code:c`Ticket a = new Ticket();
Ticket b = new Ticket();
Ticket d = a;
d.Nota = "x";
Console.WriteLine($"{a.Numero} {b.Numero} {d.Numero}");
Console.WriteLine($"{a.Nota}{b.Nota} {Ticket.Emitidos}");

class Ticket
{
    public static int Emitidos = 0;
    public int Numero;
    public string Nota = "-";
    public Ticket() { Emitidos++; Numero = Emitidos; }
}`,a:['1 2 1\nx- 2'],hint:'¿Cuántas veces dice new?',why:'d no es un ticket nuevo, es otra referencia a a. El constructor corrió dos veces.'},
 {t:'predict',q:'¿Qué imprime? Atención al constructor. (una línea)',code:c`Persona p = new Persona("Ana", 20);
Console.WriteLine($"[{p.Nombre}] {p.Edad}");

class Persona
{
    public string Nombre;
    public int Edad;
    public Persona(string Nombre, int edad)
    {
        Nombre = Nombre;
        Edad = edad;
    }
}`,a:['[] 20'],hint:'¿Cuál Nombre es cuál?',why:'Dentro del constructor, Nombre es el parámetro: se asigna a sí mismo. El campo queda en null, que se imprime vacío. Se arregla con this.Nombre = Nombre.'},
 {t:'mcq',q:'¿Compila?',code:c`class Reloj
{
    private int hora = 5;
    public static void Mostrar() { Console.WriteLine(hora); }
}`,chk:'CS0120',opts:['No: un método estático no puede usar un campo de instancia','Sí, imprime 5','No: hora es private y Mostrar es public','Sí, pero imprime 0'],a:0,hint:'Si lo llamás como Reloj.Mostrar(), ¿de qué reloj es la hora?',why:'private no es el problema, porque está dentro de la misma clase. Falta el objeto.'},
 {t:'mcq',q:'¿Qué diferencia hay entre <code>public int X { get; }</code> y <code>public int X { get; private set; }</code>?',opts:['La primera solo se asigna al declararla o en el constructor; la segunda, desde cualquier método de la clase','Ninguna','La primera es privada','La segunda se puede asignar desde afuera'],a:0,why:'La primera describe datos que nunca cambian, como un DNI. La segunda, datos que cambian con reglas, como un saldo.'},
 {t:'cs',q:'Escribí la clase <code>Termostato</code>: propiedad <code>Grados</code> que arranca en 20 y nunca sale del rango 10 a 30 (si se pasan, queda en el límite), y método <code>Cambiar(double d)</code> que suma d.',starter:c`class Termostato
{
    private double grados = 20;
    public double Grados
    {
        get { return grados; }
        set { grados = value; }
    }
    // Cambiar
}`,solution:c`class Termostato
{
    private double grados = 20;
    public double Grados
    {
        get { return grados; }
        set { grados = Math.Min(30, Math.Max(10, value)); }
    }
    public void Cambiar(double d) { Grados += d; }
}`,extra:c`static class Prueba { public static double Cambios(params double[] cs) { var t = new Termostato(); foreach (var x in cs) t.Cambiar(x); return t.Grados; } }`,casos:[['Prueba.Cambios(2, 3)','25'],['Prueba.Cambios(50, -5)','25'],['Prueba.Cambios(-100, 1)','11'],['new Termostato { Grados = 99 }.Grados','30'],['Prueba.Cambios()','20']],hints:['La regla va en el set, una sola vez.','Dentro de Cambiar usá Grados (la propiedad), no grados (el campo): así pasa por la regla.'],why:'Grados += d llama al get y después al set. Si usaras el campo, te saltearías tu propia validación.'},
 {t:'cs',q:'Escribí <code>Fraccion</code>: constructor <code>(int num, int den)</code>, propiedades <code>Num</code> y <code>Den</code> de solo lectura, siempre <b>simplificada</b>, y <code>Sumar(Fraccion otra)</code>, que devuelve una <b>nueva</b>. <code>ToString()</code> da <code>"1/2"</code>. (Los valores son positivos.)',starter:c`class Fraccion
{
    public int Num { get; }
    public int Den { get; }

    public Fraccion(int num, int den)
    {
        // simplificá antes de guardar
    }
    // Sumar

    public override string ToString() => "";
}`,solution:c`class Fraccion
{
    public int Num { get; }
    public int Den { get; }

    public Fraccion(int num, int den)
    {
        int d = Mcd(num, den);
        Num = num / d;
        Den = den / d;
    }
    private static int Mcd(int a, int b) => b == 0 ? a : Mcd(b, a % b);

    public Fraccion Sumar(Fraccion otra) => new Fraccion(Num * otra.Den + otra.Num * Den, Den * otra.Den);

    public override string ToString() => $"{Num}/{Den}";
}`,casos:[['new Fraccion(2, 4).ToString()','"1/2"'],['new Fraccion(1, 2).Sumar(new Fraccion(1, 3)).ToString()','"5/6"'],['new Fraccion(1, 4).Sumar(new Fraccion(1, 4)).ToString()','"1/2"'],['new Fraccion(6, 3).ToString()','"2/1"']],hints:['El máximo común divisor sale con Euclides: mcd(a, b) = mcd(b, a % b), hasta que b es 0.','Si el constructor simplifica, Sumar no tiene que preocuparse por eso.'],why:'Como el único camino para crear una fracción simplifica, no puede existir una sin simplificar. Mcd es static porque no usa ningún dato del objeto.'}
 ],
 recap:{remember:['Clase = molde; objeto = instancia en memoria.','{ get; private set; }: se lee de afuera, se cambia de adentro.','static: uno para toda la clase, sin this.','El constructor deja el objeto en estado válido.'],pitfalls:['Olvidar this cuando el parámetro se llama igual.','Usar el campo y saltear la regla del set.','Creer que b = a copia el objeto.']}
},
{ id:'cs3', title:'Herencia y base', level:'Intermedio', mins:28,
 goal:'Vas a crear jerarquías con herencia, llamar al constructor de la clase madre y predecir en qué orden se ejecuta todo.',
 body:[
 ['p','La herencia expresa <b>"es un"</b>: un Empleado <i>es una</i> Persona. La hija recibe lo que tiene la madre y agrega lo suyo. En C# se escribe con <b>dos puntos</b>; en Java y TypeScript, con <code>extends</code>. El campus pregunta por los dos.'],
 ['code','cs',c`Empleado e = new Empleado("Ana", 900000);
e.Saludar();         // heredado de Persona
e.Mostrar();

class Persona
{
    protected string nombre;                 // protected: lo ven las hijas
    public Persona(string nombre) { this.nombre = nombre; }
    public void Saludar() { Console.WriteLine($"Hola, soy {nombre}"); }
}
class Empleado : Persona
{
    private double sueldo;
    public Empleado(string nombre, double sueldo) : base(nombre)   // 1) construye la parte Persona
    {
        this.sueldo = sueldo;                                      // 2) después, la propia
    }
    public void Mostrar() { Console.WriteLine($"{nombre} cobra {sueldo}"); }
}`,{title:': base(...) llama al constructor de la madre',run:true}],
 ['key','Orden: <b>primero la madre, después la hija</b>. Si no escribís <code>: base(...)</code>, C# llama al constructor sin parámetros de la madre. Si la madre no tiene uno así, no compila.'],
 ['table',['En C++','En C#'],[['<code>class B : public A</code>','<code>class B : A</code>'],['<code>B(int x) : A(x)</code>','<code>B(int x) : base(x)</code>'],['<code>A::metodo()</code>','<code>base.Metodo()</code>'],['Varias clases madre','Una sola (pero muchas interfaces)']]],
 ['h','base no es solo para constructores'],
 ['code','cs',c`new Auto().Encender();

class Vehiculo
{
    public virtual void Encender() { Console.WriteLine("Contacto"); }
}
class Auto : Vehiculo
{
    public override void Encender()
    {
        Console.WriteLine("Me pongo el cinturón");   // base puede ir en cualquier línea…
        base.Encender();                             // …o no estar
        Console.WriteLine("Arranca");
    }
}`,{title:'Reutilizar la versión de la madre y agregarle',run:true}],
 ['p','Con <code>: base(...)</code> en un constructor no elegís el momento: siempre va primero. Con <code>base.Metodo()</code> sí.'],
 ['warn','<code>private</code> también se esconde de las hijas: existe dentro del objeto, pero la hija no lo puede nombrar. <code>sealed</code> impide que hereden de una clase.']
 ],
 tasks:[
 {t:'predict',q:'¿Qué imprime? (en una sola línea)',code:c`new C();
Console.WriteLine();

class A { public A() { Console.Write("A"); } }
class B : A
{
    public B() : this(1) { Console.Write("b"); }
    public B(int x) { Console.Write("B" + x); }
}
class C : B { public C() { Console.Write("C"); } }`,a:['AB1bC'],hint:'C llama a B(). B() empieza llamando a B(int) con this(1).',why:'La cadena baja hasta A antes de ejecutar nada: A, después B(int) escribe B1, vuelve a B() que escribe b, y recién ahí C.'},
 {t:'predict',q:'¿Qué imprime? (dos líneas)',code:c`Gerente g = new Gerente();
Console.WriteLine(g.Ficha());
Console.WriteLine(g.Horas);

class Empleado
{
    protected int horas = 40;
    public int Horas => horas;
    public Empleado() { horas += 5; }
    public virtual string Ficha() => "E" + horas;
}
class Gerente : Empleado
{
    public Gerente() { horas *= 2; }
    public override string Ficha() => "G-" + base.Ficha();
}`,a:['G-E90\n90'],hint:'Inicialización, constructor de la madre, constructor de la hija.',why:'40, después 45 en la madre, después 90 en la hija. Ficha de Gerente usa la de la madre y le agrega "G-".'},
 {t:'mcq',q:'¿Compila?',code:c`class Figura
{
    private string color;
    public Figura(string color) { this.color = color; }
}
class Circulo : Figura
{
    public double Radio;
    public Circulo(double r) { Radio = r; }
}`,chk:'CS7036',opts:['No: Figura no tiene constructor sin parámetros y Circulo no llama a base(...)','Sí, y color queda en null','No: color tendría que ser protected','Sí, porque Circulo hereda el constructor'],a:0,hint:'¿Qué constructor de Figura se ejecuta al hacer new Circulo(3)?',why:'Falta : base("…"). Los constructores no se heredan. Que color sea private no molesta, porque Circulo no lo usa.'},
 {t:'mcq',q:'"Una llamada con <code>base.</code> a un método tiene que ser siempre la primera línea". ¿Es cierto?',opts:['No: solo el constructor base se ejecuta primero; base.Metodo() va donde quieras','Sí: si no, no compila','Sí, pero solo si el método es virtual','No: base solo sirve en constructores'],a:0,why:'Es una pregunta típica del campus, y mezcla las dos cosas a propósito.'},
 {t:'cs',q:'Completá dos hijas de <code>Publicacion</code>: <code>Libro(titulo, precio, autor)</code> y <code>Revista(titulo, precio, numero)</code>. <code>Descripcion()</code> de Libro agrega <code>" de Autor"</code> y la de Revista <code>" N° 5"</code>, <b>reutilizando</b> la de la madre.',starter:c`class Publicacion
{
    protected string titulo;
    protected int precio;
    public Publicacion(string titulo, int precio)
    {
        this.titulo = titulo;
        this.precio = precio;
    }
    public virtual string Descripcion() => titulo + " ($" + precio + ")";
}
// class Libro ...
// class Revista ...`,solution:c`class Publicacion
{
    protected string titulo;
    protected int precio;
    public Publicacion(string titulo, int precio)
    {
        this.titulo = titulo;
        this.precio = precio;
    }
    public virtual string Descripcion() => titulo + " ($" + precio + ")";
}
class Libro : Publicacion
{
    private string autor;
    public Libro(string titulo, int precio, string autor) : base(titulo, precio) { this.autor = autor; }
    public override string Descripcion() => base.Descripcion() + " de " + autor;
}
class Revista : Publicacion
{
    private int numero;
    public Revista(string titulo, int precio, int numero) : base(titulo, precio) { this.numero = numero; }
    public override string Descripcion() => base.Descripcion() + " N° " + numero;
}`,casos:[['new Libro("Rayuela", 100, "Cortázar").Descripcion()','"Rayuela ($100) de Cortázar"'],['new Revista("Barcelona", 50, 5).Descripcion()','"Barcelona ($50) N° 5"'],['((Publicacion)new Libro("A", 2, "B")).Descripcion()','"A ($2) de B"']],need:[['base\\s*\\.\\s*Descripcion','Reutilizá la de la madre con base.Descripcion().']],hints:['Cada constructor recibe todo y le pasa a base lo que le corresponde.','La última prueba falla si te olvidaste el override.'],why:'Si mañana cambia el formato del precio, lo tocás una sola vez, en Publicacion.'}
 ],
 recap:{remember:[': es herencia; : base(...) construye primero la madre.','protected: la clase y sus hijas.','base.Metodo() va donde quieras.','C#: una sola clase madre.'],pitfalls:['Olvidar : base(...) cuando la madre pide parámetros.','Heredar para reutilizar código cuando no hay un "es un".','Creer que los constructores se heredan.']}
},
{ id:'cs4', title:'Polimorfismo: virtual, override y casteos', level:'Intermedio', mins:32,
 goal:'Vas a predecir qué método se ejecuta cuando la variable es de un tipo y el objeto de otro. Es lo que más se toma con código en el campus.',
 body:[
 ['p','<b>Polimorfismo</b>: el mismo mensaje, distintas respuestas según el objeto. Para entenderlo hay que separar dos tipos: el de la <b>variable</b> (lo que ve el compilador) y el del <b>objeto</b> (lo que se creó con new).'],
 ['code','cs',c`Pago[] pagos = [ new Pago(), new Tarjeta(), new Cripto() ];
foreach (Pago p in pagos)
    Console.WriteLine(p.Procesar(100));     // una sola línea, varios comportamientos

class Pago
{
    public virtual string Procesar(double m) => $"Pago genérico de {m}";
}
class Tarjeta : Pago
{
    public override string Procesar(double m) => $"Tarjeta de {m} en 3 cuotas";
}
class Cripto : Pago { }                      // no redefine: usa la heredada`,{title:'El mismo foreach para todos',run:true}],
 ['key','Con <code>virtual</code> + <code>override</code> manda el <b>objeto</b>. Sin ellos manda la <b>variable</b>. En C#, igual que en C++, hay que pedirlo: los métodos <b>no</b> son virtuales por defecto.'],
 ['h','override contra new: la trampa'],
 ['code','cs',c`Hija h = new Hija();
Madre m = h;                 // el mismo objeto, visto como Madre
h.Uno(); m.Uno();            // virtual/override
h.Dos(); m.Dos();            // tapado con new

class Madre
{
    public virtual void Uno() { Console.WriteLine("Uno de Madre"); }
    public void Dos() { Console.WriteLine("Dos de Madre"); }
}
class Hija : Madre
{
    public override void Uno() { Console.WriteLine("Uno de Hija"); }
    public new void Dos() { Console.WriteLine("Dos de Hija"); }   // no reemplaza: es otro método
}`,{title:'Mirá la última línea',run:true}],
 ['h','Upcasting y downcasting'],
 ['table',['','Upcasting','Downcasting'],[['Qué es','Tratar a la hija como madre','Volver de la madre a la hija'],['Cómo','Automático: <code>Animal a = new Perro();</code>','A mano: <code>(Perro)a</code>, <code>a as Perro</code>, <code>a is Perro p</code>'],['Riesgo','Ninguno','Si el objeto no era Perro: excepción, o null con as'],['Para qué','Escribir código genérico','Usar algo que solo tiene la hija']]],
 ['code','cs',c`Animal a = new Perro();
// a.Ladrar();                       // ❌ no compila: Animal no tiene Ladrar
if (a is Perro p) p.Ladrar();        // pregunta y convierte en un solo paso
Gato g = a as Gato;                  // no era Gato: da null, sin excepción
Console.WriteLine(g == null);
try { Gato g2 = (Gato)a; }
catch (InvalidCastException) { Console.WriteLine("No era un gato"); }

class Animal { }
class Perro : Animal { public void Ladrar() { Console.WriteLine("Guau"); } }
class Gato : Animal { }`,{title:'Tres formas de bajar',run:true}],
 ['warn','El casteo no transforma al objeto ni crea otro: cambia desde qué tipo lo mirás. El compilador solo deja llamar a lo que existe en el tipo de la <b>variable</b>.'],
 ['p','No confundir: <b>sobrecarga</b> (overload) es el mismo nombre con distintos parámetros, y se decide al compilar. <b>Sobrescritura</b> (override) es la misma firma en la hija, y se decide al ejecutar.']
 ],
 tasks:[
 {t:'predict',q:'¿Qué imprime? (cuatro líneas)',code:c`A x = new C();
B y = new C();
x.F();
y.F();
x.G();
y.G();

class A
{
    public virtual void F() { Console.WriteLine("A.F"); }
    public void G() { Console.WriteLine("A.G"); }
}
class B : A
{
    public override void F() { Console.WriteLine("B.F"); }
    public new void G() { Console.WriteLine("B.G"); }
}
class C : B
{
    public override void F() { Console.WriteLine("C.F"); }
}`,a:['C.F\nC.F\nA.G\nB.G'],hint:'F es virtual: mirá el objeto. G no: mirá la variable.',why:'Los dos objetos son C, así que F da C.F. G se decide con el tipo declarado: x es A, y es B.'},
 {t:'predict',q:'El constructor de la madre llama a un método virtual. ¿Qué imprime? (dos líneas)',code:c`var d = new Derivada();
Console.WriteLine(d.Texto);

class Base
{
    public string Texto = "";
    public Base() { Texto = "[" + Nombre() + "]"; Console.WriteLine("base " + Texto); }
    protected virtual string Nombre() => "base";
}
class Derivada : Base
{
    private string nombre;
    public Derivada() { nombre = "derivada"; }
    protected override string Nombre() => "d:" + nombre;
}`,a:['base [d:]\n[d:]'],hint:'¿Qué Nombre() se ejecuta? ¿Y ya corrió el constructor de Derivada?',why:'Se ejecuta el override, porque el objeto es Derivada, pero su constructor todavía no asignó nombre: vale null. Por eso no conviene llamar a métodos virtuales desde un constructor.'},
 {t:'mcq',q:'Dado <code>Impresora i = new ImpresoraHD();</code> y un método <code>Calibrar()</code> que solo existe en ImpresoraHD, ¿qué pasa con <code>i.Calibrar();</code>?',opts:['No compila: Impresora no tiene Calibrar','Funciona, porque el objeto es ImpresoraHD','Compila, pero lanza InvalidCastException','Se ignora la llamada'],a:0,why:'El compilador mira el tipo de la variable. Hay que bajar primero: if (i is ImpresoraHD hd) hd.Calibrar();'},
 {t:'mcq',q:'¿Cuándo conviene <code>as</code> en lugar de <code>(Tipo)</code>?',opts:['Cuando es normal que no sea de ese tipo y vas a revisar si dio null','Siempre, porque es más rápido','Cuando querés que falle con una excepción','Cuando el tipo es int'],a:0,why:'Si estás seguro del tipo, el casteo directo es mejor: si te equivocás, falla ahí mismo y no más adelante con un null misterioso.'},
 {t:'cs',q:'Hacé <code>Fijo(nombre, sueldo)</code>, <code>PorHora(nombre, horas, valor)</code> y <code>Vendedor(nombre, sueldo, ventas)</code>, que es un Fijo más el 10% de las ventas. En <code>Nomina.Total(Empleado[])</code> sumá todo <b>sin preguntar de qué tipo es cada uno</b>.',starter:c`class Empleado
{
    public string Nombre { get; }
    public Empleado(string nombre) { Nombre = nombre; }
    public virtual double Sueldo() => 0;
}
// Fijo, PorHora, Vendedor

static class Nomina
{
    public static double Total(Empleado[] es)
    {
        return 0;
    }
}`,solution:c`class Empleado
{
    public string Nombre { get; }
    public Empleado(string nombre) { Nombre = nombre; }
    public virtual double Sueldo() => 0;
}
class Fijo : Empleado
{
    private double sueldo;
    public Fijo(string nombre, double sueldo) : base(nombre) { this.sueldo = sueldo; }
    public override double Sueldo() => sueldo;
}
class PorHora : Empleado
{
    private double horas, valor;
    public PorHora(string nombre, double horas, double valor) : base(nombre) { this.horas = horas; this.valor = valor; }
    public override double Sueldo() => horas * valor;
}
class Vendedor : Fijo
{
    private double ventas;
    public Vendedor(string nombre, double sueldo, double ventas) : base(nombre, sueldo) { this.ventas = ventas; }
    public override double Sueldo() => base.Sueldo() + ventas * 0.10;
}

static class Nomina
{
    public static double Total(Empleado[] es)
    {
        double t = 0;
        foreach (Empleado e in es) t += e.Sueldo();
        return t;
    }
}`,casos:[['Nomina.Total([new Fijo("A", 1000), new PorHora("B", 10, 20)])','1200'],['new Vendedor("C", 500, 1000).Sueldo()','600'],['Nomina.Total([new Vendedor("C", 500, 1000), new Empleado("D")])','600'],['(object)new Vendedor("C", 1, 1) is Fijo','true'],['Nomina.Total([])','0']],no:[['\\bis\\s+(Fijo|PorHora|Vendedor)','Sin preguntar el tipo: dejá que el polimorfismo elija.']],hints:['Vendedor puede heredar de Fijo y reutilizar base.Sueldo().'],why:'Si mañana agregás Pasante, Total no se toca. Ese es el beneficio que preguntan en teoría.'},
 {t:'cs',q:'Escribí <code>Zoo.Contar(object[] xs)</code>, que devuelve <code>[perros, gatos, otros]</code>. Puede haber null y objetos que no son animales: cuentan como otros.',starter:c`class Animal { }
class Perro : Animal { }
class Caniche : Perro { }
class Gato : Animal { }

static class Zoo
{
    public static int[] Contar(object[] xs)
    {
        return [0, 0, 0];
    }
}`,solution:c`class Animal { }
class Perro : Animal { }
class Caniche : Perro { }
class Gato : Animal { }

static class Zoo
{
    public static int[] Contar(object[] xs)
    {
        int p = 0, g = 0, o = 0;
        foreach (object x in xs)
        {
            if (x is Perro) p++;
            else if (x is Gato) g++;
            else o++;
        }
        return [p, g, o];
    }
}`,casos:[['Zoo.Contar([new Perro(), new Gato(), new Caniche(), null, "hola", new Animal()])','[2, 1, 3]'],['Zoo.Contar([])','[0, 0, 0]']],hints:['is da true también para las hijas: un Caniche es un Perro.','null is Perro da false, sin explotar.'],why:'Comparar x.GetType() == typeof(Perro) no contaría al Caniche, y además fallaría con null.'}
 ],
 recap:{remember:['Con override manda el objeto; con new o sin virtual, la variable.','Upcasting automático y seguro; downcasting manual y riesgoso.','is pregunta; as devuelve null; (T) lanza excepción.','Overload se decide al compilar; override, al ejecutar.'],pitfalls:['Olvidar virtual en la madre.','Creer que un casteo cambia al objeto.','Llamar a métodos virtuales en el constructor.']}
}
];
