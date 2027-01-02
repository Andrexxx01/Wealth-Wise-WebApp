"use client";

import useFormSubmission from "@/hooks/use-form-submission";

import TemplateTools from "@/features/templates/template-tools";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import FormDialogFooter from "@/components/form/form-dialog-footer";
import FormDialogShell from "@/components/form/form-dialog-shell";
import IncomeFormFields from "@/features/income/components/income-form-fields";
import { createIncomeSchema } from "@/features/income/schemas/income.schema";
import { transformIncomeFormValues } from "@/lib/form-transformers";
import type { AddIncomeDialogProps } from "@/types/finance-dialog";
import type { CreateIncomeFormValues } from "@/types/income";
import { DEFAULT_INCOME_FORM_VALUES } from "@/constants/finance-form-defaults";

export default function AddIncomeDialog({
  open,
  onOpenChange,
  onCreateIncome,
  initialValues,
}: AddIncomeDialogProps & { initialValues?: Partial<CreateIncomeFormValues> }) {
  const submission = useFormSubmission();
  const {
    register,
    setError,
    clearErrors,
    getValues,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateIncomeFormValues>({
    resolver: zodResolver(createIncomeSchema),
    defaultValues: { ...DEFAULT_INCOME_FORM_VALUES, ...initialValues },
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

  async function onSubmit(values: CreateIncomeFormValues) {
    try {
      const payload = transformIncomeFormValues(values);

      await onCreateIncome(payload);

      reset();
      onOpenChange(false);
    } catch (error) {
      setError("root.server", { type: "server", message: error instanceof Error ? error.message : "Unable to create income. Please try again." });
    }
  }

  return (
    <FormDialogShell
      open={open}
      isSubmitting={isSubmitting || submission.isSubmitting}
      submissionError={errors.root?.server?.message ?? submission.error}
      onOpenChange={handleDialogOpenChange}
      title="Add Income"
      description="Add a new income record to keep your financial overview accurate."
      formProps={{
        onSubmit: (event) => submission.run(event, () => { clearErrors("root"); return handleSubmit(onSubmit)(event); }),
      }}
      footer={
        <FormDialogFooter
          submitLabel="Add Income"
          isSubmitting={isSubmitting || submission.isSubmitting}
          onCancel={handleCloseDialog}
        />
      }
    >
      {open && <TemplateTools
        kind="INCOME"
        getValues={getValues}
        disabled={isSubmitting || submission.isSubmitting}
        onApply={(template) => {
          if (template.kind === "INCOME") {
            reset({ ...getValues(), ...template.values });
          }
        }}
      />}
      <IncomeFormFields register={register} errors={errors} />
    </FormDialogShell>
  );
}
