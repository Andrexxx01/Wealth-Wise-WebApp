CREATE UNIQUE INDEX "Loan_id_userId_key" ON "Loan"("id", "userId");
CREATE TABLE "LoanPayment" (
  "id" TEXT NOT NULL, "loanId" TEXT NOT NULL, "userId" TEXT NOT NULL, "requestKey" UUID NOT NULL,
  "currency" "Currency" NOT NULL,
  "principalAmount" DECIMAL(12,2) NOT NULL, "interestAmount" DECIMAL(12,2) NOT NULL, "feeAmount" DECIMAL(12,2) NOT NULL,
  "paidAt" DATE NOT NULL, "notes" TEXT NOT NULL DEFAULT '',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "LoanPayment_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "LoanPayment_amounts_check" CHECK ("principalAmount" >= 0 AND "interestAmount" >= 0 AND "feeAmount" >= 0 AND "principalAmount" + "interestAmount" + "feeAmount" > 0),
  CONSTRAINT "LoanPayment_loanId_userId_fkey" FOREIGN KEY ("loanId", "userId") REFERENCES "Loan"("id", "userId") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "LoanPayment_userId_requestKey_key" ON "LoanPayment"("userId", "requestKey");
CREATE INDEX "LoanPayment_userId_paidAt_idx" ON "LoanPayment"("userId", "paidAt");
CREATE INDEX "LoanPayment_loanId_idx" ON "LoanPayment"("loanId");
