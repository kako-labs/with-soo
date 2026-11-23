// 시안 experience.js의 experiencePath (참여 방법 선택) — 도전 안내 창과 올리기 창이 같이 읽는다.
// 시안처럼 모듈 변수로 둔다 (새로고침하면 'soo'로 돌아감).
import { participationPaths } from "@/lib/mock/challenges";
import type { ChallengeId, PathKind } from "@/lib/types";

let chosenPath: PathKind = "soo";

export function getChosenPath(): PathKind {
  return chosenPath;
}

export function setChosenPath(path: PathKind): void {
  if (participationPaths[path]) chosenPath = path;
}

/** 시안 experienceEnhanceSubmit: comfort 도전만 고른 방법을 쓰고, 나머지는 'soo' */
export function pathForChallenge(id: ChallengeId | undefined): PathKind {
  return id === "comfort" ? chosenPath : "soo";
}

/** 시안 window.withSooExperience.getPath() */
export function getChosenPathInfo(): { id: PathKind; name: string } {
  return { id: chosenPath, name: participationPaths[chosenPath].name };
}
