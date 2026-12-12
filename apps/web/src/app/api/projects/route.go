// Package route handles /api/projects. The browser stores projects in
// IndexedDB, so this route only validates them and fills in the server fields.
package route

import (
	"net/http"

	"example.com/web/internal/devboard"
	"example.com/web/internal/httpjson"
)

// POST /api/projects takes a devboard.ProjectInput and returns the new
// devboard.Project with status 201.
func POST(w http.ResponseWriter, r *http.Request) {
	httpjson.Handle(w, r, http.StatusCreated, devboard.CreateProject)
}

// PUT /api/projects takes the full devboard.Project, including its id, and
// returns it with a new updatedAt.
func PUT(w http.ResponseWriter, r *http.Request) {
	httpjson.Handle(w, r, http.StatusOK, devboard.UpdateProject)
}
