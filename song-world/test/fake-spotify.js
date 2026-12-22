// Pretends to be Spotify (npm run fake): two songs, 14 seconds each, so the app can be tried without Windows or Spotify.
module.exports = (send, gotArt) => {
  const songs = [{ title: 'Marvins Room', artist: 'Drake', album: 'Test' }, { title: 'Made Up Tune', artist: 'Nobody', album: 'Test' }], t0 = Date.now();
  let seen = -1;
  setInterval(() => { const t = (Date.now() - t0) / 1000, i = Math.floor(t / 14) % 2, s = songs[i], id = `${s.artist}|${s.title}|${s.album}`;
    send({ type: 'state', id, ...s, playing: true, position: t % 14, duration: 200, at: Date.now() }); if (i !== seen) { seen = i; gotArt(id, null); } }, 400);
};
