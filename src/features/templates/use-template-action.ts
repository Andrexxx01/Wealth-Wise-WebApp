"use client";

import { useRef, useState } from "react";

// Share a synchronous lock between the template list and its active editor.
export default function useTemplateAction() {
  const pending = useRef(false);
  const [busy, setBusy] = useState(false);
  return {
    busy,
    isPending: () => pending.current,
    begin: () => {
      if (pending.current) return false;
      pending.current = true;
      setBusy(true);
      return true;
    },
    finish: () => {
      pending.current = false;
      setBusy(false);
    },
  };
}

export type TemplateAction = ReturnType<typeof useTemplateAction>;
