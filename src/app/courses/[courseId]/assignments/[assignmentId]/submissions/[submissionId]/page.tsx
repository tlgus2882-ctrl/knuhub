import Link from "next/link";
import { Suspense } from "react";
import { formatBytes } from "@/lib/format-bytes";
import { downloadUrl } from "@/lib/storage-download";
import { decodeText, highlight } from "@/lib/highlight";
import { buildFileTree } from "@/lib/submissions/file-tree";
import { SUBMISSION_BUCKET } from "@/lib/submissions/storage";
import type { Tables } from "@/lib/supabase/database.types";
import { createServerSupabase, type ServerSupabase } from "@/lib/supabase/server";
import { formatKst } from "@/lib/time";
import { toReviewAuthorRole } from "@/lib/reviews/author-role";
import { submissionCompareHref, submissionFileHrefs, submissionHref } from "../submission-href";
import { AuthorCard } from "@/components/author-card";
import { TeamAuthorCards } from "@/components/team-author-cards";
import { CodeView } from "./code-view";
import { FileTree } from "./file-tree";
import { FirstCheckOpinions } from "./first-check-opinions";
import { Likes } from "@/app/likes/likes";
import { Recommendation } from "@/app/recommendations/recommendation";
import { isNotebook, parseNotebook, type Notebook } from "@/lib/submissions/notebook";
import { NotebookView } from "./notebook-view";
import { isPdf } from "@/lib/submissions/pdf";
import { PdfView } from "./pdf-view";
import { Reviews } from "./reviews";
import { WebRun } from "./web-run";
import { PythonRun } from "./python-run";
import { ReviewSummary } from "./review-summary";

type Route = "/courses/[courseId]/assignments/[assignmentId]/submissions/[submissionId]";
type Params = Awaited<PageProps<Route>["params"]>;

type ViewedFile = Pick<Tables<"submission_file">, "path" | "size" | "storage_path" | "kind">;

/** Bigger text files are offered as a download instead of being highlighted. */
const HIGHLIGHT_MAX_BYTES = 1024 * 1024;
const NOTEBOOK_MAX_BYTES = 10 * 1024 * 1024;
const DOWNLOAD_LINK_SECONDS = 60 * 5;

export default function SubmissionPage({ params, searchParams }: PageProps<Route>) {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-6 py-16">
      <Suspense fallback={<p className="text-sm text-muted-foreground">불러오는 중…</p>}>
        {Promise.all([params, searchParams]).then(([p, { file, history, view, page, run, py }]) => (
          <SubmissionView
            {...p}
            file={typeof file === "string" ? file : undefined}
            historyId={typeof history === "string" ? history : undefined}
            source={view === "source"}
            run={typeof run === "string" ? run : undefined}
            py={typeof py === "string" ? py : undefined}
            page={typeof page === "string" && Number(page) >= 1 ? Math.floor(Number(page)) : undefined}
          />
        ))}
      </Suspense>
    </main>
  );
}

