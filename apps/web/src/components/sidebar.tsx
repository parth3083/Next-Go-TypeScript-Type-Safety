"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLiveQuery } from "dexie-react-hooks";
import { Folder, LayoutDashboard } from "lucide-react";
import { db, type Project } from "@/lib/db";

export function Sidebar() {
  const projects = useLiveQuery(() => db.projects.toArray()) ?? [];

  return (
    <aside className="flex max-w-full flex-[1_1_248px] flex-col gap-7 border-r border-sidebar-border bg-sidebar px-4 py-6">
      <Link href="/" className="flex items-center gap-2.5 px-2">
        <span className="grid size-[38px] place-items-center rounded-[11px] bg-primary text-2xl text-primary-foreground">
          D
        </span>
        <span className="text-[34px] leading-none">DevBoard</span>
      </Link>
      {/* usePathname suspends on /projects/[projectId] while prerendering, so the
          fallback renders the same links without the active highlight. */}
      <Suspense fallback={<Nav projects={projects} pathname="" />}>
        <CurrentNav projects={projects} />
      </Suspense>
    </aside>
  );
}

function CurrentNav({ projects }: { projects: Project[] }) {
  return <Nav projects={projects} pathname={usePathname()} />;
}

function Nav({
  projects,
  pathname,
}: {
  projects: Project[];
  pathname: string;
}) {
  const active = projects.filter((p) => p.status === "ACTIVE");
  const on = (href: string) => (pathname === href ? "nav on" : "nav");

  return (
    <>
      <nav aria-label="Main" className="flex flex-col gap-1">
        <Link className={on("/")} href="/">
          <LayoutDashboard className="ic" />
          Dashboard
        </Link>
        <Link className={on("/projects")} href="/projects">
          <Folder className="ic" />
          Projects
          <span className="num ml-auto text-base">{projects.length}</span>
        </Link>
      </nav>
      {active.length > 0 && (
        <div className="flex flex-col gap-0.5">
          <p className="px-3 pb-1.5 text-base text-muted-foreground">
            Active projects
          </p>
          {active.map((p) => (
            <Link
              key={p.id}
              className={`${on(`/projects/${p.id}`)} text-lg`}
              href={`/projects/${p.id}`}
            >
              <span className="dot text-primary" />
              {p.name}
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
