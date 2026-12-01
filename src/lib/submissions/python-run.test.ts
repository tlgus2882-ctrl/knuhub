import { describe, expect, it } from "vitest";
import { pythonEntries, pythonWorkerSource } from "./python-run";

describe("Python 실행", () => {
  it("실행할 파일은 .py만이고, 맨 위에 가까운 main.py가 먼저다", () => {
    expect(pythonEntries(["util/helpers.py", "src/main.py", "app.py", "main.py", "README.md", "data.csv"])).toEqual([
      "main.py",
      "src/main.py",
      "app.py",
      "util/helpers.py",
    ]);
  });

  it("Worker 코드는 그 자체로 올바른 JavaScript다", () => {
    expect(() => new Function(pythonWorkerSource())).not.toThrow();
  });
});
