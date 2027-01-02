"use client";

import useFormSubmission from "@/hooks/use-form-submission";

import TemplateTools from "@/features/templates/template-tools";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import FormDialogFooter from "@/components/form/form-dialog-footer";
import FormDialogShell from "@/components/form/form-dialog-shell";
import ExpenseFormFields from "@/features/expenses/components/expense-form-fields";
import { createExpenseSchema } from "@/features/expenses/schemas/expense.schema";
import { transformExpenseFormValues } from "@/lib/form-transformers";
import type { AddExpenseDialogProps } from "@/types/finance-dialog";
import type { CreateExpenseFormValues } from "@/types/expense";
import { DEFAULT_EXPENSE_FORM_VALUES } from "@/constants/finance-form-defaults";

export default function AddExpenseDialog({
  open,
  onOpenChange,
  onCreateExpense,
  initialValues,
}: AddExpenseDialogProps & { initialValues?: Partial<CreateExpenseFormValues> }) {
  const submission = useFormSubmission();
  const {
    register,
    setError,
    clearErrors,
    getValues,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateExpenseFormValues>({
    resolver: zodResolver(createExpenseSchema),
    defaultValues: { ...DEFAULT_EXPENSE_FORM_VALUES, ...initialValues },
  });

  function handleCloseDialog() {
    if (submission.isPending()) return;
    submission.clearError();
    reset();
    onOpenChange(false);
  }

  function handleDialogOpenChange(nextOpen: boolean) {
    if (submission.isPending()) return;
    submission.clearError();
    if (!nextOpen) {
      reset();
    }

    onOpenChange(nextOpen);
  }

  async function onSubmit(values: CreateExpenseFormValues) {
    try {
      const payload = transformExpenseFormValues(values);

      await onCreateExpense(payload);

      reset();
      onOpenChange(false);
    } catch (error) {
      setError("root.server", { type: "server", message: error instanceof Error ? error.message : "Unable to create expense. Please try again." });
    }
  }

  return (
    <FormDialogShell
      open={open}
      isSubmitting={isSubmitting || submission.isSubmitting}
      submissionError={errors.root?.server?.message ?? submission.error}
      onOpenChange={handleDialogOpenChange}
      title="Add Expense"
      description="Add a new expense record to keep your spending overview accurate."
      formProps={{
        onSubmit: (event) => submission.run(event, () => { clearErrors("root"); return handleSubmit(onSubmit)(event); }),
      }}
      footer={
        <FormDialogFooter
          submitLabel="Add Expense"
          isSubmitting={isSubmitting || submission.isSubmitting}
          onCancel={handleCloseDialog}
        />
      }
    >
      {open && <TemplateTools
        kind="EXPENSE"
        getValues={getValues}
        disabled={isSubmitting || submission.isSubmitting}
        onApply={(template) => {
          if (template.kind === "EXPENSE") {
            reset({ ...getValues(), ...template.values });
          }
        }}
      />}
      <ExpenseFormFields register={register} errors={errors} />
    </FormDialogShell>
  );
}
