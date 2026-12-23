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
// First launch installs pip and the Python packages into the private Python
// (the AI splitter is a few GB, so it is downloaded here rather than shipped in
// the installer). Every launch after that just starts the server and opens the
// browser. Closing the window stops the app.
package main

import (
	"bufio"
	"fmt"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"time"
)

const (
	port     = "8765"
	appTitle = "My Singing Band"
)

var corePkgs = []string{"fastapi", "uvicorn", "python-multipart", "soundfile", "numpy"}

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

	marker := func(name string) string { return filepath.Join(root, "python", name+".ok") }

	// 1. pip
	if !exists(filepath.Join(root, "python", "Scripts", "pip.exe")) {
		step("Setting up (first launch only)...")
		must(run(py, filepath.Join(root, "python", "get-pip.py"), "--no-warn-script-location"), "installing pip failed")
	}

	// 2. the app itself (small)
	if !exists(marker("core")) {
		step("Installing the app...")
		args := append([]string{"-m", "pip", "install", "--no-warn-script-location"}, corePkgs...)
		must(run(py, args...), "installing the app failed")
		touch(marker("core"))
	}

	// 3. the AI song splitter (big, optional)
	if !exists(marker("splitter")) {
		step("Installing the song splitter. This is a few GB and happens once - grab a snack.")
		extra := "cpu"
		if hasNvidia() {
			say("NVIDIA graphics card found - installing the GPU version for fast splitting.")
			if run(py, "-m", "pip", "install", "--no-warn-script-location",
				"torch", "torchvision", "torchaudio",
				"--index-url", "https://download.pytorch.org/whl/cu124") == nil {
				extra = "gpu"
			}
		}
		if run(py, "-m", "pip", "install", "--no-warn-script-location", "audio-separator["+extra+"]") == nil {
			touch(marker("splitter"))
		} else {
			warn("The song splitter didn't install (see above). The app still works with the demo song and stems you already have. It will try again next launch.")
		}
	}

	// 4. run
	os.Setenv("STEM_LIBRARY", filepath.Join(data, "library"))
	os.Setenv("STEM_MODELS", filepath.Join(data, "models"))
	os.Setenv("PORT", port)
	os.Setenv("NO_BROWSER", "1")

	step("Starting the band...")
	cmd := exec.Command(py, filepath.Join(appDir, "server.py"))
	cmd.Dir = appDir
	cmd.Stdout, cmd.Stderr = os.Stdout, os.Stderr
	must(cmd.Start(), "couldn't start the app")

	go func() {
		for i := 0; i < 60; i++ {
			if alreadyRunning(url) {
				openBrowser(url)
				say("Open in your browser at " + url + "  -  close this window to quit.")
				return
			}
			time.Sleep(500 * time.Millisecond)
		}
	}()

	if err := cmd.Wait(); err != nil {
		fail("The app stopped unexpectedly (see above).")
	}
}

// ---------------------------------------------------------------- helpers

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
