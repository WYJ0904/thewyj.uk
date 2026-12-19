CREATE TABLE task70_preferences (
  subject TEXT PRIMARY KEY NOT NULL REFERENCES task12_users(id),
  model TEXT NOT NULL
);

CREATE TABLE task70_ai (
  id TEXT PRIMARY KEY NOT NULL,
  subject TEXT NOT NULL REFERENCES task12_users(id),
  business TEXT NOT NULL CHECK(business IN ('learning','finance','knowledge','embedding','speech')),
  model TEXT NOT NULL,
  created INTEGER NOT NULL,
  cache_hit INTEGER NOT NULL CHECK(cache_hit IN (0,1)),
  waived INTEGER NOT NULL CHECK(waived IN (0,1)),
  allowance INTEGER NOT NULL CHECK(allowance>=0),
  consumed INTEGER CHECK(consumed BETWEEN 0 AND allowance),
  standard_micros INTEGER CHECK(standard_micros>=0),
  supplier_usd_micros INTEGER CHECK(supplier_usd_micros>=0),
  state TEXT NOT NULL CHECK(state IN ('held','sending','complete','void','review')),
  evidence TEXT CHECK(evidence IS NULL OR json_valid(evidence))
);
CREATE INDEX task70_account_window ON task70_ai(subject,created);
CREATE INDEX task70_recovery ON task70_ai(state,created) WHERE state NOT IN ('complete','void');
