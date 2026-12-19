// Pure logic for the call sheet: no DOM, so it can be unit-tested in Node.
(function (g) {
  const T = /^([01]\d|2[0-3]):[0-5]\d$/;
  const S = (v, n = 120) => String(v == null ? '' : v).slice(0, n);
  const toMin = t => (T.test(t) ? +t.slice(0, 2) * 60 + +t.slice(3) : NaN);
  const ORDER = { gen: 0, cast: 1, scene: 2 };

  // Merge general call, cast and scenes into one list in time order.
  function timeline(s) {
    const a = [];
    if (T.test(s.day.call)) a.push({ type: 'gen', time: s.day.call, title: 'General call', sub: s.day.loc, k: '' });
    s.cast.forEach(c => a.push({ type: 'cast', time: c.time, title: c.name, sub: c.role, k: c.name, id: c.id }));
    s.scenes.forEach(x => a.push({ type: 'scene', time: x.time, title: 'Scene ' + x.num, sub: x.desc, k: x.num, id: x.id }));
    return a.filter(i => T.test(i.time)).sort((p, q) =>
      toMin(p.time) - toMin(q.time) || ORDER[p.type] - ORDER[q.type] ||
      p.k.localeCompare(q.k, undefined, { numeric: true }));
  }

  // Sanitise any state that comes from storage or a shared link (untrusted).
  function clean(s) {
    if (!s || typeof s !== 'object') return null;
    const d = s.day || {}, ok = t => (T.test(t) ? t : '');
    const list = v => (Array.isArray(v) ? v.slice(0, 60) : []);
    return {
      day: { prod: S(d.prod, 80), date: /^\d{4}-\d{2}-\d{2}$/.test(d.date) ? d.date : '', loc: S(d.loc), call: ok(d.call) },
      scenes: list(s.scenes).map((x, i) => ({ id: 's' + i, num: S(x.num, 8), desc: S(x.desc, 200), time: ok(x.time) })).filter(x => x.num && x.time),
      cast: list(s.cast).map((x, i) => ({ id: 'c' + i, name: S(x.name, 60), role: S(x.role, 60), time: ok(x.time) })).filter(x => x.name && x.time),
    };
  }

  // URL-safe base64, so a whole call sheet fits in a link.
  const b64 = u => { let t = ''; u.forEach(x => (t += String.fromCharCode(x))); return btoa(t).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const unb64 = h => Uint8Array.from(atob(h.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  const encode = s => b64(new TextEncoder().encode(JSON.stringify(s)));
  function decode(h) {
    try { return clean(JSON.parse(new TextDecoder().decode(unb64(h)))); } catch (e) { return null; }
  }

  // Optional passphrase lock: PBKDF2 -> AES-GCM. Link = salt(16) + iv(12) + ciphertext.
  const W = globalThis.crypto && globalThis.crypto.subtle ? globalThis.crypto : (typeof require !== 'undefined' ? require('node:crypto').webcrypto : null);
  async function key(pw, salt) {
    const m = await W.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']);
    return W.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 150000, hash: 'SHA-256' }, m, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }
  async function lock(s, pw) {
    const salt = W.getRandomValues(new Uint8Array(16)), iv = W.getRandomValues(new Uint8Array(12));
    const ct = new Uint8Array(await W.subtle.encrypt({ name: 'AES-GCM', iv }, await key(pw, salt), new TextEncoder().encode(JSON.stringify(s))));
    const out = new Uint8Array(28 + ct.length); out.set(salt); out.set(iv, 16); out.set(ct, 28);
    return b64(out);
  }
  async function unlock(h, pw) {
    try {
      const u = unb64(h), d = await W.subtle.decrypt({ name: 'AES-GCM', iv: u.slice(16, 28) }, await key(pw, u.slice(0, 16)), u.slice(28));
      return clean(JSON.parse(new TextDecoder().decode(d)));
    } catch (e) { return null; }
  }

  // Text for the island: how far away is the shoot?
  function status(d, now = new Date()) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d.date) || !T.test(d.call)) return null;
    const [y, m, n] = d.date.split('-').map(Number), [h, mi] = d.call.split(':').map(Number);
    const ms = new Date(y, m - 1, n, h, mi) - now;
    const days = Math.round((new Date(y, m - 1, n) - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5);
    if (days > 0) return { text: days + (days === 1 ? ' day' : ' days') + ' to shoot', days };
    if (days < 0) return { text: 'Shoot wrapped', days };
    if (ms > 0) { const k = Math.round(ms / 6e4); return { text: 'Call in ' + (k >= 60 ? Math.floor(k / 60) + 'h ' : '') + (k % 60) + 'm', days }; }
    return { text: 'On set today', days };
  }

  const nextIdx = (items, now = new Date()) => items.findIndex(i => toMin(i.time) >= now.getHours() * 60 + now.getMinutes());

  const API = { toMin, timeline, clean, encode, decode, lock, unlock, canLock: !!W, status, nextIdx };
  if (typeof module !== 'undefined') module.exports = API; else g.CallSheet = API;
})(this);
