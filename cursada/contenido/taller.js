// Proyectos guiados: se tipean línea por línea. {V} se reemplaza por la versión de .NET instalada.
// paso: { archivo, lang, titulo, tema, intro, partes:[[explicación, código], ...], cierre }
const c = String.raw;

export const APP = {
 id: 'app', carpeta: 'MiKiosco', titulo: 'Tu aplicación: Mi Kiosco',
 intro: 'Una aplicación web de verdad, con su base de datos: productos, ventas, promos y ranking. Usa todo lo que aprendiste, y al final se ejecuta y queda guardada en tu PC.',
 pasos: [
 { archivo: 'esquema.sql', lang: 'sql', titulo: 'La base de datos', tema: 'Base de Datos I', intro: 'Empezamos por los datos: si las tablas están bien pensadas, el resto sale solo. Usamos <b>SQLite</b>, una base que vive en un archivo. El SQL es casi igual al de PostgreSQL.', partes: [
  ['La tabla de productos. <code>IF NOT EXISTS</code> permite correr este archivo cada vez que arranca la app sin que falle. Las restricciones son la última defensa: aunque el código tenga un error, la base no acepta un precio en 0 ni un stock negativo.', c`CREATE TABLE IF NOT EXISTS productos (
  id INTEGER PRIMARY KEY,
  nombre TEXT NOT NULL UNIQUE,
  precio INTEGER NOT NULL CHECK (precio > 0),
  stock INTEGER NOT NULL CHECK (stock >= 0)
);`],
  ['La tabla de ventas apunta a productos con una <b>clave foránea</b>. Guardamos el <code>total</code> cobrado, porque el precio del producto puede cambiar mañana y la venta de hoy no.', c`CREATE TABLE IF NOT EXISTS ventas (
  id INTEGER PRIMARY KEY,
  id_producto INTEGER NOT NULL REFERENCES productos,
  cantidad INTEGER NOT NULL CHECK (cantidad > 0),
  total INTEGER NOT NULL,
  fecha TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);`],
  ['Datos para arrancar. <code>OR IGNORE</code> saltea los que ya existen: como <code>nombre</code> es UNIQUE, no se duplican cada vez que abrís la app.', c`INSERT OR IGNORE INTO productos (nombre, precio, stock) VALUES
  ('Alfajor', 900, 20),
  ('Gaseosa', 1500, 8),
  ('Chicle', 300, 50);`]], cierre: 'Dos tablas en 3FN: nada repetido, y las reglas puestas en la base.' },

 { archivo: 'Producto.cs', lang: 'cs', titulo: 'El producto', tema: 'POO y excepciones', intro: 'Una clase que se cuida sola: nadie puede dejar un producto en un estado imposible.', partes: [
  ['Una excepción propia, para distinguir "te equivocaste en los datos" de "se rompió algo". Hereda de <code>Exception</code> y le pasa el mensaje a la madre.', c`public class ReglaException : Exception
{
    public ReglaException(string mensaje) : base(mensaje) { }
}`],
  ['Las propiedades. Todas se leen desde afuera, pero <code>Stock</code> solo se modifica desde adentro (<code>private set</code>).', c`public class Producto
{
    public int Id { get; }
    public string Nombre { get; }
    public int Precio { get; }
    public int Stock { get; private set; }`],
  ['El constructor <b>valida antes de guardar</b>. Un producto sin nombre o con precio 0 directamente no puede existir.', c`    public Producto(int id, string nombre, int precio, int stock)
    {
        if (string.IsNullOrWhiteSpace(nombre)) throw new ReglaException("Falta el nombre");
        if (precio <= 0) throw new ReglaException("El precio tiene que ser mayor que 0");
        if (stock < 0) throw new ReglaException("El stock no puede ser negativo");
        Id = id;
        Nombre = nombre.Trim();
        Precio = precio;
        Stock = stock;
    }`],
  ['Vender: primero los controles, y recién después el cambio. Si algo no cumple, el stock queda como estaba.', c`    public void Descontar(int cantidad)
    {
        if (cantidad <= 0) throw new ReglaException("La cantidad tiene que ser mayor que 0");
        if (cantidad > Stock) throw new ReglaException("Solo quedan " + Stock);
        Stock -= cantidad;
    }
}`]], cierre: 'Es el mismo Producto de la Etapa 1 del proyecto integrador, ahora adentro de una app de verdad.' },

 { archivo: 'Promos.cs', lang: 'cs', titulo: 'Las promociones', tema: 'Strategy y abierto/cerrado', intro: 'Cada promo es una clase. Para agregar una, escribís una clase nueva y una línea en la fábrica; la venta no se toca.', partes: [
  ['El contrato: dado un precio y una cantidad, cuánto se descuenta.', c`public interface IPromo
{
    int Descuento(int precio, int cantidad);
}`],
  ['Tres estrategias. En el 2x1, la división entera da las unidades gratis: llevando 3, <code>3 / 2</code> es 1.', c`public class SinPromo : IPromo
{
    public int Descuento(int precio, int cantidad) => 0;
}
public class DosPorUno : IPromo
{
    public int Descuento(int precio, int cantidad) => cantidad / 2 * precio;
}
public class Porcentaje : IPromo
{
    private readonly int p;
    public Porcentaje(int p) { this.p = p; }
    public int Descuento(int precio, int cantidad) => precio * cantidad * p / 100;
}`],
  ['La fábrica: traduce el texto que llega de la pantalla en un objeto. Un código desconocido es un error, no una promo gratis: <b>negar por defecto</b>.', c`public static class Promos
{
    private static readonly Dictionary<string, IPromo> todas = new()
    {
        [""] = new SinPromo(),
        ["2x1"] = new DosPorUno(),
        ["10%"] = new Porcentaje(10),
    };
    public static IPromo Buscar(string codigo)
    {
        if (todas.TryGetValue(codigo ?? "", out IPromo promo)) return promo;
        throw new ReglaException("No existe la promo " + codigo);
    }
}`]], cierre: 'Strategy (cada clase calcula a su manera) más Factory (un solo lugar que las crea).' },

 { archivo: 'Repositorio.cs', lang: 'cs', titulo: 'Guardar y leer productos', tema: 'Inversión de dependencias y SQL seguro', intro: 'El repositorio es el <b>único</b> que sabe SQL de productos. El resto del programa habla con la interfaz.', partes: [
  ['La interfaz dice qué se puede hacer, sin decir cómo. Para una prueba, podrías escribir otra clase que guarde todo en una lista.', c`public interface IProductos
{
    List<Producto> Listar();
    Producto Buscar(int id);
    int Agregar(Producto p);
    void GuardarStock(Producto p);
}`],
  ['La versión real recibe la <code>Base</code> por constructor: inyección de dependencias.', c`public class ProductosSql : IProductos
{
    private readonly Base db;
    public ProductosSql(Base db) { this.db = db; }`],
  ['Leer: cada fila de la tabla se convierte en un objeto. <code>Select</code> transforma y <code>ToList</code> junta.', c`    public List<Producto> Listar()
    {
        return db.Consultar("SELECT * FROM productos ORDER BY nombre").Select(Armar).ToList();
    }
    private static Producto Armar(Dictionary<string, object> f)
    {
        return new Producto((int)f["id"], (string)f["nombre"], (int)f["precio"], (int)f["stock"]);
    }`],
  ['Buscar uno. El <code>?</code> es un <b>parámetro</b>: el dato viaja aparte y no puede cambiar la consulta. Así se evita la inyección SQL.', c`    public Producto Buscar(int id)
    {
        var filas = db.Consultar("SELECT * FROM productos WHERE id = ?", id);
        if (filas.Count == 0) throw new ReglaException("Ese producto no existe");
        return Armar(filas[0]);
    }`],
  ['Escribir. Si el nombre ya está, avisa con un mensaje claro en lugar de esperar a que lo rechace la base. Y siempre con parámetros, incluso si "seguro que el dato viene bien".', c`    public int Agregar(Producto p)
    {
        if (db.Consultar("SELECT 1 FROM productos WHERE nombre = ?", p.Nombre).Count > 0) throw new ReglaException("Ya existe " + p.Nombre);
        db.Ejecutar("INSERT INTO productos (nombre, precio, stock) VALUES (?, ?, ?)", p.Nombre, p.Precio, p.Stock);
        return db.UltimoId();
    }
    public void GuardarStock(Producto p)
    {
        db.Ejecutar("UPDATE productos SET stock = ? WHERE id = ?", p.Stock, p.Id);
    }
}`]], cierre: 'Si mañana cambiás SQLite por PostgreSQL, se toca este archivo y ninguno más.' },

 { archivo: 'Caja.cs', lang: 'cs', titulo: 'Cobrar una venta', tema: 'Transacciones', intro: 'Una venta son dos cambios: baja el stock y se anota la venta. Tienen que pasar los dos, o ninguno.', partes: [
  ['La caja recibe lo que necesita. Pide <code>IProductos</code>, la abstracción, y no <code>ProductosSql</code>.', c`public class Caja
{
    private readonly Base db;
    private readonly IProductos productos;
    public Caja(Base db, IProductos productos)
    {
        this.db = db;
        this.productos = productos;
    }`],
  ['El corazón de la app. Todo corre adentro de <code>Transaccion</code>: si <code>Descontar</code> lanza porque no alcanza, no queda nada a medias.', c`    public int Vender(int idProducto, int cantidad, string codigoPromo)
    {
        IPromo promo = Promos.Buscar(codigoPromo);
        return db.Transaccion(() =>
        {
            Producto p = productos.Buscar(idProducto);
            p.Descontar(cantidad);
            int total = p.Precio * cantidad - promo.Descuento(p.Precio, cantidad);
            productos.GuardarStock(p);
            db.Ejecutar("INSERT INTO ventas (id_producto, cantidad, total) VALUES (?, ?, ?)", p.Id, cantidad, total);
            return total;
        });
    }`],
  ['El ranking: JOIN, GROUP BY, SUM y ORDER BY. Con <code>"""</code> un texto puede ocupar varias líneas.', c`    public List<Dictionary<string, object>> MasVendidos()
    {
        return db.Consultar("""
            SELECT p.nombre, SUM(v.cantidad) AS unidades, SUM(v.total) AS recaudado
            FROM ventas v
            JOIN productos p ON p.id = v.id_producto
            GROUP BY p.id, p.nombre
            ORDER BY recaudado DESC, p.nombre
            LIMIT 5
            """);
    }
}`]], cierre: 'La base garantiza el todo o nada; vos decidiste qué va adentro de la transacción.' },

 { archivo: 'Program.cs', lang: 'cs', titulo: 'El servidor', tema: 'Redes: HTTP y puertos', intro: 'El programa principal: arma los objetos y atiende los pedidos del navegador.', partes: [
  ['Se crea el servidor web y se abre la base. <code>File.ReadAllText</code> lee tu <code>esquema.sql</code>, y al ejecutarlo se crean las tablas la primera vez.', c`var app = WebApplication.CreateBuilder(args).Build();

var db = new Base("kiosco.db");
db.Ejecutar(File.ReadAllText("esquema.sql"));
IProductos productos = new ProductosSql(db);
var caja = new Caja(db, productos);`],
  ['Un <b>filtro</b> que envuelve a todos los pedidos. Si se rompió una regla, contesta 400 con el mensaje: es culpa de los datos, no del servidor. Los demás errores salen como 500, sin mostrar detalles internos.', c`app.Use(async (pedido, siguiente) =>
{
    try { await siguiente(pedido); }
    catch (ReglaException e)
    {
        pedido.Response.StatusCode = 400;
        await pedido.Response.WriteAsJsonAsync(new { error = e.Message });
    }
});`],
  ['Estas dos líneas entregan la página: <code>index.html</code> y lo que haya en la carpeta <code>wwwroot</code>.', c`app.UseDefaultFiles();
app.UseStaticFiles();`],
  ['Las rutas. GET trae y POST crea. Lo que devolvés se convierte solo en JSON.', c`app.MapGet("/api/productos", () => productos.Listar());
app.MapGet("/api/ranking", () => caja.MasVendidos());
app.MapPost("/api/productos", (Nuevo n) =>
{
    int id = productos.Agregar(new Producto(0, n.Nombre, n.Precio, n.Stock));
    return Results.Created("/api/productos/" + id, new { id });
});
app.MapPost("/api/ventas", (Venta v) => new { total = caja.Vender(v.IdProducto, v.Cantidad, v.Promo) });`],
  ['Arranca y se queda escuchando. Los <code>record</code> son clases cortas para recibir los datos que manda la página. Van al final, porque las instrucciones sueltas van primero.', c`app.Run();

record Nuevo(string Nombre, int Precio, int Stock);
record Venta(int IdProducto, int Cantidad, string Promo);`]], cierre: 'Fijate que acá no hay ni una regla del kiosco: el servidor solo recibe y reparte.' },

 { archivo: 'wwwroot/app.js', lang: 'js', titulo: 'La pantalla', tema: 'Pedidos desde el navegador y XSS', intro: 'La página ya viene dibujada. Falta el código que le pide los datos a tu servidor. Es JavaScript, el lenguaje del navegador: se parece bastante a C#.', partes: [
  ['Una función para hablar con el servidor. <code>fetch</code> manda el pedido HTTP, y <code>await</code> espera la respuesta. Si el código no es 2xx, lanza el mensaje que preparó tu filtro.', c`async function pedir(ruta, datos) {
  const opciones = datos && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(datos) };
  const respuesta = await fetch('/api/' + ruta, opciones);
  const cuerpo = await respuesta.json().catch(() => ({}));
  if (!respuesta.ok) throw new Error(cuerpo.error || 'Algo falló en el servidor');
  return cuerpo;
}`],
  ['Dibujar una fila. Usa <code>textContent</code>, no innerHTML: si alguien le pone <code>&lt;script></code> de nombre a un producto, se ve como texto y no se ejecuta.', c`function fila(tabla, ...celdas) {
  const tr = document.getElementById(tabla).insertRow();
  for (const x of celdas) tr.insertCell().textContent = x;
}`],
  ['Pide las dos listas y vuelve a dibujar todo. Las comillas invertidas son como el <code>$"…"</code> de C#.', c`async function actualizar() {
  const productos = await pedir('productos');
  const ranking = await pedir('ranking');
  const lista = document.querySelector('[name=idProducto]');
  document.getElementById('productos').replaceChildren();
  document.getElementById('ranking').replaceChildren();
  lista.replaceChildren();
  for (const p of productos) {
    fila('productos', p.nombre, '$' + p.precio, p.stock);
    lista.add(new Option(p.nombre, p.id));
  }
  for (const r of ranking) fila('ranking', r.nombre, r.unidades + ' u.', '$' + r.recaudado);
}`],
  ['Mostrar mensajes, en verde o en rojo.', c`function avisar(texto, clase) {
  const m = document.getElementById('mensaje');
  m.textContent = texto;
  m.className = clase;
}`],
  ['Los formularios. <code>preventDefault</code> evita que la página se recargue. <code>Number</code> convierte: los campos siempre dan texto.', c`function alEnviar(id, accion) {
  document.getElementById(id).addEventListener('submit', async (e) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.target));
    try { avisar(await accion(d), 'bien'); } catch (error) { avisar(error.message, 'mal'); }
    await actualizar();
  });
}`],
  ['Se conecta cada formulario con su pedido, y se dibuja por primera vez.', c`alEnviar('vender', async (d) => {
  const r = await pedir('ventas', { idProducto: Number(d.idProducto), cantidad: Number(d.cantidad), promo: d.promo });
  return 'Cobraste $' + r.total;
});
alEnviar('nuevo', async (d) => {
  await pedir('productos', { nombre: d.nombre, precio: Number(d.precio), stock: Number(d.stock) });
  return 'Agregaste ' + d.nombre;
});
actualizar();`]], cierre: 'La página no decide nada importante: pide, muestra y avisa. Las reglas están en el servidor, donde nadie las puede saltear.' },

 { archivo: 'Dockerfile', lang: 'docker', titulo: 'Empaquetarla', tema: 'Docker', intro: 'Último archivo. Para usar la app en tu PC no hace falta, pero con esto la podrías correr en cualquier servidor.', partes: [
  ['Etapa 1: compilar con el SDK. Primero el .csproj, para aprovechar la caché.', c`FROM mcr.microsoft.com/dotnet/sdk:{V}.0 AS compilar
WORKDIR /src
COPY *.csproj .
RUN dotnet restore
COPY . .
RUN dotnet publish -c Release -o /salida`],
  ['Etapa 2: la imagen final, liviana. Linux no trae SQLite en esta imagen, así que se instala.', c`FROM mcr.microsoft.com/dotnet/aspnet:{V}.0
RUN apt-get update && apt-get install -y libsqlite3-0
WORKDIR /app
COPY --from=compilar /salida .
COPY esquema.sql .
EXPOSE 8080
ENTRYPOINT ["dotnet", "MiKiosco.dll"]`]], cierre: 'Con Docker Desktop: <code>docker build -t mikiosco .</code> y después <code>docker run -p 8080:8080 mikiosco</code>.' },
 ] };

