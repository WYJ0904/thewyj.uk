function statement(db, sql, params, bindEmpty = false) {
  const prepared = db.prepare(sql);
  return params.length || bindEmpty ? prepared.bind(...params) : prepared;
}

export async function firstRow(db, sql, params = []) {
  const stmt = statement(db, sql, params);
  return (await stmt.first()) || null;
}

export async function allRows(db, sql, params = []) {
  const stmt = statement(db, sql, params);
  const res = await stmt.all();
  return Array.isArray(res?.results) ? res.results : [];
}

export async function runSql(db, sql, params = []) {
  const stmt = statement(db, sql, params);
  return stmt.run();
}

// Earlier services always bind (including zero arguments) and expose D1's
// first() value and run() metadata verbatim. Validate at execution, never
// capture a request's binding or apply a retry around a write.
export function guardedStatements(requireDatabase) {
  function prepare(db, sql, values = []) {
    return statement(requireDatabase(db), sql, values, true);
  }
  return {
    async first(db, sql, values) {
      return await prepare(db, sql, values).first();
    },
    async all(db, sql, values) {
      return (await prepare(db, sql, values).all()).results || [];
    },
    async run(db, sql, values) {
      return await prepare(db, sql, values).run();
    },
  };
}
