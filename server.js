require("dotenv").config();
const express = require("express");
const mysql = require("mysql2/promise");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const helmet = require("helmet");
const cors = require("cors");
const rateLimit = require("express-rate-limit");
const path = require("path");

const app = express();

// ---- Seguridad HTTP y Middleware Global ------------------------------
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        "default-src": ["'self'"],
        "script-src": ["'self'", "'unsafe-inline'"],
        "script-src-attr": ["'unsafe-inline'"],
        "style-src": ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
        "font-src": ["'self'", "https://fonts.gstatic.com"],
        "img-src": ["'self'", "data:", "https:"],
      },
    },
  })
);
app.use(cors());
app.use(express.json({ limit: "10kb" }));
app.use(express.static(path.join(__dirname, "public")));

// Rate limiting para rutas sensibles de autenticación (máx 15 intentos en 15 min)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Demasiados intentos de acceso. Por favor espera 15 minutos." },
});

// ---- Conexión MySQL ---------------------------------------------------
const pool = mysql.createPool({
  host: process.env.DB_HOST || "127.0.0.1",
  port: +process.env.DB_PORT || 3306,
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "aritmetica_interactiva",
  waitForConnections: true,
  connectionLimit: 10,
});

// ---- Reglas de negocio ------------------------------------------------
const CLAVES = [null, "suma", "resta", "multiplicacion", "division"]; // = operaciones.id
const PREGUNTAS_POR_RETO = 5;
const PUNTOS_POR_PREGUNTA = 10;
const ESTRELLAS_POR_PREGUNTA = 3;
const PUNTOS_POR_NIVEL = 130;
const AVATARES = ["M", "MR", "7", "★"];
const NOMBRE_RE = /^[\p{L}][\p{L} '’-]{0,49}$/u;

// ---- Autenticación JWT (8 horas de validez) ---------------------------
const JWT_SECRET = process.env.JWT_SECRET || "aritmetica_jwt_secret_sagrado_corazon_2026_seguro";

const crearSesion = (rol, id) => {
  return jwt.sign({ rol, id }, JWT_SECRET, { expiresIn: "8h" });
};

const auth = (rol) => (req, res, next) => {
  const authHeader = req.headers.authorization || "";
  const token = authHeader.replace(/^Bearer\s+/i, "").trim();
  if (!token) {
    return res.status(401).json({ error: "Sesión no válida. Inicia sesión de nuevo." });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    if (decoded.rol !== rol) {
      return res.status(403).json({ error: "Acceso no autorizado para este perfil." });
    }
    req.sesion = decoded;
    req.token = token;
    next();
  } catch (err) {
    return res.status(401).json({ error: "Sesión vencida o no válida. Inicia sesión de nuevo." });
  }
};

const wrap = (f) => (req, res) =>
  f(req, res).catch((e) => {
    console.error(e);
    res.status(500).json({ error: "Error del servidor. Inténtalo de nuevo." });
  });

// ---- Consultas --------------------------------------------------------
async function perfilEstudiante(id) {
  const [[e]] = await pool.query(
    "SELECT id,nombre,apellido,edad,numero_documento,nivel,puntos,estrellas,avatar FROM estudiantes WHERE id=?",
    [id]
  );
  if (!e) return null;
  const [rows] = await pool.query(
    `SELECT o.id, COALESCE(SUM(p.aciertos),0) aciertos, COALESCE(SUM(p.errores),0) errores,
            COALESCE(SUM(p.estrellas_ganadas),0) estrellas, COALESCE(SUM(p.puntos_ganados),0) puntos,
            COALESCE(SUM(p.aciertos + p.errores > 0),0) intentos
       FROM operaciones o
       LEFT JOIN progreso_operacion p ON p.operacion_id=o.id AND p.estudiante_id=?
      GROUP BY o.id ORDER BY o.id`,
    [id]
  );
  const detalle = rows.map((r) => {
    const aciertos = Number(r.aciertos), errores = Number(r.errores);
    const total = aciertos + errores;
    return {
      id: r.id,
      clave: CLAVES[r.id],
      aciertos,
      errores,
      estrellas: Number(r.estrellas),
      puntos: Number(r.puntos),
      intentos: Number(r.intentos),
      precision: total ? Math.round((aciertos / total) * 100) : 0,
    };
  });
  const progreso = Object.fromEntries(detalle.map((d) => [d.clave, d]));
  return { ...e, progreso, detalle };
}

// ---- Estudiantes ------------------------------------------------------
app.post("/api/estudiantes/registro", wrap(async (req, res) => {
  const { nombre, apellido, edad, documento } = req.body || {};
  const n = String(nombre || "").trim(), a = String(apellido || "").trim();
  const ed = Number(edad), doc = String(documento || "").trim();
  if (!NOMBRE_RE.test(n) || !NOMBRE_RE.test(a))
    return res.status(400).json({ error: "Escribe tu nombre y tu apellido usando solo letras." });
  if (!Number.isInteger(ed) || ed < 5 || ed > 14)
    return res.status(400).json({ error: "Escribe una edad entre 5 y 14 años." });
  if (!/^\d{10}$/.test(doc))
    return res.status(400).json({ error: "El documento debe tener exactamente 10 dígitos." });

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    // Cuenta nueva: todo estrictamente en cero y nivel 1
    const [r] = await conn.query(
      `INSERT INTO estudiantes (nombre,apellido,edad,numero_documento,nivel,puntos,estrellas,avatar)
       VALUES (?,?,?,?,1,0,0,'M')`,
      [n, a, ed, doc]
    );
    await conn.query(
      `INSERT INTO progreso_operacion (estudiante_id,operacion_id,aciertos,errores,estrellas_ganadas,puntos_ganados,precision_porcentaje)
       SELECT ?, id, 0, 0, 0, 0, 0 FROM operaciones`,
      [r.insertId]
    );
    await conn.commit();
    res.status(201).json({
      token: crearSesion("estudiante", r.insertId),
      estudiante: await perfilEstudiante(r.insertId),
    });
  } catch (e) {
    await conn.rollback();
    if (e.code === "ER_DUP_ENTRY")
      return res.status(409).json({ error: "Ese documento ya está registrado. Inicia sesión." });
    throw e;
  } finally {
    conn.release();
  }
}));

