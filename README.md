# bqit.github.io

Personal site. Plain HTML, CSS and JavaScript, with no build step.

- **Text:** `index.html`. Every sentence is there twice, in English (`lang="en"`) and Italian (`lang="it"`).
- **Images:** they are in `media/`. Each picture in `index.html` points to its file with `data-media`. The black and white ASCII look is made in the browser, so just add the normal colour file.
- **Moving pictures:** they are flipbooks, one `.webp` with all the frames in rows of 8. `data-frames` is how many there are and `data-fps` the speed. To make one: `ffmpeg -i clip.mp4 -vf "fps=15,scale=480:-1,tile=8x6" -frames:v 1 clip.webp` (8x6 holds 48 frames).
- **Enlarged view:** `data-video` is the full film played there, with a timeline. Add `data-sound` if it has audio, to show the volume.
- **Music:** files in `media/audio/`, waveforms in `tracks.js`.
- **Colours:** at the top of `style.css`.
- **Coin, background and ASCII effect:** `script.js`.

To try it on your computer, run `python -m http.server` in this folder and open `localhost:8000`. Opened as a plain file, the pictures are black and white without the characters.
