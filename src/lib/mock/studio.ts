// SOO 관리자 화면(/studio)용 예시 데이터 (11/27).
// 실제 팬 기록(DB)과 섞어서 "운영하는 화면"처럼 보이게 한다. 이름·글·숫자는 지어낸 예시.
import type { StudioRecord } from "@/lib/types";
import { studioSamples } from "./community";
import { wallPosts } from "./wall";

const DAY = 86_400_000;

// 같은 사람·같은 도전의 사진이 여러 장이면 가장 최근 것이 SOO에게 보낸 것, 바로 앞 것이 처음 시도.
function buildInboxSamples(now: number): (StudioRecord & { presetNote?: string })[] {
  const groups = new Map<string, typeof wallPosts>();
  for (const p of wallPosts) {
    const key = `${p.name}/${p.challenge}`;
    groups.set(key, [...(groups.get(key) ?? []), p]);
  }
  const out: (StudioRecord & { presetNote?: string })[] = [];
  let i = 0;
  for (const list of groups.values()) {
    const sorted = [...list].sort((a, b) => (a.daysAgo ?? 0) - (b.daysAgo ?? 0));
    const latest = sorted[0];
    const first = sorted[1];
    i++;
    // 모든 사람이 보내지는 않는다 (Circle 회원이 체크한 것만)
    if (i % 3 === 2) continue;
    const days = latest.daysAgo ?? 0;
    const createdAt = now - days * DAY - ((i * 37) % 20) * 3_600_000;
    const answered = latest.soo || days >= 8;
    out.push({
      id: "s-" + latest.id,
      author: latest.name,
      fanId: "sample-" + latest.name.toLowerCase(),
      challenge: latest.challenge,
      title: latest.note,
      image: latest.image,
      ratio: latest.ratio,
      firstImage: first?.image,
      note: latest.note,
      firstNote: first?.note,
      firstDay: first ? new Date(now - (first.daysAgo ?? 0) * DAY).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : undefined,
      day: new Date(createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      createdAt,
      yt: i % 2 === 0,
      visibility: i % 5 === 0 ? "private" : "community",
      request: true,
      changed: !!first,
      presetNote: answered ? PRESET_NOTES[i % PRESET_NOTES.length] : undefined,
    });
    if (out.length >= 30) break;
  }
  return out;
}

const PRESET_NOTES = [
  "This made my whole morning. Keep going, slowly.",
  "I can tell you did this for you. That is the point.",
  "Look at that light. You noticed something real.",
  "Your second try looks so much calmer. I love it.",
];

const challengeOf: Record<string, string> = { helen: "comfort", maya: "comfort", denise: "comfort", elaine: "comfort" };
const daysOf: Record<string, number> = { helen: 0, maya: 3, denise: 2, elaine: 1 };

/** Studio 예시 기록 전체 (원래 4개 + 사진 벽에서 만든 것). presetNote = 이미 보낸 note(예시) */
export function studioSampleRecords(now = Date.now()): (StudioRecord & { presetNote?: string })[] {
  const base = studioSamples
    .filter((s) => s.request)
    .map((s) => ({
      ...s,
      fanId: "sample-" + s.id,
      challenge: challengeOf[s.id] ?? "comfort",
      createdAt: now - (daysOf[s.id] ?? 1) * DAY - 2 * 3_600_000,
    }));
  return [...base, ...buildInboxSamples(now)];
}

export const studioSampleIds = new Set(studioSampleRecords(0).map((s) => s.id));

/** 첫 화면 숫자판 예시 (실서비스에서는 결제·DB 집계). 마지막 값이 이번 달 */
export const overviewSample = {
  price: 3.99,
  members: [612, 744, 903, 1021, 1198, 1284],
  months: ["Jun", "Jul", "Aug", "Sep", "Oct", "Nov"],
  /** 주별 참여 사진 수 (마지막이 이번 주) */
  photosWeekly: [198, 221, 240, 236, 268, 312],
  weeks: ["Oct 19", "Oct 26", "Nov 2", "Nov 9", "Nov 16", "Nov 23"],
  /** 도전별 참여 사진 수·다시 해 본 비율 */
  challenges: {
    comfort: { photos: 1840, cameBack: 0.34 },
    walk: { photos: 1215, cameBack: 0.41 },
    note: { photos: 702, cameBack: 0.22 },
  } as Record<string, { photos: number; cameBack: number }>,
  /** 다음 도전 투표 기본값 (DB 표는 여기에 더한다) */
  votes: { walk: 412, note: 287 } as Record<string, number>,
};