async function SubmissionView({
  courseId,
  assignmentId,
  submissionId,
  file,
  historyId,
  source,
  page,
  run,
  py,
}: Params & { file?: string; historyId?: string; source: boolean; page?: number; run?: string; py?: string }) {
  const supabase = await createServerSupabase();
  // RLS returns the 제출물 only to those who may see it (docs/adr/0002).
  const { data: submission } = await supabase
    .from("submission")
    .select(
      "submitted_at, student_id, team_no, profile(name, student_number), assignment!inner(title, course_id), submission_file(path, size, storage_path, kind), submission_history(id, submitted_at, profile(name), submission_history_file(path, size, storage_path, kind))",
    )
    .eq("id", submissionId)
    .eq("assignment_id", assignmentId)
    .eq("assignment.course_id", courseId)
    .maybeSingle();

  const backLink = (
    <Link href={`/courses/${courseId}/assignments/${assignmentId}`} className="text-sm text-muted-foreground underline hover:text-primary">
      ← {submission?.assignment.title ?? "과제로"}
    </Link>
  );

  if (!submission) {
    return (
      <>
        {backLink}
        <p className="text-sm text-muted-foreground">볼 수 없거나 없는 제출물이에요.</p>
      </>
    );
  }

  // 제출 이력, newest first. RLS shows it to whoever may see the 제출물 itself.
  const history = submission.submission_history.toSorted((a, b) => b.submitted_at.localeCompare(a.submitted_at));
  const viewed = history.find((h) => h.id === historyId);
  const files = viewed ? viewed.submission_history_file : submission.submission_file;
  const selected =
    files.find((f) => f.path === file) ?? files.find((f) => f.kind === "text") ?? files[0];

  return (
    <>
      {backLink}
      <div className="flex flex-col gap-2">
        {submission.team_no ? (
          <TeamAuthorCards submissionId={submissionId} teamNo={submission.team_no} />
        ) : (
          <AuthorCard
            authorId={submission.student_id}
            name={submission.profile?.name ?? "알 수 없음"}
            studentNumber={submission.profile?.student_number ?? null}
          />
        )}
        <p className="text-sm text-muted-foreground">
          제출 {formatKst(viewed?.submitted_at ?? submission.submitted_at)}
          {/* In a 팀 과제, who submitted this version. */}
          {submission.team_no ? ` · ${(viewed ? viewed.profile?.name : submission.profile?.name) ?? "탈퇴한 팀원"}님이 냄` : ""} · 파일 {files.length}개
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <Likes target={{ submissionId }} />
          <Recommendation submissionId={submissionId} />
        </div>
        {history.length > 0 && (
          <nav aria-label="제출 이력" className="flex flex-wrap items-center gap-2 text-sm">
            <span className="text-muted-foreground">제출 이력</span>
            {[{ id: undefined, submitted_at: submission.submitted_at }, ...history].map((h) => (
              <Link
                key={h.id ?? "current"}
                href={submissionHref(courseId, assignmentId, submissionId, undefined, h.id)}
                aria-current={h.id === viewed?.id ? "page" : undefined}
                className="rounded-full border px-3 py-1 hover:bg-muted aria-[current=page]:border-primary aria-[current=page]:text-primary"
              >
                {h.id ? formatKst(h.submitted_at) : "지금 제출물"}
              </Link>
            ))}
            {/* The oldest entry has nothing before it to compare with. */}
            {viewed?.id !== history.at(-1)?.id && (
              <Link href={submissionCompareHref(courseId, assignmentId, submissionId, undefined, viewed?.id)} className="text-primary underline">
                바뀐 부분 보기
              </Link>
            )}
          </nav>
        )}
        {viewed && (
          <p className="rounded-lg bg-muted/60 px-3 py-2 text-sm">
            이전 제출물을 보고 있어요. 줄 번호를 눌러 남긴 줄 리뷰는 이 버전에, 아래 리뷰는 제출물 전체에 남아요.
          </p>
        )}
      </div>

      <WebRun
        supabase={supabase}
        files={files}
        run={run}
        keep={{ history: viewed?.id, file: selected?.path }}
        closeHref={submissionHref(courseId, assignmentId, submissionId, selected?.path, viewed?.id)}
      />
      <PythonRun
        supabase={supabase}
        files={files}
        entry={py}
        keep={{ history: viewed?.id, file: selected?.path }}
        closeHref={submissionHref(courseId, assignmentId, submissionId, selected?.path, viewed?.id)}
      />

      <div className="grid gap-4 md:grid-cols-[16rem_1fr]">
        <nav aria-label="파일 트리" className="max-h-[70vh] overflow-y-auto rounded-xl border p-2">
          <FileTree
            nodes={buildFileTree(files.map((f) => f.path))}
            selected={selected?.path}
            hrefFor={submissionFileHrefs(courseId, assignmentId, submissionId, viewed?.id)}
          />
        </nav>
        {/* On wide screens the 1차 검사 opinions sit beside the code (only staff get any). */}
        <div className="flex min-w-0 flex-col gap-4 xl:flex-row xl:items-start">
          <div className="min-w-0 flex-1">
            {selected ? (
              <FileContent
                supabase={supabase}
                file={selected}
                version={{ submissionId, submittedAt: viewed?.submitted_at ?? submission.submitted_at }}
                source={source}
                page={page}
                hrefFor={(asSource) => submissionHref(courseId, assignmentId, submissionId, selected.path, viewed?.id, asSource)}
              />
            ) : (
              <p className="text-sm text-muted-foreground">파일이 없는 제출물이에요.</p>
            )}
          </div>
          <FirstCheckOpinions courseId={courseId} assignmentId={assignmentId} submission={{ ...submission, id: submissionId }} />
        </div>
      </div>

      <ReviewSummary courseId={courseId} assignmentId={assignmentId} submissionId={submissionId} />

      <Reviews
        courseId={courseId}
        assignmentId={assignmentId}
        submission={{ id: submissionId, submitted_at: submission.submitted_at, submission_history: history }}
      />
    </>
  );
}

