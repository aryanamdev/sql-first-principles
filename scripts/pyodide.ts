// Prebuild step: copy the Python runtime from node_modules into public/pyodide/, so exercises load it from our own site.
import { copyFileSync, mkdirSync } from 'node:fs'
const from = new URL('../node_modules/pyodide/', import.meta.url), to = new URL('../public/pyodide/', import.meta.url)
mkdirSync(to, { recursive: true })
for (const f of ['pyodide.mjs', 'pyodide.asm.mjs', 'pyodide.asm.wasm', 'python_stdlib.zip', 'pyodide-lock.json']) copyFileSync(new URL(f, from), new URL(f, to))
