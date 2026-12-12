"use client";

import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Pencil, Trash2, X } from "lucide-react";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { ErrorText, Field, Priority, Seg } from "@/components/kit";
import { ConfirmDelete, TaskModal } from "@/components/modals";
import { useAction } from "@/hooks/use-action";
import { db, type Project, type Task, type TaskComment } from "@/lib/db";
import {
  createComment,
  deleteComment,
  deleteTask,
  PRIORITIES,
  TASK_STATUSES,
  updateComment,
  updateTask,
} from "@/lib/devboard";
import { dateTime } from "@/lib/format";

// TaskDrawer shows one task on the right side.
export function TaskDrawer({
  open,
  taskId,
  onClose,
}: {
  open: boolean;
  taskId?: string;
  onClose: () => void;
}) {
  const task = useLiveQuery(
    () => (taskId ? db.tasks.get(taskId) : undefined),
    [taskId],
  );
  const project = useLiveQuery(
    () => (task ? db.projects.get(task.projectId) : undefined),
    [task?.projectId],
  );

  return (
    <Sheet open={open} onOpenChange={(next) => !next && onClose()}>
      <SheetContent
        showCloseButton={false}
        className="w-full gap-0 overflow-y-auto text-base shadow-2xl sm:max-w-[520px]"
      >
        {task && project && (
          <DrawerBody task={task} project={project} onClose={onClose} />
        )}
      </SheetContent>
    </Sheet>
  );
}

function DrawerBody({
  task,
  project,
  onClose,
}: {
  task: Task;
  project: Project;
  onClose: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const { error, run } = useAction();
  const save = (changes: Partial<Task>) =>
    run(() => updateTask({ ...task, ...changes }));

  return (
    <>
      <div className="flex items-center justify-between gap-3 border-b py-[18px] pr-5 pl-7">
        <p className="text-lg text-muted-foreground">{project.name}</p>
        <div className="flex gap-1">
          <button
            className="btn btn-i"
            aria-label="Edit task"
            onClick={() => setEditing(true)}
          >
            <Pencil className="ic" />
          </button>
          <button
            className="btn btn-i danger"
            aria-label="Delete task"
            onClick={() => setDeleting(true)}
          >
            <Trash2 className="ic" />
          </button>
          <button className="btn btn-i" aria-label="Close" onClick={onClose}>
            <X className="ic" />
          </button>
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-[26px] px-7 pt-[26px] pb-7">
        <div className="grid gap-3">
          <SheetTitle className="text-[40px] leading-tight font-normal text-balance">
            {task.name}
          </SheetTitle>
          {task.description && (
            <p className="text-[19px] leading-normal text-muted-foreground">
              {task.description}
            </p>
          )}
        </div>

        <div className="grid gap-[18px]">
          <Field label="Status" as="div">
            <Seg
              label="Status"
              value={task.status}
              options={TASK_STATUSES}
              onChange={(status) => save({ status })}
            />
          </Field>
          <Field label="Priority" as="div">
            <Seg
              label="Priority"
              value={task.priority}
              options={PRIORITIES}
              onChange={(priority) => save({ priority })}
              render={(p) => <Priority value={p} />}
            />
          </Field>
          <Field label="Due date">
            <input
              className="inp num"
              type="date"
              value={task.dueDate ?? ""}
              onChange={(e) => save({ dueDate: e.target.value })}
            />
          </Field>
          <ErrorText error={error} />
        </div>

        <Comments taskId={task.id} />
      </div>

      <TaskModal
        open={editing}
        onClose={() => setEditing(false)}
        project={project}
        task={task}
      />
      <ConfirmDelete
        open={deleting}
        onClose={() => setDeleting(false)}
        title={`Delete ${task.name}?`}
        description="This removes the task and every comment on it. You can't undo this."
        confirmLabel="Delete task"
        onConfirm={async () => {
          await deleteTask(task.id);
          onClose();
        }}
      />
    </>
  );
}

function Comments({ taskId }: { taskId: string }) {
  const comments = useLiveQuery(
    () => db.comments.where("taskId").equals(taskId).sortBy("createdAt"),
    [taskId],
  );
  const { error, pending, onSubmit } = useAction();
  const submit = onSubmit((data) =>
    createComment({ taskId, body: String(data.get("body") ?? "") }),
  );

  return (
    <div className="flex flex-1 flex-col gap-3 border-t pt-[22px]">
      <h3 className="text-[28px]">
        Comments{" "}
        <span className="num text-lg text-muted-foreground">
          {comments?.length}
        </span>
      </h3>
      {comments?.map((comment) => (
        <CommentItem key={comment.id} comment={comment} />
      ))}
      <form onSubmit={submit} className="fld mt-auto pt-2">
        <label className="lbl" htmlFor="new-comment">
          Add a comment
        </label>
        <textarea
          className="inp"
          id="new-comment"
          name="body"
          placeholder="Write a note"
        />
        <ErrorText error={error} />
        <div className="flex justify-end">
          <button className="btn btn-p" disabled={pending}>
            Add comment
          </button>
        </div>
      </form>
    </div>
  );
}

function CommentItem({ comment }: { comment: TaskComment }) {
  const [editing, setEditing] = useState(false);
  const { error, pending, onSubmit } = useAction();
  const submit = onSubmit(async (data) => {
    await updateComment({ ...comment, body: String(data.get("body") ?? "") });
    setEditing(false);
  });

  return (
    <div className="cm">
      <span className="av">Y</span>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex items-start justify-between gap-2">
          <p className="text-lg">
            You{" "}
            <span className="num text-base text-muted-foreground">
              · {dateTime(comment.updatedAt)}
            </span>
          </p>
          {!editing && (
            <div className="-mt-2 -mr-2 flex">
              <button
                className="btn btn-i size-9"
                aria-label="Edit comment"
                onClick={() => setEditing(true)}
              >
                <Pencil className="ic size-4" />
              </button>
              <button
                className="btn btn-i danger size-9"
                aria-label="Delete comment"
                onClick={() => deleteComment(comment.id)}
              >
                <Trash2 className="ic size-4" />
              </button>
            </div>
          )}
        </div>
        {editing ? (
          <form onSubmit={submit} className="grid gap-2">
            <textarea
              className="inp"
              name="body"
              defaultValue={comment.body}
              aria-label="Edit comment"
            />
            <ErrorText error={error} />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                className="btn btn-g"
                onClick={() => setEditing(false)}
              >
                Cancel
              </button>
              <button className="btn btn-p" disabled={pending}>
                Save
              </button>
            </div>
          </form>
        ) : (
          <p className="text-lg leading-normal whitespace-pre-wrap">
            {comment.body}
          </p>
        )}
      </div>
    </div>
  );
}
