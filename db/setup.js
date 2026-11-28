require("dotenv").config();
const fs = require("fs");
const path = require("path");
const mysql = require("mysql2/promise");

async function importarBD() {
  const sqlPath = path.join(__dirname, "Base_de_Datos.sql");
  if (!fs.existsSync(sqlPath)) {
    console.error("No se encontró el archivo:", sqlPath);
    process.exit(1);
  }

  const sql = fs.readFileSync(sqlPath, "utf8");

  console.log("Intentando conectar a MySQL...");
  console.log(`Host: ${process.env.DB_HOST || "127.0.0.1"}`);
  console.log(`Usuario: ${process.env.DB_USER || "root"}`);
  console.log(`Contraseña configurada en .env: ${process.env.DB_PASSWORD ? "******" : "(vacía)"}`);

  let conn;
  try {
    conn = await mysql.createConnection({
      host: process.env.DB_HOST || "127.0.0.1",
      port: +process.env.DB_PORT || 3306,
      user: process.env.DB_USER || "root",
      password: process.env.DB_PASSWORD || "",
      multipleStatements: true,
    });
  } catch (err) {
    console.error("\n❌ Error conectando a MySQL:");
    if (err.code === "ER_ACCESS_DENIED_ERROR") {
      console.error("Tu usuario 'root' requiere una contraseña válida.");
      console.error("Por favor abre el archivo .env y coloca tu contraseña en DB_PASSWORD=tu_contraseña");
    } else {
      console.error(err.message);
    }
    process.exit(1);
  }

  try {
    console.log("Ejecutando script Base_de_Datos.sql...");
    await conn.query(sql);
    console.log("✅ ¡Base de datos 'aritmetica_interactiva' y tablas importadas con éxito!");
  } catch (err) {
    console.error("❌ Error ejecutando script SQL:", err.message);
  } finally {
    if (conn) await conn.end();
  }
}

importarBD();
