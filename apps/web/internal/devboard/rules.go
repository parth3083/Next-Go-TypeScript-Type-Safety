package devboard

import (
	"crypto/rand"
	"errors"
	"strings"
	"time"
)

func newID() string { return rand.Text() }

func now() time.Time { return time.Now().UTC().Truncate(time.Second) }

func checkProject(name string, status ProjectStatus) error {
	if strings.TrimSpace(name) == "" {
		return errors.New("name is required")
	}
	switch status {
	case ProjectActive, ProjectOnHold, ProjectCompleted:
		return nil
	}
	return errors.New("status must be ACTIVE, ON_HOLD or COMPLETED")
}

func checkTask(name string, status TaskStatus, priority TaskPriority, dueDate string) error {
	if strings.TrimSpace(name) == "" {
		return errors.New("name is required")
	}
	switch status {
	case TaskTodo, TaskInProgress, TaskDone:
	default:
		return errors.New("status must be TODO, IN_PROGRESS or DONE")
	}
	switch priority {
	case PriorityLow, PriorityMedium, PriorityHigh:
	default:
		return errors.New("priority must be LOW, MEDIUM or HIGH")
	}
	if dueDate != "" {
		if _, err := time.Parse(time.DateOnly, dueDate); err != nil {
			return errors.New("dueDate must use the format YYYY-MM-DD")
		}
	}
	return nil
}

func checkComment(body string) error {
	if strings.TrimSpace(body) == "" {
		return errors.New("body is required")
	}
	return nil
}

func CreateProject(in ProjectInput) (Project, error) {
	if err := checkProject(in.Name, in.Status); err != nil {
		return Project{}, err
	}
	t := now()
	return Project{ID: newID(), Name: strings.TrimSpace(in.Name), Description: in.Description,
		Status: in.Status, CreatedAt: t, UpdatedAt: t}, nil
}

func UpdateProject(id string, p Project) (Project, error) {
	if err := checkProject(p.Name, p.Status); err != nil {
		return Project{}, err
	}
	p.ID = id
	p.Name = strings.TrimSpace(p.Name)
	p.UpdatedAt = now()
	return p, nil
}

func CreateTask(projectID string, in TaskInput) (Task, error) {
	if in.Status == "" {
		in.Status = TaskTodo
	}
	if err := checkTask(in.Name, in.Status, in.Priority, in.DueDate); err != nil {
		return Task{}, err
	}
	t := now()
	return Task{ID: newID(), ProjectID: projectID, Name: strings.TrimSpace(in.Name),
		Description: in.Description, Status: in.Status, Priority: in.Priority,
		DueDate: in.DueDate, CreatedAt: t, UpdatedAt: t}, nil
}

func UpdateTask(id string, task Task) (Task, error) {
	if err := checkTask(task.Name, task.Status, task.Priority, task.DueDate); err != nil {
		return Task{}, err
	}
	task.ID = id
	task.Name = strings.TrimSpace(task.Name)
	task.UpdatedAt = now()
	return task, nil
}

func CreateComment(taskID string, in CommentInput) (TaskComment, error) {
	if err := checkComment(in.Body); err != nil {
		return TaskComment{}, err
	}
	t := now()
	return TaskComment{ID: newID(), TaskID: taskID, Body: strings.TrimSpace(in.Body),
		CreatedAt: t, UpdatedAt: t}, nil
}

func UpdateComment(id string, c TaskComment) (TaskComment, error) {
	if err := checkComment(c.Body); err != nil {
		return TaskComment{}, err
	}
	c.ID = id
	c.Body = strings.TrimSpace(c.Body)
	c.UpdatedAt = now()
	return c, nil
}