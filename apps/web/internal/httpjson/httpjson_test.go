package httpjson

import (
	"encoding/json"
	"errors"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

type input struct {
	Name string `json:"name"`
}

type output struct {
	Greeting string `json:"greeting"`
}

type testFieldError struct{ field string }

func (e testFieldError) Error() string { return e.field + " is wrong" }
func (e testFieldError) Field() string { return e.field }

func greet(in input) (output, error) {
	switch in.Name {
	case "":
		return output{}, testFieldError{field: "name"}
	case "crash":
		return output{}, errors.New("disk full")
	}
	return output{Greeting: "hello " + in.Name}, nil
}

func TestHandle(t *testing.T) {
	tests := []struct {
		name        string
		contentType string
		body        string
		wantStatus  int
		wantBody    string
	}{
		{"success", "application/json", `{"name":"Ada"}`, 201, `{"greeting":"hello Ada"}`},
		{"charset in content type", "application/json; charset=utf-8", `{"name":"Ada"}`, 201, `{"greeting":"hello Ada"}`},
		{"form content type", "application/x-www-form-urlencoded", `{"name":"Ada"}`, 415, `{"error":"Content-Type must be application/json"}`},
		{"unknown field", "application/json", `{"nmae":"Ada"}`, 400, `{"error":"invalid JSON: json: unknown field \"nmae\""}`},
		{"two objects", "application/json", `{"name":"Ada"}{"name":"Bob"}`, 400, `{"error":"request body must contain a single JSON object"}`},
		{"too large", "application/json", `{"name":"` + strings.Repeat("a", MaxBodyBytes) + `"}`, 413, `{"error":"request body must be 1 MB or smaller"}`},
		{"validation error", "application/json", `{"name":""}`, 400, `{"error":"name is wrong","field":"name"}`},
		{"other error", "application/json", `{"name":"crash"}`, 500, `{"error":"internal server error"}`},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			req := httptest.NewRequest(http.MethodPost, "/api/test", strings.NewReader(tt.body))
			req.Header.Set("Content-Type", tt.contentType)
			rec := httptest.NewRecorder()

			Handle(rec, req, http.StatusCreated, greet)

			if rec.Code != tt.wantStatus {
				t.Errorf("status = %d, want %d", rec.Code, tt.wantStatus)
			}
			if got := rec.Header().Get("Content-Type"); got != "application/json" {
				t.Errorf("Content-Type = %q, want application/json", got)
			}
			if got := strings.TrimSpace(rec.Body.String()); got != tt.wantBody {
				t.Errorf("body = %s, want %s", got, tt.wantBody)
			}
			if !json.Valid(rec.Body.Bytes()) {
				t.Errorf("body is not valid JSON: %s", rec.Body.String())
			}
		})
	}
}
