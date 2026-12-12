import type { ReactNode } from "react";
import { Check } from "lucide-react";
import type { ProjectStatus, TaskPriority, TaskStatus } from "@/lib/db";
import { LABELS } from "@/lib/format";

const CHIP: Record<ProjectStatus | TaskStatus, string> = {
  TODO: "st-todo",
  IN_PROGRESS: "st-prog",
  DONE: "st-done",
  ACTIVE: "st-act",
  ON_HOLD: "st-hold",
  COMPLETED: "st-done",
};

export function StatusChip({ status }: { status: ProjectStatus | TaskStatus }) {
  return (
    <span className={`chip ${CHIP[status]}`}>
      {(status === "IN_PROGRESS" || status === "ACTIVE") && (
        <span className="dot" />
      )}
      {(status === "DONE" || status === "COMPLETED") && (
        <Check className="ic" />
      )}
      {LABELS[status]}
    </span>
  );
}

export function Priority({ value }: { value: TaskPriority }) {
  return (
    <span className={`pr p-${value.toLowerCase()}`}>
      <span className="bars">
        <i />
        <i />
        <i />
      </span>
      {LABELS[value]}
    </span>
  );
}

// Tally draws one 8px stroke per task. Done tasks are dark, open tasks light.
export function Tally({
  done,
  total,
  height,
}: {
  done: number;
  total: number;
  height?: number;
}) {
  const unit = total > 16 ? (16 / total) * 8 : 8;
  return (
    <span className="inline-flex items-center" aria-hidden="true">
      {done > 0 && (
        <span className="tally" style={{ width: done * unit, height }} />
      )}
      <span
        className="tally off"
        style={{ width: total ? (total - done) * unit : 48, height }}
      />
    </span>
  );
}

// Seg is a row of toggle buttons that picks one value.
export function Seg<T extends string>({
  label,
  value,
  options,
  onChange,
  render = (option) => LABELS[option],
}: {
  label: string;
  value: T;
  options: T[];
  onChange: (value: T) => void;
  render?: (option: T) => ReactNode;
}) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={option === value}
          onClick={() => onChange(option)}
        >
          {render(option)}
        </button>
      ))}
    </div>
  );
}

// Field puts a visible label above a control. Use as="div" for a Seg, because
// a <label> would forward clicks to its first button.
export function Field({
  label,
  hint,
  as: Tag = "label",
  children,
}: {
  label: string;
  hint?: string;
  as?: "label" | "div";
  children: ReactNode;
}) {
  return (
    <Tag className="fld">
      <span className="lbl">{label}</span>
      {children}
      {hint && <span className="hint">{hint}</span>}
    </Tag>
  );
}

export function ErrorText({ error }: { error?: string }) {
  return error ? <p className="err">{error}</p> : null;
}
