import { describe, expect, it } from "vitest";
import { countLines, isLineRangeIn, lineHash, lineRangeBetween, lineRangeLabel, overlaps, parseLineHash } from "./line-location";

describe("줄 리뷰 위치", () => {
  it("코드 뷰어가 보이는 줄 수를 센다 (마지막 줄바꿈은 빈 줄을 만들지 않는다)", () => {
    expect(countLines("a")).toBe(1);
    expect(countLines("a\nb\n")).toBe(2);
    expect(countLines("a\r\nb\r\nc")).toBe(3);
    expect(countLines("a\n\n")).toBe(2);
  });

  it("두 번 누른 줄을 순서와 상관없이 범위로 만든다", () => {
    expect(lineRangeBetween(7, 3)).toEqual({ start: 3, end: 7 });
    expect(lineRangeBetween(4, 4)).toEqual({ start: 4, end: 4 });
  });

  it("파일 안의 줄 범위만 받는다", () => {
    expect(isLineRangeIn({ start: 1, end: 3 }, 3)).toBe(true);
    expect(isLineRangeIn({ start: 2, end: 4 }, 3)).toBe(false);
    expect(isLineRangeIn({ start: 0, end: 1 }, 3)).toBe(false);
    expect(isLineRangeIn({ start: 3, end: 2 }, 3)).toBe(false);
    expect(isLineRangeIn({ start: 1.5, end: 2 }, 3)).toBe(false);
  });

  it("줄을 하나라도 같이 쓰면 겹친다", () => {
    expect(overlaps({ start: 1, end: 3 }, { start: 3, end: 5 })).toBe(true);
    expect(overlaps({ start: 1, end: 2 }, { start: 3, end: 5 })).toBe(false);
  });

  it("줄 범위를 주소의 # 뒤로 주고받는다", () => {
    expect(lineHash({ start: 3, end: 3 })).toBe("#L3");
    expect(lineHash({ start: 3, end: 5 })).toBe("#L3-L5");
    expect(parseLineHash("#L3")).toEqual({ start: 3, end: 3 });
    expect(parseLineHash("#L5-L3")).toEqual({ start: 3, end: 5 });
    expect(parseLineHash("#cell-2")).toBeNull();
    expect(parseLineHash("#L0")).toBeNull();
  });

  it("줄 범위를 글로 보인다", () => {
    expect(lineRangeLabel({ start: 3, end: 3 })).toBe("3줄");
    expect(lineRangeLabel({ start: 3, end: 5 })).toBe("3–5줄");
  });
});
