package main

import (
	"fmt"
	"log"
	"os"
	"os/exec"
	"strings"
	"time"
)

const (
	pollEvery = 250 * time.Millisecond
	quietFor  = 300 * time.Millisecond 
)

func runTygo() {
	start := time.Now()
	cmd := exec.Command("tygo", "generate")
	cmd.Stdout, cmd.Stderr = os.Stdout, os.Stderr
	if err := cmd.Run(); err != nil {
		log.Println("tygo:", err) // a syntax error is logged, the watcher keeps running
		return
	}
	log.Printf("types generated in %s", time.Since(start).Round(time.Millisecond))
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

// watchDir reads dir every pollEvery. After a change it waits until no file
// has changed for quietFor, then calls onChange once. This is the debounce:
// saves less than quietFor apart produce one tygo run.
func watchDir(dir string, onChange func()) {
	last := snapshot(dir)
	for {
		time.Sleep(pollEvery)
		cur := snapshot(dir)
		if cur == last {
			continue
		}
		for {
			time.Sleep(quietFor)
			next := snapshot(dir)
			if next == cur {
				break // no change for quietFor, the burst of saves is over
			}
			cur = next // another save arrived, wait again
		}
		last = cur
		onChange()
	}
}
