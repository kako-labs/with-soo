// 지금 누구인지. 로그인이 붙기 전까지는 데모 사용자로 동작한다.
//
// [인프라 연결 자리] Better Auth + Google 로그인을 붙이면 currentUser()만 세션에서 읽게 바꾼다.
// 다른 코드는 이 두 함수만 부른다.
import { cookies } from "next/headers";

export interface SessionUser {
  id: string;
  role: "fan" | "creator";
}

/** 데모 모드: 로그인 없이 팬은 Olivia, Creator preview는 Soo. DEMO_MODE=false 면 끈다 */
export const demoMode = () => process.env.DEMO_MODE !== "false";

export async function currentUser(): Promise<SessionUser> {
  if (demoMode()) {
    // 쿠키로 데모 팬을 바꿀 수 있다 (기본 olivia). 크리에이터 화면은 requireCreator()를 쓴다.
    const id = (await cookies()).get("withsoo_demo_user")?.value;
    return { id: id && /^[a-z0-9-]{1,40}$/.test(id) ? id : "olivia", role: "fan" };
  }
  // TODO(인프라): 세션에서 사용자 읽기. 없으면 로그인 화면으로.
  throw new Error("Login is not connected yet. Set DEMO_MODE=true or connect auth in src/server/auth.ts");
}

/** 크리에이터만 할 수 있는 일(반응 보내기, 요청 목록 보기) 앞에서 부른다 */
export async function requireCreator(): Promise<SessionUser> {
  if (demoMode()) return { id: "soo", role: "creator" };
  const user = await currentUser();
  if (user.role !== "creator") throw new Error("Creator only");
  return user;
}
