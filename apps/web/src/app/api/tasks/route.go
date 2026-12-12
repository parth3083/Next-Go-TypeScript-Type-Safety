// Package route handles /api/tasks. The browser stores tasks in IndexedDB, so
// this route only validates them and fills in the server fields.
package route

import (
	"net/http"

	"example.com/web/internal/devboard"
	"example.com/web/internal/httpjson"
)

// POST /api/tasks takes a devboard.TaskInput and returns the new
// devboard.Task with status 201.
func POST(w http.ResponseWriter, r *http.Request) {
	httpjson.Handle(w, r, http.StatusCreated, devboard.CreateTask)
}

// PUT /api/tasks takes the full devboard.Task, including its id, and returns
// it with a new updatedAt.
func PUT(w http.ResponseWriter, r *http.Request) {
	httpjson.Handle(w, r, http.StatusOK, devboard.UpdateTask)
}
