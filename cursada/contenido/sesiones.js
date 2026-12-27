// Generado por herramientas/grabar_sesiones.py con PostgreSQL real. No editar a mano.
export const SESIONES = [
 {
  "id": "rc",
  "titulo": "Read committed: lectura no repetible",
  "intro": "A lee dos veces el mismo saldo. En el medio, B lo cambia.",
  "pasos": [
   {
    "s": "A",
    "sql": "BEGIN;",
    "out": "BEGIN"
   },
   {
    "s": "A",
    "sql": "SELECT saldo FROM cuentas WHERE id = 1;",
    "out": "100"
   },
   {
    "s": "B",
    "sql": "BEGIN;",
    "out": "BEGIN"
   },
   {
    "s": "B",
    "sql": "UPDATE cuentas SET saldo = 50 WHERE id = 1;",
    "out": "UPDATE 1"
   },
   {
    "s": "A",
    "sql": "SELECT saldo FROM cuentas WHERE id = 1;",
    "q": "B ya hizo el UPDATE, pero todavía no confirmó. ¿Qué ve A?",
    "opts": [
     "100",
     "50"
    ],
    "a": 0,
    "why": "No hay lectura sucia: lo no confirmado no se ve.",
    "out": "100"
   },
   {
    "s": "B",
    "sql": "COMMIT;",
    "out": "COMMIT"
   },
   {
    "s": "A",
    "sql": "SELECT saldo FROM cuentas WHERE id = 1;",
    "q": "Ahora B confirmó. A sigue en la misma transacción. ¿Qué ve?",
    "opts": [
     "100",
     "50"
    ],
    "a": 1,
    "why": "En Read committed cada consulta saca una foto nueva. La misma fila dio dos valores: lectura no repetible.",
    "out": "50"
   },
   {
    "s": "A",
    "sql": "COMMIT;",
    "out": "COMMIT"
   }
  ]
 },
 {
  "id": "rr",
  "titulo": "Repeatable read: la foto queda fija",
  "intro": "El mismo caso, con A en Repeatable read. B además inserta una cuenta.",
  "pasos": [
   {
    "s": "A",
    "sql": "BEGIN ISOLATION LEVEL REPEATABLE READ;",
    "out": "BEGIN"
   },
   {
    "s": "A",
    "sql": "SELECT SUM(saldo) FROM cuentas;",
    "out": "200"
   },
   {
    "s": "B",
    "sql": "UPDATE cuentas SET saldo = 50 WHERE id = 1;",
    "out": "UPDATE 1"
   },
   {
    "s": "B",
    "sql": "INSERT INTO cuentas VALUES (3,'Caro',500);",
    "out": "INSERT 0 1"
   },
   {
    "s": "A",
    "sql": "SELECT SUM(saldo) FROM cuentas;",
    "q": "B confirmó las dos cosas (cada comando suelto se confirma solo). ¿Qué suma ve A?",
    "opts": [
     "200",
     "650",
     "700"
    ],
    "a": 0,
    "why": "Toda la transacción usa la foto de su primera consulta. No ve ni el UPDATE ni la fila fantasma.",
    "out": "200"
   },
   {
    "s": "A",
    "sql": "COMMIT;",
    "out": "COMMIT"
   },
   {
    "s": "A",
    "sql": "SELECT SUM(saldo) FROM cuentas;",
    "q": "A terminó y vuelve a preguntar. ¿Y ahora?",
    "opts": [
     "200",
     "650"
    ],
    "a": 1,
    "why": "Fuera de la transacción hay foto nueva: 50 + 100 + 500.",
    "out": "650"
   }
  ]
 },
 {
  "id": "espera",
  "titulo": "Dos UPDATE a la misma fila (Read committed)",
  "intro": "Los dos quieren restar 30 del saldo de Ana.",
  "pasos": [
   {
    "s": "A",
    "sql": "BEGIN;",
    "out": "BEGIN"
   },
   {
    "s": "A",
    "sql": "UPDATE cuentas SET saldo = saldo - 30 WHERE id = 1;",
    "out": "UPDATE 1"
   },
   {
    "s": "B",
    "sql": "UPDATE cuentas SET saldo = saldo - 30 WHERE id = 1;",
    "q": "A no confirmó. ¿Qué le pasa a B?",
    "opts": [
     "Queda esperando",
     "Da error",
     "Se ejecuta sobre 100"
    ],
    "a": 0,
    "why": "Dos escritores de la misma fila sí se bloquean.",
    "espera": true
   },
   {
    "s": "A",
    "sql": "COMMIT;",
    "out": "COMMIT",
    "destraba": {
     "s": "B",
     "out": "UPDATE 1"
    }
   },
   {
    "s": "B",
    "sql": "SELECT saldo FROM cuentas WHERE id = 1;",
    "q": "B se destrabó y su UPDATE terminó. ¿Qué saldo quedó?",
    "opts": [
     "70",
     "40"
    ],
    "a": 1,
    "why": "Read committed vuelve a leer la fila ya confirmada (70) y le resta 30. Por eso conviene \"saldo = saldo - 30\" y no calcularlo en tu programa.",
    "out": "40"
   }
  ]
 },
 {
  "id": "concurrente",
  "titulo": "El mismo choque en Repeatable read",
  "intro": "B trabaja en Repeatable read y ya sacó su foto.",
  "pasos": [
   {
    "s": "B",
    "sql": "BEGIN ISOLATION LEVEL REPEATABLE READ;",
    "out": "BEGIN"
   },
   {
    "s": "B",
    "sql": "SELECT saldo FROM cuentas WHERE id = 1;",
    "out": "100"
   },
   {
    "s": "A",
    "sql": "UPDATE cuentas SET saldo = saldo - 30 WHERE id = 1;",
    "out": "UPDATE 1"
   },
   {
    "s": "B",
    "sql": "UPDATE cuentas SET saldo = saldo - 30 WHERE id = 1;",
    "q": "A ya confirmó su cambio. ¿Qué le pasa al UPDATE de B?",
    "opts": [
     "Deja el saldo en 40",
     "Deja el saldo en 70",
     "Da error y aborta la transacción"
    ],
    "a": 2,
    "why": "B no puede modificar una fila que cambió después de su foto. Hay que hacer ROLLBACK y reintentar todo.",
    "err": "could not serialize access due to concurrent update"
   },
   {
    "s": "B",
    "sql": "SELECT saldo FROM cuentas WHERE id = 1;",
    "q": "¿Y si B sigue como si nada?",
    "opts": [
     "Ve 70",
     "Ve 100",
     "Otro error"
    ],
    "a": 2,
    "why": "Una transacción abortada rechaza todo hasta el ROLLBACK.",
    "err": "current transaction is aborted, commands ignored until end of transaction block"
   },
   {
    "s": "B",
    "sql": "ROLLBACK;",
    "out": "ROLLBACK"
   }
  ]
 },
 {
  "id": "guardia",
  "titulo": "Médicos de guardia: Repeatable read contra Serializable",
  "intro": "Regla: tiene que quedar al menos un médico. Los dos piden salir a la vez, en Serializable.",
  "pasos": [
   {
    "s": "A",
    "sql": "BEGIN ISOLATION LEVEL SERIALIZABLE;",
    "out": "BEGIN"
   },
   {
    "s": "A",
    "sql": "SELECT COUNT(*) FROM guardia WHERE activo;",
    "out": "2"
   },
   {
    "s": "B",
    "sql": "BEGIN ISOLATION LEVEL SERIALIZABLE;",
    "out": "BEGIN"
   },
   {
    "s": "B",
    "sql": "SELECT COUNT(*) FROM guardia WHERE activo;",
    "out": "2"
   },
   {
    "s": "A",
    "sql": "UPDATE guardia SET activo = false WHERE medico = 'House';",
    "out": "UPDATE 1"
   },
   {
    "s": "B",
    "sql": "UPDATE guardia SET activo = false WHERE medico = 'Grey';",
    "out": "UPDATE 1"
   },
   {
    "s": "A",
    "sql": "COMMIT;",
    "out": "COMMIT"
   },
   {
    "s": "B",
    "sql": "COMMIT;",
    "q": "Cada uno tocó una fila distinta. ¿Qué pasa con el COMMIT de B?",
    "opts": [
     "Se confirma y no queda nadie",
     "Da error de serialización"
    ],
    "a": 1,
    "why": "Con Repeatable read se confirmaban los dos y la guardia quedaba vacía. Serializable detecta que ningún orden de a una por vez da ese resultado.",
    "err": "could not serialize access due to read/write dependencies among transactions"
   },
   {
    "s": "A",
    "sql": "SELECT COUNT(*) FROM guardia WHERE activo;",
    "out": "1"
   }
  ]
 },
 {
  "id": "deadlock",
  "titulo": "Deadlock: el abrazo mortal",
  "intro": "A transfiere de la cuenta 1 a la 2; B, de la 2 a la 1.",
  "pasos": [
   {
    "s": "A",
    "sql": "BEGIN;",
    "out": "BEGIN"
   },
   {
    "s": "B",
    "sql": "BEGIN;",
    "out": "BEGIN"
   },
   {
    "s": "A",
    "sql": "UPDATE cuentas SET saldo = saldo - 10 WHERE id = 1;",
    "out": "UPDATE 1"
   },
   {
    "s": "B",
    "sql": "UPDATE cuentas SET saldo = saldo - 10 WHERE id = 2;",
    "out": "UPDATE 1"
   },
   {
    "s": "A",
    "sql": "UPDATE cuentas SET saldo = saldo + 10 WHERE id = 2;",
    "espera": true
   },
   {
    "s": "B",
    "sql": "UPDATE cuentas SET saldo = saldo + 10 WHERE id = 1;",
    "q": "A espera a B. Ahora B necesita lo que tiene A. ¿Qué hace PostgreSQL?",
    "opts": [
     "Esperan para siempre",
     "Detecta el ciclo y aborta una",
     "Aborta las dos"
    ],
    "a": 1,
    "why": "Después de un segundo busca ciclos y sacrifica a una; la otra sigue. Se evita tomando las filas siempre en el mismo orden.",
    "err": "deadlock detected",
    "destraba": {
     "s": "A",
     "out": "UPDATE 1"
    }
   },
   {
    "s": "A",
    "sql": "COMMIT;",
    "out": "COMMIT"
   },
   {
    "s": "B",
    "sql": "ROLLBACK;",
    "out": "ROLLBACK"
   }
  ]
 }
];
