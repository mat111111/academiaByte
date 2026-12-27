// Ejemplos y problemas de la vida cotidiana. indice.js los agrega al final de cada lección,
// así los ejercicios que ya habías resuelto conservan su número y tu avance.
const c = String.raw;
const cs = (q, starter, solution, casos, pasos, why, mas = {}) => ({ t: 'cs', q, starter, solution, casos, pasos, hints: [], why, ...mas });
const pr = (q, code, a, pasos, why) => ({ t: 'predict', q, code, a: [a], pasos, hints: [], why });
const mc = (q, opts, a, pasos, why, code) => ({ t: 'mcq', q, opts, a, pasos, hints: [], why, ...(code ? { code } : {}) });
const val = (ds, q, code, a, pasos, why, mas = {}) => ({ t: 'val', ds, q, code, a, pasos, hints: [], why, ...mas });
const sql = (ds, q, starter, solution, pasos, why, mas = {}) => ({ t: 'sql', ds, q, starter, solution, pasos, hints: [], why, ...mas });
const ej = (txt, title, code) => [['h', 'En la vida real'], ['p', txt], ['code', 'cs', code, { title, run: true }]];
const ejs = (txt, title, ds, code) => [['h', 'En la vida real'], ['p', txt], ['code', 'sql', code, { title, ds, run: true }]];

