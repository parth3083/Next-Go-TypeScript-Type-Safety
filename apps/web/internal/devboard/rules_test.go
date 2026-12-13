package devboard

import (
	"errors"
	"strings"
	"testing"
	"time"
)

// wantField fails the test unless err is a ValidationError for field.
func wantField(t *testing.T, err error, field string) {
	t.Helper()
	var ve *ValidationError
	if !errors.As(err, &ve) {
		t.Fatalf("got error %v, want a ValidationError for %q", err, field)
	}
	if ve.Field() != field {
		t.Fatalf("got field %q (%v), want %q", ve.Field(), err, field)
	}
}

func TestCreateProject(t *testing.T) {
	p, err := CreateProject(ProjectInput{Name: "  Portfolio site  "})
	if err != nil {
		t.Fatal(err)
	}
	if p.Name != "Portfolio site" {
		t.Errorf("name = %q, want it trimmed", p.Name)
	}
	if p.Status != ProjectStatusActive {
		t.Errorf("status = %q, want the default %q", p.Status, ProjectStatusActive)
	}
	if len(p.ID) != 26 {
		t.Errorf("id = %q, want 26 characters", p.ID)
	}
	if p.CreatedAt.IsZero() || !p.CreatedAt.Equal(p.UpdatedAt) {
		t.Errorf("createdAt = %v, updatedAt = %v, want equal and set", p.CreatedAt, p.UpdatedAt)
	}
	if p.CreatedAt.Nanosecond() != 0 {
		t.Errorf("createdAt = %v, want whole seconds", p.CreatedAt)
	}
}

func TestCreateProjectErrors(t *testing.T) {
	tests := []struct {
		name  string
		in    ProjectInput
		field string
	}{
		{"blank name", ProjectInput{Name: "   "}, "name"},
		{"long name", ProjectInput{Name: strings.Repeat("a", MaxNameLen+1)}, "name"},
		{"long description", ProjectInput{Name: "x", Description: strings.Repeat("a", MaxDescriptionLen+1)}, "description"},
		{"unknown status", ProjectInput{Name: "x", Status: "DONE"}, "status"},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			_, err := CreateProject(tt.in)
			wantField(t, err, tt.field)
		})
	}
}

func TestUpdateProject(t *testing.T) {
	created := time.Date(2026, 12, 1, 9, 0, 0, 0, time.UTC)
	saved := Project{ID: "abc", Name: "Old", Status: ProjectStatusActive, CreatedAt: created, UpdatedAt: created}

	saved.Name = "New"
	p, err := UpdateProject(saved)
	if err != nil {
		t.Fatal(err)
	}
	if p.ID != "abc" || !p.CreatedAt.Equal(created) {
		t.Errorf("id = %q, createdAt = %v, want both kept", p.ID, p.CreatedAt)
	}
	if !p.UpdatedAt.After(created) {
		t.Errorf("updatedAt = %v, want a new time", p.UpdatedAt)
	}

	noID := saved
	noID.ID = ""
	_, err = UpdateProject(noID)
	wantField(t, err, "id")

	noCreated := saved
	noCreated.CreatedAt = time.Time{}
	_, err = UpdateProject(noCreated)
	wantField(t, err, "createdAt")
}

func TestCreateTask(t *testing.T) {
	task, err := CreateTask(TaskInput{ProjectID: "p1", Name: "Write README", DueDate: "2026-12-20"})
	if err != nil {
		t.Fatal(err)
	}
	if task.Status != TaskStatusTodo || task.Priority != TaskPriorityMedium {
		t.Errorf("status = %q, priority = %q, want the defaults", task.Status, task.Priority)
	}
	if task.ProjectID != "p1" {
		t.Errorf("projectId = %q, want p1", task.ProjectID)
	}
}

func TestCreateTaskErrors(t *testing.T) {
	ok := TaskInput{ProjectID: "p1", Name: "Write README"}
	tests := []struct {
		name   string
		change func(*TaskInput)
		field  string
	}{
		{"no project", func(in *TaskInput) { in.ProjectID = "" }, "projectId"},
		{"blank name", func(in *TaskInput) { in.Name = " " }, "name"},
		{"unknown status", func(in *TaskInput) { in.Status = "OPEN" }, "status"},
		{"unknown priority", func(in *TaskInput) { in.Priority = "URGENT" }, "priority"},
		{"day-first date", func(in *TaskInput) { in.DueDate = "20-12-2026" }, "dueDate"},
		{"date that does not exist", func(in *TaskInput) { in.DueDate = "2026-02-30" }, "dueDate"},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			in := ok
			tt.change(&in)
			_, err := CreateTask(in)
			wantField(t, err, tt.field)
		})
	}
}

func TestUpdateTask(t *testing.T) {
	created := time.Date(2026, 12, 1, 9, 0, 0, 0, time.UTC)
	saved := Task{ID: "t1", ProjectID: "p1", Name: "Write README", Status: TaskStatusTodo,
		Priority: TaskPriorityLow, CreatedAt: created, UpdatedAt: created}

	saved.Status = TaskStatusDone
	task, err := UpdateTask(saved)
	if err != nil {
		t.Fatal(err)
	}
	if task.Status != TaskStatusDone || !task.UpdatedAt.After(created) {
		t.Errorf("status = %q, updatedAt = %v, want DONE and a new time", task.Status, task.UpdatedAt)
	}

	saved.Priority = ""
	_, err = UpdateTask(saved)
	wantField(t, err, "priority")
}

func TestComments(t *testing.T) {
	c, err := CreateComment(CommentInput{TaskID: "t1", Body: " Started on this "})
	if err != nil {
		t.Fatal(err)
	}
	if c.Body != "Started on this" {
		t.Errorf("body = %q, want it trimmed", c.Body)
	}

	_, err = CreateComment(CommentInput{Body: "x"})
	wantField(t, err, "taskId")

	_, err = CreateComment(CommentInput{TaskID: "t1", Body: strings.Repeat("a", MaxCommentLen+1)})
	wantField(t, err, "body")

	c.Body = "Edited"
	edited, err := UpdateComment(c)
	if err != nil {
		t.Fatal(err)
	}
	if edited.Body != "Edited" || edited.ID != c.ID {
		t.Errorf("got %+v, want the edited body and the same id", edited)
	}
}
