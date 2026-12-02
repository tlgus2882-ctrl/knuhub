// Python 실행 (#111): a 제출물's Python files run with Pyodide in a Web Worker, in the viewer's browser.

/** How long a run may take once Python starts (loading Pyodide does not count). Change it here only. */
export const PYTHON_TIME_LIMIT_MS = 10_000;

/** Output kept on screen; past this the run is stopped (a print loop would otherwise flood the page). */
export const PYTHON_OUTPUT_MAX_CHARS = 200_000;

/** Text files given to one run together (the .py files and data files they may open). */
export const PYTHON_FILES_MAX_BYTES = 2 * 1024 * 1024;

const PYODIDE_INDEX_URL = "https://cdn.jsdelivr.net/pyodide/v314.0.8/full/";

/** Python files to run, `main.py` nearest the top first (the default), then by path. */
export function pythonEntries(paths: string[]): string[] {
  const isMain = (p: string) => /(^|\/)main\.py$/i.test(p);
  const depth = (p: string) => p.split("/").length;
  return paths
    .filter((p) => /\.py$/i.test(p))
    .toSorted((a, b) => Number(isMain(b)) - Number(isMain(a)) || depth(a) - depth(b) || a.localeCompare(b));
}

/** What the worker is sent: the files to put in its file system, the one to run, and the 표준 입력. */
export type PythonJob = { files: { path: string; text: string }[]; entry: string; stdin: string };

/** What the worker says back. `started` is when Python begins running (the time limit starts there). */
export type PythonMessage =
  | { type: "started" }
  | { type: "stdout" | "stderr"; text: string }
  | { type: "done" }
  | { type: "failed"; text: string };

/**
 * The worker's source. It is started from a data: URL, so it has no origin of its own: the submitted
 * code cannot send requests as this site or read its storage. Pyodide comes from the CDN.
 * It must run as a module worker (`type: "module"`): Pyodide 314+ refuses classic workers, and as the
 * script is cross-origin the browser reports that only as "failed to load".
 * Only the standard library is there (no package installs, #104).
 */
export function pythonWorkerSource(): string {
  return `
const INDEX_URL = ${JSON.stringify(PYODIDE_INDEX_URL)};
const ROOT = "/home/pyodide/submission";
self.onmessage = async (event) => {
  const { files, entry, stdin } = event.data;
  let input = stdin || null;
  try {
    const { loadPyodide } = await import(INDEX_URL + "pyodide.mjs");
    const pyodide = await loadPyodide({ indexURL: INDEX_URL });
    pyodide.setStdin({ stdin: () => { const text = input; input = null; return text; } });
    // Raw writes, so output without a final newline (print(end="")) shows up too.
    const writer = (type) => {
      const decoder = new TextDecoder();
      return { write: (buffer) => { self.postMessage({ type, text: decoder.decode(buffer, { stream: true }) }); return buffer.length; } };
    };
    pyodide.setStdout(writer("stdout"));
    pyodide.setStderr(writer("stderr"));
    for (const file of files) {
      const path = ROOT + "/" + file.path;
      pyodide.FS.mkdirTree(path.slice(0, path.lastIndexOf("/")));
      pyodide.FS.writeFile(path, file.text);
    }
    pyodide.globals.set("__knuhub_entry", ROOT + "/" + entry);
    pyodide.globals.set("__knuhub_root", ROOT);
    self.postMessage({ type: "started" });
    await pyodide.runPythonAsync(\`
import os, runpy, sys, traceback
_entry = __knuhub_entry
os.chdir(os.path.dirname(_entry))
sys.path[:0] = [os.path.dirname(_entry), __knuhub_root]
sys.argv = [_entry]
try:
    runpy.run_path(_entry, run_name="__main__")
except SystemExit as e:
    if e.code not in (None, 0):
        print(f"(종료 코드 {e.code})", file=sys.stderr)
except BaseException as error:
    # Only the submitted code's own frames: the ones above are this runner's.
    tb = error.__traceback__
    while tb and not tb.tb_frame.f_code.co_filename.startswith(__knuhub_root):
        tb = tb.tb_next
    traceback.print_exception(type(error), error, tb)
finally:
    sys.stdout.flush()
    sys.stderr.flush()
\`);
    self.postMessage({ type: "done" });
  } catch (error) {
    self.postMessage({ type: "failed", text: String(error && error.message || error) });
  }
};
`;
}
