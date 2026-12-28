// Runs a learner's Python and checks it. Shared by the browser worker and the tests, so both grade the same way.
export type PyResult = { out: string; error?: string; passed?: boolean }
type Py = { runPython: (code: string, o?: { globals?: unknown }) => unknown; globals: { get: (k: string) => { (): unknown } } }

const RUNNER = `
import sys, io, traceback, json
def __day_zero(code, tests):
    buf, old = io.StringIO(), sys.stdout
    ns = {"__name__": "__main__"}
    err, passed = None, None
    sys.stdout = buf
    try:
        try:
            exec(compile(code, "your_code.py", "exec"), ns)
        except BaseException as e:
            line = next((f.lineno for f in reversed(traceback.extract_tb(e.__traceback__)) if f.filename == "your_code.py"), getattr(e, "lineno", None))
            err = f"{type(e).__name__}: {e.msg if isinstance(e, SyntaxError) else e}" + (f" (line {line})" if line else "")
        if err is None and tests is not None:
            printed = buf.getvalue()
            sys.stdout = io.StringIO()
            ns["printed"] = printed
            try:
                exec(compile(tests, "checks.py", "exec"), ns)
                passed = True
            except AssertionError as e:
                passed, err = False, str(e) or "One of the checks failed."
            except NameError as e:
                passed, err = False, f"{e}. Keep the names from the starter code."
            except BaseException as e:
                passed, err = False, f"Your code raised {type(e).__name__}: {e}"
    finally:
        sys.stdout = old
    return json.dumps({"out": buf.getvalue()[:20000], "error": err, "passed": passed})
__day_zero
`

export function runPython(py: Py, code: string, tests?: string): PyResult {
  const run = py.runPython(RUNNER) as (c: string, t?: string) => string
  const r = JSON.parse(run(code, tests)) as { out: string; error: string | null; passed: boolean | null }
  return { out: r.out, error: r.error ?? undefined, passed: r.passed ?? undefined }
}
