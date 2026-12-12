import { Suspense } from "react";
import { Workspace } from "@/components/workspace";

// Project ids exist only in the browser's IndexedDB, so the build cannot list
// them. useParams suspends while prerendering and needs this boundary.
export default function ProjectPage() {
  return (
    <Suspense>
      <Workspace />
    </Suspense>
  );
}
