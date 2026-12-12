"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useLiveQuery } from "dexie-react-hooks";
import {
  Calendar,
  ChevronDown,
  ListChecks,
  MessageCircle,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ErrorText, Priority, StatusChip, Tally } from "@/components/kit";
import { ConfirmDelete, ProjectModal, TaskModal } from "@/components/modals";
import { TaskDrawer } from "@/components/task-drawer";
import { useAction } from "@/hooks/use-action";
import { useDialog } from "@/hooks/use-dialog";
import { db, type Task, type TaskStatus } from "@/lib/db";
import {
  deleteProject,
  progress,
  sortTasks,
  TASK_STATUSES,
  updateTask,
} from "@/lib/devboard";
import { ago, day, LABELS, longDate } from "@/lib/format";

export function Workspace() {
  const { projectId } = useParams<{ projectId: string }>();
  const router = useRouter();
  // null means "not found"; undefined means "still loading".
  const project = useLiveQuery(
    async () => (await db.projects.get(projectId)) ?? null,
    [projectId],
  );
  const tasks = useLiveQuery(
    () => db.tasks.where("projectId").equals(projectId).toArray(),
    [projectId],
  );
  const comments = useLiveQuery(async () => {
    const ids = await db.tasks
      .where("projectId")
      .equals(projectId)
      .primaryKeys();
    const counts: Record<string, number> = {};
    await db.comments
      .where("taskId")
      .anyOf(ids)
      .each((c) => (counts[c.taskId] = (counts[c.taskId] ?? 0) + 1));
    return counts;
  }, [projectId]);
  const drawer = useDialog<string>();
  const taskModal = useDialog<{ task?: Task; status?: TaskStatus }>();
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);

  if (project === undefined || !tasks) return null;
  if (project === null) {
    return (
      <div className="grid gap-3">
        <h1 className="text-[44px]">Project not found</h1>
        <Link
          href="/projects"
          className="text-xl text-muted-foreground underline"
        >
          Back to projects
        </Link>
      </div>
    );
  }

  const stats = progress(tasks, project.id);

  return (
    <>
      <nav
        aria-label="Breadcrumb"
        className="flex items-center gap-2 text-lg text-muted-foreground"
      >
        <Link href="/projects">Projects</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page" className="text-foreground">
          {project.name}
        </span>
      </nav>

      <section className="card flex flex-wrap items-start gap-x-10 gap-y-6 px-8 py-7">
        <div className="flex min-w-0 flex-[999_1_420px] flex-col gap-3">
          <div className="flex flex-wrap items-center gap-3.5">
            <h1 className="text-[52px] leading-tight">{project.name}</h1>
            <StatusChip status={project.status} />
          </div>
          {project.description && (
            <p className="max-w-[62ch] text-xl leading-normal text-muted-foreground">
              {project.description}
            </p>
          )}
          <span className="due num text-lg">
            <ListChecks className="ic" />
            {tasks.length} tasks · updated {ago(project.updatedAt)}
          </span>
        </div>
        <div className="flex flex-[1_1_320px] flex-col gap-4">
          <div className="flex flex-col gap-2.5">
            <div className="flex items-baseline justify-between gap-3 text-lg text-muted-foreground">
              <p>Progress</p>
              <p className="num">{stats.percent}%</p>
            </div>
            <p className="num text-[40px] leading-none">
              {stats.done}{" "}
              <span className="text-[22px] text-muted-foreground">
                of {stats.total} done
              </span>
            </p>
            <Tally done={stats.done} total={stats.total} height={22} />
          </div>
          <div className="flex flex-wrap gap-2">
            <button className="btn btn-p" onClick={() => taskModal.show({})}>
              <Plus className="ic" />
              New task
            </button>
            <button className="btn btn-o" onClick={() => setEditing(true)}>
              <Pencil className="ic" />
              Edit
            </button>
            <button
              className="btn btn-i danger size-11"
              aria-label="Delete project"
              onClick={() => setDeleting(true)}
            >
              <Trash2 className="ic" />
            </button>
          </div>
        </div>
      </section>

      <div className="flex flex-wrap items-start gap-4">
        {TASK_STATUSES.map((status) => {
          const list = sortTasks(tasks.filter((t) => t.status === status));
          return (
            <section key={status} className="col" aria-label={LABELS[status]}>
              <div className="flex items-center justify-between gap-2 px-1 pt-0.5 pb-1">
                <h2 className="text-[26px]">
                  {LABELS[status]}{" "}
                  <span className="num text-lg text-muted-foreground">
                    {list.length}
                  </span>
                </h2>
                <button
                  className="btn btn-i"
                  aria-label={`Add task to ${LABELS[status]}`}
                  onClick={() => taskModal.show({ status })}
                >
                  <Plus className="ic" />
                </button>
              </div>
              {list.map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  comments={comments?.[task.id] ?? 0}
                  onOpen={() => drawer.show(task.id)}
                />
              ))}
              {list.length === 0 && (
                <p className="px-1 pb-1 text-lg text-muted-foreground">
                  No tasks.
                </p>
              )}
            </section>
          );
        })}
      </div>

      <TaskModal
        open={taskModal.open}
        onClose={taskModal.close}
        project={project}
        task={taskModal.value?.task}
        status={taskModal.value?.status}
      />
      <ProjectModal
        open={editing}
        onClose={() => setEditing(false)}
        project={project}
      />
      <ConfirmDelete
        open={deleting}
        onClose={() => setDeleting(false)}
        title={`Delete ${project.name}?`}
        description={`This removes the project, its ${tasks.length} tasks and every comment on them. You can't undo this.`}
        confirmLabel="Delete project"
        onConfirm={() => {
          router.push("/projects");
          return deleteProject(project.id);
        }}
      />
      <TaskDrawer
        open={drawer.open}
        taskId={drawer.value}
        onClose={drawer.close}
      />
    </>
  );
}

function TaskCard({
  task,
  comments,
  onOpen,
}: {
  task: Task;
  comments: number;
  onOpen: () => void;
}) {
  const { error, run } = useAction();
  const today = day();
  const done = task.status === "DONE";

  return (
    <article className="tcard">
      <button
        className={
          done
            ? "text-left text-[19px] text-muted-foreground"
            : "text-left text-[21px] leading-tight"
        }
        onClick={onOpen}
      >
        {task.name}
      </button>
      {!done && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
          <Priority value={task.priority} />
          {task.dueDate && (
            <span
              className={
                task.dueDate <= today ? "due num text-(--prio-high)" : "due num"
              }
            >
              <Calendar className="ic" />
              {task.dueDate < today
                ? "Overdue"
                : task.dueDate === today
                  ? "Due today"
                  : longDate(task.dueDate)}
            </span>
          )}
          {comments > 0 && (
            <span className="due num" aria-label={`${comments} comments`}>
              <MessageCircle className="ic" />
              {comments}
            </span>
          )}
        </div>
      )}
      <div className="flex items-center justify-between gap-2 border-t pt-2.5">
        <StatusChip status={task.status} />
        <DropdownMenu>
          <DropdownMenuTrigger
            className="btn btn-g h-9 px-2.5 text-base text-muted-foreground"
            aria-label={`Change status of ${task.name}`}
          >
            Move
            <ChevronDown className="ic size-4" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-auto">
            {TASK_STATUSES.filter((s) => s !== task.status).map((s) => (
              <DropdownMenuItem
                key={s}
                className="text-base"
                onClick={() => run(() => updateTask({ ...task, status: s }))}
              >
                {LABELS[s]}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <ErrorText error={error} />
    </article>
  );
}