export const VIDA = {
cs1: { body: ej('Salieron a comer y hay que dividir la cuenta con propina. Son las mismas operaciones que ya viste, y la misma trampa: si todo es <code>int</code>, se pierden los centavos.', 'Dividir la cuenta', c`int total = 47500, personas = 3;
double conPropina = total * 1.10;
double cadaUno = conPropina / personas;
Console.WriteLine($"Total con propina: ${"$"}{conPropina}");
Console.WriteLine($"Cada uno pone: ${"$"}{cadaUno:F2}");

// ¿Y cuántos billetes de 10000 hacen falta para pagar?
int billetes = (int)Math.Ceiling(conPropina / 10000);
Console.WriteLine($"Billetes: {billetes}");`), tasks: [
 cs('Vas a tomar el colectivo. En la clase <code>Sube</code>, escribí <code>Viajes(int saldo, int boleto)</code>: cuántos viajes <b>completos</b> te alcanzan. Si el boleto no es mayor que 0, devolvé 0.', c`static class Sube
{
    public static int Viajes(int saldo, int boleto)
    {
        return 0;
    }
}`, c`static class Sube
{
    public static int Viajes(int saldo, int boleto)
    {
        if (boleto <= 0 || saldo < 0) return 0;
        return saldo / boleto;
    }
}`, [['Sube.Viajes(5000, 700)', '7'], ['Sube.Viajes(699, 700)', '0'], ['Sube.Viajes(1400, 700)', '2'], ['Sube.Viajes(1000, 0)', '0']],
 ['<b>Qué entra:</b> el saldo y el precio del boleto. <b>Qué sale:</b> una cantidad entera de viajes.', 'Primero el caso raro: dividir por 0 explota. Atajalo con un <code>if</code>.', 'Medio viaje no existe: acá la división entera, que tira los decimales, es <b>justo</b> lo que querés.'], 'Es la misma regla que antes te complicaba el promedio. Según el problema, perder los decimales es un error o es la solución.'),
 pr('Un trámite que empieza a las 10:50 y dura 95 minutos. ¿Qué imprime?', c`int inicio = 10 * 60 + 50;
int fin = inicio + 95;
Console.WriteLine($"{fin / 60}:{fin % 60}");
Console.WriteLine($"{fin / 60}:{fin % 60:D2}");`, '12:25\n12:25', ['Pasá todo a minutos: 10 × 60 + 50 = 650. Sumá 95.', '<code>/ 60</code> da las horas enteras y <code>% 60</code>, los minutos que sobran.', '<code>:D2</code> completa con ceros hasta dos cifras. ¿Cambia algo si ya hay dos?'], 'Pasar todo a la unidad más chica, operar y volver a separar sirve para horas, monedas y fechas. D2 se nota cuando los minutos son menos de 10: 12:05 en lugar de 12:5.') ] },

cs2: { body: ej('Un tanque de nafta también es un objeto: tiene un estado (los litros) y reglas que nadie se puede saltear.', 'El tanque de la moto', c`var moto = new Tanque(11);
moto.Cargar(8);
Console.WriteLine(moto.Consumir(120, 40));   // 120 km, 40 km por litro
Console.WriteLine($"Quedan {moto.Litros} litros");
moto.Cargar(50);                             // se pasa: queda lleno
Console.WriteLine($"Quedan {moto.Litros} litros");

class Tanque
{
    private readonly double capacidad;
    public double Litros { get; private set; }
    public Tanque(double capacidad) { this.capacidad = capacidad; }
    public void Cargar(double l) { if (l > 0) Litros = Math.Min(capacidad, Litros + l); }
    public bool Consumir(double km, double kmPorLitro)
    {
        double hacen = km / kmPorLitro;
        if (hacen > Litros) return false;
        Litros -= hacen;
        return true;
    }
}`), tasks: [
 cs('Hacé la clase <code>Alcancia</code>: arranca en 0, <code>Guardar(int monto)</code> suma solo si es mayor que 0, <code>Romper()</code> devuelve todo lo que había y la deja vacía, y <code>Total</code> se lee pero no se escribe de afuera.', c`class Alcancia
{
    // Total, Guardar y Romper
}`, c`class Alcancia
{
    public int Total { get; private set; }
    public void Guardar(int monto) { if (monto > 0) Total += monto; }
    public int Romper()
    {
        int habia = Total;
        Total = 0;
        return habia;
    }
}`, [['Prueba.Usar(500, 300, -100)', '[800, 800, 0]'], ['Prueba.Usar()', '[0, 0, 0]'], ['Prueba.Usar(0, 50)', '[50, 50, 0]']],
 ['Un solo dato: Total, con <code>{ get; private set; }</code>.', 'Guardar controla antes de sumar: un monto negativo sería robar de la alcancía.', 'En Romper hay un orden: si ponés Total en 0 primero, ya no sabés cuánto había. Guardalo antes en una variable.'], 'Guardar el valor viejo antes de pisarlo es una maniobra que se repite: también la vas a usar en Observer y al invertir una lista.', { extra: 'static class Prueba { public static int[] Usar(params int[] ms) { var a = new Alcancia(); foreach (int m in ms) a.Guardar(m); int t = a.Total; return [t, a.Romper(), a.Total]; } }' }),
 pr('Una fila de turnos del banco. ¿Qué imprime?', c`Turno a = new Turno("Ana");
Turno b = new Turno("Beto");
Turno.Atendiendo = b.Numero;
Turno c = new Turno("Caro");
Console.WriteLine($"{a.Faltan} {b.Faltan} {c.Faltan}");

class Turno
{
    private static int ultimo = 0;
    public static int Atendiendo = 1;
    public string Nombre;
    public int Numero;
    public Turno(string n) { Nombre = n; Numero = ++ultimo; }
    public int Faltan => Math.Max(0, Numero - Atendiendo);
}`, '0 0 1', ['<code>ultimo</code> es static: los números salen 1, 2 y 3.', 'Atendiendo también es uno solo para todos, y pasa a valer 2.', 'Faltan se calcula recién cuando se lo pide: número menos 2, y nunca menos de 0.'], 'El cartel del banco es static porque es de la sucursal, no de cada cliente. Con <code>++ultimo</code> primero suma y después devuelve.') ] },

cs3: { body: ej('En una empresa de luz, todos los medidores guardan lecturas, pero el comercial cobra un cargo extra. Lo común va una sola vez, en la madre.', 'La factura de luz', c`Medidor[] ms = [ new Medidor("Casa", 210), new MedidorComercial("Kiosco", 210) ];
foreach (Medidor m in ms) Console.WriteLine($"{m.Lugar}: ${"$"}{m.Factura()}");

class Medidor
{
    public string Lugar { get; }
    protected int kwh;
    public Medidor(string lugar, int kwh) { Lugar = lugar; this.kwh = kwh; }
    public virtual int Factura() => 2000 + kwh * 90;
}
class MedidorComercial : Medidor
{
    public MedidorComercial(string lugar, int kwh) : base(lugar, kwh) { }
    public override int Factura() => base.Factura() + 5000;
}`), tasks: [
 cs('Una app de recordatorios tiene <code>Recordatorio(string texto)</code> con <code>Mostrar()</code>. Hacé <code>ConHora(string texto, string hora)</code>, que muestra <code>"18:00 - Dentista"</code>, reutilizando lo de la madre.', c`class Recordatorio
{
    private string texto;
    public Recordatorio(string texto) { this.texto = texto; }
    public virtual string Mostrar() => texto;
}
// ConHora`, c`class Recordatorio
{
    private string texto;
    public Recordatorio(string texto) { this.texto = texto; }
    public virtual string Mostrar() => texto;
}
class ConHora : Recordatorio
{
    private string hora;
    public ConHora(string texto, string hora) : base(texto) { this.hora = hora; }
    public override string Mostrar() => hora + " - " + base.Mostrar();
}`, [['new ConHora("Dentista", "18:00").Mostrar()', '"18:00 - Dentista"'], ['new Recordatorio("Pan").Mostrar()', '"Pan"'], ['((Recordatorio)new ConHora("Gym", "7:30")).Mostrar()', '"7:30 - Gym"']],
 ['<code>texto</code> es private en la madre: desde la hija no lo podés leer.', 'Por eso el constructor se lo pasa a <code>: base(texto)</code>, y guarda solo la hora.', 'Para mostrarlo, pedíselo a la madre: <code>base.Mostrar()</code>.'], 'Que texto sea private no molesta: la madre ya sabe mostrarlo. La última prueba falla si te olvidás el override.'),
 mc('Una veterinaria tiene <code>Mascota</code>, <code>Dueño</code> y <code>Perro</code>. ¿Cuál herencia tiene sentido?', ['Perro : Mascota', 'Mascota : Dueño', 'Dueño : Mascota', 'Perro : Dueño'], 0, ['Decilo en voz alta con "es un".', '¿Una mascota es un dueño? No: <b>tiene</b> un dueño.', 'Lo que se dice "tiene un" va como atributo, no como herencia.'], 'La prueba "es un" evita la mayoría de las herencias mal hechas. Mascota y Dueño se relacionan por composición o agregación.') ] },

cs4: { body: ej('El kiosco cobra distinto según cómo pagás, pero la caja hace siempre lo mismo.', 'Medios de pago', c`Pago[] pagos = [ new Efectivo(), new Tarjeta(3), new Pago() ];
foreach (Pago p in pagos) Console.WriteLine($"{p.GetType().Name}: {p.Final(10000)}");

class Pago { public virtual double Final(double m) => m; }
class Efectivo : Pago { public override double Final(double m) => m * 0.90; }
class Tarjeta : Pago
{
    private int cuotas;
    public Tarjeta(int cuotas) { this.cuotas = cuotas; }
    public override double Final(double m) => m * (1 + 0.05 * cuotas);
}`), tasks: [
 cs('Estacionamiento: <code>Vehiculo</code> cobra 1000 por hora. <code>Moto</code> paga la mitad. <code>Camioneta</code> paga lo mismo que un vehículo común más 500 fijos. Escribí las hijas, y <code>Playa.Recaudar(Vehiculo[] vs, int horas)</code>.', c`class Vehiculo
{
    public virtual int Tarifa(int horas) => 1000 * horas;
}

static class Playa
{
    public static int Recaudar(Vehiculo[] vs, int horas)
    {
        return 0;
    }
}`, c`class Vehiculo
{
    public virtual int Tarifa(int horas) => 1000 * horas;
}
class Moto : Vehiculo { public override int Tarifa(int horas) => base.Tarifa(horas) / 2; }
class Camioneta : Vehiculo { public override int Tarifa(int horas) => base.Tarifa(horas) + 500; }

static class Playa
{
    public static int Recaudar(Vehiculo[] vs, int horas)
    {
        int t = 0;
        foreach (Vehiculo v in vs) t += v.Tarifa(horas);
        return t;
    }
}`, [['new Moto().Tarifa(3)', '1500'], ['new Camioneta().Tarifa(2)', '2500'], ['Playa.Recaudar([new Vehiculo(), new Moto(), new Camioneta()], 2)', '5500'], ['Playa.Recaudar([], 5)', '0']],
 ['Moto y Camioneta heredan de Vehiculo y redefinen Tarifa con override.', 'Partí de <code>base.Tarifa(horas)</code>: si mañana la hora pasa a 1200, se actualizan las tres.', 'Recaudar solo suma <code>v.Tarifa(horas)</code>, sin preguntar qué es cada uno.'], 'Si escribieras 500 * horas en Moto, el día que aumente la tarifa habría que acordarse de cambiarla en dos lugares.', { need: [['base\\s*\\.\\s*Tarifa', 'Reutilizá la tarifa de la madre con base.Tarifa(horas).']], no: [['\\bis\\s+(Moto|Camioneta)', 'No preguntes el tipo: dejá que cada objeto responda.']] }),
 pr('Los sonidos del celular. ¿Qué imprime? (una línea)', c`Aviso[] xs = [ new Mensaje(), new Llamada(), new Aviso() ];
foreach (Aviso a in xs) Console.Write(a.Sonar(false) + " ");
Console.WriteLine(xs[1].Sonar(true));

class Aviso
{
    public string Sonar(bool silencio) => silencio ? "brrr" : Tono();
    protected virtual string Tono() => "bip";
}
class Mensaje : Aviso { protected override string Tono() => "pin"; }
class Llamada : Aviso { protected override string Tono() => "ring"; }`, 'pin ring bip brrr', ['Sonar está solo en la madre y no es virtual: siempre corre ese.', 'Sin silencio llama a <code>Tono()</code>, que sí es virtual: decide el objeto.', 'La última es la Llamada, pero en silencio: ¿llega a llamar a Tono?'], 'La regla del silencio está en un solo lugar. Si cada aviso la repitiera, alguno se la olvidaría y sonaría en el cine.') ] },

cs5: { body: ej('Una luz, un ventilador y una cafetera no son parientes, pero todos se prenden. Una interfaz los une para el botón de "llegué a casa".', 'Casa inteligente', c`IEncendible[] casa = [ new Luz("patio"), new Cafetera() ];
foreach (IEncendible x in casa) Console.WriteLine(x.Encender());

interface IEncendible { string Encender(); }
class Luz : IEncendible
{
    private string lugar;
    public Luz(string lugar) { this.lugar = lugar; }
    public string Encender() => "Luz del " + lugar + " prendida";
}
class Cafetera : IEncendible { public string Encender() => "Haciendo café"; }`), tasks: [
 cs('Una app de recorridos: interfaz <code>ITransporte</code> con <code>int Minutos(int cuadras)</code>. <code>APie</code> tarda 2 minutos por cuadra. <code>Bici</code>, 1 por cuadra más 3 para atarla. <code>Rutas.MasRapido(ITransporte[] ts, int cuadras)</code> devuelve los minutos del más rápido.', c`// ITransporte, APie y Bici

static class Rutas
{
    public static int MasRapido(ITransporte[] ts, int cuadras)
    {
        return 0;
    }
}`, c`interface ITransporte { int Minutos(int cuadras); }
class APie : ITransporte { public int Minutos(int cuadras) => 2 * cuadras; }
class Bici : ITransporte { public int Minutos(int cuadras) => cuadras + 3; }

static class Rutas
{
    public static int MasRapido(ITransporte[] ts, int cuadras)
    {
        int mejor = ts[0].Minutos(cuadras);
        foreach (ITransporte t in ts) mejor = Math.Min(mejor, t.Minutos(cuadras));
        return mejor;
    }
}`, [['Rutas.MasRapido([new APie(), new Bici()], 2)', '4'], ['Rutas.MasRapido([new APie(), new Bici()], 10)', '13'], ['Rutas.MasRapido([new Bici(), new APie()], 3)', '6'], ['Rutas.MasRapido([new APie()], 5)', '10']],
 ['Declará la interfaz con el método, sin cuerpo.', 'Cada clase la firma y calcula a su manera, con el método en public.', 'Para el mínimo: empezá suponiendo que el primero es el mejor, y corregilo con cada uno.'], 'Empezar en 0 daría siempre 0. El primer candidato tiene que salir de los datos.', { need: [['interface\\s+ITransporte', 'Falta la interfaz ITransporte.']] }),
 mc('Receta base: calentar agua, <b>agregar algo</b>, servir. Té y café solo cambian el paso del medio. ¿Qué conviene?', ['Una clase abstracta con el paso del medio abstracto', 'Una interfaz con los tres pasos', 'Dos clases separadas, copiando los pasos comunes', 'Una clase static con un if por bebida'], 0, ['Hay código común: calentar y servir son iguales.', 'Una interfaz obligaría a cada clase a escribir los tres pasos.', 'Se busca escribir lo común una vez y dejar obligatorio solo lo que cambia.'], 'Además, eso ya es el patrón Template Method, que vas a ver en la Unidad 4.') ] },

cs6: { body: ej('Una lista de compras está hecha de renglones. Si tirás la lista, los renglones se van con ella; los productos del súper siguen ahí.', 'La lista de compras', c`var lista = new Lista();
lista.Anotar("Leche", 2);
lista.Anotar("Pan", 1);
lista.Tachar("Pan");
Console.WriteLine(lista.Ver());

class Renglon { public string Que; public int Cuantos; public bool Tachado; }
class Lista
{
    private List<Renglon> rs = new List<Renglon>();
    public void Anotar(string q, int n) => rs.Add(new Renglon { Que = q, Cuantos = n });
    public void Tachar(string q) { foreach (var r in rs) if (r.Que == q) r.Tachado = true; }
    public string Ver() => string.Join("\n", rs.Select(r => (r.Tachado ? "[x] " : "[ ] ") + r.Cuantos + " " + r.Que));
}`), tasks: [
 cs('Un grupo de amigos junta plata para un viaje. <code>Vaquita</code> tiene <code>Aportar(string quien, int monto)</code>, que <b>acumula</b> si la persona ya había puesto, <code>Total</code>, y <code>QuienMasPuso()</code> (null si no aportó nadie; si empatan, quien aportó primero).', c`class Vaquita
{
    // guardá los aportes adentro: nadie de afuera los toca
}`, c`class Aporte { public string Quien; public int Monto; }
class Vaquita
{
    private List<Aporte> aportes = new List<Aporte>();
    public int Total => aportes.Sum(a => a.Monto);
    public void Aportar(string quien, int monto)
    {
        foreach (Aporte a in aportes)
            if (a.Quien == quien) { a.Monto += monto; return; }
        aportes.Add(new Aporte { Quien = quien, Monto = monto });
    }
    public string QuienMasPuso()
    {
        Aporte mejor = null;
        foreach (Aporte a in aportes) if (mejor == null || a.Monto > mejor.Monto) mejor = a;
        return mejor?.Quien;
    }
}`, [['Prueba.V("Ana", 100, "Beto", 150, "Ana", 80).Total', '330'], ['Prueba.V("Ana", 100, "Beto", 150, "Ana", 80).QuienMasPuso()', '"Ana"'], ['Prueba.V("Ana", 50, "Beto", 50).QuienMasPuso()', '"Ana"'], ['Prueba.V().QuienMasPuso()', 'null']],
 ['Hace falta una lista privada de aportes, con nombre y monto.', 'Aportar: si la persona ya está, sumale; si no, agregala. Es el mismo esquema que Pedido.', 'QuienMasPuso: recorré guardando el mejor. Con <code>></code> (y no <code>>=</code>) el empate lo gana el primero.', 'Sin aportes, el mejor queda null: devolvé null.'], 'El <code>?.</code> evita la excepción: si mejor es null, el resultado es null.', { extra: 'static class Prueba { public static Vaquita V(params object[] x) { var v = new Vaquita(); for (int i = 0; i < x.Length; i += 2) v.Aportar((string)x[i], (int)x[i + 1]); return v; } }' }),
 mc('Una <code>Playlist</code> recibe canciones que también están en otras playlists. Una <code>Cancion</code> crea sus <code>Verso</code>. ¿Qué relaciones son?', ['Playlist-Cancion: agregación. Cancion-Verso: composición', 'Las dos son composición', 'Playlist-Cancion: composición. Cancion-Verso: agregación', 'Playlist hereda de Cancion'], 0, ['Borrás la playlist: ¿desaparecen las canciones de tu biblioteca?', 'Borrás la canción: ¿un verso suelto sigue teniendo sentido?', 'Si la parte sobrevive, es agregación. Si se va con el todo, composición.'], 'En UML, rombo vacío para la primera y rombo relleno para la segunda.') ] },

cs7: { body: ej('Los gastos del mes, agrupados por rubro: exactamente lo que hace la app del banco.', '¿En qué se me fue la plata?', c`var gastos = new List<(string rubro, int monto)>
{
    ("comida", 45000), ("nafta", 30000), ("comida", 12000), ("salidas", 28000), ("nafta", 15000)
};
var porRubro = gastos.GroupBy(g => g.rubro)
                     .Select(g => (rubro: g.Key, total: g.Sum(x => x.monto)))
                     .OrderByDescending(g => g.total);
foreach (var (rubro, total) in porRubro)
    Console.WriteLine($"{rubro,-8} ${"$"}{total}  {new string('#', total / 5000)}");`), tasks: [
 cs('Organizás un asado. <code>Asado.FaltaConfirmar(string[] invitados, string[] confirmados)</code> devuelve quiénes no contestaron, en el orden de la lista de invitados. Los nombres pueden venir con distintas mayúsculas ("ana" y "Ana" son la misma persona).', c`static class Asado
{
    public static List<string> FaltaConfirmar(string[] invitados, string[] confirmados)
    {
        return new List<string>();
    }
}`, c`static class Asado
{
    public static List<string> FaltaConfirmar(string[] invitados, string[] confirmados)
    {
        var ok = new HashSet<string>(confirmados.Select(x => x.ToLower()));
        return invitados.Where(i => !ok.Contains(i.ToLower())).ToList();
    }
}`, [['Asado.FaltaConfirmar(["Ana", "Beto", "Caro"], ["beto"])', '["Ana", "Caro"]'], ['Asado.FaltaConfirmar(["Ana"], ["ANA", "Dani"])', '[]'], ['Asado.FaltaConfirmar(["Leo", "Sol"], [])', '["Leo", "Sol"]']],
 ['Meté los confirmados en un HashSet: preguntar si alguien está es inmediato.', 'Para que las mayúsculas no molesten, pasá todo a minúscula <b>al comparar</b>, en los dos lados.', 'Filtrá los invitados con Where, y devolvé los nombres como venían escritos.'], 'Se compara en minúscula, pero se devuelve el original. Otra forma es crear el HashSet con StringComparer.OrdinalIgnoreCase.'),
 pr('La heladera: ¿qué hay que comprar? ¿Qué imprime? (dos líneas)', c`var heladera = new Dictionary<string, int> { ["huevos"] = 2, ["leche"] = 1, ["queso"] = 0 };
var receta = new Dictionary<string, int> { ["huevos"] = 3, ["leche"] = 1, ["harina"] = 1 };
foreach (var (que, n) in receta)
{
    heladera.TryGetValue(que, out int hay);
    if (hay < n) Console.WriteLine($"{que}: {n - hay}");
}`, 'huevos: 1\nharina: 1', ['Se recorre la receta, no la heladera: el queso ni se mira.', 'TryGetValue deja <code>hay</code> en 0 si la clave no existe: pasa con la harina.', 'Solo se imprime lo que falta. Con la leche, 1 no es menor que 1.'], 'TryGetValue resuelve de una el "no está" y el "hay cero", sin un if aparte.') ] },

cs8: { body: ej('El cajero automático no se apaga cuando te equivocás en la clave: avisa y sigue. Eso es atrapar bien una excepción.', 'El cajero', c`var cajero = new Cajero("1234", 50000);
foreach (var (clave, monto) in new[] { ("0000", 100), ("1234", 90000), ("1234", 20000) })
{
    try { cajero.Extraer(clave, monto); Console.WriteLine($"Retiraste ${"$"}{monto}"); }
    catch (UnauthorizedAccessException) { Console.WriteLine("Clave incorrecta"); }
    catch (InvalidOperationException e) { Console.WriteLine(e.Message); }
    finally { Console.WriteLine("  (te devuelvo la tarjeta)"); }
}

class Cajero
{
    private string clave; private int saldo;
    public Cajero(string clave, int saldo) { this.clave = clave; this.saldo = saldo; }
    public void Extraer(string c, int m)
    {
        if (c != clave) throw new UnauthorizedAccessException();
        if (m > saldo) throw new InvalidOperationException($"Te faltan ${"$"}{m - saldo}");
        saldo -= m;
    }
}`), tasks: [
 cs('Un formulario pide la edad como texto. <code>Formulario.Edad(string texto)</code> devuelve el número, y lanza <code>FormatException</code> con <code>"no es un número"</code> o <code>ArgumentException</code> con <code>"edad imposible"</code> si no está entre 0 y 120.', c`static class Formulario
{
    public static int Edad(string texto)
    {
        return 0;
    }
}`, c`static class Formulario
{
    public static int Edad(string texto)
    {
        if (!int.TryParse(texto, out int n)) throw new FormatException("no es un número");
        if (n < 0 || n > 120) throw new ArgumentException("edad imposible");
        return n;
    }
}`, [['Prueba.E("33")', '"33"'], ['Prueba.E("treinta")', '"FormatException: no es un número"'], ['Prueba.E("-1")', '"ArgumentException: edad imposible"'], ['Prueba.E("120")', '"120"'], ['Prueba.E("121")', '"ArgumentException: edad imposible"']],
 ['Son dos problemas distintos: no es un número, o es un número que no puede ser.', 'Usá TryParse para el primero, y si da false, lanzá <code>new FormatException("…")</code>.', 'Después validá el rango. Los bordes 0 y 120 valen.'], 'Dos excepciones distintas permiten que la pantalla muestre un mensaje distinto para cada error.', { extra: 'static class Prueba { public static string E(string t) { try { return Formulario.Edad(t).ToString(); } catch (Exception e) { return e.GetType().Name + ": " + e.Message; } } }' }),
 pr('Mandás tres mensajes y se corta internet en el segundo. ¿Qué imprime? (en una línea)', c`int enviados = 0;
try
{
    foreach (string m in new[] { "hola", "", "chau" })
    {
        if (m == "") throw new Exception();
        enviados++;
        Console.Write(m + " ");
    }
}
catch { Console.Write("error "); }
Console.Write(enviados);`, 'hola error 1', ['El try está <b>afuera</b> del foreach: abarca todo el recorrido.', 'El primer mensaje sale. El segundo lanza.', 'Al saltar al catch, el foreach se abandona. ¿Se intenta el tercero?'], 'Con el try adentro del foreach, "chau" también se habría enviado. Dónde ponés el try decide qué se pierde.') ] },

cs9: { body: ej('El supermercado inventa una promo por semana. Si cada una es una clase, la caja no se toca nunca.', 'Promos del súper', c`var hoy = new List<IPromo> { new Jubilados(), new SegundaAlMitad() };
foreach (IPromo p in hoy) Console.WriteLine($"{p.Nombre}: {p.Precio(1000, 2)}");

interface IPromo { string Nombre { get; } double Precio(double unidad, int cant); }
class Jubilados : IPromo
{
    public string Nombre => "Jubilados 15%";
    public double Precio(double u, int c) => u * c * 0.85;
}
class SegundaAlMitad : IPromo
{
    public string Nombre => "2da al 50%";
    public double Precio(double u, int c) => u * c - c / 2 * u * 0.5;
}`), tasks: [
 cs('Esta clase hace de todo: calcula la nota final <b>y</b> arma el mensaje para la familia. Separala: <code>Calculadora.Final(int[] notas)</code> devuelve el promedio (double), y <code>Mensajero.Texto(string alumno, double final)</code> devuelve <code>"Ana aprobó con 7.5"</code> o <code>"Ana desaprobó con 4"</code>. Se aprueba con 6.', c`static class Boletin
{
    public static string Informar(string alumno, int[] notas)
    {
        double f = notas.Average();
        return alumno + (f >= 6 ? " aprobó con " : " desaprobó con ") + f;
    }
}`, c`static class Calculadora
{
    public static double Final(int[] notas) => notas.Average();
}
static class Mensajero
{
    public static string Texto(string alumno, double final) => alumno + (final >= 6 ? " aprobó con " : " desaprobó con ") + final;
}
static class Boletin
{
    public static string Informar(string alumno, int[] notas) => Mensajero.Texto(alumno, Calculadora.Final(notas));
}`, [['Calculadora.Final([7, 8])', '7.5'], ['Mensajero.Texto("Ana", 7.5)', '"Ana aprobó con 7.5"'], ['Mensajero.Texto("Leo", 4)', '"Leo desaprobó con 4"'], ['Boletin.Informar("Sol", [6, 6])', '"Sol aprobó con 6"']],
 ['Dos motivos de cambio: cómo se calcula la nota, y cómo se redacta el mensaje.', 'Calculadora solo sabe de números. Mensajero solo sabe de texto.', 'Boletin queda como coordinador: llama a las dos y no hace ninguna cuenta.'], 'Ahora podés cambiar el cálculo a "se descarta la nota más baja" sin tocar el texto, y al revés.'),
 mc('Un delivery cobra por zona con un <code>switch</code> de 12 casos, y cada mes agregan una zona. ¿Qué cambio respeta abierto/cerrado?', ['Que cada zona sea un dato (o una clase) que se agrega sin tocar el cálculo', 'Dividir el switch en dos switch de 6 casos', 'Pasar el switch a una clase static', 'Agregar un default que devuelva 0'], 0, ['El problema: cada zona nueva obliga a abrir el código que ya anda.', '¿Cuál opción permite agregar la zona 13 sin tocar el método que calcula?'], 'Si las zonas solo cambian un número, alcanza con un Dictionary o una tabla en la base. No todo necesita una clase.') ] },

cs10: { body: ej('El control remoto funciona con cualquier marca de pilas: depende del tamaño AA, no de un fabricante. Eso es depender de una abstracción.', 'Avisar que llegó el paquete', c`new Cadete(new WhatsApp()).Entregar("Ana");
new Cadete(new Timbre()).Entregar("Beto");

interface IAviso { void Avisar(string quien); }
class WhatsApp : IAviso { public void Avisar(string q) => Console.WriteLine($"Mensaje a {q}: llegué"); }
class Timbre : IAviso { public void Avisar(string q) => Console.WriteLine($"Riiing en lo de {q}"); }
class Cadete
{
    private readonly IAviso aviso;
    public Cadete(IAviso aviso) { this.aviso = aviso; }   // recibe la abstracción
    public void Entregar(string quien) => aviso.Avisar(quien);
}`), tasks: [
 cs('Una app decide si conviene llevar paraguas. Hoy crea adentro un <code>ServicioReal</code> que consulta internet. Hacé que <code>Paraguas</code> reciba un <code>IClima</code> (con <code>int Lluvia(string ciudad)</code>, un porcentaje), y que <code>Llevar(ciudad)</code> sea true si es 50 o más. Escribí <code>ClimaFijo(int p)</code> para las pruebas.', c`class ServicioReal
{
    public int Lluvia(string ciudad) => new Random().Next(101);   // imposible de probar
}
class Paraguas
{
    private ServicioReal clima = new ServicioReal();
    public bool Llevar(string ciudad) => clima.Lluvia(ciudad) > 50;
}`, c`interface IClima { int Lluvia(string ciudad); }
class ServicioReal : IClima
{
    public int Lluvia(string ciudad) => new Random().Next(101);
}
class ClimaFijo : IClima
{
    private int p;
    public ClimaFijo(int p) { this.p = p; }
    public int Lluvia(string ciudad) => p;
}
class Paraguas
{
    private readonly IClima clima;
    public Paraguas(IClima clima) { this.clima = clima; }
    public bool Llevar(string ciudad) => clima.Lluvia(ciudad) >= 50;
}`, [['new Paraguas(new ClimaFijo(80)).Llevar("Rosario")', 'true'], ['new Paraguas(new ClimaFijo(50)).Llevar("Rosario")', 'true'], ['new Paraguas(new ClimaFijo(49)).Llevar("Rosario")', 'false'], ['new ServicioReal() is IClima', 'true']],
 ['Definí el contrato IClima. Las dos clases, la real y la fija, lo firman.', 'Sacá el <code>new ServicioReal()</code> de Paraguas: que lo reciba por constructor.', 'Ojo con el borde: "50 o más" es <code>>=</code>, y el código original tenía <code>></code>.'], 'Al poder probarlo apareció un error que antes no se podía ver: el caso justo de 50.'),
 mc('Un control remoto universal obliga a todos los aparatos a implementar <code>SubirVolumen()</code>, <code>CambiarCanal()</code> y <code>Temperatura()</code>. El aire acondicionado lanza una excepción en dos. ¿Qué principio se viola?', ['Segregación de interfaces', 'Responsabilidad única', 'Abierto/cerrado', 'Inversión de dependencias'], 0, ['El aire está obligado a prometer cosas que no sabe hacer.', 'La interfaz es demasiado grande.', '¿Qué letra pide interfaces chicas y específicas?'], 'De paso también se rompe Liskov: quien recibe un aparato cree que puede subir el volumen. Partiendo la interfaz se arreglan las dos cosas.') ] },

cs11: { body: ej('Una playlist es una lista enlazada: cada canción sabe cuál sigue. Insertar "poner a continuación" es mover dos flechas, sin correr a nadie.', 'Reproducir a continuación', c`var c3 = new Cancion("Tercera");
var c1 = new Cancion("Primera") { Sigue = c3 };

var nueva = new Cancion("A continuación");
nueva.Sigue = c1.Sigue;   // primero engancho la nueva con el resto
c1.Sigue = nueva;         // y después la anterior con la nueva

for (Cancion x = c1; x != null; x = x.Sigue) Console.WriteLine(x.Titulo);

class Cancion { public string Titulo; public Cancion Sigue; public Cancion(string t) { Titulo = t; } }`), tasks: [
 cs('Una fila de personas en la panadería, como lista enlazada. Escribí <code>Fila.Adelante(Persona primera, string nombre)</code>: cuántas personas hay antes de esa. Si no está en la fila, devolvé -1.', c`class Persona { public string Nombre; public Persona Atras; public Persona(string n, Persona a = null) { Nombre = n; Atras = a; } }

static class Fila
{
    public static int Adelante(Persona primera, string nombre)
    {
        return -1;
    }
}`, c`class Persona { public string Nombre; public Persona Atras; public Persona(string n, Persona a = null) { Nombre = n; Atras = a; } }

static class Fila
{
    public static int Adelante(Persona primera, string nombre)
    {
        int n = 0;
        for (Persona p = primera; p != null; p = p.Atras)
        {
            if (p.Nombre == nombre) return n;
            n++;
        }
        return -1;
    }
}`, [['Fila.Adelante(new Persona("Ana", new Persona("Beto", new Persona("Caro"))), "Caro")', '2'], ['Fila.Adelante(new Persona("Ana", new Persona("Beto")), "Ana")', '0'], ['Fila.Adelante(new Persona("Ana"), "Zoe")', '-1'], ['Fila.Adelante(null, "Ana")', '-1']],
 ['Un contador en 0 y un recorrido: empezá en la primera y avanzá por <code>Atras</code> hasta null.', 'Si la encontraste, devolvé el contador ahí mismo.', 'Si no, sumá 1 y seguí.', 'Si el recorrido terminó, no estaba: -1. La fila vacía (null) entra sola en este caso.'], 'No hace falta un if para la fila vacía: el for directamente no entra.'),
 pr('Tu casa y la de tu hermano comparten el termotanque. ¿Qué imprime?', c`var agua = new Termotanque { Grados = 50 };
Casa mia = new Casa { T = agua, Cuartos = 2 };
Casa tuya = mia;
Casa otra = new Casa { T = agua, Cuartos = 5 };
tuya.Cuartos = 3;
otra.T.Grados = 65;
Console.WriteLine($"{mia.Cuartos} {otra.Cuartos} {mia.T.Grados}");

class Termotanque { public int Grados; }
class Casa { public Termotanque T; public int Cuartos; }`, '3 5 65', ['Contá los <code>new Casa</code>: dos. <code>tuya</code> es otro nombre de la misma casa que <code>mia</code>.', 'Cambiar los cuartos de tuya cambia los de mia.', 'Hay un solo termotanque, y las dos casas lo apuntan.'], 'Las referencias se pueden compartir en cualquier nivel: la casa entera, o solo algo que está adentro.') ] },

cs12: { body: ej('La pila de platos y la fila del súper. En una sale el último; en la otra, el primero.', 'Deshacer en un editor', c`var texto = "";
var historial = new Stack<string>();
void Escribir(string t) { historial.Push(texto); texto += t; }
void Deshacer() { if (historial.Count > 0) texto = historial.Pop(); }

Escribir("Hola"); Escribir(" mundo"); Escribir("!!!");
Deshacer();
Console.WriteLine(texto);
Deshacer();
Console.WriteLine(texto);`), tasks: [
 cs('En la guardia, los urgentes pasan antes, y entre iguales se respeta la llegada. <code>Guardia.Orden(string[] llegan)</code> recibe nombres, y los urgentes terminan en <code>!</code>. Devolvé en qué orden se atienden, sin el signo.', c`static class Guardia
{
    public static List<string> Orden(string[] llegan)
    {
        // ¿cuántas filas hay en realidad?
        return new List<string>();
    }
}`, c`static class Guardia
{
    public static List<string> Orden(string[] llegan)
    {
        var urgentes = new Queue<string>(); var comunes = new Queue<string>();
        foreach (string p in llegan)
            if (p.EndsWith("!")) urgentes.Enqueue(p.TrimEnd('!')); else comunes.Enqueue(p);
        var orden = new List<string>();
        while (urgentes.Count > 0) orden.Add(urgentes.Dequeue());
        while (comunes.Count > 0) orden.Add(comunes.Dequeue());
        return orden;
    }
}`, [['Guardia.Orden(["Ana", "Beto!", "Caro", "Dani!"])', '["Beto", "Dani", "Ana", "Caro"]'], ['Guardia.Orden([])', '[]'], ['Guardia.Orden(["Leo", "Sol"])', '["Leo", "Sol"]']],
 ['Son dos filas: una de urgentes y otra de comunes.', 'Repartí a cada persona en la suya, sacándole el <code>!</code> con TrimEnd.', 'Vaciá primero la de urgentes y después la otra. Cada Queue respeta la llegada sola.'], 'Se llama cola de prioridad. Con una pila en lugar de una cola, el último urgente pasaría primero: sería injusto.'),
 pr('El botón "Atrás" del celular. ¿Qué imprime? (una línea)', c`var atras = new Stack<string>();
string actual = "Inicio";
void Abrir(string p) { atras.Push(actual); actual = p; }
void Volver() { if (atras.Count > 0) actual = atras.Pop(); }

Abrir("Mensajes"); Abrir("Chat"); Volver(); Abrir("Fotos"); Volver(); Volver(); Volver();
Console.WriteLine($"{actual} {atras.Count}");`, 'Inicio 0', ['Abrir guarda la pantalla actual en la pila y pasa a la nueva.', 'Escribí actual y la pila en cada llamada: después de abrir Chat, la pila tiene Inicio y Mensajes.', 'El último Volver encuentra la pila vacía. ¿Qué hace el if?'], 'Sin ese if, el Pop de una pila vacía lanzaría una excepción: es el caso de tocar Atrás en la pantalla de inicio.') ] },

cs13: { body: ej('Un sándwich se arma por pasos (Builder), y cada agregado suma al precio (Decorator).', 'Una hamburguesa con agregados', c`IComida h = new Hamburguesa();
h = new Con(h, "cheddar", 800);
h = new Con(h, "panceta", 1200);
Console.WriteLine($"{h.Nombre()} = ${"$"}{h.Precio()}");

interface IComida { string Nombre(); int Precio(); }
class Hamburguesa : IComida { public string Nombre() => "hamburguesa"; public int Precio() => 7000; }
class Con : IComida
{
    private IComida c; private string que; private int cuanto;
    public Con(IComida c, string que, int cuanto) { this.c = c; this.que = que; this.cuanto = cuanto; }
    public string Nombre() => c.Nombre() + " + " + que;
    public int Precio() => c.Precio() + cuanto;
}`), tasks: [
 cs('Comprás un termómetro importado que solo mide en Fahrenheit. Tu app espera <code>ITermometro</code> con <code>double Celsius()</code>. Escribí el adaptador <code>Adaptador(TermometroUSA t)</code>. Fórmula: (F − 32) × 5 / 9.', c`interface ITermometro { double Celsius(); }
class TermometroUSA   // no se puede modificar
{
    private int f;
    public TermometroUSA(int f) { this.f = f; }
    public int GetFahrenheit() => f;
}
// Adaptador`, c`interface ITermometro { double Celsius(); }
class TermometroUSA   // no se puede modificar
{
    private int f;
    public TermometroUSA(int f) { this.f = f; }
    public int GetFahrenheit() => f;
}
class Adaptador : ITermometro
{
    private TermometroUSA t;
    public Adaptador(TermometroUSA t) { this.t = t; }
    public double Celsius() => (t.GetFahrenheit() - 32) * 5 / 9.0;
}`, [['new Adaptador(new TermometroUSA(212)).Celsius()', '100'], ['new Adaptador(new TermometroUSA(32)).Celsius()', '0'], ['new Adaptador(new TermometroUSA(100)).Celsius()', '37.777778'], ['new Adaptador(new TermometroUSA(50)) is ITermometro', 'true']],
 ['El adaptador <b>cumple</b> lo que tu app espera y <b>tiene</b> adentro lo que compraste.', 'Recibilo por constructor y guardalo.', 'Celsius() le pide los Fahrenheit y convierte. GetFahrenheit devuelve int: cuidado con la división entera.'], 'Con <code>5 / 9</code> entre enteros daría siempre 0. Por eso 9.0.'),
 mc('Un juego necesita un solo control de volumen, y todas las pantallas tienen que ver el mismo valor. ¿Qué patrón va, y qué cuidado hay que tener?', ['Singleton, sin abusar: se vuelve una variable global difícil de probar', 'Builder, porque el volumen tiene muchos valores', 'Composite, porque hay muchas pantallas', 'Adapter, para que cada pantalla lo entienda'], 0, ['Un único objeto, accesible desde todos lados.', 'Eso es cómodo, pero cualquiera lo puede cambiar.'], 'Muchas veces conviene crear un solo objeto y pasarlo por constructor: hay uno solo, y se puede reemplazar en las pruebas.') ] },

cs14: { body: ej('Te suscribís a un canal y te avisa cuando hay algo nuevo. Observer es eso, y el canal no sabe quién sos.', 'Bajó el precio de las zapatillas', c`var zapas = new Producto("Zapatillas", 90000);
zapas.Avisarme(p => Console.WriteLine($"Ana: ¡bajaron a ${"$"}{p}!"));
zapas.Avisarme(p => { if (p < 70000) Console.WriteLine("Beto: ¡compro!"); });
zapas.Precio = 80000;
zapas.Precio = 95000;   // subió: no avisa
zapas.Precio = 65000;

class Producto
{
    private int precio; private List<Action<int>> interesados = new();
    public Producto(string n, int p) { precio = p; }
    public void Avisarme(Action<int> a) => interesados.Add(a);
    public int Precio
    {
        set { bool bajo = value < precio; precio = value; if (bajo) foreach (var a in interesados) a(value); }
    }
}`), tasks: [
 cs('El GPS calcula el viaje según lo que elijas, y podés cambiar <b>en camino</b>. Hacé <code>IRuta</code> con <code>int Minutos(int km)</code>; <code>Rapida</code> (1 minuto por km) y <code>SinPeajes</code> (2 minutos por km); y <code>Gps</code>, que recibe una ruta en el constructor, permite cambiarla con <code>Cambiar(IRuta r)</code> y tiene <code>Estimar(int km)</code>.', c`// IRuta, Rapida, SinPeajes y Gps`, c`interface IRuta { int Minutos(int km); }
class Rapida : IRuta { public int Minutos(int km) => km; }
class SinPeajes : IRuta { public int Minutos(int km) => 2 * km; }
class Gps
{
    private IRuta ruta;
    public Gps(IRuta ruta) { this.ruta = ruta; }
    public void Cambiar(IRuta r) { ruta = r; }
    public int Estimar(int km) => ruta.Minutos(km);
}`, [['new Gps(new Rapida()).Estimar(60)', '60'], ['new Gps(new SinPeajes()).Estimar(60)', '120'], ['Prueba.Cambio(30)', '[30, 60]']],
 ['Es Strategy: el algoritmo es un objeto que se reemplaza.', 'Gps guarda un <code>IRuta</code>, nunca una clase concreta.', 'Cambiar solo pisa el campo. Estimar le pasa el trabajo a la ruta actual.'], 'El campo no puede ser readonly, porque se cambia en camino. En inyección de dependencias sí lo era.', { extra: 'static class Prueba { public static int[] Cambio(int km) { var g = new Gps(new Rapida()); int a = g.Estimar(km); g.Cambiar(new SinPeajes()); return [a, g.Estimar(km)]; } }' }),
 mc('Llamás a la empresa de internet: te atiende un bot, si no puede pasa a un operador, y si tampoco puede, a un técnico. ¿Qué patrón es?', ['Chain of Responsibility', 'Observer', 'Strategy', 'Template Method'], 0, ['El pedido va pasando de uno a otro hasta que alguien lo resuelve.', 'En Observer se enteran <b>todos</b>. Acá lo resuelve uno.', 'Cada eslabón solo conoce al siguiente.'], 'Es el mismo dibujo que una lista enlazada.') ] },

cs15: { body: ej('Un proyecto real junta todo. Este mini préstamo de libros usa clase, colección, excepción y reporte, igual que el kiosco.', 'Préstamos entre amigos', c`var b = new Biblioteca();
b.Agregar("Rayuela"); b.Agregar("Ficciones");
b.Prestar("Rayuela", "Ana");
try { b.Prestar("Rayuela", "Beto"); } catch (InvalidOperationException e) { Console.WriteLine(e.Message); }
Console.WriteLine(b.Reporte());

class Biblioteca
{
    private Dictionary<string, string> libros = new();   // libro -> quién lo tiene (null: está en casa)
    public void Agregar(string l) => libros[l] = null;
    public void Prestar(string l, string a)
    {
        if (libros[l] != null) throw new InvalidOperationException($"{l} lo tiene {libros[l]}");
        libros[l] = a;
    }
    public string Reporte() => string.Join("\n", libros.Select(x => $"{x.Key}: {x.Value ?? "en casa"}"));
}`), tasks: [
 cs('Una app de hábitos. <code>Habito(string nombre)</code> con <code>Marcar(int dia)</code> y <code>MejorRacha()</code>: la mayor cantidad de días <b>seguidos</b>. Los días pueden venir desordenados y repetidos.', c`class Habito
{
    public Habito(string nombre) { }
    // Marcar y MejorRacha
}`, c`class Habito
{
    private string nombre;
    private SortedSet<int> dias = new SortedSet<int>();
    public Habito(string nombre) { this.nombre = nombre; }
    public void Marcar(int dia) { dias.Add(dia); }
    public int MejorRacha()
    {
        int mejor = 0, racha = 0, anterior = int.MinValue;
        foreach (int d in dias)
        {
            racha = d == anterior + 1 ? racha + 1 : 1;
            mejor = Math.Max(mejor, racha);
            anterior = d;
        }
        return mejor;
    }
}`, [['Prueba.R(1, 2, 3, 7, 8)', '3'], ['Prueba.R(5, 3, 4, 4, 9)', '3'], ['Prueba.R()', '0'], ['Prueba.R(10)', '1'], ['Prueba.R(1, 3, 4, 5, 6)', '4']],
 ['Guardá los días en algo que no repita y que se pueda recorrer en orden: SortedSet, o HashSet más OrderBy.', 'Recorré recordando el día anterior.', 'Si el día es justo el siguiente, la racha crece. Si no, vuelve a 1.', 'Después de cada día, quedate con el máximo entre la mejor y la actual.'], 'Elegir bien la colección resolvió dos problemas (repetidos y orden) antes de empezar a pensar.', { extra: 'static class Prueba { public static int R(params int[] ds) { var h = new Habito("leer"); foreach (int d in ds) h.Marcar(d); return h.MejorRacha(); } }' }),
 cs('Dividir gastos entre amigos. <code>Cuentas.Saldar(string[] quien, int[] puso)</code> devuelve, por persona y en el mismo orden, cuánto le <b>deben</b> (positivo) o cuánto <b>debe</b> (negativo), si todos ponen lo mismo.', c`static class Cuentas
{
    public static List<string> Saldar(string[] quien, int[] puso)
    {
        // formato: "Ana: 300" o "Beto: -300"
        return new List<string>();
    }
}`, c`static class Cuentas
{
    public static List<string> Saldar(string[] quien, int[] puso)
    {
        var r = new List<string>();
        if (quien.Length == 0) return r;
        int parte = puso.Sum() / quien.Length;
        for (int i = 0; i < quien.Length; i++) r.Add($"{quien[i]}: {puso[i] - parte}");
        return r;
    }
}`, [['Cuentas.Saldar(["Ana", "Beto"], [1000, 400])', '["Ana: 300", "Beto: -300"]'], ['Cuentas.Saldar(["A", "B", "C"], [900, 0, 0])', '["A: 600", "B: -300", "C: -300"]'], ['Cuentas.Saldar([], [])', '[]']],
 ['A cada uno le toca el total dividido por la cantidad de personas.', 'El saldo es lo que puso menos lo que le tocaba.', 'Sin personas hay que cortar antes: si no, dividís por cero.', 'Necesitás el índice para unir los dos arreglos: va un for, no un foreach.'], 'Los saldos siempre suman 0 (salvo el redondeo): es una buena forma de comprobar que está bien.') ] },

// ---------- Base de Datos ----------
bd1: { body: ejs('Tus gastos también son una tabla. Esta base, <b>Mi casa</b>, la vas a usar en los problemas cotidianos.', 'Los gastos de diciembre', 'casa', c`SELECT fecha, detalle, monto
FROM gastos
WHERE fecha >= '2026-12-01'
ORDER BY fecha;`), tasks: [
 sql('casa', 'Mostrá <code>detalle</code> y <code>monto</code> de los gastos de <b>más de 20000</b>, del más caro al más barato.', 'SELECT \nFROM gastos\n', 'SELECT detalle, monto\nFROM gastos\nWHERE monto > 20000\nORDER BY monto DESC;', ['Todo sale de una sola tabla: gastos.', '"Más de" no incluye el 20000: es <code>></code>.', 'Del más caro al más barato: ORDER BY monto <b>DESC</b>.'], 'Esta consulta es la pantalla "gastos grandes" de cualquier app de finanzas.', { ordered: true }),
 mc('Tenés los cumpleaños de tus amigos en un papel, en el celular y en una planilla. Uno cambió de fecha y lo corregiste en un solo lugar. ¿Qué problema de los que resuelve un DBMS es?', ['Inconsistencia por datos repetidos', 'Falta de atomicidad', 'Falta de un índice', 'Independencia física'], 0, ['El mismo dato está guardado tres veces.', 'Ahora hay dos fechas distintas para la misma persona. ¿Cuál vale?'], 'Un dato, un lugar. Es la misma idea que después se vuelve normalización.') ] },

bd2: { body: ejs('¿Qué servicios me falta pagar y vencen primero?', 'Las cuentas de la casa', 'casa', c`SELECT nombre, vence, COALESCE(importe, 0) AS importe
FROM servicios
WHERE NOT pagado
ORDER BY vence;`), tasks: [
 sql('casa', 'La factura del celular todavía no llegó: su importe es NULL. Mostrá el <code>nombre</code> de los servicios <b>sin importe</b> cargado.', 'SELECT nombre\nFROM servicios\n', 'SELECT nombre\nFROM servicios\nWHERE importe IS NULL;', ['NULL significa que no se sabe.', 'Con <code>= NULL</code> no vuelve nada, nunca.', 'Hay un operador especial: <code>IS NULL</code>.'], 'NULL no es 0: si fuera 0, creerías que este mes no pagás el celular.'),
 val('casa', '¿Cuántos gastos devuelve?', c`SELECT COUNT(*) FROM gastos
WHERE rubro <> 'Comida';`, '4', ['Hay 10 gastos. Abrí la tabla y sacá los de Comida.', 'El Regalo no tiene rubro: <code>NULL &lt;> \'Comida\'</code> da desconocido.', 'Lo desconocido no pasa.'], 'Si querías incluir el regalo: <code>WHERE rubro IS DISTINCT FROM \'Comida\'</code>.') ] },

bd3: { body: ejs('El gráfico de torta de tu app del banco empieza con un GROUP BY.', '¿En qué rubro gasto más?', 'casa', c`SELECT COALESCE(rubro, 'Sin rubro') AS rubro, COUNT(*) AS veces, SUM(monto) AS total
FROM gastos
GROUP BY rubro
ORDER BY total DESC;`), tasks: [
 sql('casa', 'Mostrá cada <code>rubro</code> (sin contar los que no tienen) con el <code>total</code> gastado, solo de los que suman <b>más de 40000</b>.', 'SELECT rubro, \nFROM gastos\n', 'SELECT rubro, SUM(monto) AS total\nFROM gastos\nWHERE rubro IS NOT NULL\nGROUP BY rubro\nHAVING SUM(monto) > 40000;', ['Hay dos filtros: uno habla de cada gasto (tiene rubro) y otro del grupo (suma más de 40000).', 'El primero va en WHERE y el segundo en HAVING.', 'Agrupá por rubro y sumá el monto.'], 'Con solo WHERE monto > 40000 perderías los rubros que suman mucho con gastos chicos: los que más engañan.'),
 val('casa', '¿Qué número devuelve? Son los rubros distintos que usó Ana (id 1).', c`SELECT COUNT(DISTINCT rubro) FROM gastos WHERE id_persona = 1;`, '2', ['Buscá los gastos de la persona 1: son cuatro.', 'Comida aparece dos veces: con DISTINCT cuenta una.', '¿El NULL del regalo cuenta?'], 'COUNT de una columna nunca cuenta los NULL, tenga DISTINCT o no.') ] },

bd4: { body: ejs('¿Cuánto puso cada uno? Dani todavía no gastó nada, y tiene que aparecer igual.', 'Quién puso cuánto', 'casa', c`SELECT p.nombre, COALESCE(SUM(g.monto), 0) AS puso
FROM personas p
LEFT JOIN gastos g ON g.id_persona = p.id
GROUP BY p.id, p.nombre
ORDER BY puso DESC;`), tasks: [
 sql('casa', 'Mostrá <code>nombre</code> de quien vive en la casa y <code>detalle</code> de cada gasto de <b>Comida</b>, ordenado por nombre y detalle.', 'SELECT p.nombre, g.detalle\nFROM \n', "SELECT p.nombre, g.detalle\nFROM personas p\nJOIN gastos g ON g.id_persona = p.id\nWHERE g.rubro = 'Comida'\nORDER BY p.nombre, g.detalle;", ['El nombre está en personas y el detalle en gastos: hace falta un JOIN.', 'Se unen por <code>g.id_persona = p.id</code>.', 'Solo interesan los que compraron comida: va JOIN común, no LEFT.'], 'Dani no aparece, y está bien: acá se piden gastos, no personas.', { ordered: true }),
 sql('casa', '¿Quién no puso ni un peso en <b>diciembre de 2026</b>? Mostrá su <code>nombre</code>.', 'SELECT p.nombre\nFROM personas p\n', "SELECT p.nombre\nFROM personas p\nLEFT JOIN gastos g ON g.id_persona = p.id AND g.fecha >= '2026-12-01' AND g.fecha < '2027-01-01'\nWHERE g.id IS NULL;", ['Partí de personas con LEFT JOIN: tienen que poder aparecer los que no gastaron.', 'La condición de la fecha va en el <b>ON</b>: "emparejá solo con los gastos de diciembre".', 'Quedate con los que no encontraron pareja: <code>g.id IS NULL</code>.', 'Si ponés la fecha en el WHERE, borrás justamente a los que buscás.'], 'También sale con NOT EXISTS. Usar "menor que el 1 de enero" evita pensar cuántos días tiene el mes.') ] },

bd5: { body: ejs('¿Qué gastos estuvieron por encima de lo normal?', 'Gastos arriba del promedio', 'casa', c`SELECT detalle, monto
FROM gastos
WHERE monto > (SELECT AVG(monto) FROM gastos)
ORDER BY monto DESC;`), tasks: [
 sql('casa', 'Mostrá <code>nombre</code> y <code>detalle</code> del gasto <b>más grande de cada persona</b>.', 'SELECT p.nombre, g.detalle\nFROM personas p\nJOIN gastos g ON g.id_persona = p.id\n', 'SELECT p.nombre, g.detalle\nFROM personas p\nJOIN gastos g ON g.id_persona = p.id\nWHERE g.monto = (SELECT MAX(x.monto) FROM gastos x WHERE x.id_persona = p.id);', ['Uní personas con gastos: una fila por gasto.', 'De todas, quedate con la que tiene el monto máximo <b>de esa persona</b>.', 'La subconsulta tiene que mirar a la persona de afuera: <code>WHERE x.id_persona = p.id</code>.'], 'Sin esa condición, compararías a todos con el gasto más grande de la casa, y aparecería uno solo.'),
 val('casa', '¿Cuántas filas devuelve?', c`SELECT nombre FROM personas
UNION ALL
SELECT nombre FROM personas WHERE id IN (SELECT id_persona FROM gastos);`, '7', ['La primera parte da las 4 personas.', 'La segunda, las que tienen algún gasto.', 'UNION ALL <b>no</b> saca los repetidos: sumá las dos.'], 'Con UNION, sin ALL, serían 4.', { filas: true }) ] },

bd6: { body: ejs('Llegó la factura del celular y la pagaste. En una base, eso es un UPDATE.', 'Pagar una cuenta', 'casa', c`UPDATE servicios
SET importe = 24000, pagado = TRUE
WHERE nombre = 'Celular';

SELECT nombre, importe, pagado FROM servicios ORDER BY id;`), tasks: [
 sql('casa', 'Agregá a <b>Eva</b> (id 5) a la casa, y cargale un gasto: id 100, fecha 2026-12-21, rubro Comida, detalle Heladería, monto 9000.', '', "INSERT INTO personas (id, nombre) VALUES (5, 'Eva');\nINSERT INTO gastos (id, id_persona, fecha, rubro, detalle, monto) VALUES (100, 5, '2026-12-21', 'Comida', 'Heladería', 9000);", ['Son dos INSERT, uno por tabla.', 'El orden importa: el gasto apunta a la persona, así que ella tiene que existir antes.', 'Escribí los nombres de las columnas: se entiende mejor y no depende del orden de la tabla.'], 'Al revés, la clave foránea lo rechaza: "Key (id_persona)=(5) is not present".', { probe: ['SELECT * FROM personas ORDER BY id', 'SELECT * FROM gastos ORDER BY id'] }),
 sql('casa', 'Subió todo: aumentá un <b>20%</b> el importe de los servicios <b>no pagados</b>.', 'UPDATE servicios\n', 'UPDATE servicios\nSET importe = importe * 1.20\nWHERE NOT pagado;', ['Primero escribí el WHERE. Sin él, cambiarías también lo que ya pagaste.', 'Subir 20% es multiplicar por 1.20.', '¿Qué pasa con el celular, que es NULL? NULL × 1.20 sigue siendo NULL, y está bien.'], 'pagado ya es verdadero o falso: no hace falta escribir = FALSE.', { probe: ['SELECT id, importe, pagado FROM servicios ORDER BY id'] }) ] },

bd7: { body: ejs('Modelar turnos: una persona puede tener muchos turnos, y nadie puede sacar dos a la misma hora con el mismo profesional.', 'Agenda de turnos', 'vacia', c`CREATE TABLE turno (
  id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  profesional TEXT NOT NULL,
  cuando TIMESTAMP NOT NULL,
  paciente TEXT NOT NULL,
  UNIQUE (profesional, cuando)
);
INSERT INTO turno (profesional, cuando, paciente) VALUES ('Dra. Gómez', '2026-12-22 10:00', 'Ana');
INSERT INTO turno (profesional, cuando, paciente) VALUES ('Dr. Paz', '2026-12-22 10:00', 'Beto');
SELECT * FROM turno;`), tasks: [
 sql('vacia', 'Un gimnasio: <code>socio(id INT PK, nombre obligatorio)</code> y <code>clase(id INT PK, nombre obligatorio)</code>. Un socio va a muchas clases y cada clase tiene muchos socios. Creá las tres tablas; la del medio se llama <code>reserva(id_socio, id_clase)</code>, y no se puede reservar dos veces lo mismo.', '', 'CREATE TABLE socio (id INT PRIMARY KEY, nombre VARCHAR(50) NOT NULL);\nCREATE TABLE clase (id INT PRIMARY KEY, nombre VARCHAR(50) NOT NULL);\nCREATE TABLE reserva (\n  id_socio INT REFERENCES socio,\n  id_clase INT REFERENCES clase,\n  PRIMARY KEY (id_socio, id_clase)\n);', ['"Muchos a muchos" siempre necesita una tabla en el medio.', 'Cada columna de reserva es una clave foránea a una de las otras dos.', 'La pareja no se repite: <code>PRIMARY KEY (id_socio, id_clase)</code>.'], 'Una lista de clases adentro de socio, como texto separado por comas, rompería la primera forma normal.', { probe: ["INSERT INTO socio VALUES (1, 'Ana'), (2, 'Beto')", "INSERT INTO clase VALUES (1, 'Spinning')", 'INSERT INTO reserva VALUES (1, 1), (2, 1)', 'INSERT INTO reserva VALUES (1, 1)', 'INSERT INTO reserva VALUES (9, 1)', 'INSERT INTO socio VALUES (3, NULL)', 'SELECT * FROM reserva ORDER BY 1, 2'] }),
 mc('¿Cuál es la mejor clave primaria para la tabla de personas de un consultorio?', ['Un id propio, y el DNI como UNIQUE', 'El nombre y el apellido', 'El teléfono', 'La fecha de nacimiento'], 0, ['Tiene que ser distinta para todos y no cambiar nunca.', 'Hay homónimos, y los teléfonos cambian.', 'El DNI no se repite, pero un turista puede no tener, o se puede cargar mal y hay que corregirlo.'], 'Si el DNI fuera la clave y hubiera que corregirlo, habría que cambiarlo también en todas las tablas que lo referencian.') ] },

bd8: { body: ejs('Una planilla de deliverys con todo junto. El teléfono de la pizzería está escrito tres veces: si cambia, hay que acordarse de todas.', 'La planilla que se contradice', 'vacia', c`CREATE TABLE planilla (nro INT, local TEXT, tel TEXT, plato TEXT);
INSERT INTO planilla VALUES (1, 'La Nonna', '4444-1111', 'Muzza'), (2, 'La Nonna', '4444-1111', 'Fugazza'), (3, 'Wok', '4444-2222', 'Fideos');
UPDATE planilla SET tel = '4444-9999' WHERE nro = 1;   -- me olvidé de la 2

SELECT local, COUNT(DISTINCT tel) AS telefonos FROM planilla GROUP BY local;`), tasks: [
 mc('Planilla del auto: <code>carga(nro, patente, modelo, litros)</code>, con clave <code>nro</code>. La patente determina el modelo. ¿Qué forma normal falla, y cómo se arregla?', ['3FN: modelo va a una tabla auto(patente, modelo)', '1FN: hay que separar los litros', '2FN: hay que agregar modelo a la clave', 'Ninguna: está bien así'], 0, ['Buscá la flecha que no sale de la clave: patente → modelo.', 'La clave es una sola columna: no puede haber dependencias parciales.', 'nro → patente → modelo: es una cadena.'], 'Con la tabla auto, el modelo se escribe una sola vez por auto.'),
 sql('vacia', 'La <code>planilla(nro, local, tel, plato)</code> ya existe. Creá a partir de ella <code>locales(local, tel)</code>, sin repetidos, y <code>pedidos(nro, local, plato)</code>.', 'CREATE TABLE locales AS\n', 'CREATE TABLE locales AS SELECT DISTINCT local, tel FROM planilla;\nCREATE TABLE pedidos AS SELECT nro, local, plato FROM planilla;', ['La flecha es local → tel: esas dos columnas van juntas a su tabla.', '<code>SELECT DISTINCT</code> deja una fila por local.', 'En pedidos queda el nombre del local, que sirve para volver a unirlas.'], 'Un JOIN por local reconstruye la planilla original: no se perdió nada.', { antes: "CREATE TABLE planilla (nro INT PRIMARY KEY, local TEXT, tel TEXT, plato TEXT); INSERT INTO planilla VALUES (1,'La Nonna','4444-1111','Muzza'),(2,'La Nonna','4444-1111','Fugazza'),(3,'Wok','4444-2222','Fideos');", probe: ['SELECT local, tel FROM locales ORDER BY 1', 'SELECT nro, local, plato FROM pedidos ORDER BY 1'] }) ] },

bd9: { body: ejs('Una transferencia son dos cambios: sale de una cuenta y entra en otra. Si se corta la luz en el medio, no puede quedar solo la mitad.', 'Transferir plata', 'vacia', c`CREATE TABLE cuenta (nombre TEXT PRIMARY KEY, saldo INT CHECK (saldo >= 0));
INSERT INTO cuenta VALUES ('Ana', 1000), ('Beto', 200);

BEGIN;
UPDATE cuenta SET saldo = saldo - 300 WHERE nombre = 'Ana';
UPDATE cuenta SET saldo = saldo + 300 WHERE nombre = 'Beto';
COMMIT;

SELECT * FROM cuenta ORDER BY nombre;`), tasks: [
 sql('casa', 'Beto (id 2) paga el <b>Gas</b> (servicio 2). En una sola transacción: marcá el servicio como pagado y registrá el gasto con id 50, fecha 2026-12-15, rubro Servicios, detalle Gas y el <b>importe que figura en servicios</b>.', 'BEGIN;\n\nCOMMIT;', "BEGIN;\nUPDATE servicios SET pagado = TRUE WHERE id = 2;\nINSERT INTO gastos (id, id_persona, fecha, rubro, detalle, monto)\nSELECT 50, 2, '2026-12-15', 'Servicios', 'Gas', importe FROM servicios WHERE id = 2;\nCOMMIT;", ['Son dos cambios que van juntos: entre BEGIN y COMMIT.', 'UPDATE del servicio 2.', 'Para copiar el importe sin escribirlo a mano: <code>INSERT INTO gastos (…) SELECT 50, 2, …, importe FROM servicios WHERE id = 2;</code>'], 'Si el INSERT fallara, el servicio tampoco quedaría como pagado. Eso es la atomicidad.', { probe: ['SELECT id, pagado FROM servicios ORDER BY id', 'SELECT * FROM gastos WHERE id = 50'], need: [['\\bBEGIN\\b|START\\s+TRANSACTION', 'Falta abrir la transacción con BEGIN.'], ['\\bCOMMIT\\b', 'Falta confirmar con COMMIT.']] }),
 mc('Dos personas compran la <b>última</b> entrada del recital al mismo tiempo. El programa lee "queda 1" y después resta. ¿Qué lo resuelve mejor?', ["UPDATE entradas SET libres = libres - 1 WHERE id = 7 AND libres > 0, y mirar si cambió una fila", 'Leer dos veces antes de restar', 'Usar READ UNCOMMITTED para ir más rápido', 'Poner un índice en libres'], 0, ['El problema está entre leer y escribir: en ese rato, el otro también leyó 1.', 'Conviene preguntar y restar en <b>un solo paso</b>.', 'El segundo UPDATE espera al primero, vuelve a mirar la condición, y ya no se cumple.'], 'Si cambió 0 filas, se agotó. También sirve SELECT … FOR UPDATE.') ] },

bd10: { body: ejs('Una función con nombre propio evita repetir la misma cuenta en diez consultas.', '¿Cuánto gastó cada uno?', 'casa', c`CREATE FUNCTION gastado(p_persona INT) RETURNS NUMERIC AS $$
BEGIN
  RETURN (SELECT COALESCE(SUM(monto), 0) FROM gastos WHERE id_persona = p_persona);
END; $$ LANGUAGE plpgsql;

SELECT nombre, gastado(id) FROM personas ORDER BY id;`), tasks: [
 sql('casa', 'Escribí <code>por_pagar(p_hasta DATE) RETURNS NUMERIC</code>: la suma de los importes de los servicios no pagados que vencen <b>hasta</b> esa fecha inclusive. Si no hay ninguno, 0.', 'CREATE FUNCTION por_pagar(p_hasta DATE) RETURNS NUMERIC AS $$\nBEGIN\n\nEND; $$ LANGUAGE plpgsql;', 'CREATE FUNCTION por_pagar(p_hasta DATE) RETURNS NUMERIC AS $$\nBEGIN\n  RETURN (SELECT COALESCE(SUM(importe), 0) FROM servicios WHERE NOT pagado AND vence <= p_hasta);\nEND; $$ LANGUAGE plpgsql;', ['Adentro hay una sola consulta, devuelta con RETURN ( … ).', 'Dos condiciones: no pagado, y vence menor o igual a la fecha.', 'SUM sin filas da NULL: envolvelo en COALESCE(…, 0).'], 'Ahora la app puede mostrar "Hasta el viernes tenés que pagar…" con una sola llamada.', { probe: ["SELECT por_pagar('2026-12-15')", "SELECT por_pagar('2026-12-31')", "SELECT por_pagar('2026-01-01')"] }),
 sql('casa', 'Creá un trigger sobre <code>gastos</code> que <b>rechace</b> los montos de 0 o negativos, con una excepción.', '', "CREATE FUNCTION monto_ok() RETURNS trigger AS $$\nBEGIN\n  IF NEW.monto <= 0 THEN RAISE EXCEPTION 'El monto tiene que ser mayor que 0'; END IF;\n  RETURN NEW;\nEND; $$ LANGUAGE plpgsql;\nCREATE TRIGGER t_monto BEFORE INSERT OR UPDATE ON gastos FOR EACH ROW EXECUTE FUNCTION monto_ok();", ['Una función que devuelve trigger, y el trigger que la llama.', 'La función mira <code>NEW.monto</code>, y si no sirve, RAISE EXCEPTION.', 'No te olvides de <code>RETURN NEW;</code> para los que están bien.', 'Alguien también podría <b>modificar</b> un gasto a negativo: BEFORE INSERT <b>OR UPDATE</b>.'], 'Para algo tan simple alcanza con CHECK (monto > 0). Los triggers se justifican cuando la regla mira otras tablas o el valor anterior.', { probe: ["INSERT INTO gastos VALUES (200, 1, '2026-12-20', 'Comida', 'Ok', 100)", "INSERT INTO gastos VALUES (201, 1, '2026-12-20', 'Comida', 'Mal', 0)", 'UPDATE gastos SET monto = -5 WHERE id = 1', 'SELECT id, monto FROM gastos WHERE id IN (1, 200) ORDER BY id'] }) ] },

bd11: { body: ejs('Buscar en el índice de un libro o hoja por hoja: el EXPLAIN te dice cuál de las dos está haciendo la base.', 'Con y sin índice', 'vacia', c`CREATE TABLE contacto AS SELECT g AS id, 'persona' || g AS nombre FROM generate_series(1, 20000) g;
ANALYZE contacto;
EXPLAIN SELECT * FROM contacto WHERE nombre = 'persona777';
CREATE INDEX idx_contacto_nombre ON contacto (nombre);
EXPLAIN SELECT * FROM contacto WHERE nombre = 'persona777';`), tasks: [
 sql('vacia', 'Un chat guarda <code>mensaje(id, chat, enviado, texto)</code> con 40.000 filas. La pantalla pide los mensajes de <b>un chat desde una fecha</b>. Creá <b>un solo índice</b> que sirva para las dos condiciones.', '', 'CREATE INDEX idx_mensaje_chat ON mensaje (chat, enviado);', ['La consulta filtra por dos columnas: chat, con igual, y enviado, con mayor.', 'Un índice puede tener varias columnas, y el <b>orden</b> importa.', 'Primero la que se busca por igualdad y después la del rango.'], 'Es como una guía ordenada por apellido y después por nombre: encontrás el chat, y adentro ya están por fecha.', { antes: "CREATE TABLE mensaje AS SELECT g AS id, (g * 7919) % 800 AS chat, TIMESTAMP '2026-01-01' + g * INTERVAL '10 minutes' AS enviado, 'hola' AS texto FROM generate_series(1, 40000) g; ANALYZE mensaje;", plan: { sql: "EXPLAIN SELECT * FROM mensaje WHERE chat = 5 AND enviado > '2026-06-01'", no: 'Seq Scan', msg: 'La consulta todavía hace Seq Scan.' }, need: [['\\(\\s*chat\\s*,\\s*enviado', 'Incluí las dos columnas, primero chat y después enviado.']] }),
 mc('La agenda del celular tarda en guardar cada contacto nuevo desde que le agregaron 9 índices "por las dudas". ¿Por qué?', ['Cada INSERT tiene que actualizar también los 9 índices', 'Los índices ocupan memoria del celular y nada más', 'Los índices solo funcionan con números', 'Porque falta el décimo índice'], 0, ['Un índice acelera las búsquedas. ¿Es gratis?', 'Es una copia ordenada, y hay que mantenerla al día en cada cambio.'], 'Se indexa lo que se busca seguido. Un índice que nadie usa solo frena.') ] },

bd12: { body: ejs('Para cerrar: el resumen del mes de la casa, con quién le debe a quién.', 'El resumen del mes', 'casa', c`WITH noviembre AS (
  SELECT id_persona, SUM(monto) AS puso
  FROM gastos WHERE fecha BETWEEN '2026-11-01' AND '2026-11-30'
  GROUP BY id_persona
), parte AS (
  SELECT (SELECT SUM(puso) FROM noviembre) / (SELECT COUNT(*) FROM personas) AS toca
)
SELECT p.nombre, COALESCE(n.puso, 0) AS puso, ROUND(COALESCE(n.puso, 0) - parte.toca, 2) AS saldo
FROM personas p CROSS JOIN parte
LEFT JOIN noviembre n ON n.id_persona = p.id
ORDER BY saldo DESC;`), tasks: [
 sql('casa', 'Compará los meses: mostrá <code>mes</code> (texto "2026-11"), <code>total</code> gastado y <code>gastos</code> (cuántos fueron), en orden.', 'SELECT to_char(fecha, \'YYYY-MM\') AS mes, \nFROM gastos\n', "SELECT to_char(fecha, 'YYYY-MM') AS mes, SUM(monto) AS total, COUNT(*) AS gastos\nFROM gastos\nGROUP BY to_char(fecha, 'YYYY-MM')\nORDER BY mes;", ['Convertí la fecha en su mes con <code>to_char(fecha, \'YYYY-MM\')</code>.', 'Agrupá por <b>esa misma expresión</b>.', 'Sumá, contá y ordená.'], 'PostgreSQL también acepta GROUP BY 1, que significa "por la primera columna del SELECT".', { ordered: true }),
 sql('casa', '¿En qué rubros gastaron <b>todos los que gastaron algo</b>? Mostrá el <code>rubro</code>. (Pista: compará cuántas personas distintas hay en el rubro con cuántas hay en total.)', 'SELECT rubro\nFROM gastos\n', 'SELECT rubro\nFROM gastos\nWHERE rubro IS NOT NULL\nGROUP BY rubro\nHAVING COUNT(DISTINCT id_persona) = (SELECT COUNT(DISTINCT id_persona) FROM gastos);', ['Agrupá por rubro y contá las personas <b>distintas</b> de cada uno.', 'Aparte, con una subconsulta: cuántas personas distintas gastaron algo en total.', 'Quedate con los grupos donde los dos números son iguales.'], 'Se llama división relacional: "los que cumplen con todos". Es la versión general de "compraron todo".') ] },
};
