// node test/unit.js : lyric timing, song matching and the lyrics lookup, without a browser or the internet
const assert = require('assert'), http = require('http'), path = require('path');
global.window = global; global.localStorage = { getItem: () => null }; require('../src/worlds.js'); require('../src/lyrics.js');
let n = 0; const ok = (name, f) => Promise.resolve().then(f).then(() => { n++; console.log('ok  ' + name); });
(async () => {
  await ok('reads line-timed lyrics, repeats, offsets and gaps', () => {
    const l = SW.parseLRC('[ar:x]\n[00:10.00][00:30.50]One two\n[00:14.00]\n[00:20.5]Olá coração');
    assert.deepEqual(l.map(x => x.start), [10, 20.5, 30.5]); assert.equal(l[0].end, 13); assert.equal(l[1].words[1].x, 'coração');
    assert.equal(SW.parseLRC('[offset:+500]\n[00:10.00]Hi')[0].start, 9.5);
  });
  await ok('reads word-timed lyrics', () => { const [l] = SW.parseLRC('[00:04.00]<00:04.00>Word <00:05.00>timed <00:12.00>line'); assert(l.timed); assert.deepEqual(l.words.map(w => w.t), [4, 5, 12]); });
  await ok('guessed word times stay in order inside the line', () => {
    const [l] = SW.guessWords(SW.parseLRC('[00:10.00]a beautiful evening\n[00:12.00]next')); assert.equal(l.words[0].t, 10);
    for (let i = 1; i < 3; i++) assert(l.words[i].t > l.words[i - 1].t); assert(l.words[2].t + l.words[2].d <= 12.001); assert(l.words[1].d > l.words[0].d);
  });
  await ok('favourites get their own place; others are stable', () => {
    assert.equal(SW.place({ title: 'Passionfruit', artist: 'Drake' }).world, 'green'); assert.equal(SW.place({ title: "Marvin's Room", artist: 'Drake' }).world, 'city');
    assert.equal(SW.place({ title: 'Nutshell - Live', artist: 'Alice In Chains' }).world, 'lake'); assert(!SW.place({ title: 'Passionfruit', artist: 'Someone' }).special);
    const a = SW.place({ title: 'X', artist: 'Y' }); assert.equal(a.world, SW.place({ title: 'X', artist: 'Y' }).world);
    const c = {}; for (let i = 0; i < 400; i++) { const w = SW.place({ title: 'song ' + i, artist: 'a' + i }).world; c[w] = (c[w] || 0) + 1; } assert.equal(Object.keys(c).length, 4); assert(Math.min(...Object.values(c)) > 60);
  });
  const asked = [], srv = http.createServer((q, r) => { asked.push(q.url); const u = new URL(q.url, 'http://x');
    if (u.pathname === '/api/get') { if (u.searchParams.get('track_name') === 'Exact') return r.end(JSON.stringify({ syncedLyrics: '[00:01.00]a' })); r.statusCode = 404; return r.end('{}'); }
    if (u.searchParams.get('track_name') === 'Broken') { r.statusCode = 500; return r.end(); }
    r.end(JSON.stringify([{ duration: 300, syncedLyrics: 'far' }, { duration: 201, syncedLyrics: 'near' }, { duration: 200, syncedLyrics: null }])); });
  await new Promise(f => srv.listen(0, f)); process.env.SONGWORLD_LYRICS = 'http://127.0.0.1:' + srv.address().port; const find = require('../electron/lyrics-source');
  await ok('lyrics lookup: exact match, then nearest length, then plain failure', async () => {
    assert.equal((await find({ title: 'Exact', artist: 'A', duration: 200 })).synced, '[00:01.00]a');
    assert.equal((await find({ title: 'Song (feat. B) - 2011 Remaster', artist: 'A, B', duration: 200 })).synced, 'near'); assert(asked.at(-1).includes('track_name=Song&artist_name=A'));
    assert.equal((await find({ title: 'Song', artist: 'A', duration: 100 })).synced, null); assert((await find({ title: 'Broken', artist: 'A', duration: 9 })).offline);
  });
  srv.close(); console.log(n + ' passed');
})().catch(e => { console.error('FAILED', e); process.exit(1); });
