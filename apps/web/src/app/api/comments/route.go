// Package route handles /api/comments. The browser stores comments in
// IndexedDB, so this route only validates them and fills in the server fields.
package route

import (
	"net/http"

	"example.com/web/internal/devboard"
	"example.com/web/internal/httpjson"
)

// POST /api/comments takes a devboard.CommentInput and returns the new
// devboard.TaskComment with status 201.
func POST(w http.ResponseWriter, r *http.Request) {
	httpjson.Handle(w, r, http.StatusCreated, devboard.CreateComment)
}

// PUT /api/comments takes the full devboard.TaskComment, including its id,
// and returns it with a new updatedAt.
func PUT(w http.ResponseWriter, r *http.Request) {
	httpjson.Handle(w, r, http.StatusOK, devboard.UpdateComment)
}