app.post("/api/estudiantes/login", authLimiter, wrap(async (req, res) => {
  const doc = String((req.body || {}).documento || "").trim();
  if (!/^\d{10}$/.test(doc))
    return res.status(400).json({ error: "Escribe exactamente 10 dígitos, solo números." });
  const [[e]] = await pool.query("SELECT id FROM estudiantes WHERE numero_documento=?", [doc]);
  if (!e) return res.status(404).json({ error: "No encontramos ese documento. Regístrate primero." });
  res.json({
    token: crearSesion("estudiante", e.id),
    estudiante: await perfilEstudiante(e.id),
  });
}));

// Perfil + estadísticas propias del estudiante autenticado
app.get("/api/estudiantes/yo", auth("estudiante"), wrap(async (req, res) => {
  const e = await perfilEstudiante(req.sesion.id);
  if (!e) return res.status(401).json({ error: "Sesión no válida." });
  res.json({ estudiante: e });
}));

app.put("/api/estudiantes/avatar", auth("estudiante"), wrap(async (req, res) => {
  const av = (req.body || {}).avatar;
  if (!AVATARES.includes(av)) return res.status(400).json({ error: "Avatar no válido." });
  await pool.query("UPDATE estudiantes SET avatar=? WHERE id=?", [av, req.sesion.id]);
  res.json({ estudiante: await perfilEstudiante(req.sesion.id) });
}));

