# Java After Dark — Motorcycle Touring Journal

A single-page, moonlit photo journal of motorcycle trips across Java, Indonesia.
Plain HTML + CSS + JS: no build step, no dependencies. Works on GitHub Pages as is.

## Folder structure

```
index.html
style.css
script.js
assets/
  music/
    night-ride.mp3        ← your MP3 goes here
  images/
    sarangan/      1.jpg 2.jpg 3.jpg 4.jpg
    karangbolong/  1.jpg 2.jpg 3.jpg 4.jpg
    buyutan/       1.jpg 2.jpg 3.jpg 4.jpg
    dieng/         1.jpg 2.jpg 3.jpg 4.jpg
    telomoyo/      1.jpg 2.jpg 3.jpg 4.jpg
```

## Add your photos

1. Copy your photos into the matching folder under `assets/images/`.
2. Open `script.js`. At the top is the `touringData` object. Each stop has a `photos` list:

   ```js
   photos: [
     { src: 'assets/images/dieng/1.jpg', caption: 'Mist rolling over the plateau' },
     { src: 'assets/images/dieng/2.jpg', caption: 'Cold hands, warm drinks' },
   ]
   ```
   Add, remove or rename entries freely (any number of photos, any file name).
3. Edit `story`, `name`, `region`, or `lat` / `lng` for each stop in the same object.
4. Commit and push.

Tip: resize photos to about 1600 px on the long side (JPG, ~300 KB each) so the page loads fast on mobile.

The **+ Add Photos (Preview Mode)** button inside each gallery lets you test local photos in the layout
(you can also drag and drop images onto the grid). Those photos are only kept in the current
browser tab. They are never uploaded anywhere and disappear on refresh.

## Add your music

- Put an MP3 at `assets/music/night-ride.mp3`, or edit the `playlist` array in `script.js` (several tracks are supported).
- Music tries to start on load. If the browser blocks autoplay (most do), it starts on your first click, tap or key press anywhere on the page.
- Until an MP3 exists, the player runs a **demo beat** so you can preview the beat-reactive visuals.
- Beat reactivity uses the Web Audio API `AnalyserNode`, which only works over `http(s)`, so on GitHub Pages or a local server.
  If you open `index.html` directly from disk (`file://`), the music still plays but the visuals use the demo beat.

## Publish on GitHub Pages

1. Push these files to a repository (e.g. `java-after-dark`).
2. Repo **Settings → Pages → Build and deployment → Deploy from a branch**, pick `main` and `/ (root)`.
3. Your site appears at `https://<username>.github.io/<repo>/`.

Deep links work: `…/#dieng` opens the Dieng gallery directly.

## Test locally

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

## Customising

- **Colours**: design tokens at the top of `style.css` (`--amber`, `--silver`, `--midnight`…).
- **Moon**: the moon button in the top bar switches between full moon and crescent.
- **Audio sensitivity**: `AUDIO_SETTINGS` near the top of `script.js`.
- **Reduced motion**: respected automatically (`prefers-reduced-motion`).
