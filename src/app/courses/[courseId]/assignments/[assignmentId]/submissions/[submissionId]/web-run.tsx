import Link from "next/link";
import { Button } from "@/components/ui/button";
import { decodeText } from "@/lib/highlight";
import { SUBMISSION_BUCKET } from "@/lib/submissions/storage";
import { buildWebPage, startPages, type WebFile } from "@/lib/submissions/web-page";
import type { ServerSupabase } from "@/lib/supabase/server";

/** Files a page may load; others (sources in other languages, archives…) are not read for running. */
const WEB_FILE = /\.(html?|css|m?js|json|txt|svg|png|jpe?g|gif|webp|ico|bmp|mp3|wav|ogg|mp4|webm|woff2?|ttf|otf)$/i;
/** All files put into one page together (they travel as data: URLs inside it). */
const RUN_MAX_BYTES = 10 * 1024 * 1024;

type Props = {
  supabase: ServerSupabase;
  files: { path: string; size: number; storage_path: string; kind: string }[];
  /** The start page being run, if any. */
  run?: string;
  /** Query values to keep when picking a start page (the 제출 이력 entry and file being viewed). */
  keep: Record<string, string | undefined>;
  /** The viewer without anything running. */
  closeHref: string;
};

/**
 * 웹 과제 실행: runs an HTML file of the 제출물 in a sandboxed iframe (scripts only, no same-origin),
 * so its code cannot reach this site's cookies or storage. Everyone who may see the 제출물 may run it.
 */
export async function WebRun({ supabase, files, run, keep, closeHref }: Props) {
  const pages = startPages(files.map((f) => f.path));
  if (!pages.length) return null;
  const running = run && pages.includes(run) ? run : null;

  return (
    <section aria-label="웹 페이지로 실행" className="flex flex-col gap-3 rounded-xl border p-4">
      <form method="get" className="flex flex-wrap items-center gap-2 text-sm">
        {Object.entries(keep).map(([name, value]) => value && <input key={name} type="hidden" name={name} value={value} />)}
        <label htmlFor="web-run-start" className="font-medium">
          웹 페이지로 실행
        </label>
        <select
          id="web-run-start"
          name="run"
          defaultValue={running ?? pages[0]}
          className="h-8 max-w-64 rounded-lg border border-input bg-transparent px-2 text-sm"
        >
          {pages.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
        <Button type="submit" size="sm">
          {running ? "다시 실행" : "실행"}
        </Button>
        {running && (
          <Link href={closeHref} className="text-muted-foreground underline">
            닫기
          </Link>
        )}
      </form>
      {running && <RunningPage supabase={supabase} files={files} entry={running} />}
    </section>
  );
}

async function RunningPage({ supabase, files, entry }: { supabase: ServerSupabase; files: Props["files"]; entry: string }) {
  // Read as the viewer, so Storage policies apply. The start page first, then the rest while they fit.
  const wanted = files.filter((f) => WEB_FILE.test(f.path)).toSorted((a, b) => Number(b.path === entry) - Number(a.path === entry));
  const picked = withinBudget(wanted, RUN_MAX_BYTES);
  const storage = supabase.storage.from(SUBMISSION_BUCKET);
  const read = await Promise.all(
    picked.map(async (f): Promise<WebFile | null> => {
      const { data } = await storage.download(f.storage_path);
      if (!data) return null;
      const bytes = await data.arrayBuffer();
      return f.kind === "text" ? { path: f.path, text: decodeText(bytes) } : { path: f.path, bytes: new Uint8Array(bytes) };
    }),
  );
  const page = buildWebPage(
    entry,
    read.filter((f) => f !== null),
  );

  return (
    <div className="flex flex-col gap-2">
      {/* No allow-same-origin: the page gets an opaque origin, away from this site's cookies and storage. */}
      <iframe
        title={`${entry} 실행 결과`}
        sandbox="allow-scripts"
        srcDoc={page}
        className="h-[32rem] w-full resize-y rounded-lg border bg-white"
      />
      <p className="text-xs text-muted-foreground">
        제출된 코드가 이 사이트와 분리된 칸 안에서 실행돼요. 로그인 정보나 사이트 저장소에는 접근할 수 없어요. 다른 사이트의 파일(CDN 등)은 불러올 수 있어요. 다른
        페이지로 가는 링크, 파일을 fetch로 읽는 코드, 브라우저 저장소(localStorage)는 동작하지 않아요.
      </p>
      {picked.length < wanted.length && <p className="text-xs text-muted-foreground">제출물이 커서 일부 파일은 넣지 못했어요.</p>}
    </div>
  );
}

/** The files, in order, that fit into `budget` bytes together (one that does not fit is skipped). */
export function withinBudget<F extends { size: number }>(files: F[], budget: number): F[] {
  const picked: F[] = [];
  let left = budget;
  for (const file of files) {
    if (file.size > left) continue;
    picked.push(file);
    left -= file.size;
  }
  return picked;
}
