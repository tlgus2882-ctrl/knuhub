"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  PYTHON_OUTPUT_MAX_CHARS,
  PYTHON_TIME_LIMIT_MS,
  pythonWorkerSource,
  type PythonJob,
  type PythonMessage,
} from "@/lib/submissions/python-run";
import { cn } from "@/lib/utils";

type Output = { stream: "stdout" | "stderr" | "note"; text: string };
type Status = "idle" | "loading" | "running" | "done";

/**
 * Runs one Python file of the 제출물 in a Web Worker with the 표준 입력 written beforehand.
 * Nothing is saved (실행 설정 저장 is v4). Past the time limit the worker is ended, so an endless
 * loop never freezes the page.
 */
export function PythonRunner({ files, entry }: { files: PythonJob["files"]; entry: string }) {
  const [stdin, setStdin] = useState("");
  const [output, setOutput] = useState<Output[]>([]);
  const [status, setStatus] = useState<Status>("idle");
  const worker = useRef<Worker | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const stop = (note?: string) => {
    worker.current?.terminate();
    worker.current = null;
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    if (note) setOutput((o) => [...o, { stream: "note", text: note }]);
    setStatus("done");
  };

  // Leaving the page ends a run still going.
  useEffect(() => () => worker.current?.terminate(), []);

  function run() {
    stop();
    setOutput([]);
    setStatus("loading");
    let shown = 0;
    const w = new Worker(`data:text/javascript;charset=utf-8,${encodeURIComponent(pythonWorkerSource())}`, {
      type: "module",
    });
    worker.current = w;
    w.onmessage = ({ data }: MessageEvent<PythonMessage>) => {
      if (worker.current !== w) return;
      switch (data.type) {
        case "started":
          setStatus("running");
          timer.current = setTimeout(() => stop(`시간 제한(${PYTHON_TIME_LIMIT_MS / 1000}초)을 넘어서 실행을 멈췄어요.`), PYTHON_TIME_LIMIT_MS);
          break;
        case "stdout":
        case "stderr":
          shown += data.text.length;
          if (shown > PYTHON_OUTPUT_MAX_CHARS) return stop("출력이 너무 길어서 실행을 멈췄어요.");
          setOutput((o) => [...o, { stream: data.type, text: data.text }]);
          break;
        case "done":
          stop();
          break;
        case "failed":
          stop(`실행하지 못했어요: ${data.text}`);
          break;
      }
    };
    w.onerror = () => stop("Python을 불러오지 못했어요. 인터넷 연결을 확인하고 다시 실행해 주세요.");
    w.postMessage({ files, entry, stdin } satisfies PythonJob);
  }

  const busy = status === "loading" || status === "running";

  return (
    <div className="flex flex-col gap-3">
      <label className="flex flex-col gap-1 text-sm">
        <span className="font-medium">표준 입력</span>
        <textarea
          value={stdin}
          onChange={(e) => setStdin(e.target.value)}
          rows={3}
          placeholder="input()으로 읽을 내용을 줄마다 적어 주세요."
          className="rounded-lg border border-input bg-transparent px-3 py-2 font-mono text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        />
      </label>
      <div className="flex items-center gap-2">
        <Button type="button" size="sm" onClick={run} disabled={busy}>
          {status === "loading" ? "Python 불러오는 중…" : status === "running" ? "실행 중…" : `${entry} 실행`}
        </Button>
        {busy && (
          <Button type="button" size="sm" variant="outline" onClick={() => stop("실행을 멈췄어요.")}>
            멈추기
          </Button>
        )}
      </div>
      {(output.length > 0 || status === "done") && (
        <pre aria-label="실행 결과" className="max-h-96 overflow-auto rounded-lg border bg-muted/40 p-3 font-mono text-[13px] leading-6 whitespace-pre-wrap">
          {output.length === 0 && <span className="text-muted-foreground">(출력 없음)</span>}
          {output.map((o, i) => (
            <span key={i} className={cn(o.stream === "stderr" && "text-destructive", o.stream === "note" && "block text-muted-foreground italic")}>
              {o.text}
            </span>
          ))}
        </pre>
      )}
      <p className="text-xs text-muted-foreground">
        제출된 코드가 내 브라우저 안의 분리된 곳에서 실행돼요 ({PYTHON_TIME_LIMIT_MS / 1000}초 제한). 로그인 정보나 사이트에는 접근할 수 없어요. 표준
        라이브러리만 쓸 수 있고, 같은 제출물의 다른 .py 파일은 import할 수 있어요.
      </p>
    </div>
  );
}
