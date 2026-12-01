import Link from "next/link";
import { Button } from "@/components/ui/button";
import { decodeText } from "@/lib/highlight";
import { PYTHON_FILES_MAX_BYTES, pythonEntries } from "@/lib/submissions/python-run";
import { SUBMISSION_BUCKET } from "@/lib/submissions/storage";
import type { ServerSupabase } from "@/lib/supabase/server";
import { PythonRunner } from "./python-runner";
import { withinBudget } from "./web-run";

type Props = {
  supabase: ServerSupabase;
  files: { path: string; size: number; storage_path: string; kind: string }[];
  /** The .py file picked to run, if any. */
  entry?: string;
  /** Query values to keep when picking a file (the 제출 이력 entry and file being viewed). */
  keep: Record<string, string | undefined>;
  closeHref: string;
};

/**
 * Python 실행: pick a .py file of the 제출물 and run it in the browser. The text files are read as
 * the viewer (Storage policies apply), so everyone who may see the 제출물 may run it.
 */
export async function PythonRun({ supabase, files, entry, keep, closeHref }: Props) {
  const entries = pythonEntries(files.filter((f) => f.kind === "text").map((f) => f.path));
  if (!entries.length) return null;
  const picked = entry && entries.includes(entry) ? entry : null;

  return (
    <section aria-label="Python으로 실행" className="flex flex-col gap-3 rounded-xl border p-4">
      <form method="get" className="flex flex-wrap items-center gap-2 text-sm">
        {Object.entries(keep).map(([name, value]) => value && <input key={name} type="hidden" name={name} value={value} />)}
        <label htmlFor="python-run-entry" className="font-medium">
          Python으로 실행
        </label>
        <select
          id="python-run-entry"
          name="py"
          defaultValue={picked ?? entries[0]}
          className="h-8 max-w-64 rounded-lg border border-input bg-transparent px-2 text-sm"
        >
          {entries.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
        <Button type="submit" size="sm" variant={picked ? "outline" : "default"}>
          {picked ? "다른 파일 고르기" : "열기"}
        </Button>
        {picked && (
          <Link href={closeHref} className="text-muted-foreground underline">
            닫기
          </Link>
        )}
      </form>
      {picked && <Runner supabase={supabase} files={files} entry={picked} />}
    </section>
  );
}

async function Runner({ supabase, files, entry }: { supabase: ServerSupabase; files: Props["files"]; entry: string }) {
  // The file to run first, then the other text files (modules, data files) while they fit.
  const text = files.filter((f) => f.kind === "text").toSorted((a, b) => Number(b.path === entry) - Number(a.path === entry));
  const picked = withinBudget(text, PYTHON_FILES_MAX_BYTES);
  const storage = supabase.storage.from(SUBMISSION_BUCKET);
  const read = await Promise.all(
    picked.map(async (f) => {
      const { data } = await storage.download(f.storage_path);
      return data ? { path: f.path, text: decodeText(await data.arrayBuffer()) } : null;
    }),
  );

  return (
    <>
      <PythonRunner key={entry} files={read.filter((f) => f !== null)} entry={entry} />
      {picked.length < text.length && <p className="text-xs text-muted-foreground">제출물이 커서 일부 파일은 넣지 못했어요.</p>}
    </>
  );
}
