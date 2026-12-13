package main

import (
	"fmt"
	"log"
	"os"
	"os/exec"
	"strings"
	"time"
)

func runTygo() {
	cmd := exec.Command("tygo", "generate")
	cmd.Stdout, cmd.Stderr = os.Stdout, os.Stderr
	if err := cmd.Run(); err != nil {
		log.Println("tygo:", err) // a syntax error is logged, the watcher keeps running
	}
}

func main() {
	runTygo()
	log.Println("watching ./internal/devboard")
	watchDir("./internal/devboard", runTygo)
}

// Watcher
// snapshot returns a string that chnages when the a .go file in the dir is added, removed or deleted or saved os.ReadDir will retrun the names of soted folder

func snapshot(dir string) string {
	entries, err := os.ReadDir(dir)
	if err != nil {
		return "error: " + err.Error()
	}
	var b strings.Builder
	for _, e := range entries {
		name := e.Name()
		if e.IsDir() || !strings.HasSuffix(name, ".go") || strings.HasSuffix(name, "_test.go") {
			continue
		}
		info, err := e.Info()
		if err != nil {
			continue // the file was renamed in the middle of an editor save
		}
		fmt.Fprintf(&b, "%s:%d:%d;", name, info.Size(), info.ModTime().UnixNano())
	}
	return b.String()
}

// watch dir
// checks for the dir every 250 milliseconds and calls onChange once per save
func watchDir(dir string, onChange func()) {
	last := snapshot(dir)
	for {
		time.Sleep(250 * time.Millisecond)
		if snapshot(dir) == last {
			continue
		}
		time.Sleep(150 * time.Millisecond)
		last = snapshot(dir)
		onChange()
	}
}
