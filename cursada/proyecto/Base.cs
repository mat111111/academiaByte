// Esta parte viene hecha: conecta C# con SQLite, una base de datos que vive en un solo archivo.
// Windows ya la trae (winsqlite3.dll), así que no hay que instalar nada.
// Lo que usás desde tu código son tres métodos: Consultar, Ejecutar y Transaccion.
using System.Reflection;
using System.Runtime.InteropServices;
using System.Text;

public class Base
{
    private readonly IntPtr db;
    private readonly object turno = new object();   // de a uno por vez: el servidor atiende varios pedidos juntos

    static Base()
    {
        NativeLibrary.SetDllImportResolver(typeof(Base).Assembly, (nombre, asm, ruta) =>
            nombre == "sqlite" ? NativeLibrary.Load(OperatingSystem.IsWindows() ? "winsqlite3" : OperatingSystem.IsMacOS() ? "libsqlite3.dylib" : "libsqlite3.so.0") : IntPtr.Zero);
    }

    public Base(string archivo)
    {
        if (sqlite3_open_v2(Utf8(archivo), out db, 2 | 4 | 0x10000, IntPtr.Zero) != 0) throw new Exception("No pude abrir " + archivo);
        Ejecutar("PRAGMA foreign_keys = ON");
    }

    // Devuelve las filas. Cada fila es un diccionario: nombre de la columna -> valor.
    public List<Dictionary<string, object>> Consultar(string sql, params object[] datos)
    {
        lock (turno)
        {
            var filas = new List<Dictionary<string, object>>();
            byte[] texto = Utf8(sql); GCHandle fijo = GCHandle.Alloc(texto, GCHandleType.Pinned);
            try
            {
                IntPtr p = fijo.AddrOfPinnedObject(), fin = p + texto.Length - 1;
                while (p.ToInt64() < fin.ToInt64())   // un texto puede traer varias sentencias separadas por ;
                {
                    if (sqlite3_prepare_v2(db, p, -1, out IntPtr st, out p) != 0) throw new Exception(Error());
                    if (st == IntPtr.Zero) continue;
                    try
                    {
                        int faltan = sqlite3_bind_parameter_count(st);
                        if (faltan > datos.Length) throw new Exception($"La consulta espera {faltan} datos y mandaste {datos.Length}");
                        for (int i = 0; i < faltan; i++) Poner(st, i + 1, datos[i]);
                        int r;
                        while ((r = sqlite3_step(st)) == 100)
                        {
                            var f = new Dictionary<string, object>();
                            for (int c = 0; c < sqlite3_column_count(st); c++) f[Texto(sqlite3_column_name(st, c))] = Leer(st, c);
                            filas.Add(f);
                        }
                        if (r != 101) throw new Exception(Error());
                    }
                    finally { sqlite3_finalize(st); }
                }
            }
            finally { fijo.Free(); }
            return filas;
        }
    }

    // Para INSERT, UPDATE y DELETE. Devuelve cuántas filas cambiaron.
    public int Ejecutar(string sql, params object[] datos) { lock (turno) { Consultar(sql, datos); return sqlite3_changes(db); } }

    // El id que la base le puso a la última fila insertada.
    public int UltimoId() => (int)sqlite3_last_insert_rowid(db);

    // Todo o nada: si algo adentro lanza una excepción, deshace los cambios.
    public T Transaccion<T>(Func<T> trabajo)
    {
        lock (turno)
        {
            Ejecutar("BEGIN");
            try { T r = trabajo(); Ejecutar("COMMIT"); return r; }
            catch { Ejecutar("ROLLBACK"); throw; }
        }
    }

    private static void Poner(IntPtr st, int i, object v)
    {
        if (v == null) sqlite3_bind_null(st, i);
        else if (v is int or long or bool) sqlite3_bind_int64(st, i, Convert.ToInt64(v));
        else if (v is double or decimal) sqlite3_bind_double(st, i, Convert.ToDouble(v));
        else sqlite3_bind_text(st, i, Utf8(v.ToString()), -1, new IntPtr(-1));
    }
    private static object Leer(IntPtr st, int c) => sqlite3_column_type(st, c) switch
    {
        1 => (int)sqlite3_column_int64(st, c), 2 => sqlite3_column_double(st, c), 5 => null, _ => Texto(sqlite3_column_text(st, c))
    };
    private string Error() => Texto(sqlite3_errmsg(db));
    private static byte[] Utf8(string s) => Encoding.UTF8.GetBytes(s + "\0");
    private static string Texto(IntPtr p) => Marshal.PtrToStringUTF8(p);

    const string L = "sqlite";
    [DllImport(L)] static extern int sqlite3_open_v2(byte[] archivo, out IntPtr db, int modo, IntPtr vfs);
    [DllImport(L)] static extern int sqlite3_prepare_v2(IntPtr db, IntPtr sql, int n, out IntPtr st, out IntPtr resto);
    [DllImport(L)] static extern int sqlite3_step(IntPtr st);
    [DllImport(L)] static extern int sqlite3_finalize(IntPtr st);
    [DllImport(L)] static extern int sqlite3_bind_parameter_count(IntPtr st);
    [DllImport(L)] static extern int sqlite3_bind_null(IntPtr st, int i);
    [DllImport(L)] static extern int sqlite3_bind_int64(IntPtr st, int i, long v);
    [DllImport(L)] static extern int sqlite3_bind_double(IntPtr st, int i, double v);
    [DllImport(L)] static extern int sqlite3_bind_text(IntPtr st, int i, byte[] v, int n, IntPtr copiar);
    [DllImport(L)] static extern int sqlite3_column_count(IntPtr st);
    [DllImport(L)] static extern int sqlite3_column_type(IntPtr st, int c);
    [DllImport(L)] static extern long sqlite3_column_int64(IntPtr st, int c);
    [DllImport(L)] static extern double sqlite3_column_double(IntPtr st, int c);
    [DllImport(L)] static extern IntPtr sqlite3_column_text(IntPtr st, int c);
    [DllImport(L)] static extern IntPtr sqlite3_column_name(IntPtr st, int c);
    [DllImport(L)] static extern IntPtr sqlite3_errmsg(IntPtr db);
    [DllImport(L)] static extern int sqlite3_changes(IntPtr db);
    [DllImport(L)] static extern long sqlite3_last_insert_rowid(IntPtr db);
}
