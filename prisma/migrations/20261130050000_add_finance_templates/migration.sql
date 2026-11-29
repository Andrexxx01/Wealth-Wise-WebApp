CREATE TABLE "FinanceTemplate" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "name" VARCHAR(80) NOT NULL,
  "kind" VARCHAR(16) NOT NULL,
  "values" JSONB NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "FinanceTemplate_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "FinanceTemplate_kind_check" CHECK ("kind" IN ('INCOME', 'EXPENSE')),
  CONSTRAINT "FinanceTemplate_userId_fkey" FOREIGN KEY ("userId")
    REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "FinanceTemplate_userId_kind_idx" ON "FinanceTemplate"("userId", "kind");
