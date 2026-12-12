import type { Metadata } from "next";
import { ProjectsPage } from "@/components/projects-page";

export const metadata: Metadata = { title: "Projects · DevBoard" };

export default function Projects() {
  return <ProjectsPage />;
}
