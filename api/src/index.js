const express = require("express");
const { Pool } = require("pg");

const app = express();

app.use(express.json());

const PORT = process.env.PORT || 3000;

const MaxNumber = 10**308;

const poolNodo1 = new Pool({
  host: process.env.DB1_HOST,
  port: Number(process.env.DB1_PORT),
  user: process.env.DB1_USER,
  password: process.env.DB1_PASSWORD,
  database: process.env.DB1_DATABASE
});

const poolNodo2 = new Pool({
  host: process.env.DB2_HOST,
  port: Number(process.env.DB2_PORT),
  user: process.env.DB2_USER,
  password: process.env.DB2_PASSWORD,
  database: process.env.DB2_DATABASE
});

const poolNodo3 = new Pool({
  host: process.env.DB3_HOST,
  port: Number(process.env.DB3_PORT),
  user: process.env.DB3_USER,
  password: process.env.DB3_PASSWORD,
  database: process.env.DB3_DATABASE
});

const poolNodo4 = new Pool({
  host: process.env.DB4_HOST,
  port: Number(process.env.DB4_PORT),
  user: process.env.DB4_USER,
  password: process.env.DB4_PASSWORD,
  database: process.env.DB4_DATABASE
});

let ultimoNodoSumaResta = 2;
let ultimoNodoMultiplicacionDivision = 4;

function obtenerNombreOperacion(operador) {
  if (operador === "+") {
    return "SUMA";
  }

  if (operador === "-") {
    return "RESTA";
  }

  if (operador === "*") {
    return "MULTIPLICACION";
  }

  if (operador === "/") {
    return "DIVISION";
  }

  return null;
}

function calcularResultado(operando1, operando2, operador) {
  if (operador === "+") {
    return operando1 + operando2;
  }

  if (operador === "-") {
    return operando1 - operando2;
  }

  if (operador === "*") {
    return operando1 * operando2;
  }

  if (operador === "/") {
    if (operando2 === 0) {
      throw new Error("Division por cero no permitida");
    }

    return operando1 / operando2;
  }

  throw new Error("Operador no soportado");
}

function seleccionarNodo(operador) {
  if (operador === "+" || operador === "-") {
    if (ultimoNodoSumaResta === 1) {
      ultimoNodoSumaResta = 2;

      return {
        numeroNodo: 2,
        nombreNodo: "Nodo 2 - Suma/Resta",
        pool: poolNodo2
      };
    }

    ultimoNodoSumaResta = 1;

    return {
      numeroNodo: 1,
      nombreNodo: "Nodo 1 - Suma/Resta",
      pool: poolNodo1
    };
  }

  if (operador === "*" || operador === "/") {
    if (ultimoNodoMultiplicacionDivision === 3) {
      ultimoNodoMultiplicacionDivision = 4;

      return {
        numeroNodo: 4,
        nombreNodo: "Nodo 4 - Multiplicacion/Division",
        pool: poolNodo4
      };
    }

    ultimoNodoMultiplicacionDivision = 3;

    return {
      numeroNodo: 3,
      nombreNodo: "Nodo 3 - Multiplicacion/Division",
      pool: poolNodo3
    };
  }

  return null;
}

async function guardarOperacion(pool, datosOperacion) {
  const consulta = `
    INSERT INTO historial_operaciones
    (
      operacion,
      operador,
      operando_1,
      operando_2,
      resultado,
      nodo,
      estado,
      mensaje_error
    )
    VALUES
    (
      $1, $2, $3, $4, $5, $6, $7, $8
    )
    RETURNING *;
  `;

  const valores = [
    datosOperacion.operacion,
    datosOperacion.operador,
    datosOperacion.operando1,
    datosOperacion.operando2,
    datosOperacion.resultado,
    datosOperacion.nodo,
    datosOperacion.estado,
    datosOperacion.mensajeError
  ];

  const respuesta = await pool.query(consulta, valores);

  return respuesta.rows[0];
}

async function consultarHistorialNodo(pool) {
  const consulta = `
    SELECT
      id,
      operacion,
      operador,
      operando_1,
      operando_2,
      resultado,
      fecha_hora,
      nodo,
      estado,
      mensaje_error
    FROM historial_operaciones
    ORDER BY fecha_hora ASC;
  `;

  const respuesta = await pool.query(consulta);

  return respuesta.rows;
}

app.get("/", (req, res) => {
  res.json({
    mensaje: "API de operaciones distribuidas funcionando correctamente",
    endpoints: {
      crearOperacion: "POST /operaciones",
      historialConsolidado: "GET /historial",
      historialNodo1: "GET /historial/nodo/1",
      historialNodo2: "GET /historial/nodo/2",
      historialNodo3: "GET /historial/nodo/3",
      historialNodo4: "GET /historial/nodo/4",
      estado: "GET /estado"
    }
  });
});

