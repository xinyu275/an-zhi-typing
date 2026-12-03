export type Mode = "english" | "wubi" | "pinyin";

export interface Token {
  display: string;
  /** 字下面的提示：五笔码、带声调的拼音，或标点对应的英文键。 */
  hint: string;
  /** 五笔码，或去掉声调的拼音（ü 写成 v）。 */
  code?: string;
  /** 能直接完成这个字的写法，例如汉字本身，或中英文标点。长的放前面。 */
  exact: string[];
  gap?: boolean;
}

export interface ConsumeResult {
  index: number;
  leftover: string;
  errorsAdded: number;
  correctKeystrokesAdded: number;
  rejectedChar: string;
}

interface ReadResult {
  kind: "complete" | "prefix" | "no";
  /** 用掉了原文里多少个字符（含声调符号）。 */
  used: number;
  /** 已经对上的编码字母数。 */
  matched: number;
}

const TONE_VOWELS: Record<string, string> = {
  ā: "a",
  á: "a",
  ǎ: "a",
  à: "a",
  ē: "e",
  é: "e",
  ě: "e",
  è: "e",
  ī: "i",
  í: "i",
  ǐ: "i",
  ì: "i",
  ō: "o",
  ó: "o",
  ǒ: "o",
  ò: "o",
  ū: "u",
  ú: "u",
  ǔ: "u",
  ù: "u",
  ǖ: "v",
  ǘ: "v",
  ǚ: "v",
  ǜ: "v",
  ü: "v",
  Ü: "v",
};

const SEPS = new Set([" ", "'", "’"]);

function matchExact(raw: string, index: number, exact: string[]): string | null {
  const ordered = [...exact].sort((a, b) => b.length - a.length);
  for (const candidate of ordered) {
    if (candidate && raw.startsWith(candidate, index)) return candidate;
  }
  return null;
}

function takeLetter(raw: string, index: number): { letter: string; size: number } | null {
  const c = raw[index];
  if (!c) return null;
  if ((c === "u" || c === "U" || c === "ü" || c === "Ü") && raw[index + 1] === ":") {
    return { letter: "v", size: 2 };
  }
  if (c in TONE_VOWELS) return { letter: TONE_VOWELS[c], size: 1 };
  const lower = c.toLowerCase();
  if (lower >= "a" && lower <= "z") return { letter: lower, size: 1 };
  return null;
}

function readWubi(raw: string, start: number, code: string): ReadResult {
  let ci = start;
  let ei = 0;
  while (ei < code.length && ci < raw.length) {
    const c = raw[ci].toLowerCase();
    if (c < "a" || c > "z") break;
    if (c !== code[ei]) return { kind: "no", used: ci - start, matched: ei };
    ci += 1;
    ei += 1;
  }
  if (ei === code.length) return { kind: "complete", used: ci - start, matched: ei };
  if (ci === raw.length) return { kind: "prefix", used: ci - start, matched: ei };
  return { kind: "no", used: ci - start, matched: ei };
}

function readPinyin(raw: string, start: number, expected: string): ReadResult {
  let ci = start;
  let ei = 0;
  while (ei < expected.length) {
    if (ci >= raw.length) return { kind: "prefix", used: ci - start, matched: ei };
    const step = takeLetter(raw, ci);
    if (!step) return { kind: "no", used: ci - start, matched: ei };
    const want = expected[ei];
    if (step.letter !== want) return { kind: "no", used: ci - start, matched: ei };
    ci += step.size;
    ei += 1;
  }
  if (ci < raw.length && raw[ci] >= "1" && raw[ci] <= "5") ci += 1;
  return { kind: "complete", used: ci - start, matched: ei };
}

function readCode(raw: string, start: number, code: string, mode: Mode): ReadResult {
  return mode === "wubi" ? readWubi(raw, start, code) : readPinyin(raw, start, code);
}

export function matchedCount(raw: string, code: string, mode: Mode): number {
  return readCode(raw, 0, code, mode).matched;
}

/**
 * 从当前字开始吃掉输入。
 * 拼音和五笔：编码按前缀核对；声调有没有都算对；直接上屏出这个汉字也算对。
 * 对不上的那一下记一次错误，并留下仍然正确的前缀。
 */
export function consumeInput(raw: string, tokens: Token[], index: number, mode: Mode): ConsumeResult {
  if (index >= tokens.length) {
    return { index, leftover: "", errorsAdded: 0, correctKeystrokesAdded: 0, rejectedChar: "" };
  }

  let i = 0;
  let idx = index;
  let errorsAdded = 0;
  let correctKeystrokesAdded = 0;
  let rejectedChar = "";

  while (i < raw.length && idx < tokens.length) {
    const token = tokens[idx];
    const separatorBetweenCodes =
      (mode === "pinyin" || mode === "wubi") &&
      SEPS.has(raw[i]) &&
      !(token.exact.includes(raw[i]) && !token.code);
    if (separatorBetweenCodes) {
      i += 1;
      continue;
    }

    const exact = matchExact(raw, i, token.exact);
    if (exact) {
      i += exact.length;
      correctKeystrokesAdded += token.code ? token.code.length : exact.length;
      idx += 1;
      continue;
    }

    if (token.code) {
      const read = readCode(raw, i, token.code, mode);
      if (read.kind === "complete") {
        i += read.used;
        correctKeystrokesAdded += token.code.length;
        idx += 1;
        continue;
      }
      if (read.kind === "prefix") {
        return {
          index: idx,
          leftover: raw.slice(i, i + read.used),
          errorsAdded,
          correctKeystrokesAdded,
          rejectedChar,
        };
      }
      errorsAdded += 1;
      rejectedChar = raw[i] ?? "";
      return {
        index: idx,
        leftover: raw.slice(i, i + read.used),
        errorsAdded,
        correctKeystrokesAdded,
        rejectedChar,
      };
    }

    errorsAdded += 1;
    rejectedChar = raw[i] ?? "";
    return { index: idx, leftover: "", errorsAdded, correctKeystrokesAdded, rejectedChar };
  }

  return { index: idx, leftover: "", errorsAdded, correctKeystrokesAdded, rejectedChar };
}
