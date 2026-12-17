import Link from "next/link";
import { MakerForm } from "@/components/MakerForm";
import { PageHead } from "@/components/ui";
import { whoami } from "@/lib/maker";
import { currentUser } from "@/lib/supabase/server";
export const metadata = { title: "제작자로 함께 팔기", description: "직접 만든 Framer 템플릿과 플러그인을 판짜기공방에서 팔아 보세요" };
export default async function Page() {
  const user = await currentUser(), me = await whoami();
  return <><PageHead title="내가 만든 템플릿과 플러그인을 함께 팔아요"><p className="store-lead">Framer로 만든 홈페이지 템플릿이나 부품을 올리면, 관리자가 확인한 뒤 이 상점에 내보내요.</p></PageHead>
    <div className="product even">
      <section className="card"><h2>이렇게 진행돼요</h2><ol className="num">
        <li>제작자 이름을 정해요. 로그인은 이메일로 해요.</li>
        <li>상품을 등록하고 글꼴과 사진의 권리, 데모 화면을 점검해요.</li>
        <li>파는 곳을 골라요. Framer 마켓플레이스, 이 사이트, 둘 다 고를 수 있어요. Framer에는 내 계정으로 직접 올려요.</li>
        <li>심사를 요청해요. 고칠 것이 있으면 까닭을 적어 돌려드려요.</li>
        <li>승인되면 상점에 나가고, 이 사이트에서 팔린 금액이 수익 화면에 쌓여요.</li></ol>
        <p className="hintbox gap">지금은 시험 운영 중이에요. 이 사이트의 결제는 시험용이라 실제 돈이 오가지 않아요.</p></section>
      {me.owner ? <section className="card form"><h2>상점 주인으로 로그인했어요</h2><p>제작자로 등록하지 않아도 상품을 바로 팔 수 있어요. 들어온 제작자 상품은 관리 화면에서 심사해요.</p><Link className="btn" href="/admin/review">제작자 상품 심사하기</Link></section>
        : me.maker ? <section className="card form"><h2>{me.maker.name}</h2><p>이미 제작자로 등록했어요.</p><Link className="btn" href="/admin/items">내 상품 보기</Link></section>
        : user ? <MakerForm maker={null} />
        : <section className="card form"><h2>제작자로 시작하기</h2><p>이메일로 받은 번호를 넣으면 바로 가입돼요. 비밀번호는 없어요.</p><Link className="btn" href="/login?next=/maker">로그인하고 시작하기</Link></section>}
    </div></>;
}
