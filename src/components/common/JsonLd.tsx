/**
 * @description Schema.org 구조화 데이터를 script 태그로 출력한다.
 */
export default function JsonLd({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        // 값에 섞인 </script>가 태그를 닫지 못하게 막는다
        __html: JSON.stringify({
          "@context": "https://schema.org",
          ...data,
        }).replace(/</g, "\\u003c"),
      }}
    />
  );
}
