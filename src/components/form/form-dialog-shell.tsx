"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import type { FormDialogShellProps } from "@/types/form";

export default function FormDialogShell({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  formProps,
  isSubmitting = false,
  submissionError,
}: FormDialogShellProps) {
  return (
    <Dialog open={open} onOpenChange={(nextOpen) => { if (!isSubmitting) onOpenChange(nextOpen); }}>
      <DialogContent onEscapeKeyDown={(event) => { if (isSubmitting) event.preventDefault(); }}
        onInteractOutside={(event) => { if (isSubmitting) event.preventDefault(); }} className="max-h-[90vh] max-w-xl overflow-y-auto rounded-[28px] border border-slate-200 p-0 shadow-2xl">
        <div className="px-8 py-8">
          <div className="mb-8">
            <DialogTitle className="text-3xl font-bold tracking-tight text-slate-900">
              {title}
            </DialogTitle>

            <DialogDescription className="mt-3 text-base leading-7 text-slate-500">
              {description}
            </DialogDescription>
          </div>

          <form {...formProps} aria-busy={isSubmitting} className="space-y-5">
            {submissionError && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{submissionError}</p>}
            <fieldset disabled={isSubmitting} className="min-w-0 space-y-5">{children}</fieldset>

            <div className="flex flex-col-reverse gap-3 pt-3 sm:flex-row sm:justify-end">
              {footer}
            </div>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
}
