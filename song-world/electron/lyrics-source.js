// Timed lyrics from LRCLIB (lrclib.net, free, no account). Only the song's title, artist, album and length are sent.
const HOST = process.env.SONGWORLD_LYRICS || 'https://lrclib.net';
const clean = s => s.replace(/\s*[([](feat|ft|with|remaster)[^)\]]*[)\]]/gi, '').replace(/\s+-\s+.*(remaster|version|edit|mix|live|ao vivo).*$/i, '').trim();

module.exports = async function findLyrics({ title, artist, album, duration }, fetch = globalThis.fetch) {
  const get = async (path, q) => {
    const r = await fetch(`${HOST}/api/${path}?${new URLSearchParams(q)}`, { headers: { 'User-Agent': 'SongWorld/0.1' }, signal: AbortSignal.timeout(9000) });
    if (r.status === 404) return null;
    if (!r.ok) throw Error('lyrics site answered ' + r.status);
    return r.json();
  };
  const first = artist.split(/,|;| & /)[0].trim();
  try {
    if (duration) for (const a of new Set([artist, first])) {
      const hit = await get('get', { track_name: title, artist_name: a, album_name: album || '', duration: Math.round(duration) });
      if (hit?.syncedLyrics) return { synced: hit.syncedLyrics };
    }
    const list = (await get('search', { track_name: clean(title), artist_name: first })) || [];
    const near = list.filter(x => x.syncedLyrics && (!duration || Math.abs(x.duration - duration) <= 4)).sort((a, b) => Math.abs(a.duration - duration) - Math.abs(b.duration - duration));
    return { synced: near[0]?.syncedLyrics || null };
  } catch (e) { return { synced: null, offline: true, why: String(e.message || e) }; }
};
