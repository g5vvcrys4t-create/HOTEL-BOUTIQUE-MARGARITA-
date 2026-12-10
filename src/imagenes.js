import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import config from './config.js';
import { query } from './db.js';

const PAGINAS = {
  'index.html': 'Inicio',
  'habitaciones.html': 'Habitaciones',
  'fonda.html': 'Fonda',
  'eventos.html': 'Bodas y eventos',
  'contacto.html': 'Contacto',
};

const RUTA_VALIDA = /^img\/[\w-]+(\/[\w-]+)*\.(jpe?g|png|webp)$/i;

const guardadas = new Map();

export const rutaValida = (ruta) => typeof ruta === 'string' && RUTA_VALIDA.test(ruta);

export async function cargar() {
  const filas = await query('SELECT ruta, actualizado FROM imagenes');
  guardadas.clear();
  for (const f of filas) guardadas.set(f.ruta, new Date(f.actualizado).getTime());
}

export const version = (ruta) => guardadas.get(ruta);

export async function guardar(buffer, ruta) {
  const destino = ruta || `img/subidas/${crypto.randomUUID()}.jpg`;
  if (!rutaValida(destino)) throw Object.assign(new Error('Ruta de imagen inválida.'), { status: 400 });
  let datos;
  try {
    datos = await sharp(buffer)
      .rotate()
      .resize({ width: 1920, height: 1920, fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality: 82, mozjpeg: true })
      .toBuffer();
  } catch {
    throw Object.assign(new Error('El archivo no es una imagen válida.'), { status: 400 });
  }
  await query(
    `INSERT INTO imagenes (ruta, datos, mime, actualizado) VALUES ($1, $2, 'image/jpeg', NOW())
     ON CONFLICT (ruta) DO UPDATE SET datos = EXCLUDED.datos, mime = EXCLUDED.mime, actualizado = NOW()`,
    [destino, datos],
  );
  guardadas.set(destino, Date.now());
  return destino;
}

export async function borrar(ruta) {
  await query('DELETE FROM imagenes WHERE ruta = $1', [ruta]);
  guardadas.delete(ruta);
}

export async function servir(req, res, next) {
  const ruta = `img/${[].concat(req.params.ruta).join('/')}`;
  if (!guardadas.has(ruta)) return next();
  const [fila] = await query('SELECT datos, mime, actualizado FROM imagenes WHERE ruta = $1', [ruta]);
  if (!fila) return next();
  const etag = `"${new Date(fila.actualizado).getTime().toString(36)}"`;
  res.set({ 'Content-Type': fila.mime, 'Cache-Control': 'public, max-age=300', ETag: etag });
  if (req.headers['if-none-match'] === etag) return res.status(304).end();
  res.send(Buffer.from(fila.datos));
}

async function existeArchivo(ruta) {
  try {
    await fs.access(path.join(config.publico, ruta));
    return true;
  } catch {
    return false;
  }
}

export async function espacios(habitaciones) {
  const lista = [];
  const vistas = new Set();
  const patron = /data-file="(img\/[^"]+)"[^>]*>\s*<img[^>]*alt="([^"]*)"/g;
  for (const [archivo, pagina] of Object.entries(PAGINAS)) {
    const html = await fs.readFile(path.join(config.publico, archivo), 'utf8');
    for (const [, ruta, alt] of html.matchAll(patron)) {
      if (vistas.has(ruta)) continue;
      vistas.add(ruta);
      lista.push({ ruta, pagina, descripcion: alt });
    }
  }
  for (const h of habitaciones) {
    if (!h.foto || vistas.has(h.foto)) continue;
    vistas.add(h.foto);
    lista.push({ ruta: h.foto, pagina: 'Habitaciones', descripcion: `Habitación ${h.nombre || h.numero}` });
  }
  return Promise.all(
    lista.map(async (e) => ({
      ...e,
      personalizada: guardadas.has(e.ruta),
      original: await existeArchivo(e.ruta),
      version: guardadas.get(e.ruta) || null,
    })),
  );
}
