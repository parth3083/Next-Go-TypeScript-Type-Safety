# Next Go Type Safety

This repository connects a Go backend to a TypeScript frontend with generated types. The frontend is a Next.js 16.5 app. Its API routes are Go handlers written as `route.go` files, using the experimental `goRoutes` feature. The sample app, Dev Board, manages projects, tasks, and comments.

## How types reach the UI

The Go structs in `internal/devboard/models.go` are the source of every shared type. The generators turn them into TypeScript, so a Go change that breaks a UI field fails the TypeScript build.

Each request sets its types in three places:

- The Go struct, such as `Task`, defines the fields.
- The route, such as `POST /api/tasks` in `src/app/api/tasks/route.go`, names the function that validates and builds the record.
- The call site, such as `api("POST /api/tasks", input)`, reads its types from the route key.

```
models.go (Go structs) --tygo--> types.gen.ts (interfaces)
                                      |
                                      | imported by
                                      v
route.go (CreateTask) --genRoutes--> routes.gen.ts (route map)
                                      |
                                      v
api("POST /api/tasks", input) --> Promise<Task>
```

![The autocomplete for api() lists the route keys from routes.gen.ts](docs/images/editor-autocomplete.png)

The autocomplete for `api()` lists the route keys from `src/lib/api/routes.gen.ts`. Picking a key sets the input and return types.

### Example: renaming a field

If the `Priority` field in `Task` is renamed to `Urgency`:

1. The watcher runs tygo, and `types.gen.ts` no longer has `priority`.
2. Each UI line that reads `task.priority` shows a type error.
3. `bun run build` stops before `next build` starts.

### What the types do not check

TypeScript checks the code at build time only. `api()` parses the response with `res.json()`, which returns `any`, so the output type is the generator's promise about the response. Go checks the input at run time, and it returns status 400 with the name of the failing field.

## Prerequisites

- Node.js 24 or newer
- Bun 1.3.9
- Go 1.27.5 or newer, on `PATH`
- tygo v0.2.21, on `PATH`:

```bash
go install github.com/gzuidhof/tygo@v0.2.21
```

## Getting started

Install the dependencies from the repository root:

```bash
bun install
```

Generate the types, then start the development server:

```bash
cd apps/web
bun run prebuild
bun run dev
```

Open http://localhost:3000 in a browser.

## Type generation

Two generators read the Go code and write TypeScript files. Both run from `apps/web`.

| Generator | Reads                         | Writes                      | Config             |
| --------- | ----------------------------- | --------------------------- | ------------------ |
| tygo      | `internal/devboard/models.go` | `src/lib/api/types.gen.ts`  | `tygo.yaml`        |
| genRoutes | `src/app/**/route.go`         | `src/lib/api/routes.gen.ts` | `tools/genRoutes/` |

- `bun run prebuild` runs both generators once. `bun run build` runs `prebuild` before `next build`.
- `go run ./tools/genTypes` watches `internal/devboard` and `src/app`. After a save, it waits 300 ms without changes, then runs both generators.
- VS Code runs the task "tygo: watch Go structs" when the folder opens. The first time, VS Code asks whether to allow automatic tasks. Choose Allow, or set `task.allowAutomaticTasks` to `on`.

### Typed API client

`src/lib/api/client.ts` exports `api()`. The route key selects the input and output types from `routes.gen.ts`:

```ts
import { api } from "@/lib/api/client";

const project = await api("POST /api/projects", {
  name: "Website",
  description: "Marketing site",
  status: "ACTIVE",
});
// project has the type Project
```

A misspelled status, a missing field, or a route that does not exist fails the type check.

## API routes

| Method | Route               | Input          | Returns       | Status |
| ------ | ------------------- | -------------- | ------------- | ------ |
| GET    | `/api/health-check` | none           | Health status | 200    |
| POST   | `/api/projects`     | `ProjectInput` | `Project`     | 201    |
| PUT    | `/api/projects`     | `Project`      | `Project`     | 200    |
| POST   | `/api/tasks`        | `TaskInput`    | `Task`        | 201    |
| PUT    | `/api/tasks`        | `Task`         | `Task`        | 200    |
| POST   | `/api/comments`     | `CommentInput` | `TaskComment` | 201    |
| PUT    | `/api/comments`     | `TaskComment`  | `TaskComment` | 200    |

Error responses use the JSON body `{ "error": "...", "field": "..." }`. `field` is present when validation fails on one field. The status codes are:

- 400 for invalid JSON or a validation failure
- 415 when `Content-Type` is not `application/json`
- 413 when the body is larger than 1 MB
- 500 for any other server error

## Data flow

1. The browser stores every record in IndexedDB through Dexie. See `src/lib/db.ts`.
2. Create and update requests go to Go. Go validates the input, assigns the ID and timestamps, and returns the record.
3. The browser saves the returned record to IndexedDB.
4. Reads, filters, search, and deletes run only in the browser. Go has no database.

## Tests

Run the Go tests from `apps/web`:

```bash
go test ./internal/...
```

## Known limits

- `route.go` support is experimental. It requires `experimental.goRoutes` and Turbopack.
- `genRoutes` skips a handler that does not call `httpjson.Handle`, and logs the skip. The `GET /api/health-check` handler is skipped for this reason.
- tygo generates only `internal/devboard`. A route input or output type must be defined there, or `genRoutes` stops with an error.
- Route folders have no dynamic segments such as `[id]`. Record IDs go in the request body, because gopls cannot load packages whose paths contain brackets.
