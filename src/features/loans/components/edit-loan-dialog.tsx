"use client";

import { useEffect } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import FormDialogFooter from "@/components/form/form-dialog-footer";
import FormDialogShell from "@/components/form/form-dialog-shell";
import FormInput from "@/components/form/form-input";
import FormSelect from "@/components/form/form-select";
import {
  LOAN_CATEGORY_OPTIONS,
  LOAN_STATUS_OPTIONS,
} from "@/constants/finance-options";
import { createLoanSchema } from "@/features/loans/schemas/loan.schemas";
import { transformLoanFormValues } from "@/lib/form-transformers";
import type { EditLoanDialogProps } from "@/types/finance-dialog";
import type { CreateLoanFormValues } from "@/types/loan";
import { DEFAULT_LOAN_FORM_VALUES } from "@/constants/finance-form-defaults";
import { mapLoanItemToFormValues } from "@/lib/finance-form-mappers";

export default function EditLoanDialog({
  open,
  onOpenChange,
  loan,
  onUpdateLoan,
}: EditLoanDialogProps) {
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CreateLoanFormValues>({
    resolver: zodResolver(createLoanSchema),
    defaultValues: DEFAULT_LOAN_FORM_VALUES,
  });

  useEffect(() => {
    if (!loan) return;

    reset(mapLoanItemToFormValues(loan));
  }, [loan, reset]);

  function handleCloseDialog() {
    onOpenChange(false);
  }

  async function onSubmit(values: CreateLoanFormValues) {
    if (!loan) return;

    try {
      const payload = transformLoanFormValues(values);

      await onUpdateLoan(loan.id, payload);

      onOpenChange(false);
    } catch (error) {
      setError("root", { type: "server", message: error instanceof Error ? error.message : "Unable to update loan." });
    }
  }

  return (
    <FormDialogShell
      open={open}
      onOpenChange={onOpenChange}
      title="Edit Loan"
      description="Update your loan record details."
      formProps={{
        onSubmit: handleSubmit(onSubmit),
      }}
      footer={
        <FormDialogFooter
          submitLabel="Save Changes"
          isSubmitting={isSubmitting}
          onCancel={handleCloseDialog}
        />
      }
    >
      {errors.root?.message && <p role="alert" className="mb-4 text-sm text-red-600">{errors.root.message}</p>}
      <p className="mb-4 text-sm text-slate-500">Loans with payment history keep their principal and currency. Change the balance by editing payments.</p>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <FormInput
          label="Loan Title"
          placeholder="Car loan"
          error={errors.title?.message}
          registration={register("title")}
        />

        <FormInput
          label="Lender Name"
          placeholder="Bank name"
          error={errors.lenderName?.message}
          registration={register("lenderName")}
        />

        <FormSelect
          label="Category"
          options={LOAN_CATEGORY_OPTIONS}
          error={errors.category?.message}
          registration={register("category")}
        />

        <FormSelect
          label="Status"
          options={LOAN_STATUS_OPTIONS}
          error={errors.status?.message}
          registration={register("status")}
        />

        <FormInput
          label="Principal Amount"
          type="number"
          min="0"
          step="0.01"
          placeholder="20000"
          error={errors.principalAmount?.message}
          registration={register("principalAmount")}
        />

        <FormInput
          label="Remaining Balance"
          type="number"
          min="0"
          step="0.01"
          placeholder="15000"
          error={errors.remainingBalance?.message}
          registration={register("remainingBalance")}
        />

        <FormInput
          label="Monthly Payment"
          type="number"
          min="0"
          step="0.01"
          placeholder="500"
          error={errors.monthlyPayment?.message}
          registration={register("monthlyPayment")}
        />

        <FormInput
          label="Interest Rate"
          type="number"
          min="0"
          step="0.01"
          placeholder="5.5"
          error={errors.interestRate?.message}
          registration={register("interestRate")}
        />

        <FormInput
          label="Due Date"
          type="date"
          error={errors.dueDate?.message}
          registration={register("dueDate")}
        />
      </div>
    </FormDialogShell>
  );
}
