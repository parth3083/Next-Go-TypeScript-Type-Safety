import type { Routes } from "./routes.gen";

export type Route = Extract<keyof Routes, string>;

export async function api<R extends Route>(
  route: R,
  input: Routes[R]["input"],
): Promise<Routes[R]["output"]> {
  const [method, path] = route.split(" ");
  const res = await fetch(path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const data = await res.json();
  if (!res.ok)
    throw new Error(data.error ?? `Request failed with status ${res.status}`);
  return data;
}
