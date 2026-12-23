// My Singing Band launcher.
//
// Installed layout (per-user, no admin needed):
//
//	<install dir>\MySingingBand.exe   this program
//	<install dir>\app\                server.py, separate.py, static\
//	<install dir>\python\             private embeddable Python 3.11 (+ get-pip.py)
//	<install dir>\bin\ffmpeg.exe
//
// Songs and AI models live in %LOCALAPPDATA%\MySingingBand so they survive updates.
//
// Everything the app needs to open ships in the installer. The AI splitter is a
// few GB, so the first launch downloads it in the background while the app is
// already usable (demo song, your own stems). setup.txt tells the page how that
// is going. Closing the window stops the app.
package main

import (
	"bufio"
	"fmt"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"strconv"
	"strings"
	"time"
)

const (
	port     = "8765"
	appTitle = "My Singing Band"
)

// splitterVersion names the marker file; change it when the pinned packages change.
const splitterVersion = "splitter-1"

func main() {
	setTitle(appTitle)
	banner()

	url := "http://localhost:" + port
	if alreadyRunning(url) {
		say("My Singing Band is already running - opening it.")
		openBrowser(url)
		return
	}

	exe, err := os.Executable()
	must(err, "can't find my own folder")
	root := filepath.Dir(exe)
	py := filepath.Join(root, "python", "python.exe")
	appDir := filepath.Join(root, "app")
	if !exists(py) || !exists(filepath.Join(appDir, "server.py")) {
		fail("The install looks incomplete (Python or the app files are missing). Please reinstall My Singing Band.")
	}

	data := filepath.Join(os.Getenv("LOCALAPPDATA"), "MySingingBand")
	must(os.MkdirAll(data, 0o755), "can't create "+data)

	os.Setenv("PATH", filepath.Join(root, "bin")+";"+os.Getenv("PATH"))
	os.Setenv("PYTHONNOUSERSITE", "1") // ignore packages from any other Python on this PC
	os.Setenv("PIP_DISABLE_PIP_VERSION_CHECK", "1")

	marker := filepath.Join(root, "python", splitterVersion+".ok")
	setup := filepath.Join(data, "setup.txt")
	needSplitter := !exists(marker)
	if needSplitter {
		setStatus(setup, "installing")
	} else {
		setStatus(setup, "ready")
	}

	os.Setenv("STEM_LIBRARY", filepath.Join(data, "library"))
	os.Setenv("STEM_MODELS", filepath.Join(data, "models"))
	os.Setenv("STEM_SETUP", setup)
	os.Setenv("PORT", port)
	os.Setenv("NO_BROWSER", "1")

	step("Starting the band...")
	cmd := exec.Command(py, filepath.Join(appDir, "server.py"))
	cmd.Dir = appDir
	cmd.Stdout, cmd.Stderr = os.Stdout, os.Stderr
	must(cmd.Start(), "couldn't start the app")

	go func() {
		for i := 0; i < 120; i++ {
			if alreadyRunning(url) {
				openBrowser(url)
				say("Open in your browser at " + url + "  -  close this window to quit.")
				break
			}
			time.Sleep(500 * time.Millisecond)
		}
		if !needSplitter {
			return
		}
		step("Downloading the song splitter. This happens once and can take a while.")
		say("You can already play the demo song. Keep this window open until it's done.")
		if err := installSplitter(py, appDir); err != nil {
			setStatus(setup, "failed")
			warn("The song splitter didn't install (see above). The demo song and stems you already have still work. It will try again the next time you start the app.")
			return
		}
		touch(marker)
		setStatus(setup, "ready")
		step("The song splitter is ready. Load a song!")
	}()

	if err := cmd.Wait(); err != nil {
		fail("The app stopped unexpectedly (see above).")
	}
}

// installSplitter installs PyTorch to suit this PC, then audio-separator.
func installSplitter(py, appDir string) error {
	pip := func(args ...string) error {
		base := []string{"-m", "pip", "install", "--no-warn-script-location", "--only-binary", ":all:",
			"-c", filepath.Join(appDir, "constraints.txt")}
		return run(py, append(base, args...)...)
	}
	if hasNvidia() {
		cuda, torch, vision := "cu124", "2.6.0", "0.21.0"
		if computeCapability() >= 12 { // RTX 50 series needs a newer PyTorch
			cuda, torch, vision = "cu128", "2.7.1", "0.22.1"
		}
		say("NVIDIA graphics card found - getting the fast GPU version (several GB).")
		err := pip("torch=="+torch+"+"+cuda, "torchvision=="+vision+"+"+cuda,
			"--extra-index-url", "https://download.pytorch.org/whl/"+cuda)
		if err == nil {
			return pip("audio-separator[gpu]")
		}
		warn("The GPU version didn't install, so songs will split on the processor instead (slower).")
	}
	if err := pip("torch==2.6.0", "torchvision==0.21.0"); err != nil {
		return err
	}
	return pip("audio-separator[cpu]")
}

// computeCapability returns the newest NVIDIA card's generation (8.9 for RTX 40,
// 12.0 for RTX 50), or 0 if unknown.
func computeCapability() float64 {
	out, err := exec.Command("nvidia-smi", "--query-gpu=compute_cap", "--format=csv,noheader").Output()
	if err != nil {
		return 0
	}
	return newestCapability(string(out))
}

func newestCapability(out string) float64 {
	best := 0.0
	for _, line := range strings.Fields(out) {
		if v, err := strconv.ParseFloat(line, 64); err == nil && v > best {
			best = v
		}
	}
	return best
}

// ---------------------------------------------------------------- helpers

func setStatus(p, s string) { _ = os.WriteFile(p, []byte(s), 0o644) }

func run(name string, args ...string) error {
	c := exec.Command(name, args...)
	c.Stdout, c.Stderr = os.Stdout, os.Stderr
	return c.Run()
}

func hasNvidia() bool {
	return exec.Command("nvidia-smi", "-L").Run() == nil
}

func alreadyRunning(url string) bool {
	cl := http.Client{Timeout: 800 * time.Millisecond}
	r, err := cl.Get(url + "/api/health")
	if err != nil {
		return false
	}
	defer r.Body.Close()
	return r.StatusCode == 200
}

func openBrowser(url string) {
	if os.Getenv("MSB_NO_BROWSER") == "1" { // used by the install test
		return
	}
	_ = exec.Command("rundll32", "url.dll,FileProtocolHandler", url).Start()
}

func exists(p string) bool { _, err := os.Stat(p); return err == nil }

func touch(p string) { _ = os.WriteFile(p, []byte("ok\n"), 0o644) }

func banner() {
	fmt.Println()
	fmt.Println("   ~~  M Y   S I N G I N G   B A N D  ~~")
	fmt.Println()
}

func say(s string)  { fmt.Println("   " + s) }
func step(s string) { fmt.Println("\n>> " + s) }
func warn(s string) { fmt.Println("\n!! " + s + "\n") }

func must(err error, msg string) {
	if err != nil {
		fail(msg + ": " + err.Error())
	}
}

func fail(msg string) {
	fmt.Println("\n!! " + strings.TrimSpace(msg))
	fmt.Print("\nPress Enter to close...")
	bufio.NewReader(os.Stdin).ReadString('\n')
	os.Exit(1)
}
