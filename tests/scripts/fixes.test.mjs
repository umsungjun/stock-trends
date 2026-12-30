/**
 * fixes.mjs 회귀 테스트 — node --test tests/scripts/fixes.test.mjs
 *
 * 분할을 한 번 빠뜨리거나 두 번 나누면 그 앞에서 시작하는 수익률이 몇 배씩 틀리는데 화면에서는 티가 나지 않는다.
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { applyFixes, findJumps, splitFor } from "../../scripts/lib/fixes.mjs";

const WEEKS = ["2022-W20", "2022-W21", "2022-W22", "2022-W23", "2022-W24", "2022-W25", "2022-W26"];
const series = (closes) => ({
  weekKeys: WEEKS.slice(0, closes.length),
  closes,
  lastTradeDates: WEEKS.slice(0, closes.length),
});
const SPLIT = { week: "2022-W24", ratio: 4, step: 4.27 };

describe("applyFixes", () => {
  it("분할이 있던 주 앞의 종가만 나눈다", () => {
    const { closes } = applyFixes(series([320, 288, 292, 294, 68.8, 77.6]), { splits: [SPLIT] });
    assert.deepEqual(closes, [80, 72, 73, 73.5, 68.8, 77.6]);
  });

  it("네이버가 나중에 스스로 반영했으면 두 번 나누지 않는다", () => {
    const fixed = [80, 72, 73, 73.5, 68.8, 77.6];
    assert.deepEqual(applyFixes(series(fixed), { splits: [SPLIT] }).closes, fixed);
  });

  it("그 뒤의 다른 분할이 전 구간에 반영돼도 이 분할은 그대로 보정한다", () => {
    const { closes } = applyFixes(series([160, 144, 146, 147, 34.4, 38.8]), { splits: [SPLIT] });
    assert.deepEqual(closes, [40, 36, 36.5, 36.75, 34.4, 38.8]);
  });

  it("병합은 앞의 종가를 키운다", () => {
    const { closes } = applyFixes(series([17000, 17000, 35000]), { splits: [{ week: "2022-W22", ratio: 0.5, step: 0.4838 }] });
    assert.deepEqual(closes, [34000, 34000, 35000]);
  });

  it("다른 상품의 값이 섞인 앞부분은 버린다", () => {
    const cut = applyFixes(series([54, 54, 193, 205]), { from: "2022-W22" });
    assert.deepEqual(cut.closes, [193, 205]);
    assert.deepEqual(cut.weekKeys, ["2022-W22", "2022-W23"]);
    assert.equal(applyFixes(series([54, 54]), { from: "2022-W22" }).closes.length, 0);
  });
});

describe("findJumps", () => {
  it("분할로 의심할 만큼 뛴 주만 고른다", () => {
    assert.deepEqual(findJumps("US", series([100, 101, 102, 101, 103, 102, 51])), [{ week: "2022-W26", step: 2, odd: false }]);
    assert.deepEqual(findJumps("KR", series([100, 101, 102, 101, 103, 102, 80])), []);
  });

  it("거래가 멎었다가 크게 달라졌거나 세 배 넘게 변했으면 사람이 봐야 한다", () => {
    assert.equal(findJumps("KR", series([100, 101, 102, 103, 104, 104, 50]))[0].odd, true);
    assert.equal(findJumps("US", series([54, 54.1, 54, 54.2, 54.1, 54, 193]))[0].odd, true);
  });

  it("상장 직후의 큰 등락은 보지 않는다", () => {
    assert.deepEqual(findJumps("KR", series([100, 300, 90])), []);
  });
});

describe("splitFor", () => {
  const jump = { week: "2022-W24", step: 4.27 };
  it("때와 폭이 모두 맞는 분할만 받아들인다", () => {
    const event = { date: "20220613", ratio: 4 };
    assert.equal(splitFor(jump, [event]), event);
    assert.equal(splitFor(jump, [{ date: "20220301", ratio: 4 }]), undefined);
    assert.equal(splitFor(jump, [{ date: "20220613", ratio: 1.5 }]), undefined);
    assert.equal(splitFor(jump, []), undefined);
  });
});
