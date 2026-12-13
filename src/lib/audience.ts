import type { Difficulty } from "../types";
import type { Mode } from "./match";
import { countChars, passagesFor, type PracticePassage } from "./passage";

export type Audience = "child" | "adult" | "elder";

export const AUDIENCES: { id: Audience; label: string; note: string }[] = [
  { id: "child", label: "儿童", note: "字大一些，用短篇幅，不催速度" },
  { id: "adult", label: "成人", note: "按现在的难度和速度练习" },
  { id: "elder", label: "长者", note: "字更大，对比清楚，慢慢打" },
];

const LONGER: Difficulty[] = ["intermediate", "advanced", "beginner"];
const STORAGE_KEY = "anzhi-audience";

/** 初级词表只有几个字。中级篇幅从一百字左右起。 */
export function isTiny(passage: PracticePassage): boolean {
  return countChars(passage) < 80;
}

export function resolveDifficulty(audience: Audience, mode: Mode, difficulty: Difficulty): Difficulty {
  if (audience === "child") return "beginner";
  if (audience === "adult") return difficulty;
  if (passagesFor(mode, difficulty).some((passage) => !isTiny(passage))) return difficulty;
  return LONGER.find((level) => passagesFor(mode, level).some((passage) => !isTiny(passage))) ?? difficulty;
}

export function passagesForAudience(audience: Audience, mode: Mode, difficulty: Difficulty): PracticePassage[] {
  const level = resolveDifficulty(audience, mode, difficulty);
  const list = passagesFor(mode, level);
  if (audience !== "elder") return list;
  const kept = list.filter((passage) => !isTiny(passage));
  return kept.length > 0 ? kept : list;
}

/** 长者的时间预期放宽：英文大约每分钟 10 个词，中文大约每分钟 15 个字。超时不算失败。 */
export function easyMinutes(chars: number, mode: Mode): number {
  if (chars <= 0) return 1;
  if (mode === "english") return Math.max(1, Math.ceil(chars / 5 / 10));
  return Math.max(1, Math.ceil(chars / 15));
}

export function loadAudience(): Audience | null {
  try {
    const value = sessionStorage.getItem(STORAGE_KEY);
    if (value === "child" || value === "adult" || value === "elder") return value;
  } catch {
    return null;
  }
  return null;
}

export function saveAudience(audience: Audience) {
  try {
    sessionStorage.setItem(STORAGE_KEY, audience);
  } catch {
    /* 这次打不开存储时，选择仍留在当前页面里。 */
  }
}
