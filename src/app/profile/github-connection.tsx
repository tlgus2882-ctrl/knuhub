import { Button } from "@/components/ui/button";
import { installUrl } from "@/lib/github/app";
import { gitHubSetup } from "@/lib/github/connection";
import { createServerSupabase } from "@/lib/supabase/server";
import { disconnectGitHub } from "./github-actions";

const RESULT: Record<string, string> = {
  connected: "GitHub 계정을 연결했어요. 제출할 비공개 저장소를 앱에 허락해 주세요.",
  failed: "GitHub 계정을 연결하지 못했어요. 다시 해 주세요.",
  unavailable: "아직 GitHub 연결이 설정되지 않았어요.",
  disconnected: "GitHub 연결을 끊었어요.",
};

/**
 * 비공개 GitHub 저장소 (#113): connect a GitHub account so 비공개 저장소 can be submitted. The app
 * only reads the repositories the student allowed it. The profile's 저장소 목록 stays public-only.
 */
export async function GitHubConnection({ result }: { result?: string }) {
  const setup = gitHubSetup();
  const supabase = await createServerSupabase();
  const { data: login } = await supabase.rpc("my_github_login");

  return (
    <section className="flex flex-col gap-3 rounded-xl border p-4">
      <h2 className="font-semibold">GitHub 계정 연결</h2>
      <p className="text-sm text-muted-foreground">
        연결하면 과제를 비공개 GitHub 저장소로도 낼 수 있어요. 이 사이트는 내가 앱에 허락한 저장소만, 읽기만 해요. 공개 저장소는 연결하지 않아도 낼 수 있어요.
      </p>
      {result && RESULT[result] && <p className="text-sm">{RESULT[result]}</p>}
      {!setup ? (
        <p className="text-sm text-muted-foreground">아직 이 사이트에 GitHub 연결이 설정되지 않았어요.</p>
      ) : login ? (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span>
            연결됨: <span className="font-medium">@{login}</span>
          </span>
          <Button size="sm" variant="outline" nativeButton={false} render={<a href={installUrl(setup.config)} target="_blank" rel="noopener noreferrer" />}>
            허락할 저장소 고르기
          </Button>
          <form action={disconnectGitHub}>
            <Button type="submit" size="sm" variant="ghost">
              연결 끊기
            </Button>
          </form>
        </div>
      ) : (
        <Button size="sm" className="self-start" nativeButton={false} render={<a href="/github/connect" />}>
          GitHub 계정 연결하기
        </Button>
      )}
    </section>
  );
}
