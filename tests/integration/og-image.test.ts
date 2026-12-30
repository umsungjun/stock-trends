import * as route from "@/app/[slug]/opengraph-image";

import { readFile } from "node:fs/promises";
import { expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("node:fs/promises", { spy: true });

const draw = (slug: string) =>
  route.default({ params: Promise.resolve({ slug }) });

it("종목별 OG 이미지는 배포 때 굽지 않고 첫 요청 결과를 캐시한다", async () => {
  // 미리 굽는 목록이 다시 생기면 배포가 12분 늘어난다
  expect(route).not.toHaveProperty("generateStaticParams");
  expect(route.dynamic).toBe("force-static");

  const image = await draw("삼성전자");
  expect(image.headers.get("cache-control")).toBe("s-maxage=31536000");
});

it("시세를 읽지 못하면 빈 그림 대신 오류로 끝내고 다음 요청에서 다시 읽는다", async () => {
  await draw("삼성전자"); // 공용 파일을 먼저 읽어 두어 아래 실패가 시세 파일에만 걸리게 한다
  vi.mocked(readFile).mockRejectedValueOnce(new Error("읽기 실패"));

  await expect(draw("애플")).rejects.toThrow("시세를 읽지 못한 종목");
  await expect(draw("애플")).resolves.toBeInstanceOf(Response);
});
