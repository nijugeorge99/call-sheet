const test = require('node:test'), a = require('node:assert/strict'), C = require('./lib.js');
const base = () => ({
  day: { date: '2026-12-18', loc: 'Kochi', call: '06:30' },
  scenes: [{ id: '1', num: '10', desc: 'B', time: '09:00' }, { id: '2', num: '2', desc: 'A', time: '09:00' }, { id: '3', num: '1', desc: 'C', time: '07:00' }],
  cast: [{ id: '4', name: 'Meera Ó', role: 'Lead', time: '06:00' }],
});
test('timeline is in time order, scene numbers sort numerically', () => {
  a.deepEqual(C.timeline(base()).map(i => i.title), ['Meera Ó', 'General call', 'Scene 1', 'Scene 2', 'Scene 10']);
});
test('share link round-trips, including non-English characters', () => {
  const back = C.decode(C.encode(base()));
  a.deepEqual(back, C.clean(base()));
  a.equal(back.cast[0].name, 'Meera Ó');
});
test('broken links and bad data are rejected or dropped', () => {
  a.equal(C.decode('not-a-valid-link'), null);
  a.equal(C.clean({ day: {}, scenes: [{ num: '', time: '09:00' }, { num: '1', time: '99:99' }], cast: [] }).scenes.length, 0);
});
test('status counts down to the shoot', () => {
  const d = { date: '2026-12-18', call: '06:30' };
  a.equal(C.status(d, new Date(2026, 11, 18, 5, 0)).text, 'Call in 1h 30m');
  a.equal(C.status(d, new Date(2026, 11, 16, 12, 0)).text, '2 days to shoot');
});
test('locked link needs the right passphrase', async () => {
  const l = await C.lock(base(), 'clapper1');
  a.deepEqual(await C.unlock(l, 'clapper1'), C.clean(base()));
  a.equal(await C.unlock(l, 'wrong'), null);
  a.ok(!l.includes('Kochi'));
});
