-- Exact decimal storage and stable creation timestamps.
ALTER TABLE "transactions"
  ALTER COLUMN "amount" TYPE NUMERIC(18, 2) USING "amount"::NUMERIC(18, 2),
  ALTER COLUMN "created_at" SET DEFAULT CURRENT_TIMESTAMP;

ALTER TABLE "transactions"
  ADD COLUMN "idempotency_key" TEXT;

CREATE UNIQUE INDEX "users_name_key" ON "users"("name");
CREATE UNIQUE INDEX "transactions_idempotency_key_key"
  ON "transactions"("idempotency_key");

CREATE INDEX "accounts_user_id_idx" ON "accounts"("user_id");
CREATE INDEX "transactions_account_from_created_at_idx"
  ON "transactions"("account_from", "created_at");
CREATE INDEX "transactions_account_to_created_at_idx"
  ON "transactions"("account_to", "created_at");
CREATE INDEX "transactions_parent_id_idx" ON "transactions"("parent_id");

ALTER TABLE "accounts"
  ADD CONSTRAINT "accounts_currency_format_check"
  CHECK (BTRIM("currency") ~ '^[A-Z]{3}$');

ALTER TABLE "transactions"
  ADD CONSTRAINT "transactions_amount_positive_check"
  CHECK ("amount" > 0),
  ADD CONSTRAINT "transactions_account_direction_check"
  CHECK (
    ("account_from" IS NULL AND "account_to" IS NOT NULL)
    OR ("account_from" IS NOT NULL AND "account_to" IS NULL)
    OR (
      "account_from" IS NOT NULL
      AND "account_to" IS NOT NULL
      AND "account_from" <> "account_to"
    )
  );

-- Explicit seed IDs must advance each SERIAL sequence before new writes.
SELECT setval(
  pg_get_serial_sequence('"users"', 'id'),
  COALESCE((SELECT MAX("id") FROM "users"), 1),
  true
);
SELECT setval(
  pg_get_serial_sequence('"accounts"', 'id'),
  COALESCE((SELECT MAX("id") FROM "accounts"), 1),
  true
);
SELECT setval(
  pg_get_serial_sequence('"transactions"', 'id'),
  COALESCE((SELECT MAX("id") FROM "transactions"), 1),
  true
);
