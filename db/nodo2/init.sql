CREATE TABLE IF NOT EXISTS historial_operaciones(
    id SERIAL PRIMARY KEY,
    operacion VARCHAR(50) NOT NULL,
    operador VARCHAR(10) NOT NULL,
    operando_1 VARCHAR(50) NOT NULL,
    operando_2 VARCHAR(50) NOT NULL,
    resultado NUMERIC,
    fecha_hora TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    nodo VARCHAR(50) NOT NULL,
    estado VARCHAR(20) NOT NULL,
    mensaje_error TEXT
);