import { PageHead, SampleNote } from "@/components/ui";
import { loadWorkspace } from "@/lib/data";
import { currentUser } from "@/lib/supabase/server";
import { GoalForm, Logout } from "./SettingsForms";

export const metadata = { title: "설정" };
export default async function Page() {
  const user = await currentUser();
  return (
    <>
      <PageHead title="설정" />
      {!user ? <SampleNote next="/settings" /> : (
        <div className="cols">
          <section className="card form"><h2>내 계정</h2><p>{user.email}</p><Logout /></section>
          <GoalForm goal={(await loadWorkspace()).goal} />
        </div>
      )}
      <p className="meta after">알림, 구매자 정보 보관 기한, 계정 삭제는 7단계에서 열려요.</p>
    </>
  );
}
