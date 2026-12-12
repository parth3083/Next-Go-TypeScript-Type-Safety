import Dexie, { type EntityTable } from "dexie";

export type ProjectStatus = "ACTIVE" | "ON_HOLD" | "COMPLETED";
export type TaskStatus = "TODO" | "IN_PROGRESS" | "DONE";
export type TaskPriority = "LOW" | "MEDIUM" | "HIGH";

export interface Project {
  id: string;
  name: string;
  description: string;
  status: ProjectStatus;
  createdAt: string;
  updatedAt: string;
}

export interface Tasks {
  id: string;
  name: string;
  description: string;
  projectId: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate?: string;
  createdAt: string;
  updatedAt: string;
}

export interface TaskComment {
  id: string;
  taskId: string;
  body: string;
  createdAt: string;
  updatedAt: string;
}

export const db = new Dexie("devboard") as Dexie & {
  projects: EntityTable<Project, "id">;
  tasks: EntityTable<Tasks, "id">;
  comments: EntityTable<TaskComment, "id">;
};

db.version(1).stores({
  projects: "id, status, updatedAt",
  tasks: "id, projectId, [projectId+status], dueDate",
  comments: "id, taskId",
});
