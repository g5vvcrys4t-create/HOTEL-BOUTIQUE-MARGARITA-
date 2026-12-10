import crypto from 'node:crypto';
import config from './config.js';

const COOKIE = 'mg_admin';

const secreto = () =>
  config.admin.secreto || crypto.createHash('sha256').update(`margarita:${config.admin.password}`).digest('hex');

const firmar = (valor) => crypto.createHmac('sha256', secreto()).update(valor).digest('base64url');

function igual(a, b) {
  const ha = crypto.createHash('sha256').update(String(a)).digest();
  const hb = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}

export const loginDisponible = () => Boolean(config.admin.password);

export function credencialesValidas(usuario, password) {
  if (!loginDisponible()) return false;
  const okUsuario = igual(usuario || '', config.admin.usuario);
  const okPassword = igual(password || '', config.admin.password);
  return okUsuario && okPassword;
}

function leerCookie(req) {
  for (const parte of (req.headers.cookie || '').split(';')) {
    const [k, ...v] = parte.trim().split('=');
    if (k === COOKIE) return decodeURIComponent(v.join('='));
  }
  return null;
}

function tokenValido(token) {
  if (!token) return false;
  const [expira, firma] = token.split('.');
  if (!expira || !firma || !igual(firma, firmar(expira))) return false;
  return Number(expira) > Date.now();
}

const opcionesCookie = () => ({
  httpOnly: true,
  sameSite: 'strict',
  secure: config.produccion,
  path: '/',
});

export function iniciarSesion(res) {
  const duracion = config.admin.horasSesion * 3600 * 1000;
  const expira = String(Date.now() + duracion);
  res.cookie(COOKIE, `${expira}.${firmar(expira)}`, { ...opcionesCookie(), maxAge: duracion });
}

export function cerrarSesion(res) {
  res.clearCookie(COOKIE, opcionesCookie());
}

export const autenticado = (req) => tokenValido(leerCookie(req));

export function requiereAdmin(req, res, next) {
  if (autenticado(req)) return next();
  res.status(401).json({ error: 'Tu sesión terminó. Vuelve a entrar.' });
}
