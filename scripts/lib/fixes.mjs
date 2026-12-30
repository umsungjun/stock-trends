/**
 * 네이버 수정주가가 놓친 분할 · 분사를 종가에 반영한다. 목록은 data/price-fixes.json.
 *
 * 놓친 주에는 값이 분할 비율만큼 뛰어서 그 앞에서 시작하는 수익률이 몇 배씩 틀린다
 * (덱스컴 2022년 4:1, 코파트 2022 · 2023년 2:1). 비율을 모르거나 다른 상품의 값이 섞인 구간은 `from` 앞을 버린다.
 * 정리매매처럼 실제로 그만큼 변한 주는 `real` 에 적으면 보류하지 않는다.
 */
import { addDays, weekKeyToFriday } from "./week.mjs";

const away = (a, b) => Math.abs(Math.log(a / b));

/** 이보다 크게 변한 주만 분할 이력을 찾아본다. 국내 중소형주는 실제 등락이 커서 문턱을 높게 둔다 */
const LOOK = { US: 1.15, KR: 1.4 };
/** 분할 이력 없이 한 주에 이만큼 변하면 사람이 볼 때까지 발행하지 않는다 */
const HOLD = 3;

/** 한 종목의 보정을 적용한다. 원본은 바꾸지 않는다 */
export const applyFixes = (
  { weekKeys, closes, lastTradeDates },
  { splits = [], from } = {}
) => {
  const out = [...closes];
  for (const { week, ratio, step } of splits) {
    const i = weekKeys.findIndex((k) => k >= week);
    // 뛴 폭이 그대로일 때만 나눈다. 네이버가 나중에 스스로 반영하면 두 번 나누게 된다
    if (i < 1 || away(closes[i - 1] / closes[i], step) > away(ratio, 1) / 2)
      continue;
    for (let j = 0; j < i; j++) out[j] /= ratio;
  }
  const at = from ? weekKeys.findIndex((k) => k >= from) : 0;
  const cut = (list) => list.slice(at < 0 ? list.length : at);
  return {
    weekKeys: cut(weekKeys),
    closes: cut(out),
    lastTradeDates: cut(lastTradeDates),
  };
};

/** 최근 네 주에서 크게 변한 주. 상장 직후는 실제로 크게 움직이므로 뺀다 */
export const findJumps = (market, { weekKeys, closes }) =>
  closes.flatMap((close, i) => {
    if (i < 5 || i < closes.length - 4) return [];
    const step = closes[i - 1] / close;
    if (away(step, 1) < Math.log(LOOK[market])) return [];
    // 국내 분할은 거래를 며칠 멈춘 뒤 바뀐 가격으로 다시 연다
    const halted =
      closes[i - 1] === closes[i - 2] && away(step, 1) > Math.log(LOOK.KR);
    return [
      {
        week: weekKeys[i],
        step: Number(step.toPrecision(4)),
        odd: halted || away(step, 1) > Math.log(HOLD),
      },
    ];
  });

/** 뛴 주와 때가 맞고 폭도 맞는 분할. 없으면 undefined */
export const splitFor = ({ week, step }, events) => {
  const friday = weekKeyToFriday(week);
  return events.find(
    ({ date, ratio }) =>
      date >= addDays(friday, -11) &&
      date <= addDays(friday, 2) &&
      away(step, ratio) < away(ratio, 1) / 2
  );
};
