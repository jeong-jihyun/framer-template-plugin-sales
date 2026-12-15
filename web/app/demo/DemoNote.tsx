/** 모든 견본 맨 아래에 붙는 안내. 미리보기 상자 안에서 눌러도 상점 전체 화면으로 돌아간다. */
export function DemoNote({ slug }: { slug: string }) {
  return (
    <p className="demo-note">
      <span>판짜기공방 LAYOUT BENCH의 견본이에요. 가게·사람·회사·숫자는 모두 지어낸 것이에요.</span>
      <a href={`/t/${slug}`} target="_top">상품 설명으로 돌아가기</a>
    </p>
  );
}
