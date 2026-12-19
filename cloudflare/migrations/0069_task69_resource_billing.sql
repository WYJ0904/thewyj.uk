/* Billing intents only. Task68 is the sole funds ledger. */
CREATE TABLE task69_policy (
  subject TEXT NOT NULL REFERENCES task12_users(id),
  product TEXT NOT NULL CHECK(product IN ('aeris','ds')),
  automatic INTEGER NOT NULL DEFAULT 1 CHECK(automatic IN (0,1)),
  limit_micros INTEGER CHECK(limit_micros BETWEEN 0 AND 9007199254740991),
  revision INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY(subject,product)
);

CREATE TABLE task69_usage (
  operation_id TEXT PRIMARY KEY NOT NULL,
  subject TEXT NOT NULL,
  product TEXT NOT NULL,
  order_id TEXT NOT NULL,
  request_json TEXT NOT NULL CHECK(json_valid(request_json)),
  quote_json TEXT NOT NULL CHECK(json_valid(quote_json)),
  state TEXT NOT NULL CHECK(state IN ('quoted','reserving','reserved','dispatching','dispatched',
    'settling','releasing','refunding','settled','released','expired','refunded','declined')),
  maximum INTEGER NOT NULL CHECK(maximum BETWEEN 0 AND 9007199254740991),
  result_json TEXT CHECK(json_valid(result_json) OR result_json IS NULL),
  wallet_json TEXT CHECK(json_valid(wallet_json) OR wallet_json IS NULL),
  collected INTEGER NOT NULL DEFAULT 0 CHECK(collected BETWEEN 0 AND maximum),
  refunded INTEGER NOT NULL DEFAULT 0 CHECK(refunded BETWEEN 0 AND collected),
  expires_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  FOREIGN KEY(subject,product) REFERENCES task69_policy(subject,product),
  UNIQUE(subject,product,order_id)
);
CREATE INDEX task69_history ON task69_usage(subject,product,updated_at DESC,operation_id);
CREATE INDEX task69_recovery ON task69_usage(state,expires_at);

/* Immutable supplier evidence can arrive after estimated settlement. */
CREATE TABLE task69_supplier_bill (
  operation_id TEXT PRIMARY KEY NOT NULL REFERENCES task69_usage(operation_id),
  bill_json TEXT NOT NULL CHECK(json_valid(bill_json)),
  recorded_at INTEGER NOT NULL
);