const NO_PREVIEW = {
  binary: "바이너리 파일이라 미리 볼 수 없어요. 내려받아서 확인해 주세요.",
  large: "파일이 커서 미리 보기를 건너뛰었어요. 내려받아서 확인해 주세요.",
  failed: "파일을 불러오지 못했어요.",
};

type FileContentProps = {
  supabase: ServerSupabase;
  file: ViewedFile;
  /** The version the file belongs to, for its 줄 리뷰. */
  version: { submissionId: string; submittedAt: string };
  /** A notebook as its JSON (line numbers, for AI 검토 evidence) instead of as cells. */
  source: boolean;
  /** The page a PDF opens at (AI 검토 evidence). */
  page?: number;
  /** This file in the viewer, as cells or as source. */
  hrefFor: (source: boolean) => string;
};

async function FileContent({ supabase, file, version, source, page, hrefFor }: FileContentProps) {
  const storage = supabase.storage.from(SUBMISSION_BUCKET);
  const { data: signed } = await storage.createSignedUrl(file.storage_path, DOWNLOAD_LINK_SECONDS);
  const download = signed && downloadUrl(signed.signedUrl, file.path.split("/").pop()!);
  const notebookFile = isNotebook(file.path);
  const asCells = notebookFile && !source;
  const pdf = file.kind === "binary" && isPdf(file.path) && signed;

  let html: string | null = null;
  let notebook: Notebook | null = null;
  let noPreview: keyof typeof NO_PREVIEW | null = null;
  // A PDF is shown by the browser's own viewer; other binary files are not shown.
  if (file.kind === "binary") noPreview = pdf ? null : "binary";
  // Notebooks carry their output images, so they may be bigger as cells; their source is still capped.
  else if (file.size > (asCells ? NOTEBOOK_MAX_BYTES : HIGHLIGHT_MAX_BYTES)) noPreview = "large";
  else {
    const { data } = await storage.download(file.storage_path);
    const text = data && decodeText(await data.arrayBuffer());
    if (text === null) noPreview = "failed";
    else {
      notebook = asCells ? parseNotebook(text) : null;
      // Not a notebook after all: shown like any other file.
      if (!notebook) {
        if (file.size > HIGHLIGHT_MAX_BYTES) noPreview = "large";
        else html = await highlight(text, file.path);
      }
    }
  }

  return (
    <section className="flex min-w-0 flex-col gap-2">
      <header className="flex items-center justify-between gap-3 text-sm">
        <span className="truncate font-medium">{file.path}</span>
        <span className="flex shrink-0 items-center gap-3 text-muted-foreground">
          {notebookFile && (
            <Link href={hrefFor(!source)} className="text-primary underline">
              {source ? "노트북으로 보기" : "원본(JSON) 보기"}
            </Link>
          )}
          {formatBytes(file.size)}
          {download && (
            <a href={download} className="text-primary underline">
              내려받기
            </a>
          )}
        </span>
      </header>
      {pdf ? (
        <PdfView url={signed.signedUrl} page={page} />
      ) : notebook ? (
        <NotebookView notebook={notebook} />
      ) : html ? (
        <CodeView
          html={html}
          submissionId={version.submissionId}
          versionSubmittedAt={version.submittedAt}
          path={file.path}
          reviews={await lineReviews(supabase, version, file.path)}
        />
      ) : (
        noPreview && <p className="rounded-lg border p-6 text-sm text-muted-foreground">{NO_PREVIEW[noPreview]}</p>
      )}
    </section>
  );
}

/** The 줄 리뷰 on one file of one version (RLS shows them to whoever may see the 제출물). */
async function lineReviews(supabase: ServerSupabase, version: FileContentProps["version"], path: string) {
  const { data } = await supabase
    .from("review")
    .select("id, body, start_line, end_line, author_role, profile(name)")
    .eq("submission_id", version.submissionId)
    .eq("version_submitted_at", version.submittedAt)
    .eq("path", path)
    .order("created_at");
  return (data ?? []).map((r) => ({
    id: r.id,
    body: r.body,
    authorName: r.profile?.name ?? "알 수 없음",
    authorRole: toReviewAuthorRole(r.author_role),
    range: { start: r.start_line!, end: r.end_line! },
  }));
}
