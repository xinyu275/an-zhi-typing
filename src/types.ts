export type Difficulty = "beginner" | "intermediate" | "advanced";

export type ZhMode = "wubi" | "pinyin";

export interface DictEntry {
  ch: string;
  /** 词表里的默认读音，带声调符号；轻声不加调号。 */
  py: string;
  /** 无声调音节，ü 写成 v。 */
  base: string;
  /** 最短的五笔 86 码，也就是平时打的简码。没有更短的码时与全码相同。 */
  short: string;
  /** 五笔 86 全码。 */
  full: string;
}

export interface ZhPiece {
  ch: string;
  py: string;
  base: string;
  /** 词与词之间留一点空隙，这个空隙不用打。 */
  gap?: boolean;
}

export interface ZhPassage {
  id: string;
  title: string;
  blurb: string;
  difficulty: Difficulty;
  modes: ZhMode[];
  tokens: ZhPiece[];
}

export interface EnPassage {
  id: string;
  title: string;
  blurb: string;
  difficulty: Difficulty;
  text: string;
}
