package main

import (
	"fmt"
	"io/fs"
	"log"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"time"
)

const (
	pollEvery = 250 * time.Millisecond 
	quietFor  = 300 * time.Millisecond  
)

// dirs are the folders the watcher reads. tygo reads the structs in
// internal/devboard and genRoutes reads the route.go files in src/app.
var dirs = []string{"./internal/devboard", "./src/app"}

// generate runs tygo first, then genRoutes. It stops at the first failure.
func generate() {
	start := time.Now()
	for _, args := range [][]string{
		{"tygo", "generate"},
		{"go", "run", "./tools/genRoutes"},
	} {
		cmd := exec.Command(args[0], args[1:]...)
		cmd.Stdout, cmd.Stderr = os.Stdout, os.Stderr
		if err := cmd.Run(); err != nil {
			log.Println(args[0], args[1], err) // the watcher keeps running
			return
		}
	}
	log.Printf("types generated in %s", time.Since(start).Round(time.Millisecond))
}

func main() {
	generate()
	log.Println("watching", strings.Join(dirs, " and "))
	watchDirs(dirs, generate)
}

// snapshot returns a string that changes when a .go file under dirs is added,
// removed or saved. Test files are left out.
func snapshot(dirs []string) string {
	var b strings.Builder
	for _, dir := range dirs {
		filepath.WalkDir(dir, func(path string, d fs.DirEntry, err error) error {
			if err != nil {
				fmt.Fprintf(&b, "error: %v;", err)
				return nil
			}
			name := d.Name()
			if d.IsDir() || !strings.HasSuffix(name, ".go") || strings.HasSuffix(name, "_test.go") {
				return nil
			}
			info, err := d.Info()
			if err != nil {
				return nil // the file was renamed in the middle of an editor save
			}
			fmt.Fprintf(&b, "%s:%d:%d;", path, info.Size(), info.ModTime().UnixNano())
			return nil
		})
	}
	return b.String()
}

// watchDirs reads dirs every pollEvery. After a change it waits until no file
// has changed for quietFor, then calls onChange once.
func watchDirs(dirs []string, onChange func()) {
	last := snapshot(dirs)
	for {
		time.Sleep(pollEvery)
		cur := snapshot(dirs)
		if cur == last {
			continue
		}
		for {
			time.Sleep(quietFor)
			next := snapshot(dirs)
			if next == cur {
				break
			}
			cur = next
		}
		last = cur
		onChange()
	}
}