"use client";

import { useState } from "react";
import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import { ArrowRight, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { Seg, StatusChip, Tally } from "@/components/kit";
import { ConfirmDelete, ProjectModal } from "@/components/modals";
import { useDialog } from "@/hooks/use-dialog";
import { db, type Project, type ProjectStatus } from "@/lib/db";
import { deleteProject, progress, PROJECT_STATUSES } from "@/lib/devboard";
import { ago, LABELS } from "@/lib/format";

type Filter = "ALL" | ProjectStatus;

export function ProjectsPage() {
  const projects = useLiveQuery(() =>
    db.projects.orderBy("updatedAt").reverse().toArray(),
  );
  const tasks = useLiveQuery(() => db.tasks.toArray());
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("ALL");
  const edit = useDialog<Project>();
  const remove = useDialog<Project>();

  if (!projects || !tasks) return null;

  const count = (f: Filter) =>
    projects.filter((p) => f === "ALL" || p.status === f).length;
  const shown = projects.filter(
    (p) =>
      (filter === "ALL" || p.status === filter) &&
      p.name.toLowerCase().includes(search.toLowerCase()),
  );
  const openTasks = tasks.filter((t) => t.status !== "DONE").length;

  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="grid gap-1.5">
          <h1 className="text-[54px] leading-tight">Projects</h1>
          <p className="num text-xl text-muted-foreground">
            {projects.length} projects · {count("ACTIVE")} active · {openTasks}{" "}
            open tasks
          </p>
        </div>
        <button className="btn btn-p" onClick={() => edit.show()}>
          <Plus className="ic" />
          New project
        </button>
      </header>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="relative block min-w-60 flex-[0_1_380px]">
          <span className="sr-only">Search projects</span>
          <Search className="ic absolute top-3.5 left-3.5 text-muted-foreground" />
          <input
            className="inp bg-card pl-[42px]"
            type="search"
            placeholder="Search by project name"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
        <Seg<Filter>
          label="Filter by status"
          value={filter}
          options={["ALL", ...PROJECT_STATUSES]}
          onChange={setFilter}
          render={(f) => (
            <>
              {f === "ALL" ? "All" : LABELS[f]}{" "}
              <span className="num opacity-60">{count(f)}</span>
            </>
          )}
        />
      </div>

      <section className="card overflow-hidden" aria-label="All projects">
        <div className="overflow-x-auto">
          <table className="t min-w-[820px]">
            <thead>
              <tr>
                <th className="w-[42%]">Project</th>
                <th>Status</th>
                <th>Progress</th>
                <th>Last updated</th>
                <th>
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {shown.map((p) => {
                const stats = progress(tasks, p.id);
                return (
                  <tr key={p.id}>
                    <td>
                      <Link
                        href={`/projects/${p.id}`}
                        className="flex flex-col gap-0.5"
                      >
                        <span className="text-[22px]">{p.name}</span>
                        {p.description && (
                          <span className="text-[17px] text-muted-foreground">
                            {p.description}
                          </span>
                        )}
                      </Link>
                    </td>
                    <td>
                      <StatusChip status={p.status} />
                    </td>
                    <td>
                      <div className="flex items-center gap-3">
                        <Tally done={stats.done} total={stats.total} />
                        <span className="num text-[17px] text-muted-foreground">
                          {stats.done}/{stats.total}
                        </span>
                      </div>
                    </td>
                    <td className="num whitespace-nowrap text-muted-foreground">
                      {ago(p.updatedAt)}
                    </td>
                    <td>
                      <div className="flex justify-end gap-0.5">
                        <Link
                          className="btn btn-i"
                          href={`/projects/${p.id}`}
                          aria-label={`Open ${p.name}`}
                        >
                          <ArrowRight className="ic" />
                        </Link>
                        <button
                          className="btn btn-i"
                          aria-label={`Edit ${p.name}`}
                          onClick={() => edit.show(p)}
                        >
                          <Pencil className="ic" />
                        </button>
                        <button
                          className="btn btn-i danger"
                          aria-label={`Delete ${p.name}`}
                          onClick={() => remove.show(p)}
                        >
                          <Trash2 className="ic" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {shown.length === 0 && (
          <p className="px-4 py-6 text-lg text-muted-foreground">
            {projects.length
              ? "No projects match."
              : "No projects yet. Create one to start."}
          </p>
        )}
      </section>
      <p className="num px-1 text-[17px] text-muted-foreground">
        Showing {shown.length} of {projects.length} projects
      </p>

      <ProjectModal
        open={edit.open}
        onClose={edit.close}
        project={edit.value}
      />
      {remove.value && (
        <ConfirmDelete
          open={remove.open}
          onClose={remove.close}
          title={`Delete ${remove.value.name}?`}
          description={`This removes the project, its ${progress(tasks, remove.value.id).total} tasks and every comment on them. You can't undo this.`}
          confirmLabel="Delete project"
          onConfirm={() => deleteProject(remove.value!.id)}
        />
      )}
    </>
  );
}
