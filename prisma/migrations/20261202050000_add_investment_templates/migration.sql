ALTER TABLE "FinanceTemplate" DROP CONSTRAINT "FinanceTemplate_kind_check";
ALTER TABLE "FinanceTemplate" ADD CONSTRAINT "FinanceTemplate_kind_check"
  CHECK ("kind" IN ('INCOME', 'EXPENSE', 'LOAN', 'INVESTMENT'));
