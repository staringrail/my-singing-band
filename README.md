# My Singing Band

![The whole band playing live: seven cartoon players on stage, with the crowd waving glow sticks and cheering under falling confetti](docs/band-live.gif)

Take any song, split it into parts, and play with it: every part gets a cartoon
player on stage. Click a player to wake them up or put them to sleep, solo
them, change the key and speed live, and record your remix.

There's a crowd, too. The more players are awake and the louder they play, the
higher the hype meter climbs: glow sticks go up, confetti falls, and you can
click a fan to make them cheer.

## Install (Windows)

1. Download `MySingingBand-Setup-x.y.z.exe` from the
   [latest release](https://github.com/staringrail/my-singing-band/releases/latest).
2. Run it. It needs no admin rights and brings its own Python and ffmpeg.
3. Start **My Singing Band**. It opens in your browser, and you can play the
   demo song straight away.

The first time you start it, the AI song splitter downloads in the background:
several GB with an NVIDIA card, less without. Keep the app's window open until
it says it's ready. The first song you split also downloads the AI models
(~1.6 GB). After that, nothing more needs downloading.

You need 64-bit Windows 10 or 11 and about 10 GB of free space. An NVIDIA card
makes splitting much faster, but it works without one.

Windows may show a SmartScreen warning ("unrecognized app") because the
installer isn't code-signed: click **More info > Run anyway**.

Songs and AI models are kept in `%LOCALAPPDATA%\MySingingBand`; the uninstaller
asks before deleting them.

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

GitHub Actions builds it on every push, then installs it on a clean Windows
machine, splits a song with the real models and uninstalls it. To publish a
release, update `docs/release-notes.md` and push a tag (or create one on the
Releases page); the installer is attached when the build passes:

```
git tag v0.1.0
git push origin v0.1.0
```

To build it yourself (needs Go):

```
powershell -ExecutionPolicy Bypass -File installer\build.ps1 -Version 0.1.0
```

- `installer/build.ps1` gathers a private Python 3.11 with the app's packages,
  ffmpeg and the launcher, then runs Inno Setup.
- `installer/launcher` is `MySingingBand.exe`: it starts the server, opens the
  browser and downloads the splitter on first launch.
- `installer/constraints.txt` pins the package versions.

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
- [ffmpeg](https://ffmpeg.org) (GPL), included in the installer as a separate program

## License

[MIT](LICENSE). The AI models are downloaded separately and have their own
terms.
