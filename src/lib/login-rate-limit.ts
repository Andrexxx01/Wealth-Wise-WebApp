import { createHash } from "node:crypto";
import { prisma } from "@/lib/prisma";

// Count every verification attempt, including successful logins. Do not reset
// on success: concurrent requests must not erase one another's reservations.
export async function reserveLoginAttempt(email: string): Promise<boolean> {
  const key = createHash("sha256")
    .update(email.trim().toLowerCase())
    .digest("hex");

  const rows = await prisma.$queryRaw<{ attempts: number }[]>`
    WITH expired AS (
      SELECT "key" FROM "LoginAttempt"
      WHERE "expiresAt" < CURRENT_TIMESTAMP - INTERVAL '1 day'
        AND "key" <> ${key}
      ORDER BY "expiresAt"
      LIMIT 100
      FOR UPDATE SKIP LOCKED
    ), cleaned AS (
      DELETE FROM "LoginAttempt"
      WHERE "key" IN (SELECT "key" FROM expired)
    )
    INSERT INTO "LoginAttempt" ("key", "attempts", "expiresAt")
    VALUES (${key}, 1, CURRENT_TIMESTAMP + INTERVAL '15 minutes')
    ON CONFLICT ("key") DO UPDATE SET
      "attempts" = CASE
        WHEN "LoginAttempt"."expiresAt" <= CURRENT_TIMESTAMP THEN 1
        ELSE "LoginAttempt"."attempts" + 1
      END,
      "expiresAt" = CASE
        WHEN "LoginAttempt"."expiresAt" <= CURRENT_TIMESTAMP
          THEN CURRENT_TIMESTAMP + INTERVAL '15 minutes'
        ELSE "LoginAttempt"."expiresAt"
      END
    WHERE "LoginAttempt"."expiresAt" <= CURRENT_TIMESTAMP
       OR "LoginAttempt"."attempts" < 5
    RETURNING "attempts"
  `;

  return rows.length === 1;
}
