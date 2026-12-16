import { api } from "./api/client";
import {
  db,
  type Project,
  type ProjectStatus,
  type Task,
  type TaskComment,
  type TaskPriority,
  type TaskStatus,
} from "./db";

// Request bodies for the Go POST routes. They mirror the Go input structs in
// internal/devboard/models.go until step 4 generates them.
export type ProjectInput = Pick<Project, "name" | "description" | "status">;
export type TaskInput = Pick<
  Task,
  "projectId" | "name" | "description" | "status" | "priority" | "dueDate"
>;
export type CommentInput = Pick<TaskComment, "taskId" | "body">;

export const PROJECT_STATUSES: ProjectStatus[] = [
  "ACTIVE",
  "ON_HOLD",
  "COMPLETED",
];
export const TASK_STATUSES: TaskStatus[] = ["TODO", "IN_PROGRESS", "DONE"];
export const PRIORITIES: TaskPriority[] = ["LOW", "MEDIUM", "HIGH"];

// Dexie sorts strings alphabetically, so priority order is set here.
const RANK: Record<TaskPriority, number> = { HIGH: 0, MEDIUM: 1, LOW: 2 };

// sortTasks puts the earliest due date first, then the highest priority.
export const sortTasks = (tasks: Task[]) =>
  [...tasks].sort(
    (a, b) =>
      (a.dueDate ?? "9999").localeCompare(b.dueDate ?? "9999") ||
      RANK[a.priority] - RANK[b.priority],
  );

// progress counts a project's tasks and how many of them are done.
export function progress(tasks: Task[], projectId: string) {
  const own = tasks.filter((t) => t.projectId === projectId);
  const done = own.filter((t) => t.status === "DONE").length;
  return {
    done,
    total: own.length,
    percent: own.length ? Math.round((done / own.length) * 100) : 0,
  };
}

// Create and update go through Go for validation, then the result is saved in
// IndexedDB. Deletes run only in the browser, because Go stores nothing.

export async function createProject(input: ProjectInput) {
  await db.projects.add(await api("PUT /api/projects", input as Project));
}

export async function updateProject(project: Project) {
  await db.projects.put(await api("PUT /api/projects", project));
}

export function deleteProject(id: string) {
  return db.transaction(
    "rw",
    [db.projects, db.tasks, db.comments],
    async () => {
      const taskIds = await db.tasks
        .where("projectId")
        .equals(id)
        .primaryKeys();
      await db.comments.where("taskId").anyOf(taskIds).delete();
      await db.tasks.bulkDelete(taskIds);
      await db.projects.delete(id);
    },
  );
}

export async function createTask(input: TaskInput) {
  await db.tasks.add(await api("POST /api/tasks", input));
}

export async function updateTask(task: Task) {
  await db.tasks.put(await api("PUT /api/tasks", task));
}

export function deleteTask(id: string) {
  return db.transaction("rw", [db.tasks, db.comments], async () => {
    await db.comments.where("taskId").equals(id).delete();
    await db.tasks.delete(id);
  });
}

export async function createComment(input: CommentInput) {
  await db.comments.add(await api("POST /api/comments", input));
}

export async function updateComment(comment: TaskComment) {
  await db.comments.put(await api("PUT /api/comments", comment));
}

export function deleteComment(id: string) {
  return db.comments.delete(id);
}
