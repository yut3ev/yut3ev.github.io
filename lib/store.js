import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { seed } from './seed.js';

export const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(ROOT_DIR, 'data'));
export const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');
export const DB_FILE = path.join(DATA_DIR, 'db.json');
export const PW_FILE = path.join(DATA_DIR, 'initial-admin-password.txt');
export const PUBLIC_DIR = path.join(ROOT_DIR, 'public');
export const PUBLIC_DATA_FILE = path.join(PUBLIC_DIR, 'data', 'site.json');
export const PUBLIC_UPLOAD_DIR = path.join(PUBLIC_DIR, 'uploads');
export const COLLECTIONS = ['projects', 'writeups', 'certificates', 'hof', 'platforms', 'socials', 'skills', 'experience'];

export function hashPassword(pw, salt = crypto.randomBytes(16).toString('hex')) {
  return { salt, hash: crypto.scryptSync(String(pw), salt, 64).toString('hex') };
}

export function verifyPassword(pw, auth) {
  if (!auth?.salt || !auth?.hash) return false;
  const a = Buffer.from(hashPassword(pw, auth.salt).hash, 'hex');
  const b = Buffer.from(auth.hash, 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function newSecret() {
  return crypto.randomBytes(32).toString('hex');
}

export function saveDB(db) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmp = DB_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2));
  fs.renameSync(tmp, DB_FILE);

  // Sync sanitized copy (without auth) for static GitHub Pages deployment
  fs.mkdirSync(path.dirname(PUBLIC_DATA_FILE), { recursive: true });
  const { auth, ...pub } = db;
  const pubTmp = PUBLIC_DATA_FILE + '.tmp';
  fs.writeFileSync(pubTmp, JSON.stringify(pub, null, 2));
  fs.renameSync(pubTmp, PUBLIC_DATA_FILE);
}

export function loadDB() {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  let db;
  let dirty = false;
  let initialPassword = null;

  if (fs.existsSync(DB_FILE)) {
    db = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
  } else {
    db = seed();
    dirty = true;
  }
  db.settings ||= {};
  for (const c of COLLECTIONS) if (!Array.isArray(db[c])) { db[c] = []; dirty = true; }

  if (!db.auth?.hash) {
    initialPassword = process.env.ADMIN_PASSWORD || crypto.randomBytes(9).toString('base64url');
    db.auth = { ...hashPassword(initialPassword), secret: newSecret() };
    dirty = true;
  }
  if (!db.auth.secret) { db.auth.secret = newSecret(); dirty = true; }
  if (dirty) saveDB(db);
  return { db, initialPassword };
}
