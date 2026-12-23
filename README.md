# My Singing Band

![The whole band playing live: seven cartoon players on stage, with the crowd waving glow sticks and cheering under falling confetti](docs/band-live.gif)

Take any song, split it into parts, and play with it: every part gets a cartoon
player on stage. Click a player to wake them up or put them to sleep, solo
them, change the key and speed live, and record your remix.

There's a crowd, too. The more players are awake and the louder they play, the
higher the hype meter climbs: glow sticks go up, confetti falls, and you can
click a fan to make them cheer.

## Install (Windows)

There's no installer to download yet; until the first release, use
[Run from source](#run-from-source).

Once there is one: download `MySingingBand-Setup-x.y.z.exe` from the Releases
page and run it. No admin rights and no Python needed: the installer brings its own. The first
start downloads the song splitter (a few GB, uses your NVIDIA card if you have
one); after that it opens straight away. Songs and AI models are kept in
`%LOCALAPPDATA%\MySingingBand`; the uninstaller asks before deleting them.

Windows may show a SmartScreen warning ("unrecognized app") because the
installer isn't code-signed: click **More info > Run anyway**.

## Run from source

- **Windows:** double-click `start.bat`
- **Mac/Linux:** `./start.sh`

The first run sets up a Python environment (Python 3.10–3.12) and installs the
GPU build of PyTorch if it finds an NVIDIA card. The page opens at
http://localhost:8765. The first split downloads the AI models (~1.6 GB) into
`models/`.

## The players

| Player | Part | Split by |
| --- | --- | --- |
| Vocals | lead vocal | BS-Roformer, then MelBand Roformer karaoke |
| Backing | backing vocals | MelBand Roformer karaoke |
| Drums, Bass, Guitar, Keys, Extras | the band | Demucs 6-stem (`htdemucs_6s`) |

Parts that come out silent (say, no
piano in the song) don't get a player. Quality presets:

- **Best:** 7 players
- **Clean:** Demucs fine-tuned, 5 players (no guitar/keys split, cleaner drums/bass)
- **Fast:** quick preview, 5 players

Every split is saved in `library/` under a fingerprint of the file, so a song
is never split twice. Past songs show up under "Your library".

You can also skip splitting: **Use stems I already have** loads several audio
files at once (for example, stems exported from another tool). File names
decide the player (`vocals`, `backing`, `drums`, `bass`, `guitar`, `piano`…).

## Controls

| Do | How |
| --- | --- |
| Play / pause | Space |
| Wake / sleep a player | click it, or 1–7 |
| Solo | double-click, the S button, or Shift + 1–7 |
| Key up / down | ↑ ↓ or ♯ ♭ (±1 semitone), ±8va (octave) |
| Speed | slider or [ ] (50–150%, key stays put) |
| Natural voices | keeps singers human when changing key; off = chipmunks and giants |
| Random remix | R or 🎲 |
| Record | ● Rec saves what you hear (with all your live changes) as .webm |

## How it works

- `separate.py`: the split (audio-separator) and the library cache.
- `server.py`: FastAPI; upload, split job progress, serves stems as FLAC.
- `static/app.js`: the game. Each stem is a Web Audio source with its own
  volume and mute; they all play at the same `playbackRate` (speed), then go
  through one [Signalsmith Stretch](https://signalsmith-audio.co.uk/code/stretch/)
  pitch shifter that cancels the speed's pitch change and adds the key change.
  Each player's animation follows its own stem's level.

## Building the installer

```
powershell -ExecutionPolicy Bypass -File installer\build.ps1 -Version 0.1.0
```

Gathers a private embeddable Python 3.11, ffmpeg and the Go launcher
(`installer/launcher`) into `installer/build`, installs Inno Setup if needed,
and writes `dist/MySingingBand-Setup-0.1.0.exe` (~60 MB). Upload that file to a
GitHub Release.

The launcher (`MySingingBand.exe`) does on first start what `start.bat` does:
installs pip and the packages into the private Python, then starts the server
and opens the browser. Closing its window quits the app.

## Your music stays on your PC

Songs are split on your own computer and nothing is uploaded. `library/` (your
split songs) and `models/` are in `.gitignore`, so they never end up in the
repo.

## Credits

- [audio-separator](https://github.com/nomadkaraoke/python-audio-separator) and
  the model authors it draws on (BS-Roformer, MelBand Roformer, MDX-Net)
- [Demucs](https://github.com/facebookresearch/demucs) for the instruments
- [Signalsmith Stretch](https://signalsmith-audio.co.uk/code/stretch/) for the
  live key change (bundled in `static/vendor`, see the license there)

## License

[MIT](LICENSE). The AI models are downloaded separately and have their own
terms.
