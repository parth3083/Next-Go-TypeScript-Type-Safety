// Package httpjson reads JSON request bodies and writes JSON responses for the
// Go route handlers in src/app/api.
package httpjson

import (
	"encoding/json"
	"errors"
	"io"
	"log"
	"mime"
	"net/http"
)

// MaxBodyBytes is the largest request body that Read accepts.
const MaxBodyBytes = 1 << 20

// ErrorResponse is the body of every error response.
type ErrorResponse struct {
	Error string `json:"error"`
	// Field is the JSON name of the request field that failed validation.
	Field string `json:"field,omitempty"`
}

// fieldError is an error that names the request field it is about.
// devboard.ValidationError implements it.
type fieldError interface {
	error
	Field() string
}

// Handle decodes the request body into an In, passes it to fn, and writes the
// result with status. An error from fn that names a field becomes a 400
// response. Any other error becomes a 500 response.
func Handle[In, Out any](w http.ResponseWriter, r *http.Request, status int, fn func(In) (Out, error)) {
	var in In
	if !Read(w, r, &in) {
		return
	}
	out, err := fn(in)
	if err != nil {
		var fe fieldError
		if errors.As(err, &fe) {
			Write(w, http.StatusBadRequest, ErrorResponse{Error: fe.Error(), Field: fe.Field()})
			return
		}
		log.Printf("%s %s: %v", r.Method, r.URL.Path, err)
		Write(w, http.StatusInternalServerError, ErrorResponse{Error: "internal server error"})
		return
	}
	Write(w, status, out)
}

// Read decodes one JSON object from the request body into dst. It rejects a
// Content-Type other than application/json, bodies over MaxBodyBytes, fields
// that dst does not have, and data after the object. On failure it writes the
// error response and returns false.
func Read(w http.ResponseWriter, r *http.Request, dst any) bool {
	mediaType, _, _ := mime.ParseMediaType(r.Header.Get("Content-Type"))
	if mediaType != "application/json" {
		Write(w, http.StatusUnsupportedMediaType, ErrorResponse{Error: "Content-Type must be application/json"})
		return false
	}

	r.Body = http.MaxBytesReader(w, r.Body, MaxBodyBytes)
	dec := json.NewDecoder(r.Body)
	dec.DisallowUnknownFields()

	if err := dec.Decode(dst); err != nil {
		var tooLarge *http.MaxBytesError
		if errors.As(err, &tooLarge) {
			Write(w, http.StatusRequestEntityTooLarge, ErrorResponse{Error: "request body must be 1 MB or smaller"})
			return false
		}
		Write(w, http.StatusBadRequest, ErrorResponse{Error: "invalid JSON: " + err.Error()})
		return false
	}
	if err := dec.Decode(&struct{}{}); err != io.EOF {
		Write(w, http.StatusBadRequest, ErrorResponse{Error: "request body must contain a single JSON object"})
		return false
	}
	return true
}

// Write sends v as a JSON response with the given status code.
func Write(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	if err := json.NewEncoder(w).Encode(v); err != nil {
		log.Printf("write JSON response: %v", err)
	}
}