// Guarda un reto terminado. Puntos y estrellas se calculan según los ACIERTOS REALES (Hallazgo C3 corregido)
app.post("/api/progreso", auth("estudiante"), wrap(async (req, res) => {
  const b = req.body || {};
  const opId = CLAVES.indexOf(b.operacion);
  const ac = Number(b.aciertos), er = Number(b.errores);
  if (
    opId < 1 ||
    !Number.isInteger(ac) ||
    !Number.isInteger(er) ||
    ac < 0 ||
    er < 0 ||
    ac + er !== PREGUNTAS_POR_RETO
  )
    return res.status(400).json({ error: "Datos del reto no válidos." });

  // Puntos y estrellas calculados únicamente sobre aciertos reales
  const puntos = ac * PUNTOS_POR_PREGUNTA;
  const estrellas = ac * ESTRELLAS_POR_PREGUNTA;
  const precision = Math.round((ac / PREGUNTAS_POR_RETO) * 100);

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    await conn.query(
      `INSERT INTO progreso_operacion (estudiante_id,operacion_id,aciertos,errores,estrellas_ganadas,puntos_ganados,precision_porcentaje)
       VALUES (?,?,?,?,?,?,?)`,
      [req.sesion.id, opId, ac, er, estrellas, puntos, precision]
    );
    // MySQL evalúa las asignaciones de izquierda a derecha: nivel usa los puntos ya actualizados.
    await conn.query(
      "UPDATE estudiantes SET puntos=puntos+?, estrellas=estrellas+?, nivel=1+FLOOR(puntos/?) WHERE id=?",
      [puntos, estrellas, PUNTOS_POR_NIVEL, req.sesion.id]
    );
    await conn.commit();
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
  res.json({ estudiante: await perfilEstudiante(req.sesion.id) });
}));

// Top Exploradores para la pantalla de acceso
app.get("/api/ranking", wrap(async (_req, res) => {
  const [rows] = await pool.query(
    "SELECT nombre,apellido,puntos,estrellas FROM estudiantes WHERE puntos>0 ORDER BY puntos DESC, estrellas DESC LIMIT 5"
  );
  res.json({ ranking: rows });
}));

// ---- Docentes (no existe registro: las cuentas se crean directamente en la BD) ----
app.post("/api/docente/login", authLimiter, wrap(async (req, res) => {
  const correo = String((req.body || {}).correo || "").trim().toLowerCase();
  const clave = String((req.body || {}).contrasena || "");
  const malo = () => res.status(401).json({ error: "Correo o contraseña incorrectos." });
  if (!correo || !clave) return malo();

  const [[p]] = await pool.query("SELECT * FROM profesores WHERE correo=?", [correo]);
  if (!p) return malo();

  let ok = false;
  if (/^\$2[aby]\$/.test(p.contrasena)) {
    ok = await bcrypt.compare(clave, p.contrasena);
  } else {
    // Si la contraseña estuviese en texto plano histórica, se compara y migra de inmediato a bcrypt
    ok = clave === p.contrasena;
    if (ok) {
      await pool.query("UPDATE profesores SET contrasena=? WHERE id=?", [
        await bcrypt.hash(clave, 10),
        p.id,
      ]);
    }
  }
  if (!ok) return malo();

  res.json({
    token: crearSesion("docente", p.id),
    docente: { id: p.id, nombre: p.nombre, apellido: p.apellido, correo: p.correo },
  });
}));

app.post("/api/docente/logout", auth("docente"), (req, res) => {
  // Con JWT el token expira o es eliminado en el cliente
  res.json({ ok: true, mensaje: "Sesión cerrada correctamente." });
});

app.get("/api/docente/estudiantes", auth("docente"), wrap(async (req, res) => {
  const colMap = { puntos: "puntos", nivel: "nivel", estrellas: "estrellas" };
  const col = colMap[req.query.orden] || "puntos";
  const dir = req.query.dir === "asc" ? "ASC" : "DESC";

  const [rows] = await pool.query(
    `SELECT id,nombre,apellido,numero_documento,nivel,puntos,estrellas FROM estudiantes
      ORDER BY ${col} ${dir}, puntos DESC, apellido ASC`
  );
  res.json({ estudiantes: rows });
}));

app.get("/api/docente/estudiantes/:id", auth("docente"), wrap(async (req, res) => {
  const e = await perfilEstudiante(Number(req.params.id));
  if (!e) return res.status(404).json({ error: "Estudiante no encontrado." });
  res.json({ estudiante: e });
}));

app.use("/api", (_req, res) => res.status(404).json({ error: "Ruta no encontrada." }));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Aritmética Interactiva en http://localhost:${PORT}`));
