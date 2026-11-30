// Simple JSON-file storage. All checks live in data/checks.json, newest first.
import { randomUUID } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const DATA_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'data');
const DATA_FILE = join(DATA_DIR, 'checks.json');

function load() {
  try {
    return JSON.parse(readFileSync(DATA_FILE, 'utf8'));
  } catch {
    return []; // no file yet, or unreadable: start empty
  }
}

function save(checks) {
  mkdirSync(DATA_DIR, { recursive: true });
  writeFileSync(DATA_FILE, JSON.stringify(checks, null, 2));
}

let checks = load();

export const store = {
  list: () => checks,

  get: (id) => checks.find((c) => c.id === id) ?? null,

  add(data) {
    const check = { id: randomUUID(), createdAt: new Date().toISOString(), ...data };
    checks = [check, ...checks];
    save(checks);
    return check;
  },

  remove(id) {
    const before = checks.length;
    checks = checks.filter((c) => c.id !== id);
    if (checks.length === before) return false;
    save(checks);
    return true;
  },
};
