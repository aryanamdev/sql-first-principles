// Postgres error text -> plain English + likely fix. First match wins.
const RULES: [RegExp, (m: RegExpMatchArray) => string][] = [
  [/column "(.+?)" does not exist/, (m) => `There's no column called "${m[1]}" in the tables you're reading from. Check the spelling in the Schema panel. If it's text you meant, wrap it in single quotes: '${m[1]}', double quotes mean "a column name" in SQL.`],
  [/relation "(.+?)" does not exist/, (m) => `There's no table called "${m[1]}". Check the Schema panel for the exact table name.`],
  [/syntax error at end of input/, () => `SQL ended before the statement was complete: a missing value after an operator, an unclosed parenthesis, or a trailing comma/AND?`],
  [/syntax error at or near "(.+?)"/, (m) => `Postgres got confused right at "${m[1]}". Look just before it: a missing comma between columns, a comma before FROM, a keyword in the wrong order (it's SELECT … FROM … WHERE … ORDER BY … LIMIT), or an unclosed quote.`],
  [/unterminated quoted string/, () => `A text value is missing its closing single quote '.`],
  [/must appear in the GROUP BY clause or be used in an aggregate function/, () => `When you group rows, every selected column must either be in GROUP BY or wrapped in an aggregate like COUNT/SUM/MAX, otherwise Postgres doesn't know which row's value to show.`],
  [/aggregate functions are not allowed in WHERE/, () => `WHERE runs before rows are grouped, so it can't see COUNT/SUM/AVG yet. Filter on aggregates with HAVING instead.`],
  [/column reference "(.+?)" is ambiguous/, (m) => `"${m[1]}" exists in more than one table here. Prefix it with the table name or alias, e.g. o.${m[1]}.`],
  [/operator does not exist: (\w+) ([^ ]+) (\w+)/, (m) => `You compared a ${m[1]} with a ${m[3]} using ${m[2]}. Types must match: e.g. compare text with 'quoted text', numbers with plain numbers.`],
  [/invalid input syntax for type json/, () => `Postgres tried to read your text as JSON. To compare a JSON field with text, extract it as text with ->> (not ->): properties->>'device' = 'ios'.`],
  [/violates check constraint "(.+?)"/, (m) => `This change breaks the table's rule "${m[1]}" (a CHECK constraint), so Postgres rejected the whole statement. That's the constraint doing its job.`],
  [/insert or update on table "(.+?)" violates foreign key constraint/, (m) => `A row in ${m[1]} would point to a row that doesn't exist in the referenced table. Create the parent row first, or fix the id.`],
  [/update or delete on table "(.+?)" violates foreign key constraint .* on table "(.+?)"/, (m) => `Rows in ${m[2]} still point to the ${m[1]} rows you're changing. Delete or re-point those child rows first (or use ON DELETE CASCADE in the schema).`],
  [/could not create unique index .*\n?.*is duplicated|could not create unique index/, () => `The table already contains duplicates, so a UNIQUE rule can't be added yet. Find and fix them first (GROUP BY … HAVING count(*) > 1).`],
  [/no unique or exclusion constraint matching the ON CONFLICT specification/, () => `ON CONFLICT (cols) needs a PRIMARY KEY, UNIQUE constraint or unique index on exactly those columns.`],
  [/ON CONFLICT DO UPDATE command cannot affect row a second time/, () => `Your INSERT contains the same key twice, so one statement would update the same row twice. Aggregate the incoming rows first (GROUP BY the key).`],
  [/cannot change materialized view/, () => `A materialized view is a stored snapshot: you can't INSERT/UPDATE it. Change the base tables, then REFRESH MATERIALIZED VIEW.`],
  [/invalid input syntax for type (\w+): "(.*?)"/, (m) => `"${m[2]}" can't be read as a ${m[1]}. Check the value's format (dates look like '2024-03-15').`],
  [/division by zero/, () => `You divided by zero. Guard with NULLIF(divisor, 0) so the result becomes NULL instead.`],
  [/duplicate key value violates unique constraint/, () => `A row with that key already exists. Primary keys must be unique: that's their whole job.`],
  [/null value in column "(.+?)".*violates not-null constraint/, (m) => `"${m[1]}" is required (NOT NULL) and you didn't give it a value.`],
  [/function (.+?) does not exist/, (m) => `Postgres has no function ${m[1]} with those argument types. Check the name, or cast an argument (e.g. ::numeric).`],
  [/window functions are not allowed in (WHERE|HAVING|GROUP BY)/, (m) => `Window functions are computed after ${m[1]} runs, so ${m[1]} can't see them. Compute the window in a CTE or subquery, then filter the outer query.`],
  [/more than one row returned by a subquery used as an expression/, () => `Your subquery returned several rows where one value was expected. Use IN (…) instead of =, or make the subquery return a single row (an aggregate, or a tighter WHERE).`],
  [/subquery must return only one column/, () => `A subquery used as a single value (or with IN) must SELECT exactly one column.`],
  [/missing FROM-clause entry for table "(.+?)"/, (m) => `"${m[1]}" isn't in your FROM/JOIN list (or you gave that table a different alias). Join it, or use the alias you declared.`],
  [/table name "(.+?)" specified more than once/, (m) => `"${m[1]}" appears twice in FROM. To join a table to itself, give each copy its own alias: … FROM ${m[1]} a JOIN ${m[1]} b ON …`],
  [/recursive query "(.+?)" column \d+ has type (.+?) in non-recursive term but type (.+?) overall/, (m) => `In recursive CTE "${m[1]}" the starting row and the recursive rows must have the same column types (${m[2]} vs ${m[3]}). Cast the starting value, e.g. 'x'::text or 1::bigint.`],
  [/aggregate function calls cannot contain window function calls/, () => `You can't put a window function inside SUM/COUNT/… directly. Compute the window in a CTE first, then aggregate over it.`],
  [/cannot be matched|each UNION query must have the same number of columns/, () => `Both sides of a UNION must return the same number of columns.`],
]

export function explainError(message: string): string | null {
  for (const [re, fn] of RULES) {
    const m = message.match(re)
    if (m) return fn(m)
  }
  return null
}
