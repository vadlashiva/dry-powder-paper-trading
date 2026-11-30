# Starter videos

Source for the 5 starter videos in `public/videos/` (v1–v5 × 10 languages, 720×1280, on-screen text only).

- `series.html` draws every frame; `s_<lang>.js` hold the on-screen text per language.
- To change wording: edit `s_<lang>.js`, then re-render that video.

Re-render (needs Chrome, ffmpeg, Python Playwright):

```
cd scripts/starter-videos
npm i @fontsource/inter @fontsource/jetbrains-mono @fontsource/noto-sans-{devanagari,bengali,telugu,tamil,gujarati,kannada,malayalam,gurmukhi}
python3 -m http.server 8766 &           # render2.py loads http://localhost:8766/series.html
# make music.m4a (any soft 60 s track), then e.g.:
python3 render2.py 2 hi,kn              # video 2 in Hindi and Kannada -> final/v2_hi.mp4 ...
```

Copy the results to `public/videos/` and make posters with
`ffmpeg -ss 3 -i v2_hi.mp4 -frames:v 1 -vf scale=270:-1 v2_hi.jpg`.

Translations other than English, Hindi and Kannada are first drafts: have a native speaker check them.
