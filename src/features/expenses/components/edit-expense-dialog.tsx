"use client";

import useFormSubmission from "@/hooks/use-form-submission";

import { useEffect } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import FormDialogFooter from "@/components/form/form-dialog-footer";
import FormDialogShell from "@/components/form/form-dialog-shell";
import ExpenseFormFields from "@/features/expenses/components/expense-form-fields";
import { createExpenseSchema } from "@/features/expenses/schemas/expense.schema";
import { transformExpenseFormValues } from "@/lib/form-transformers";
import type { EditExpenseDialogProps } from "@/types/finance-dialog";
import type { CreateExpenseFormValues } from "@/types/expense";
import { DEFAULT_EXPENSE_FORM_VALUES } from "@/constants/finance-form-defaults";
import { mapExpenseItemToFormValues } from "@/lib/finance-form-mappers";

export default function EditExpenseDialog({
  open,
  onOpenChange,
  expense,
  onUpdateExpense,
}: EditExpenseDialogProps) {
  const submission = useFormSubmission();
  const {
    register,
    setError,
    clearErrors,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateExpenseFormValues>({
    resolver: zodResolver(createExpenseSchema),
    defaultValues: DEFAULT_EXPENSE_FORM_VALUES,
  });

  useEffect(() => {
    if (!expense) return;

    reset(mapExpenseItemToFormValues(expense));
  }, [expense, reset]);

  function handleCloseDialog() {
    if (submission.isPending()) return;
    submission.clearError();
    onOpenChange(false);
  }

  function handleDialogOpenChange(nextOpen: boolean) {
    if (submission.isPending()) return;
    submission.clearError();
    clearErrors("root");
    onOpenChange(nextOpen);
  }

  async function onSubmit(values: CreateExpenseFormValues) {
    if (!expense) return;

    try {
      const payload = transformExpenseFormValues(values);

      await onUpdateExpense(expense.id, payload);

      onOpenChange(false);
    } catch (error) {
      setError("root.server", { type: "server", message: error instanceof Error ? error.message : "Unable to update expense. Please try again." });
    }
  }

  return (
    <FormDialogShell
      open={open}
      isSubmitting={isSubmitting || submission.isSubmitting}
      submissionError={errors.root?.server?.message ?? submission.error}
      onOpenChange={handleDialogOpenChange}
      title="Edit Expense"
      description="Update your expense record details."
      formProps={{
        onSubmit: (event) => submission.run(event, () => { clearErrors("root"); return handleSubmit(onSubmit)(event); }),
      }}
      footer={
        <FormDialogFooter
          submitLabel="Save Changes"
          isSubmitting={isSubmitting || submission.isSubmitting}
          onCancel={handleCloseDialog}
        />
      }
    >
      <ExpenseFormFields register={register} errors={errors} />
    </FormDialogShell>
  );
}
