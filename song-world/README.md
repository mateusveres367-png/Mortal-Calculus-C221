# Song World

A music visualizer for a second monitor. It follows Spotify, and every song becomes a different place, with timed lyrics sitting quietly in the scenery. It is a separate project from the game in the rest of this repository.

## Run it on Windows

1. Install [Node.js](https://nodejs.org) (22.12 or newer) if it isn't there.
2. Double-click `Start Song World.bat`. The first start downloads Electron, so it takes a little longer.
3. Play a song in the Spotify desktop app.

It opens full screen on the second monitor, or in a window if there is only one. `index.html` also opens on its own in a browser as a demo.

| Key | Does |
| --- | --- |
| L | Lyrics on or off |
| S | Change the scene for this song (remembered) |
| `[` and `]` | Lyrics later or earlier by 0.1 s (remembered for the song) |
| T | Tap timing: press Space on every word as it is sung, then T to save |
| E | Light mode, for when a game is running |
| F, Esc | Full screen, back to a window |

## How it works

- `electron/spotify.ps1` reads the title, artist, cover and position from Windows' media controls. No Spotify login.
- `electron/main.js` opens the window and captures the PC's sound output. Nothing is recorded or sent.
- `electron/lyrics-source.js` asks lrclib.net for timed lyrics. Only title, artist, album and length are sent. Results are cached on disk.
- `src/worlds.js` decides which place a song gets. Favourites are in `SW.SPECIAL`; other songs get a place from their name and colours from their cover.
- `src/shaders.js` draws the places, `src/lyrics.js` times and letters the words, `src/engine.js` puts it together, `src/app.js` is the player and controls, `src/demo.js` is the browser demo's music.

LRCLIB normally times whole lines. For favourites the app guesses each word's time from its length, and tapping (T) replaces the guess with exact timing. Don't commit lyrics of real songs.

## Tests

- `npm test`: lyric timing, song matching, lyrics lookup.
- `npm run fake`: the app with a pretend Spotify.
- `node test/look.js 0 455 out.png`: a screenshot of a demo tune (needs Playwright).

## Still to check on a real Windows PC

This was written on Linux, so these parts have never run:

1. `spotify.ps1` reports the right song, cover, play/pause and position. Run it alone with `powershell -ExecutionPolicy Bypass -File electron\spotify.ps1`.
2. The console says "Listening to the PC sound." and the scene reacts to the music.
3. Lyrics from lrclib.net arrive and are in time, including after a skip, a seek and a pause.
4. It opens on the second monitor and stays smooth, also with a game running.

Known limit: it hears all PC sound, so game and chat audio also move the scene. Listening to Spotify alone needs Windows' per-process loopback capture, which would be a small native helper.
