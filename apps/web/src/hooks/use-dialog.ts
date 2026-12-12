import { useState } from "react";

// useDialog holds a dialog's open flag and the record it shows. close() keeps
// the record, so the content does not change during the closing animation.
export function useDialog<T>() {
  const [state, setState] = useState<{ open: boolean; value?: T }>({
    open: false,
  });
  return {
    open: state.open,
    value: state.value,
    show: (value?: T) => setState({ open: true, value }),
    close: () => setState((s) => ({ ...s, open: false })),
  };
}
