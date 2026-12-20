/**
 * universe/rules.mjs 회귀 테스트. 코드나 슬러그가 바뀌면 이미 공유된 URL이 깨진다
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { assignSlugs, toAppCode } from "../../scripts/universe/rules.mjs";

describe("toAppCode", () => {
  it("점과 공백을 모두 하이픈으로 바꾼다", () => {
    assert.equal(toAppCode("BRK.B"), "BRK-B");
    // 네이버 목록이 공백 표기로 바뀌어 BRK B가 새 종목으로 잡힌 적이 있다
    assert.equal(toAppCode("BRK B"), "BRK-B");
    assert.equal(toAppCode("AAPL"), "AAPL");
  });
});

describe("assignSlugs", () => {
  it("비활성 종목이 쓰던 슬러그는 새 종목이 접미사로 비켜 간다", () => {
    const slugs = assignSlugs(
      [{ code: "NEW1", name: "경방" }],
      new Set(["경방"])
    );
    assert.equal(slugs.get("NEW1"), "경방new1");
  });

  it("충돌이 없으면 이름 그대로 쓴다", () => {
    const slugs = assignSlugs([{ code: "000050", name: "경방" }]);
    assert.equal(slugs.get("000050"), "경방");
  });
});
