import fs from 'node:fs';
import pg from 'pg';
import config from './config.js';
import { AJUSTES } from './recursos.js';
import * as semilla from './semilla.js';

const ESQUEMA = [
  `CREATE TABLE IF NOT EXISTS ajustes (
     clave TEXT PRIMARY KEY,
     valor TEXT NOT NULL DEFAULT ''
   )`,
  `CREATE TABLE IF NOT EXISTS habitaciones (
     id SERIAL PRIMARY KEY,
     numero INTEGER NOT NULL,
     nombre TEXT,
     tipo TEXT NOT NULL,
     cama TEXT,
     capacidad INTEGER,
     vista TEXT,
     descripcion TEXT,
     precio INTEGER,
     precio_fin_semana INTEGER,
     foto TEXT,
     visible BOOLEAN NOT NULL DEFAULT TRUE,
     orden INTEGER NOT NULL DEFAULT 0
   )`,
  `CREATE TABLE IF NOT EXISTS promociones (
     id SERIAL PRIMARY KEY,
     titulo TEXT NOT NULL,
     descripcion TEXT,
     etiqueta TEXT,
     aplica TEXT NOT NULL DEFAULT 'todo',
     descuento INTEGER,
     codigo TEXT,
     inicio TEXT,
     fin TEXT,
     foto TEXT,
     activa BOOLEAN NOT NULL DEFAULT TRUE,
     orden INTEGER NOT NULL DEFAULT 0
   )`,
  `CREATE TABLE IF NOT EXISTS agenda (
     id SERIAL PRIMARY KEY,
     titulo TEXT NOT NULL,
     fecha TEXT NOT NULL,
     hora TEXT,
     lugar TEXT,
     descripcion TEXT,
     precio INTEGER,
     foto TEXT,
     visible BOOLEAN NOT NULL DEFAULT TRUE,
     orden INTEGER NOT NULL DEFAULT 0
   )`,
  `CREATE TABLE IF NOT EXISTS paquetes (
     id SERIAL PRIMARY KEY,
     nombre TEXT NOT NULL,
     invitados INTEGER,
     precio INTEGER,
     incluye TEXT,
     destacado BOOLEAN NOT NULL DEFAULT FALSE,
     visible BOOLEAN NOT NULL DEFAULT TRUE,
     orden INTEGER NOT NULL DEFAULT 0
   )`,
  `CREATE TABLE IF NOT EXISTS espacios (
     id SERIAL PRIMARY KEY,
     nombre TEXT NOT NULL,
     descripcion TEXT,
     capacidad INTEGER,
     etiquetas TEXT,
     foto TEXT,
     visible BOOLEAN NOT NULL DEFAULT TRUE,
     orden INTEGER NOT NULL DEFAULT 0
   )`,
  `CREATE TABLE IF NOT EXISTS menu_categorias (
     id SERIAL PRIMARY KEY,
     nombre TEXT NOT NULL,
     nota TEXT,
     orden INTEGER NOT NULL DEFAULT 0
   )`,
  `CREATE TABLE IF NOT EXISTS platillos (
     id SERIAL PRIMARY KEY,
     categoria_id INTEGER NOT NULL REFERENCES menu_categorias(id) ON DELETE CASCADE,
     nombre TEXT NOT NULL,
     descripcion TEXT,
     precio INTEGER,
     disponible BOOLEAN NOT NULL DEFAULT TRUE,
     orden INTEGER NOT NULL DEFAULT 0
   )`,
  `CREATE TABLE IF NOT EXISTS solicitudes (
     id SERIAL PRIMARY KEY,
     tipo TEXT NOT NULL,
     nombre TEXT NOT NULL,
     telefono TEXT NOT NULL,
     correo TEXT,
     detalle JSONB NOT NULL DEFAULT '{}',
     estado TEXT NOT NULL DEFAULT 'nueva',
     notas TEXT,
     creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
   )`,
  `CREATE INDEX IF NOT EXISTS solicitudes_estado_idx ON solicitudes (estado, creado_en DESC)`,
  `CREATE TABLE IF NOT EXISTS imagenes (
     ruta TEXT PRIMARY KEY,
     datos BYTEA NOT NULL,
     mime TEXT NOT NULL,
     actualizado TIMESTAMPTZ NOT NULL DEFAULT NOW()
   )`,
];

let cliente;

async function abrir() {
  if (config.db.url) {
    const pool = new pg.Pool({
      connectionString: config.db.url,
      ssl: config.db.ssl ? { rejectUnauthorized: false } : false,
      max: 5,
    });
    return { query: (sql, params) => pool.query(sql, params).then((r) => r.rows), cerrar: () => pool.end() };
  }
  if (config.produccion) throw new Error('Falta DATABASE_URL: en producción los datos deben guardarse en PostgreSQL.');
  const { PGlite } = await import('@electric-sql/pglite');
  fs.mkdirSync(config.db.carpetaLocal, { recursive: true });
  const db = await PGlite.create(config.db.carpetaLocal);
  return { query: (sql, params) => db.query(sql, params).then((r) => r.rows), cerrar: () => db.close() };
}

export const query = (sql, params = []) => cliente.query(sql, params);

export async function insertar(tabla, datos) {
  const claves = Object.keys(datos);
  const marcas = claves.map((_, i) => `$${i + 1}`).join(', ');
  const [fila] = await query(
    `INSERT INTO ${tabla} (${claves.join(', ')}) VALUES (${marcas}) RETURNING *`,
    claves.map((k) => datos[k]),
  );
  return fila;
}

export async function actualizar(tabla, id, datos) {
  const claves = Object.keys(datos);
  const asignaciones = claves.map((k, i) => `${k} = $${i + 1}`).join(', ');
  const [fila] = await query(
    `UPDATE ${tabla} SET ${asignaciones} WHERE id = $${claves.length + 1} RETURNING *`,
    [...claves.map((k) => datos[k]), id],
  );
  return fila;
}

async function sembrar() {
  for (const grupo of AJUSTES) {
    for (const campo of grupo.campos) {
      await query('INSERT INTO ajustes (clave, valor) VALUES ($1, $2) ON CONFLICT (clave) DO NOTHING', [campo.clave, campo.defecto]);
    }
  }

  const [{ total }] = await query('SELECT COUNT(*)::int AS total FROM habitaciones');
  if (total > 0) return;

  for (const h of semilla.habitaciones) await insertar('habitaciones', h);
  for (const [i, e] of semilla.espacios.entries()) await insertar('espacios', { ...e, orden: i + 1 });
  for (const [i, p] of semilla.paquetes.entries()) await insertar('paquetes', { ...p, orden: i + 1 });
  for (const [i, c] of semilla.menu.entries()) {
    const categoria = await insertar('menu_categorias', { nombre: c.nombre, nota: c.nota, orden: i + 1 });
    for (const [j, [nombre, descripcion]] of c.platillos.entries()) {
      await insertar('platillos', { categoria_id: categoria.id, nombre, descripcion, orden: j + 1 });
    }
  }
}

export async function conectar() {
  cliente = await abrir();
  for (const sql of ESQUEMA) await query(sql);
  await sembrar();
  return config.db.url ? 'PostgreSQL' : `base local en ${config.db.carpetaLocal}`;
}

export const cerrar = () => cliente?.cerrar();
