import { dictByChar, enPassages, zhPassages } from "../data/content";
import type { Difficulty, EnPassage, ZhPassage } from "../types";
import type { Mode, Token } from "./match";

const PUNCT: Record<string, string[]> = {
  "，": ["，", ","],
  "。": ["。", "."],
  "！": ["！", "!"],
  "？": ["？", "?"],
  "、": ["、"],
  "：": ["：", ":"],
  "；": ["；", ";"],
  "“": ["“", '"'],
  "”": ["”", '"'],
  "（": ["（", "("],
  "）": ["）", ")"],
  "「": ["「", '"', "“"],
  "」": ["」", '"', "”"],
};

const APOSTROPHES = ["'", "’", "‘"];

export type PracticePassage =
  | (EnPassage & { kind: "en" })
  | (ZhPassage & { kind: "zh" });

export function passagesFor(mode: Mode, difficulty: Difficulty): PracticePassage[] {
  if (mode === "english") {
    return enPassages
      .filter((passage) => passage.difficulty === difficulty)
      .map((passage) => ({ ...passage, kind: "en" as const }));
  }
  return zhPassages
    .filter((passage) => passage.difficulty === difficulty && passage.modes.includes(mode))
    .map((passage) => ({ ...passage, kind: "zh" as const }));
}

export function toTokens(passage: PracticePassage, mode: Mode): Token[] {
  if (passage.kind === "en") {
    return [...passage.text].map((ch) => ({
      display: ch,
      hint: "",
      exact: ch === "'" ? APOSTROPHES : [ch],
    }));
  }

  const useFull = mode === "wubi" && passage.difficulty === "advanced";
  return passage.tokens.map((piece) => {
    const punct = PUNCT[piece.ch];
    if (punct) {
      const ascii = punct.find((item) => item.charCodeAt(0) < 128) ?? "";
      return { display: piece.ch, hint: ascii, exact: punct, gap: piece.gap };
    }
    const entry = dictByChar[piece.ch];
    if (!entry) throw new Error(`词表里没有「${piece.ch}」`);
    if (mode === "wubi") {
      const code = useFull ? entry.full : entry.short;
      return { display: piece.ch, hint: code, code, exact: [piece.ch], gap: piece.gap };
    }
    return { display: piece.ch, hint: piece.py, code: piece.base, exact: [piece.ch], gap: piece.gap };
  });
}

export function codeNote(passage: PracticePassage, mode: Mode): string | null {
  if (mode !== "wubi" || passage.kind !== "zh") return null;
  if (passage.difficulty === "beginner") return "本段打一级简码";
  if (passage.difficulty === "advanced") return "本段打全码";
  return "本段打简码";
}

export function speedUnit(mode: Mode): string {
  return mode === "english" ? "WPM" : "字/分钟";
}

export function accuracyOf(correct: number, errors: number): number {
  const total = correct + errors;
  if (total <= 0) return 100;
  return Math.round((correct / total) * 100);
}

export function speedOf(units: number, elapsedMs: number, mode: Mode): number {
  if (units <= 0 || elapsedMs < 300) return 0;
  const minutes = elapsedMs / 60000;
  if (mode === "english") return Math.round(units / 5 / minutes);
  return Math.round(units / minutes);
}

export function formatClock(ms: number, calm = false): string {
  const total = Math.max(0, ms);
  const minutes = Math.floor(total / 60000);
  const seconds = Math.floor((total % 60000) / 1000);
  if (!calm && minutes === 0) {
    const tenths = Math.floor((total % 1000) / 100);
    return `0:${seconds.toString().padStart(2, "0")}.${tenths}`;
  }
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

export function remark(accuracy: number): string {
  if (accuracy >= 98) return "很稳。准字已经在手上了，可以再试一段稍难的。";
  if (accuracy >= 92) return "准确率不错。打错的地方放慢，看一眼编码或拼音再落指。";
  if (accuracy >= 80) return "先别追速度。看准当前这个字，对了再按下一键。";
  return "把速度放下来。手指回到基准键，一个字一个字打对。";
}

export function countChars(passage: PracticePassage): number {
  if (passage.kind === "en") return [...passage.text].length;
  return passage.tokens.length;
}
