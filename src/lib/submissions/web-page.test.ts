import { describe, expect, it } from "vitest";
import { buildWebPage, resolveReference, startPages, type WebFile } from "./web-page";

/** The text a data: URL carries. */
function decode(dataUrl: string): string {
  const [, base64] = dataUrl.split(";base64,");
  return new TextDecoder().decode(Uint8Array.from(atob(base64), (c) => c.charCodeAt(0)));
}

/** Every data: URL in `html`, decoded, in order. */
function inlined(html: string): string[] {
  return [...html.matchAll(/data:[^"')]+/g)].map((m) => decode(m[0]));
}

describe("웹 과제 실행: 상대 경로 바꿔 넣기", () => {
  it("시작 파일은 맨 위에 가까운 index.html이 먼저다", () => {
    expect(startPages(["docs/about.html", "src/index.html", "index.htm", "main.js", "a.html"])).toEqual([
      "index.htm",
      "src/index.html",
      "a.html",
      "docs/about.html",
    ]);
  });

  it("상대 경로를 부르는 파일 기준으로 풀고, 밖을 가리키면 풀지 않는다", () => {
    expect(resolveReference("site/index.html", "css/style.css")).toBe("site/css/style.css");
    expect(resolveReference("site/index.html", "./app.js?v=2#x")).toBe("site/app.js");
    expect(resolveReference("site/pages/a.html", "../img/my%20cat.png")).toBe("site/img/my cat.png");
    expect(resolveReference("site/index.html", "/logo.png")).toBe("logo.png");
    for (const ref of ["https://cdn.example.com/x.js", "//cdn.example.com/x.js", "data:image/png;base64,AA", "#top", "mailto:a@b.c", "../../x.js", ""]) {
      expect(resolveReference("site/index.html", ref), ref).toBeNull();
    }
  });

  it("상대 경로로 부르는 CSS·JS·이미지를 제출 파일로 바꿔 넣는다", () => {
    const files: WebFile[] = [
      { path: "index.html", text: `<link rel="stylesheet" href="css/style.css"><script src='app.js'></script><img src=img/cat.png alt="">` },
      { path: "css/style.css", text: "body { color: red }" },
      { path: "app.js", text: "console.log('안녕')" },
      { path: "img/cat.png", bytes: new Uint8Array([137, 80, 78, 71]) },
    ];

    const page = buildWebPage("index.html", files);

    expect(page).toContain('href="data:text/css;charset=utf-8;base64,');
    expect(page).toContain('src="data:text/javascript;charset=utf-8;base64,');
    expect(page).toContain('src="data:image/png;base64,iVBORw=="');
    expect(inlined(page).slice(0, 2)).toEqual(["body { color: red }", "console.log('안녕')"]);
  });

  it("CSS 안의 url()은 그 CSS 파일 기준으로 바꿔 넣는다", () => {
    const files: WebFile[] = [
      { path: "index.html", text: `<link rel="stylesheet" href="css/style.css"><style>h1 { background: url("img/a.svg") }</style>` },
      { path: "css/style.css", text: "body { background: url(../img/a.svg) }" },
      { path: "img/a.svg", text: "<svg/>" },
    ];

    const page = buildWebPage("index.html", files);
    const [stylesheet, inStyle] = inlined(page);

    expect(inlined(stylesheet)).toEqual(["<svg/>"]);
    expect(inStyle).toBe("<svg/>");
  });

  it("없는 파일, 다른 사이트, 다른 페이지로 가는 링크는 그대로 둔다", () => {
    const html = `<script src="missing.js"></script><script src="https://cdn.example.com/lib.js"></script><a href="about.html">소개</a>`;
    const page = buildWebPage("index.html", [
      { path: "index.html", text: html },
      { path: "about.html", text: "<p>소개</p>" },
    ]);

    expect(page).toBe(html);
  });
});
