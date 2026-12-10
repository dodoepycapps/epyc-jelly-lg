# EPYC Jelly for LG webOS

A Jellyfin client for LG TVs (webOS 6 and later, Chromium 79), the sibling of the Android TV app and free software like it (GPL version 2, see `LICENSE`). Privacy policy: [`PRIVACY.md`](PRIVACY.md).

## Working on it

Two development tools are needed, esbuild and the LG CLI (`npm install`, or a folder named in `EPYC_LG_TOOLS` whose `node_modules` holds them).

```
node tools/build.js     # src/ -> build/app/
node tools/serve.js     # http://localhost:8793, for a desktop browser at 1920x1080
npm run package         # build/ipk/app.epyc.jelly_<version>_all.ipk
```

In a desktop browser: arrows, Enter (hold it, or right-click, for the long press), Escape for Back.

- `strings/*.json` are the texts (English is the base, French, Spanish and German). They come from the Android app: `node tools/import-strings.js`. No text is written in the code; the build fails on a missing one. `strings/lg/*.json` hold the few texts that differ on a TV; the build lays them over the imported ones, and the import leaves them alone.
- `src/profile.js` tells the server what the TV plays by itself.
- `src/focus.js` moves the focus; `src/playback.js` is the conversation with the server during playback.
- The minimum engine is Chromium 79: no flex `gap`, `aspect-ratio`, `inset` or `replaceAll`.

Not in this version: music, live TV, books, playlists, downloads, SyncPlay, styled ASS subtitles, online subtitles.

Trying it on a TV (in French): `docs/tester-sur-ma-tv.md`.
