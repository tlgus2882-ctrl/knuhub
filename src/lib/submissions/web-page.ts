// 웹 과제 실행 (#110): one HTML file of a 제출물 made into a self-contained page for a sandboxed
// iframe. Files it refers to by relative path (CSS, JS, images…) are put in as data: URLs, since the
// sandboxed page has no origin to load them from.

/** A file of the 제출물: text as a string, anything else as its bytes. */
export type WebFile = { path: string; text?: string; bytes?: Uint8Array };

const MIME: Record<string, string> = {
  html: "text/html",
  htm: "text/html",
  css: "text/css",
  js: "text/javascript",
  mjs: "text/javascript",
  json: "application/json",
  txt: "text/plain",
  svg: "image/svg+xml",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  gif: "image/gif",
  webp: "image/webp",
  ico: "image/x-icon",
  bmp: "image/bmp",
  mp3: "audio/mpeg",
  wav: "audio/wav",
  ogg: "audio/ogg",
  mp4: "video/mp4",
  webm: "video/webm",
  woff: "font/woff",
  woff2: "font/woff2",
  ttf: "font/ttf",
  otf: "font/otf",
};

export function isHtml(path: string): boolean {
  return /\.html?$/i.test(path);
}

/** HTML files to start from, `index.html` nearest the top first (the default), then by path. */
export function startPages(paths: string[]): string[] {
  const depth = (p: string) => p.split("/").length;
  const isIndex = (p: string) => /(^|\/)index\.html?$/i.test(p);
  return paths
    .filter(isHtml)
    .toSorted((a, b) => Number(isIndex(b)) - Number(isIndex(a)) || (isIndex(a) && isIndex(b) ? depth(a) - depth(b) : 0) || a.localeCompare(b));
}

/**
 * The file a reference in `from` points at, or null when it does not point into the 제출물
 * (another site, `data:`, `#anchor`, …). A path starting with `/` counts from the 제출물's top.
 */
export function resolveReference(from: string, reference: string): string | null {
  const ref = reference.trim();
  if (!ref || ref.startsWith("#") || ref.startsWith("//") || /^[a-z][a-z0-9+.-]*:/i.test(ref)) return null;
  const path = ref.split(/[?#]/)[0];
  let decoded: string;
  try {
    decoded = decodeURIComponent(path);
  } catch {
    decoded = path;
  }
  const parts = decoded.startsWith("/") ? [] : from.split("/").slice(0, -1);
  for (const part of decoded.split("/")) {
    if (part === "" || part === ".") continue;
    if (part === "..") {
      if (!parts.length) return null;
      parts.pop();
    } else parts.push(part);
  }
  return parts.length ? parts.join("/") : null;
}

/** The page `entry` with its relative references replaced by the 제출물's files. */
export function buildWebPage(entry: string, files: WebFile[]): string {
  const byPath = new Map(files.map((f) => [f.path, f]));
  const html = byPath.get(entry)?.text ?? "";

  // A CSS file's own references count from where it is.
  const cssWithFiles = (css: string, from: string) =>
    css.replace(/url\(\s*(["']?)([^"')]+)\1\s*\)/g, (match, quote: string, ref: string) => {
      const url = dataUrlOf(resolveReference(from, ref), (path) => (path.toLowerCase().endsWith(".css") ? null : dataUrl(byPath.get(path))));
      return url ? `url(${quote}${url}${quote})` : match;
    });

  const dataUrlOf = (path: string | null, make: (path: string) => string | null) => (path && byPath.has(path) ? make(path) : null);

  const fileUrl = (path: string) => {
    const file = byPath.get(path)!;
    // A stylesheet brings its own images and fonts along.
    if (path.toLowerCase().endsWith(".css") && file.text !== undefined) return textDataUrl(cssWithFiles(file.text, path), "text/css");
    return dataUrl(file);
  };

  return (
    html
      // src, href and poster on any tag. Links to other pages (<a href>) stay as they are: only one page runs.
      .replace(/<([a-z][a-z0-9-]*)\b[^>]*>/gi, (tag, name: string) =>
        tag.replace(/(\s(?:src|href|poster)\s*=\s*)("([^"]*)"|'([^']*)'|([^\s"'>]+))/gi, (match, before: string, _v, dq?: string, sq?: string, bare?: string) => {
          if (name.toLowerCase() === "a" || name.toLowerCase() === "base") return match;
          const url = dataUrlOf(resolveReference(entry, dq ?? sq ?? bare ?? ""), fileUrl);
          return url ? `${before}"${url}"` : match;
        }),
      )
      // url() in <style> blocks counts from the page.
      .replace(/(<style\b[^>]*>)([\s\S]*?)(<\/style>)/gi, (_m, open: string, css: string, close: string) => open + cssWithFiles(css, entry) + close)
  );
}

function dataUrl(file: WebFile | undefined): string | null {
  if (!file) return null;
  const mime = MIME[file.path.split(".").pop()!.toLowerCase()] ?? "application/octet-stream";
  if (file.text !== undefined) return textDataUrl(file.text, mime);
  if (file.bytes) return `data:${mime};base64,${toBase64(file.bytes)}`;
  return null;
}

function textDataUrl(text: string, mime: string) {
  return `data:${mime};charset=utf-8;base64,${toBase64(new TextEncoder().encode(text))}`;
}

function toBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}
