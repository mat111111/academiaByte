// Bases de práctica. "variante" agrega o cambia filas: cada consulta tuya se
// prueba también contra esos datos, para que no alcance con escribir el resultado a mano.
export const BASES = {
empresa: { nombre:'Empresa', desc:'Empleados y departamentos. Ojo: un empleado no tiene salario cargado.', sql:`
CREATE TABLE departamentos (id_departamento INT PRIMARY KEY, nombre_departamento VARCHAR(50));
INSERT INTO departamentos VALUES (1,'Recursos Humanos'),(2,'Ventas'),(3,'TI'),(4,'Marketing'),(5,'Legales');
CREATE TABLE empleados (id_empleado INT PRIMARY KEY, nombre VARCHAR(50), salario DECIMAL(10,2), id_departamento INT REFERENCES departamentos);
INSERT INTO empleados VALUES
(1,'Miguel Torres',55000,2),(2,'Mariana Díaz',60000,2),(3,'Mario Fernández',48000,3),(4,'Lucía Martínez',75000,1),
(5,'Ana Morales',52000,3),(6,'Matías Suárez',NULL,4),(7,'Mónica Castro',52000,3),(8,'Paula Ríos',58000,2),
(9,'Marcos León',61000,1),(10,'Mariela Vega',49000,4);`,
 variante:`INSERT INTO departamentos VALUES (6,'Compras');
INSERT INTO empleados VALUES (11,'Mirta Paz',90000,6),(12,'Omar Gil',50000,3),(13,'Marta Sosa',NULL,2),(14,'Mateo Rey',61000,1);
UPDATE empleados SET salario = 47000 WHERE id_empleado = 2;` },
super: { nombre:'Supermercado', desc:'Sucursales, categorías y productos. Hay un producto sin precio, uno sin categoría y una categoría vacía.', sql:`
CREATE TABLE sucursales (id_sucursal INT PRIMARY KEY, nombre VARCHAR(50), ciudad VARCHAR(50));
INSERT INTO sucursales VALUES (1,'Sucursal Centro','Buenos Aires'),(2,'Sucursal Norte','Córdoba'),(3,'Sucursal Sur','Mar del Plata');
CREATE TABLE categorias (id_categoria INT PRIMARY KEY, nombre_categoria VARCHAR(50), id_sucursal INT REFERENCES sucursales);
INSERT INTO categorias VALUES (1,'Lácteos',1),(2,'Bebidas',1),(3,'Limpieza',2),(4,'Almacén',2),(5,'Congelados',3);
CREATE TABLE productos (id_producto INT PRIMARY KEY, nombre VARCHAR(50), precio DECIMAL(10,2), id_categoria INT REFERENCES categorias);
INSERT INTO productos VALUES
(1,'Leche',1200,1),(2,'Queso',2500,1),(3,'Gaseosa',1500,2),(4,'Detergente',1800,3),(5,'Pan',900,4),(6,'Yogur',NULL,1),
(7,'Cerveza',2000,2),(8,'Fideos',1100,4),(9,'Lavandina',1300,3),(10,'Arroz',1400,4),(11,'Helado',999,NULL);`,
 variante:`INSERT INTO categorias VALUES (6,'Mascotas',3);
INSERT INTO productos VALUES (12,'Manteca',2100,1),(13,'Agua',700,2),(14,'Vino',4500,2),(15,'Bolsas',NULL,3),(16,'Correa',3000,6),(17,'Pilas',800,NULL);` },
cursos: { nombre:'Cursos online', desc:'El modelo del primer parcial: países, instructores, estudiantes, cursos e inscripciones.', sql:`
CREATE TABLE pais (id INT PRIMARY KEY, nombre VARCHAR(50));
INSERT INTO pais VALUES (1,'Argentina'),(2,'España'),(3,'Brasil');
CREATE TABLE categoria (id INT PRIMARY KEY, nombre VARCHAR(50));
INSERT INTO categoria VALUES (1,'Programación'),(2,'Diseño'),(3,'Marketing');
CREATE TABLE instructor (id INT PRIMARY KEY, nombre VARCHAR(50), apellido VARCHAR(50), anio_nacimiento INT, pais_nacimiento INT REFERENCES pais);
INSERT INTO instructor VALUES (1,'Juan','Perez',1980,1),(2,'Carlos','Silva',1975,3),(3,'Ana','Lopez',1990,2),(4,'Mike','Johnson',1985,NULL);
CREATE TABLE curso (id INT PRIMARY KEY, titulo VARCHAR(80), categoria INT REFERENCES categoria, instructor INT REFERENCES instructor, anio_publicacion INT, precio DECIMAL(10,2));
INSERT INTO curso VALUES (1,'SQL Basico',1,1,2020,100),(2,'SQL Avanzado',1,1,2021,200),(3,'UX Design',2,2,2020,150),(4,'Figma',2,2,2022,120),(5,'SEO',3,3,2020,80),(6,'Ads',3,3,2023,90);
CREATE TABLE estudiante (id INT PRIMARY KEY, nombre VARCHAR(50), apellido VARCHAR(50), anio_nacimiento INT, pais_nacimiento INT REFERENCES pais);
INSERT INTO estudiante VALUES (1,'Luis','Gomez',2000,1),(2,'Pedro','Martinez',1998,2),(3,'Maria','Silva',2001,3),(4,'Sofia','Lopez',1999,1),(5,'Tomas','Ruiz',2002,1),(6,'Valentina','Diaz',2003,2);
CREATE TABLE estudiantes_x_curso (id_estudiante INT REFERENCES estudiante, id_curso INT REFERENCES curso, PRIMARY KEY (id_estudiante, id_curso));
INSERT INTO estudiantes_x_curso VALUES (1,1),(1,2),(2,2),(3,1),(4,1),(4,3),(5,5),(2,5),(3,3),(1,5);`,
 variante:`INSERT INTO curso VALUES (7,'Python',1,3,2020,300),(8,'Excel',1,2,2024,60);
INSERT INTO estudiante VALUES (7,'Bruno','Acosta',2004,3);
INSERT INTO estudiantes_x_curso VALUES (6,4),(5,4),(4,7),(1,3),(2,3);` },
casa: { nombre:'Mi casa', desc:'Quiénes viven en la casa, qué gastaron y qué servicios hay que pagar. Un gasto no tiene rubro y una factura todavía no llegó.', sql:`
CREATE TABLE personas (id INT PRIMARY KEY, nombre VARCHAR(50) NOT NULL);
INSERT INTO personas VALUES (1,'Ana'),(2,'Beto'),(3,'Caro'),(4,'Dani');
CREATE TABLE gastos (id INT PRIMARY KEY, id_persona INT NOT NULL REFERENCES personas, fecha DATE NOT NULL, rubro VARCHAR(30), detalle VARCHAR(50) NOT NULL, monto DECIMAL(10,2) NOT NULL);
INSERT INTO gastos VALUES (1,1,'2026-11-02','Comida','Supermercado',45000),(2,2,'2026-11-03','Transporte','Nafta',30000),(3,1,'2026-11-05','Comida','Verdulería',12000),
(4,3,'2026-11-10','Salud','Farmacia',8500),(5,2,'2026-11-15','Comida','Delivery',18000),(6,1,'2026-11-20',NULL,'Regalo',25000),(7,3,'2026-12-01','Comida','Supermercado',52000),
(8,2,'2026-12-04','Transporte','Colectivo',6000),(9,1,'2026-12-10','Salud','Dentista',60000),(10,3,'2026-12-12','Comida','Panadería',7500);
CREATE TABLE servicios (id INT PRIMARY KEY, nombre VARCHAR(30) NOT NULL, importe DECIMAL(10,2), vence DATE NOT NULL, pagado BOOLEAN NOT NULL);
INSERT INTO servicios VALUES (1,'Luz',38000,'2026-12-10',TRUE),(2,'Gas',21000,'2026-12-15',FALSE),(3,'Internet',29000,'2026-12-20',FALSE),(4,'Agua',15000,'2026-12-05',TRUE),(5,'Celular',NULL,'2026-12-28',FALSE);`,
 variante:`INSERT INTO personas VALUES (6,'Fede');
INSERT INTO gastos VALUES (11,2,'2027-01-05','Salud','Lentes',90000),(12,6,'2026-11-11','Comida','Asado',70000),(13,4,'2026-11-30','Mascota','Alimento',41000);
UPDATE gastos SET monto = 20000 WHERE id = 5;
INSERT INTO servicios VALUES (6,'Expensas',NULL,'2026-12-12',TRUE),(7,'Streaming',9000,'2026-12-15',FALSE);` },
tienda: { nombre:'Kiosco', desc:'Clientes, productos, pedidos y su detalle: la versión en tablas del proyecto de Programación II.', sql:`
CREATE TABLE clientes (id INT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY, nombre VARCHAR(50) NOT NULL, email VARCHAR(80) UNIQUE);
CREATE TABLE productos (id INT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY, nombre VARCHAR(50) NOT NULL, precio DECIMAL(10,2) NOT NULL CHECK (precio > 0), stock INT NOT NULL CHECK (stock >= 0));
CREATE TABLE pedidos (id INT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY, id_cliente INT NOT NULL REFERENCES clientes, fecha DATE NOT NULL);
CREATE TABLE detalle (id_pedido INT REFERENCES pedidos ON DELETE CASCADE, id_producto INT REFERENCES productos, cantidad INT NOT NULL CHECK (cantidad > 0), precio_unitario DECIMAL(10,2) NOT NULL, PRIMARY KEY (id_pedido, id_producto));
INSERT INTO clientes (nombre,email) VALUES ('Ana','ana@mail.com'),('Beto','beto@mail.com'),('Caro',NULL),('Dani','dani@mail.com');
INSERT INTO productos (nombre,precio,stock) VALUES ('Alfajor',900,20),('Chicle',300,50),('Turrón',700,0),('Gaseosa',1500,8),('Caramelos',200,100);
INSERT INTO pedidos (id_cliente,fecha) VALUES (1,'2026-10-02'),(1,'2026-11-15'),(2,'2026-11-20'),(3,'2026-12-01');
INSERT INTO detalle VALUES (1,1,3,800),(1,2,2,300),(2,4,1,1500),(2,1,2,900),(3,2,10,280),(4,4,2,1500),(4,1,1,900),(4,2,1,300);`,
 variante:`INSERT INTO clientes (nombre,email) VALUES ('Eva',NULL),('Fede','fede@mail.com');
INSERT INTO pedidos (id_cliente,fecha) VALUES (5,'2026-12-10'),(2,'2026-12-11');
INSERT INTO detalle VALUES (5,5,30,200),(6,4,4,1450),(6,1,1,900);` },
vacia: { nombre:'Vacía', desc:'Sin tablas, para crear las tuyas desde cero.', sql:'', variante:'' }
};
