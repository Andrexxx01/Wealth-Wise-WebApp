"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import type { DeleteRecordButtonProps } from "@/types/delete-record-button";

export default function DeleteRecordButton({
  confirmMessage,
  onConfirmDelete,
  label = "Delete",
  className,
}: DeleteRecordButtonProps) {
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pending = useRef(false);

  async function handleDelete() {
    if (pending.current) return;

    const isConfirmed = window.confirm(confirmMessage);

    if (!isConfirmed) return;

    pending.current = true;
    setError(null);
    try {
      setIsDeleting(true);

      await onConfirmDelete();
    } catch (error) {
      setError(error instanceof Error ? error.message : "Unable to delete this record. Please try again.");
    } finally {
      pending.current = false;
      setIsDeleting(false);
    }
  }

  return (
    <div className="flex max-w-full flex-col items-end gap-2">
      <Button
        type="button"
        variant="outline"
        disabled={isDeleting}
        onClick={handleDelete}
        className={`h-10 rounded-xl border-red-200 bg-white px-4 text-sm font-semibold text-red-600 hover:bg-red-50 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-60 ${
          className ?? ""
        }`}
      >
        {isDeleting ? "Deleting..." : label}
      </Button>
      {error && <p role="alert" className="max-w-sm break-words text-sm text-red-600">{error}</p>}
    </div>
  );
}
