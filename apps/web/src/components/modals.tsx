"use client";

import { useState, type ReactNode } from "react";
import { Trash2, X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { ErrorText, Field, Priority, Seg } from "@/components/kit";
import { useAction } from "@/hooks/use-action";
import type {
  Project,
  ProjectStatus,
  Task,
  TaskPriority,
  TaskStatus,
} from "@/lib/db";
import {
  createProject,
  createTask,
  PRIORITIES,
  PROJECT_STATUSES,
  TASK_STATUSES,
  updateProject,
  updateTask,
} from "@/lib/devboard";

const text = (data: FormData, name: string) =>
  String(data.get(name) ?? "").trim();

// Modal is the shared frame: title, optional subtitle, close button.
// The content unmounts when the modal closes, so forms start fresh each time.
function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent
        showCloseButton={false}
        className="gap-[22px] rounded-[calc(var(--radius)+10px)] p-7 text-base shadow-2xl sm:max-w-[560px]"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="grid gap-1">
            <DialogTitle className="text-[38px] leading-tight font-normal">
              {title}
            </DialogTitle>
            {subtitle && (
              <DialogDescription className="text-lg">
                {subtitle}
              </DialogDescription>
            )}
          </div>
          <button
            type="button"
            className="btn btn-i -mt-1.5 -mr-2"
            onClick={onClose}
            aria-label="Close"
          >
            <X className="ic" />
          </button>
        </div>
        {children}
      </DialogContent>
    </Dialog>
  );
}

function Actions({
  pending,
  label,
  onCancel,
}: {
  pending: boolean;
  label: string;
  onCancel: () => void;
}) {
  return (
    <div className="flex justify-end gap-2.5 pt-1.5">
      <button type="button" className="btn btn-g" onClick={onCancel}>
        Cancel
      </button>
      <button type="submit" className="btn btn-p" disabled={pending}>
        {label}
      </button>
    </div>
  );
}

type ProjectModalProps = {
  open: boolean;
  onClose: () => void;
  project?: Project;
};

export function ProjectModal({ open, onClose, project }: ProjectModalProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={project ? "Edit project" : "New project"}
      subtitle="Group tasks under one goal."
    >
      <ProjectForm onClose={onClose} project={project} />
    </Modal>
  );
}

function ProjectForm({ onClose, project }: Omit<ProjectModalProps, "open">) {
  const [status, setStatus] = useState<ProjectStatus>(
    project?.status ?? "ACTIVE",
  );
  const { error, pending, onSubmit } = useAction();

  const submit = onSubmit(async (data) => {
    const fields = {
      name: text(data, "name"),
      description: text(data, "description"),
      status,
    };
    await (project
      ? updateProject({ ...project, ...fields })
      : createProject(fields));
    onClose();
  });

  return (
    <form onSubmit={submit} className="grid gap-[22px]">
      <Field label="Project name">
        <input className="inp" name="name" defaultValue={project?.name} />
      </Field>
      <Field
        label="Description"
        hint="Shown under the name on the Projects list."
      >
        <textarea
          className="inp"
          name="description"
          defaultValue={project?.description}
        />
      </Field>
      <Field label="Status" as="div">
        <Seg
          label="Status"
          value={status}
          options={PROJECT_STATUSES}
          onChange={setStatus}
        />
      </Field>
      <ErrorText error={error} />
      <Actions
        pending={pending}
        label={project ? "Save changes" : "Create project"}
        onCancel={onClose}
      />
    </form>
  );
}

type TaskModalProps = {
  open: boolean;
  onClose: () => void;
  project: Project;
  task?: Task;
  status?: TaskStatus;
};

export function TaskModal({
  open,
  onClose,
  project,
  task,
  status,
}: TaskModalProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={task ? "Edit task" : "New task"}
      subtitle={`In ${project.name}`}
    >
      <TaskForm
        onClose={onClose}
        project={project}
        task={task}
        status={status}
      />
    </Modal>
  );
}

function TaskForm({
  onClose,
  project,
  task,
  status: initialStatus,
}: Omit<TaskModalProps, "open">) {
  const [priority, setPriority] = useState<TaskPriority>(
    task?.priority ?? "MEDIUM",
  );
  const [status, setStatus] = useState<TaskStatus>(
    task?.status ?? initialStatus ?? "TODO",
  );
  const { error, pending, onSubmit } = useAction();

  const submit = onSubmit(async (data) => {
    const fields = {
      name: text(data, "name"),
      description: text(data, "description"),
      dueDate: text(data, "dueDate"),
      priority,
      status,
    };
    await (task
      ? updateTask({ ...task, ...fields })
      : createTask({ projectId: project.id, ...fields }));
    onClose();
  });

  return (
    <form onSubmit={submit} className="grid gap-[22px]">
      <Field label="Title">
        <input className="inp" name="name" defaultValue={task?.name} />
      </Field>
      <Field label="Description">
        <textarea
          className="inp"
          name="description"
          defaultValue={task?.description}
        />
      </Field>
      <Field label="Priority" as="div">
        <Seg
          label="Priority"
          value={priority}
          options={PRIORITIES}
          onChange={setPriority}
          render={(p) => <Priority value={p} />}
        />
      </Field>
      <Field label="Status" as="div">
        <Seg
          label="Status"
          value={status}
          options={TASK_STATUSES}
          onChange={setStatus}
        />
      </Field>
      <Field label="Due date">
        <input
          className="inp num"
          type="date"
          name="dueDate"
          defaultValue={task?.dueDate}
        />
      </Field>
      <ErrorText error={error} />
      <Actions
        pending={pending}
        label={task ? "Save changes" : "Create task"}
        onCancel={onClose}
      />
    </form>
  );
}

export function ConfirmDelete({
  open,
  onClose,
  title,
  description,
  confirmLabel,
  onConfirm,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => Promise<unknown>;
}) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent
        role="alertdialog"
        showCloseButton={false}
        className="gap-3.5 rounded-[calc(var(--radius)+10px)] p-7 text-base shadow-2xl sm:max-w-[480px]"
      >
        <span className="grid size-12 place-items-center rounded-full bg-destructive/12 text-destructive">
          <Trash2 className="ic size-[22px]" />
        </span>
        <DialogTitle className="text-[32px] leading-tight font-normal">
          {title}
        </DialogTitle>
        <DialogDescription className="text-[19px] leading-normal">
          {description}
        </DialogDescription>
        <div className="flex justify-end gap-2.5 pt-2.5">
          <button type="button" className="btn btn-o" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-d"
            onClick={async () => {
              await onConfirm();
              onClose();
            }}
          >
            {confirmLabel}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
