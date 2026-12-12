"use client";

import { useState } from "react";
import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import { ArrowRight, Check, Circle, Plus } from "lucide-react";
import { ErrorText, Priority, StatusChip, Tally } from "@/components/kit";
import { ProjectModal } from "@/components/modals";
import { TaskDrawer } from "@/components/task-drawer";
import { useAction } from "@/hooks/use-action";
import { useDialog } from "@/hooks/use-dialog";
import { db, type Task } from "@/lib/db";
import { progress, sortTasks, updateTask } from "@/lib/devboard";
import {
  addDays,
  ago,
  day,
  dueText,
  LABELS,
  longDate,
  shortDate,
} from "@/lib/format";

export function Dashboard() {
  const projects = useLiveQuery(() => db.projects.toArray());
  const tasks = useLiveQuery(() => db.tasks.toArray());
  const drawer = useDialog<string>();
  const [creating, setCreating] = useState(false);
  const { error, run } = useAction();

  // IndexedDB exists only in the browser, so the server renders nothing here.
  if (!projects || !tasks) return null;

  const now = new Date();
  const today = day(now);
  const names = new Map(projects.map((p) => [p.id, p.name]));
  const open = sortTasks(tasks.filter((t) => t.status !== "DONE"));
  const next = open[0];
  const upcoming = open.filter(
    (t) => t.dueDate && t.dueDate <= addDays(today, 6),
  );
  const monday = addDays(today, -((now.getDay() + 6) % 7));
  const week = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  const dueThisWeek = open.filter(
    (t) => t.dueDate && t.dueDate >= week[0] && t.dueDate <= week[6],
  );
  const recent = [...projects]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 4);
  const greeting =
    now.getHours() < 12
      ? "Good morning"
      : now.getHours() < 18
        ? "Good afternoon"
        : "Good evening";
  const complete = (task: Task) =>
    run(() => updateTask({ ...task, status: "DONE" }));

  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="grid gap-1.5">
          <p className="text-[19px] text-muted-foreground">
            {now.toLocaleDateString("en-GB", {
              weekday: "long",
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
          </p>
          <h1 className="text-[54px] leading-tight">{greeting}</h1>
          <p className="text-[21px] text-muted-foreground">
            {dueThisWeek.length
              ? `${dueThisWeek.length} ${dueThisWeek.length === 1 ? "task is" : "tasks are"} due this week. Start with the one below.`
              : "Nothing is due this week."}
          </p>
        </div>
        <button className="btn btn-p" onClick={() => setCreating(true)}>
          <Plus className="ic" />
          New project
        </button>
      </header>
      <ErrorText error={error} />

      <div className="flex flex-wrap items-stretch gap-5">
        <section className="flex min-w-0 flex-[1.7_1_460px] flex-col gap-[18px] rounded-[calc(var(--radius)+10px)] bg-primary p-8 text-primary-foreground shadow-lg">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-[21px] opacity-80">Next task</p>
            {next && (
              <span className="chip bg-primary-foreground/15">
                {LABELS[next.priority]} priority
                {next.dueDate && ` · ${dueText(next.dueDate)}`}
              </span>
            )}
          </div>
          {next ? (
            <>
              <h2 className="text-[46px] leading-tight text-balance">
                {next.name}
              </h2>
              {next.description && (
                <p className="max-w-[58ch] text-xl leading-normal opacity-85">
                  {next.description}
                </p>
              )}
              <div className="flex flex-wrap gap-x-6 gap-y-2 text-[19px] opacity-90">
                <span>{names.get(next.projectId)}</span>
                {next.dueDate && (
                  <span className="num">Due {shortDate(next.dueDate)}</span>
                )}
                <span>{LABELS[next.status]}</span>
              </div>
              <div className="mt-1.5 flex flex-wrap gap-3">
                <button
                  className="btn bg-primary-foreground text-primary"
                  onClick={() => complete(next)}
                >
                  <Check className="ic" />
                  Mark complete
                </button>
                <button
                  className="btn ring-1 ring-primary-foreground/40 ring-inset"
                  onClick={() => drawer.show(next.id)}
                >
                  View task
                </button>
              </div>
            </>
          ) : (
            <h2 className="text-[46px] leading-tight">Nothing left to do</h2>
          )}
        </section>

        <section
          className="card flex min-w-0 flex-[1_1_300px] flex-col gap-5 px-7 py-[26px]"
          aria-label="Summary"
        >
          <div className="flex gap-8">
            <Stat
              label="Active projects"
              value={projects.filter((p) => p.status === "ACTIVE").length}
            />
            <Stat label="Open tasks" value={open.length} />
          </div>
          <div className="flex flex-col gap-2.5 border-t pt-[18px]">
            <div className="flex items-baseline justify-between gap-3">
              <p className="text-[17px] text-muted-foreground">Due this week</p>
              <p className="num text-4xl leading-none">{dueThisWeek.length}</p>
            </div>
            <div className="grid grid-cols-7 gap-1">
              {week.map((d, i) => {
                const due = dueThisWeek.filter((t) => t.dueDate === d).length;
                return (
                  <div
                    key={d}
                    className={d === today ? "wd today" : "wd"}
                    aria-label={`${longDate(d)}, ${due} due`}
                  >
                    {"MTWTFSS"[i]}
                    <b>{Number(d.slice(8))}</b>
                    <span className="ds">
                      {Array.from({ length: Math.min(due, 3) }, (_, j) => (
                        <i key={j} />
                      ))}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </div>

      <div className="flex flex-wrap items-start gap-5">
        <section
          className="card min-w-0 flex-[1.7_1_460px] px-4 pt-[22px] pb-2.5"
          aria-labelledby="up-h"
        >
          <div className="flex items-baseline justify-between gap-3 px-3 pb-2.5">
            <h2 id="up-h" className="text-[28px]">
              Upcoming tasks
            </h2>
            <p className="text-[17px] text-muted-foreground">Next 7 days</p>
          </div>
          {upcoming.length ? (
            <div className="overflow-x-auto">
              <table className="t min-w-[620px]">
                <thead>
                  <tr>
                    <th className="w-[45%]">Task</th>
                    <th>Priority</th>
                    <th>Due</th>
                    <th>Status</th>
                    <th>
                      <span className="sr-only">View</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {upcoming.map((t) => (
                    <tr key={t.id}>
                      <td>
                        <div className="flex items-center gap-1">
                          <button
                            className="btn btn-i"
                            aria-label={`Complete ${t.name}`}
                            onClick={() => complete(t)}
                          >
                            <Circle className="ic" />
                          </button>
                          <span className="flex flex-col">
                            {t.name}
                            <span className="text-base text-muted-foreground">
                              {names.get(t.projectId)}
                            </span>
                          </span>
                        </div>
                      </td>
                      <td>
                        <Priority value={t.priority} />
                      </td>
                      <td className="num whitespace-nowrap">
                        {t.dueDate! < today ? "Overdue" : shortDate(t.dueDate!)}
                      </td>
                      <td>
                        <StatusChip status={t.status} />
                      </td>
                      <td className="text-right">
                        <button
                          className="btn btn-i"
                          aria-label={`View ${t.name}`}
                          onClick={() => drawer.show(t.id)}
                        >
                          <ArrowRight className="ic" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="px-3 pb-3 text-lg text-muted-foreground">
              No open tasks are due in the next 7 days.
            </p>
          )}
        </section>

        <section
          className="card flex min-w-0 flex-[1_1_300px] flex-col gap-1 px-3 pt-[22px] pb-3"
          aria-labelledby="rp-h"
        >
          <div className="flex items-baseline justify-between gap-3 px-3 pb-2">
            <h2 id="rp-h" className="text-[28px]">
              Recent projects
            </h2>
            <Link href="/projects" className="text-lg text-muted-foreground">
              View all
            </Link>
          </div>
          {recent.map((p) => {
            const stats = progress(tasks, p.id);
            return (
              <Link
                key={p.id}
                href={`/projects/${p.id}`}
                className="nav flex-col items-stretch gap-2 p-3 text-foreground"
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="text-[21px]">{p.name}</span>
                  <StatusChip status={p.status} />
                </span>
                <span className="flex items-center justify-between gap-2 text-base text-muted-foreground">
                  <Tally done={stats.done} total={stats.total} />
                  <span className="num">
                    {stats.percent}% · {ago(p.updatedAt)}
                  </span>
                </span>
              </Link>
            );
          })}
          {recent.length === 0 && (
            <p className="px-3 text-lg text-muted-foreground">
              No projects yet.
            </p>
          )}
        </section>
      </div>

      <ProjectModal open={creating} onClose={() => setCreating(false)} />
      <TaskDrawer
        open={drawer.open}
        taskId={drawer.value}
        onClose={drawer.close}
      />
    </>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="grid gap-0.5">
      <p className="text-[17px] text-muted-foreground">{label}</p>
      <p className="num text-5xl leading-none">{value}</p>
    </div>
  );
}
