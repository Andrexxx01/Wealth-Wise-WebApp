"use client";

import useFormSubmission from "@/hooks/use-form-submission";

import TemplateTools from "@/features/templates/template-tools";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import FormDialogFooter from "@/components/form/form-dialog-footer";
import FormDialogShell from "@/components/form/form-dialog-shell";
import LoanFormFields from "@/features/loans/components/loan-form-fields";
import { createLoanSchema } from "@/features/loans/schemas/loan.schemas";
import { transformLoanFormValues } from "@/lib/form-transformers";
import type { AddLoanDialogProps } from "@/types/finance-dialog";
import type { CreateLoanFormValues } from "@/types/loan";
import { DEFAULT_LOAN_FORM_VALUES } from "@/constants/finance-form-defaults";

export default function AddLoanDialog({
  open,
  onOpenChange,
  onCreateLoan,
  initialValues,
}: AddLoanDialogProps & { initialValues?: Partial<CreateLoanFormValues> }) {
  const submission = useFormSubmission();
  const {
    register,
    setError,
    clearErrors,
    getValues,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateLoanFormValues>({
    resolver: zodResolver(createLoanSchema),
    defaultValues: { ...DEFAULT_LOAN_FORM_VALUES, ...initialValues },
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

  async function onSubmit(values: CreateLoanFormValues) {
    try {
      const payload = transformLoanFormValues(values);

      await onCreateLoan(payload);

      reset();
      onOpenChange(false);
    } catch (error) {
      setError("root.server", { type: "server", message: error instanceof Error ? error.message : "Unable to create loan. Please try again." });
    }
  }

  return (
    <FormDialogShell
      open={open}
      isSubmitting={isSubmitting || submission.isSubmitting}
      submissionError={errors.root?.server?.message ?? submission.error}
      onOpenChange={handleDialogOpenChange}
      title="Add Loan"
      description="Add a new loan account to keep your debt overview accurate."
      formProps={{
        onSubmit: (event) => submission.run(event, () => { clearErrors("root"); return handleSubmit(onSubmit)(event); }),
      }}
      footer={
        <FormDialogFooter
          submitLabel="Add Loan"
          isSubmitting={isSubmitting || submission.isSubmitting}
          onCancel={handleCloseDialog}
        />
      }
    >
      {open && <TemplateTools
        kind="LOAN"
        getValues={getValues}
        disabled={isSubmitting || submission.isSubmitting}
        onApply={(template) => {
          if (template.kind === "LOAN") {
            reset({ ...getValues(), ...template.values });
          }
        }}
      />}
      <LoanFormFields register={register} errors={errors} />
    </FormDialogShell>
  );
}