export const DOCKER = {
 id: 'docker', carpeta: 'MiSitioDocker', titulo: 'MiSitioDocker', intro: 'Cuatro archivos cortos.', pasos: [
 { archivo: 'index.html', lang: 'html', titulo: 'La página', tema: 'Tu sitio', intro: 'Una página mínima, para tener algo que mostrar.', partes: [
  ['La estructura básica de cualquier página.', c`<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <title>Mi sitio en Docker</title>
</head>
<body>
  <h1>Hola desde un contenedor</h1>
  <p>Esta página la sirve nginx.</p>
</body>
</html>`]], cierre: '' },
 { archivo: 'Dockerfile', lang: 'docker', titulo: 'La imagen de tu sitio', tema: 'Dockerfile', intro: 'Dos líneas alcanzan: de qué partís y qué agregás.', partes: [
  ['<code>nginx:alpine</code> es un servidor web muy chico. Entrega lo que encuentre en esa carpeta.', c`FROM nginx:alpine
COPY index.html /usr/share/nginx/html/index.html`]], cierre: '' },
 { archivo: '.env', lang: 'sh', titulo: 'La clave, aparte', tema: 'Ciberseguridad', intro: 'La contraseña no va en el compose: así podés compartir el proyecto sin regalarla. Este archivo no se sube a Git.', partes: [
  ['Un nombre y un valor, sin espacios. Después de guardarlo, cambiala por una tuya.', c`CLAVE_DB=cambiame-por-una-larga`]], cierre: '' },
 { archivo: 'compose.yaml', lang: 'yaml', titulo: 'Todo junto', tema: 'Compose', intro: 'En YAML, los <b>espacios importan</b>: indican qué va adentro de qué. Se usan de a dos, nunca tabulaciones.', partes: [
  ['Tu sitio: se construye con el Dockerfile de esta carpeta. El 8080 es de tu PC; el 80, del contenedor.', c`services:
  web:
    build: .
    ports:
      - "8080:80"`],
  ['La base, con su clave y su volumen. No tiene <code>ports</code>, porque nadie de afuera la necesita.', c`  db:
    image: postgres:17
    environment:
      POSTGRES_PASSWORD: ${"$"}{CLAVE_DB}
    volumes:
      - datos:/var/lib/postgresql/data`],
  ['Adminer: una pantalla para ver la base. Publica solo en tu PC, por eso el <code>127.0.0.1</code> adelante.', c`  adminer:
    image: adminer
    ports:
      - "127.0.0.1:8081:8080"
    depends_on:
      - db`],
  ['Se declara el volumen: el disco que sobrevive aunque borres los contenedores.', c`volumes:
  datos:`]], cierre: 'Ese es el proyecto completo: guardalo en tu PC y levantalo.' },
 ] };
export const TALLERES = { app: APP, docker: DOCKER };
// Las líneas que se tipean de un paso, con la explicación de la parte a la que pertenecen
export const lineasDe = (p, v = '8') => p.partes.flatMap(([ex, cod], i) => cod.replaceAll('{V}', v).split('\n').map((t, j) => ({ t, ex, parte: i, primera: j === 0 })));
export const textoDe = (p, v = '8') => p.partes.map(x => x[1]).join(p.lang === 'yaml' ? '\n' : '\n\n').replaceAll('{V}', v) + '\n';
