import { PageHead, SampleNote } from "@/components/ui";
import { MakerForm } from "@/components/MakerForm";
import { loadWorkspace } from "@/lib/data";
import { currentUser } from "@/lib/supabase/server";
import { GoalForm, Logout, RetentionForm, Wipe } from "./SettingsForms";

export const metadata = { title: "설정" };
export default async function Page() {
  const user = await currentUser();
  const ws = user ? await loadWorkspace() : null;
  return (
    <>
      <PageHead title="설정" />
      {!user ? <SampleNote next="/admin/settings" /> : (
        <div className="cols">
          <section className="card form"><h2>내 계정</h2><p>{user.email}</p><Logout /></section>
          <GoalForm goal={ws!.goal} />
          {ws!.owner && <RetentionForm days={ws!.retention} />}
          {ws!.maker && <MakerForm maker={ws!.maker} />}
          <Wipe />
        </div>
      )}
    </>
  );
}
