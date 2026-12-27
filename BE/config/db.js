require("dotenv").config();
const mysql = require("mysql2/promise");


const production = process.env.NODE_ENV === "production";
if (production) {
  for (const key of ["DB_HOST", "DB_USER", "DB_PASSWORD", "DB_NAME"]) {
    if (!process.env[key]?.trim()) throw new Error("Thiếu " + key);
  }
}
const tls = production || process.env.DB_SSL === "true";

const pool = mysql.createPool({
  ssl: tls ? {
    rejectUnauthorized: true,
    verifyIdentity: true,
    minVersion: "TLSv1.2",
    ca: process.env.DB_SSL_CA?.replace(/\\n/g, "\n") || undefined,
  } : undefined,
  connectTimeout: 10000,
  queueLimit: 100,
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  port: process.env.DB_PORT,
  waitForConnections: true,
  connectionLimit: 10,
});

module.exports = pool;