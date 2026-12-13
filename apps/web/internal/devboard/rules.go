package devboard

import (
	"crypto/rand"
	"fmt"
	"strings"
	"time"
	"unicode/utf8"
)

// Length limits, counted in characters.
const (
	MaxNameLen        = 120
	MaxDescriptionLen = 2000
	MaxCommentLen     = 2000
)

// ValidationError reports a request field that broke a rule.
type ValidationError struct {
	field string
	msg   string
}

func (e *ValidationError) Error() string { return e.msg }

// Field returns the JSON name of the field that broke the rule.
func (e *ValidationError) Field() string { return e.field }

func invalid(field, format string, args ...any) error {
	return &ValidationError{field: field, msg: fmt.Sprintf(format, args...)}
}

func newID() string { return rand.Text() }

// now returns the current UTC time cut to whole seconds. Every timestamp then
// has the same length in JSON, so the strings sort in time order in IndexedDB.
func now() time.Time { return time.Now().UTC().Truncate(time.Second) }

// CreateProject validates in and returns a new Project with an ID and timestamps.
func CreateProject(in ProjectInput) (Project, error) {
	t := now()
	p := Project{
		ID:          newID(),
		Name:        strings.TrimSpace(in.Name),
		Description: strings.TrimSpace(in.Description),
		Status:      in.Status,
		CreatedAt:   t,
		UpdatedAt:   t,
	}
	if p.Status == "" {
		p.Status = ProjectStatusActive
	}
	if err := checkProject(p); err != nil {
		return Project{}, err
	}
	return p, nil
}

// UpdateProject validates p, the full record from the browser, and returns it
// with a new UpdatedAt.
func UpdateProject(p Project) (Project, error) {
	p.Name = strings.TrimSpace(p.Name)
	p.Description = strings.TrimSpace(p.Description)
	if err := checkSaved(p.ID, p.CreatedAt); err != nil {
		return Project{}, err
	}
	if err := checkProject(p); err != nil {
		return Project{}, err
	}
	p.UpdatedAt = now()
	return p, nil
}

// CreateTask validates in and returns a new Task with an ID and timestamps.
func CreateTask(in TaskInput) (Task, error) {
	t := now()
	task := Task{
		ID:          newID(),
		ProjectID:   in.ProjectID,
		Name:        strings.TrimSpace(in.Name),
		Description: strings.TrimSpace(in.Description),
		Status:      in.Status,
		Priority:    in.Priority,
		DueDate:     in.DueDate,
		CreatedAt:   t,
		UpdatedAt:   t,
	}
	if task.Status == "" {
		task.Status = TaskStatusTodo
	}
	if task.Priority == "" {
		task.Priority = TaskPriorityMedium
	}
	if err := checkTask(task); err != nil {
		return Task{}, err
	}
	return task, nil
}

// UpdateTask validates task, the full record from the browser, and returns it
// with a new UpdatedAt.
func UpdateTask(task Task) (Task, error) {
	task.Name = strings.TrimSpace(task.Name)
	task.Description = strings.TrimSpace(task.Description)
	if err := checkSaved(task.ID, task.CreatedAt); err != nil {
		return Task{}, err
	}
	if err := checkTask(task); err != nil {
		return Task{}, err
	}
	task.UpdatedAt = now()
	return task, nil
}

// CreateComment validates in and returns a new TaskComment with an ID and timestamps.
func CreateComment(in CommentInput) (TaskComment, error) {
	t := now()
	c := TaskComment{
		ID:        newID(),
		TaskID:    in.TaskID,
		Body:      strings.TrimSpace(in.Body),
		CreatedAt: t,
		UpdatedAt: t,
	}
	if err := checkComment(c); err != nil {
		return TaskComment{}, err
	}
	return c, nil
}

// UpdateComment validates c, the full record from the browser, and returns it
// with a new UpdatedAt.
func UpdateComment(c TaskComment) (TaskComment, error) {
	c.Body = strings.TrimSpace(c.Body)
	if err := checkSaved(c.ID, c.CreatedAt); err != nil {
		return TaskComment{}, err
	}
	if err := checkComment(c); err != nil {
		return TaskComment{}, err
	}
	c.UpdatedAt = now()
	return c, nil
}

// checkSaved checks the fields that an update copies from the stored record.
func checkSaved(id string, createdAt time.Time) error {
	if id == "" {
		return invalid("id", "id is required")
	}
	if createdAt.IsZero() {
		return invalid("createdAt", "createdAt is required")
	}
	return nil
}

func checkProject(p Project) error {
	if err := checkText("name", p.Name, true, MaxNameLen); err != nil {
		return err
	}
	if err := checkText("description", p.Description, false, MaxDescriptionLen); err != nil {
		return err
	}
	if !p.Status.Valid() {
		return invalid("status", "status must be ACTIVE, ON_HOLD or COMPLETED")
	}
	return nil
}

func checkTask(t Task) error {
	if t.ProjectID == "" {
		return invalid("projectId", "projectId is required")
	}
	if err := checkText("name", t.Name, true, MaxNameLen); err != nil {
		return err
	}
	if err := checkText("description", t.Description, false, MaxDescriptionLen); err != nil {
		return err
	}
	if !t.Status.Valid() {
		return invalid("status", "status must be TODO, IN_PROGRESS or DONE")
	}
	if !t.Priority.Valid() {
		return invalid("priority", "priority must be LOW, MEDIUM or HIGH")
	}
	if t.DueDate != "" {
		if _, err := time.Parse(time.DateOnly, t.DueDate); err != nil {
			return invalid("dueDate", "dueDate must be a real date in the format YYYY-MM-DD")
		}
	}
	return nil
}

func checkComment(c TaskComment) error {
	if c.TaskID == "" {
		return invalid("taskId", "taskId is required")
	}
	return checkText("body", c.Body, true, MaxCommentLen)
}

func checkText(field, value string, required bool, limit int) error {
	if required && value == "" {
		return invalid(field, "%s is required", field)
	}
	if utf8.RuneCountInString(value) > limit {
		return invalid(field, "%s must be %d characters or fewer", field, limit)
	}
	return nil
}
