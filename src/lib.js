// Demo data layer: stands in for the server and keeps everything in this browser.
import qrcode from 'qrcode-generator';
import seed from './seed.json';
export const load = (k, f) => { try { return JSON.parse(localStorage.getItem(k)) ?? f; } catch { return f; } };
export const keep = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
let memory;
const read = () => load('demo-db2', memory) || structuredClone({ ...seed, orders: [], counter: 0, requests: [] });
const write = (db) => { memory = db; keep('demo-db2', db); };
const uid = () => Math.random().toString(36).slice(2, 10);
const fail = (message, status = 400) => { throw Object.assign(new Error(message), { status }); };
export const tableUrl = (db, t) => (db.settings.baseUrl || location.href.split('#')[0]) + '#/t/' + encodeURIComponent(t);
export const qr = (text) => { const q = qrcode(0, 'M'); q.addData(text); q.make(); return q.createDataURL(6, 12); };
export const reset = () => { try { Object.keys(localStorage).filter((k) => /^(demo-|cart:|orders$|customerName$)/.test(k)).forEach((k) => localStorage.removeItem(k)); } catch {} memory = null; };
let admin = false;

export async function api(method, url, body) {
  const db = read(), [path, query] = url.split('?'), p = path.split('/').slice(2), params = new URLSearchParams(query);
  const now = Date.now(), done = (out = { ok: true }) => { write(db); return out; };
  if (p[0] === 'menu') return db;
  if (p[0] === 'requests') { db.requests.push({ ...body, id: uid() }); return done(); }
  if (p[0] === 'orders') {
    if (p[1] === 'status') return { orders: db.orders.filter((o) => params.get('ids').split(',').includes(o.id)) };
    if (p[2] === 'cancel') {
      const o = db.orders.find((x) => x.id === p[1]);
      if (o?.status !== 'new') fail('The kitchen has already started this order.', 409);
      return done(Object.assign(o, { status: 'cancelled', updatedAt: now }));
    }
    if (!db.settings.acceptingOrders) fail('We are not taking orders right now.', 503);
    const items = body.items.map(({ id, qty }) => {
      const i = db.items.find((x) => x.id === id);
      if (!i?.available) fail('An item in your order is sold out.', 409);
      return { id, name: i.name, price: i.price, qty, prep: i.prep || 15 };
    });
    const subtotal = items.reduce((a, l) => a + l.price * l.qty, 0), discount = body.coupon === 'WELCOME10' ? Math.round(subtotal * 10) / 100 : 0, tax = Math.round((subtotal - discount) * db.settings.taxPercent) / 100;
    const eta = now + (Math.max(...items.map((l) => l.prep)) + items.reduce((n, l) => n + l.qty - 1, 0)) * 60000;
    const order = { ...body, items, id: uid(), number: '#' + String(++db.counter).padStart(3, '0'), subtotal, discount, eta, tax, total: subtotal - discount + tax, status: 'new', createdAt: now, updatedAt: now };
    db.orders.unshift(order);
    return done(order);
  }
  const [, kind, id, action] = p;
  const session = (v) => { admin = v; try { sessionStorage.setItem('demo-admin', v ? '1' : ''); } catch {} };
  if (kind === 'login') { if (body.password !== 'admin123') fail('Wrong password.', 401); session(true); return {}; }
  if (kind === 'logout') { session(false); return {}; }
  try { admin ||= !!sessionStorage.getItem('demo-admin'); } catch {}
  if (!admin) fail('Please log in', 401);
  if (kind === 'data') {
    const since = new Date().setHours(0, 0, 0, 0) - (Number(params.get('days')) - 1) * 864e5;
    return { ...db, orders: db.orders.filter((o) => o.createdAt >= since || ['new', 'preparing', 'ready'].includes(o.status)), tables: db.settings.tables.map((label) => ({ label, url: tableUrl(db, label) })) };
  }
  if (kind === 'settings') {
    const tables = [...new Set(body.tables.map((t) => t.trim()).filter(Boolean))];
    if (!body.name.trim() || !tables.length) fail('Enter a name and at least one table.');
    Object.assign(db.settings, body, { tables, taxPercent: Math.max(0, Number(body.taxPercent) || 0) });
    return done();
  }
  if (kind === 'orders') return done(Object.assign(db.orders.find((o) => o.id === id), body, { updatedAt: now }));
  const list = db[kind], i = list.findIndex((x) => x.id === id);
  if (action === 'move') { const j = i + body.dir; if (list[j]) [list[i], list[j]] = [list[j], list[i]]; return done(); }
  if (method === 'DELETE') {
    if (kind === 'categories' && db.items.some((x) => x.categoryId === id)) fail('Move or delete its items first.', 409);
    list.splice(i, 1);
    return done();
  }
  const value = kind === 'items' ? { ...body, price: Number(body.price) } : body;
  if (method === 'POST') list.push({ ...value, id: uid() });
  else Object.assign(list[i], value);
  return done();
}
