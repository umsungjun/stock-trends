/**
 * 야후 파이낸스의 분할 이력. 시세에는 쓰지 않고 네이버 값이 크게 뛴 종목이 분할인지 확인할 때만 부른다.
 * 분사도 1272:1000 같은 분할로 적혀 온다.
 */
import { fetchJson } from "../lib/http.mjs";

const CHART = "https://query1.finance.yahoo.com/v8/finance/chart";

/**
 * @description 최근 석 달의 분할. 받지 못하면 빈 배열
 * @param {string} code - 앱 코드 ("BRK-B" | "260970")
 * @param {"KR" | "US"} market
 * @returns {Promise<{date: string, ratio: number, label: string}[]>}
 */
export const fetchSplits = async (code, market) => {
  const symbols = market === "US" ? [code] : [`${code}.KS`, `${code}.KQ`];
  for (const symbol of symbols) {
    try {
      const { chart } = await fetchJson(
        `${CHART}/${symbol}?interval=1wk&range=3mo&events=split`,
        { retries: 2 }
      );
      const splits = Object.values(chart.result[0].events?.splits ?? {});
      if (!splits.length) continue;
      return splits.map((s) => ({
        date: new Date(s.date * 1000)
          .toISOString()
          .slice(0, 10)
          .replaceAll("-", ""),
        ratio: s.numerator / s.denominator,
        label: s.splitRatio,
      }));
    } catch {
      // 이 시장에 없는 코드다
    }
  }
  return [];
};
