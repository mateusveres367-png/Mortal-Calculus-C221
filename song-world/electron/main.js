// Song World for Windows: a window on the second monitor that follows Spotify.
//  - what is playing: Windows' own media controls, read by spotify.ps1 (no Spotify login)
//  - the sound: the PC's sound output, through Electron's loopback capture (never recorded or sent anywhere)
//  - lyrics: lyrics-source.js, kept in a small cache on disk
const { app, BrowserWindow, desktopCapturer, ipcMain, screen, session, shell } = require('electron');
const { spawn } = require('child_process'), path = require('path'), fs = require('fs'), readline = require('readline');
const findLyrics = require('./lyrics-source');
const FAKE = process.argv.includes('--fake');
let win, child, quitting = false, last = null, pageReady = false;
const art = new Map(), waiting = new Map();

const send = s => { last = s; if (pageReady && win && !win.isDestroyed()) win.webContents.send('state', s); };
const gotArt = (id, url) => { art.set(id, url); if (art.size > 30) art.delete(art.keys().next().value); (waiting.get(id) || []).forEach(f => f(url)); waiting.delete(id); };

function watchSpotify(delay = 1000) {
  if (FAKE) return require('../test/fake-spotify')(send, gotArt);
  if (process.platform !== 'win32') return console.log('Spotify can only be followed on Windows. Try: npm run fake');
  child = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', path.join(__dirname, 'spotify.ps1'), '-ParentId', process.pid], { windowsHide: true });
  const began = Date.now();
  readline.createInterface({ input: child.stdout }).on('line', line => {
    let m; try { m = JSON.parse(line); } catch { return; }
    if (m.type === 'state') send(m); else if (m.type === 'art') gotArt(m.id, m.data ? `data:${m.mime || 'image/png'};base64,${m.data}` : null); else if (m.type === 'error') console.log('spotify.ps1:', m.message);
  });
  child.stderr.on('data', d => console.log('spotify.ps1:', String(d).trim()));
  child.on('error', e => console.log('Could not start PowerShell:', e.message));
  child.on('exit', () => { if (!quitting) setTimeout(watchSpotify, delay, Date.now() - began > 60000 ? 1000 : Math.min(delay * 2, 30000)); });
}

const cacheFile = () => path.join(app.getPath('userData'), 'lyrics.json');
let cache = null;
async function lyrics(song) {
  if (!song || typeof song.title !== 'string' || typeof song.artist !== 'string') return { synced: null };
  if (!cache) { try { cache = JSON.parse(fs.readFileSync(cacheFile(), 'utf8')); } catch { cache = {}; } }
  const key = [song.artist, song.title, Math.round(song.duration || 0)].join('|').toLowerCase();
  if (cache[key]) return { synced: cache[key] };
  const r = await findLyrics({ title: song.title, artist: song.artist, album: String(song.album || ''), duration: Number(song.duration) || 0 });
  if (r.why) console.log('Lyrics:', r.why);
  if (r.synced) { cache[key] = r.synced; const ks = Object.keys(cache); if (ks.length > 800) delete cache[ks[0]]; fs.writeFile(cacheFile(), JSON.stringify(cache), () => {}); }
  return r;
}

function open() {
  const main = screen.getPrimaryDisplay(), second = screen.getAllDisplays().find(d => d.id !== main.id), a = (second || main).workArea;
  const w = Math.min(1280, a.width - 80), h = Math.min(720, a.height - 80);
  win = new BrowserWindow({ x: a.x + Math.round((a.width - w) / 2), y: a.y + Math.round((a.height - h) / 2), width: w, height: h, backgroundColor: '#0b0f14', title: 'Song World', autoHideMenuBar: true, fullscreen: !!second && !FAKE,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, nodeIntegration: false, backgroundThrottling: false } });
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https:/.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', e => e.preventDefault());
  win.webContents.on('console-message', e => { if (e.level === 'error') console.log('page:', e.message); });
  win.loadFile(path.join(__dirname, '..', 'index.html'));
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.whenReady().then(() => {
    session.defaultSession.setDisplayMediaRequestHandler(async (_, done) => {
      try { const [src] = await desktopCapturer.getSources({ types: ['screen'], thumbnailSize: { width: 0, height: 0 } }); done(src ? { video: src, audio: 'loopback' } : {}); } catch (e) { console.log('Sound capture:', e.message); done({}); }
    });
    ipcMain.handle('lyrics', (_, s) => lyrics(s));
    ipcMain.handle('art', (_, id) => art.has(id) ? art.get(id) : new Promise(ok => { waiting.set(id, [...(waiting.get(id) || []), ok]); setTimeout(ok, 5000, null); }));
    ipcMain.on('fullscreen', (_, v) => win.setFullScreen(v === 'toggle' ? !win.isFullScreen() : !!v));
    // The page may only start listening after a "click", so the app gives it one.
    ipcMain.on('ready', () => { pageReady = true; win.webContents.executeJavaScript('startListening()', true).then(ok => console.log(ok ? 'Listening to the PC sound.' : 'No sound capture.')).catch(e => console.log('Sound:', e.message)); if (last) send(last); });
    open(); watchSpotify();
  });
  app.on('before-quit', () => { quitting = true; child?.kill(); });
  app.on('window-all-closed', () => app.quit());
}
