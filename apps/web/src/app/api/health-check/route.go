// Package route handles GET /api/health-check.
package route

import (
	"net/http"
	"time"

	"example.com/web/internal/httpjson"
)

// HealthResponse is the body of a health check response.
type HealthResponse struct {
	Status    string    `json:"status"`
	CheckedAt time.Time `json:"checkedAt"`
}

// GET reports that the Go process is running.
func GET(w http.ResponseWriter, r *http.Request) {
	httpjson.Write(w, http.StatusOK, HealthResponse{
		Status:    "healthy",
		CheckedAt: time.Now().UTC().Truncate(time.Second),
	})
}
