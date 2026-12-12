import { useState, type SubmitEvent } from "react";

// useAction runs an async action and keeps its error message for display.
// pending is true while the action runs, so buttons can block double submits.
export function useAction() {
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);

  async function run(action: () => Promise<unknown>) {
    setPending(true);
    try {
      await action();
      setError(undefined);
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      return false;
    } finally {
      setPending(false);
    }
  }

  // onSubmit reads the form fields and clears the form after a success.
  function onSubmit(action: (data: FormData) => Promise<unknown>) {
    return async (e: SubmitEvent<HTMLFormElement>) => {
      e.preventDefault();
      const form = e.currentTarget;
      if (await run(() => action(new FormData(form)))) form.reset();
    };
  }

  return { error, pending, run, onSubmit };
}