app.get("/estado", async (req, res) => {
  try {
    await poolNodo1.query("SELECT 1");
    await poolNodo2.query("SELECT 1");
    await poolNodo3.query("SELECT 1");
    await poolNodo4.query("SELECT 1");

    res.json({
      estado: "OK",
      mensaje: "La API y los cuatro nodos de base de datos estan funcionando"
    });
  } catch (error) {
    res.status(500).json({
      estado: "ERROR",
      mensaje: "Uno o mas nodos no estan disponibles",
      detalle: error.message
    });
  }
});

app.post("/operaciones", async (req, res) => {
  const { operando1, operando2, operador } = req.body;

  const numero1 = Number(operando1);
  const numero2 = Number(operando2);

  
  if (operando1 >= MaxNumber || operando2 >= MaxNumber) {
    return res.status(400).json({
      estado: "ERROR",
      mensaje: "Los caracteres no deben superar 308 numeros"
    });
  }
  
  if (operando1 === undefined || operando2 === undefined || operador === undefined) {
    return res.status(400).json({
      estado: "ERROR",
      mensaje: "Debe enviar operando1, operando2 y operador"
    });
  }

  if (Number.isNaN(numero1) || Number.isNaN(numero2)) {
    return res.status(400).json({
      estado: "ERROR",
      mensaje: "Los operandos deben ser numeros validos"
    });
  }

  const operacion = obtenerNombreOperacion(operador);

  if (operacion === null) {
    return res.status(400).json({
      estado: "ERROR",
      mensaje: "Operador no soportado. Use +, -, * o /"
    });
  }

  const nodoSeleccionado = seleccionarNodo(operador);

  if (nodoSeleccionado === null) {
    return res.status(400).json({
      estado: "ERROR",
      mensaje: "No existe un nodo disponible para este operador"
    });
  }

  let resultado = null;
  let estado = "OK";
  let mensajeError = null;

  try {
    resultado = calcularResultado(numero1, numero2, operador);
  } catch (error) {
    estado = "ERROR";
    mensajeError = error.message;
  }

  try {
    const operacionGuardada = await guardarOperacion(nodoSeleccionado.pool, {
      operacion: operacion,
      operador: operador,
      operando1: numero1,
      operando2: numero2,
      resultado: resultado,
      nodo: nodoSeleccionado.nombreNodo,
      estado: estado,
      mensajeError: mensajeError
    });

    const codigoRespuesta = estado === "OK" ? 201 : 400;

    return res.status(codigoRespuesta).json({
      estado: estado,
      mensaje: estado === "OK" ? "Operacion procesada correctamente" : mensajeError,
      nodo: nodoSeleccionado.nombreNodo,
      datos: operacionGuardada
    });
  } catch (error) {
    return res.status(500).json({
      estado: "ERROR",
      mensaje: "No se pudo guardar la operacion en el nodo seleccionado",
      detalle: error.message
    });
  }
});

app.get("/historial", async (req, res) => {
  try {
    const historialNodo1 = await consultarHistorialNodo(poolNodo1);
    const historialNodo2 = await consultarHistorialNodo(poolNodo2);
    const historialNodo3 = await consultarHistorialNodo(poolNodo3);
    const historialNodo4 = await consultarHistorialNodo(poolNodo4);

    const historialConsolidado = [
      ...historialNodo1,
      ...historialNodo2,
      ...historialNodo3,
      ...historialNodo4
    ];

    historialConsolidado.sort((a, b) => {
      return new Date(a.fecha_hora) - new Date(b.fecha_hora);
    });

    res.json({
      total: historialConsolidado.length,
      historial: historialConsolidado
    });
  } catch (error) {
    res.status(500).json({
      estado: "ERROR",
      mensaje: "No se pudo consultar el historial consolidado",
      detalle: error.message
    });
  }
});

app.get("/historial/nodo/:numero", async (req, res) => {
  const numeroNodo = req.params.numero;

  let poolSeleccionado = null;

  if (numeroNodo === "1") {
    poolSeleccionado = poolNodo1;
  }

  if (numeroNodo === "2") {
    poolSeleccionado = poolNodo2;
  }

  if (numeroNodo === "3") {
    poolSeleccionado = poolNodo3;
  }

  if (numeroNodo === "4") {
    poolSeleccionado = poolNodo4;
  }

  if (poolSeleccionado === null) {
    return res.status(400).json({
      estado: "ERROR",
      mensaje: "Nodo no valido. Use 1, 2, 3 o 4"
    });
  }

  try {
    const historial = await consultarHistorialNodo(poolSeleccionado);

    res.json({
      nodo: numeroNodo,
      total: historial.length,
      historial: historial
    });
  } catch (error) {
    res.status(500).json({
      estado: "ERROR",
      mensaje: "No se pudo consultar el nodo solicitado",
      detalle: error.message
    });
  }
});

app.listen(PORT, () => {
  console.log(`API escuchando en el puerto ${PORT}`);
});