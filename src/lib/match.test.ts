import assert from "node:assert/strict";
import { dictByChar, dictionary, zhPassages } from "../data/content";
import { consumeInput, type Token } from "./match";
import { easyMinutes, isTiny, passagesForAudience, resolveDifficulty } from "./audience";
import { formatClock, passagesFor, speedOf, toTokens } from "./passage";

function zh(chars: { display: string; code: string }[]): Token[] {
  return chars.map((item) => ({
    display: item.display,
    hint: item.code,
    code: item.code,
    exact: [item.display],
  }));
}

const woShi = zh([
  { display: "我", code: "wo" },
  { display: "是", code: "shi" },
]);

function typed(raw: string, tokens: Token[], mode: "english" | "wubi" | "pinyin" = "pinyin") {
  return consumeInput(raw, tokens, 0, mode);
}

assert.deepEqual(typed("woshi", woShi).index, 2);
assert.equal(typed("wo shi", woShi).index, 2);
assert.equal(typed("wo'shi", woShi).index, 2);
assert.equal(typed("zh", zh([{ display: "中", code: "zhong" }])).leftover, "zh");
assert.equal(typed("zh", zh([{ display: "中", code: "zhong" }])).index, 0);

const bad = typed("zong", zh([{ display: "中", code: "zhong" }]));
assert.equal(bad.errorsAdded, 1);
assert.equal(bad.leftover, "z");
assert.equal(bad.index, 0);

assert.equal(typed("zhōng", zh([{ display: "中", code: "zhong" }])).index, 1);
assert.equal(typed("zhong1", zh([{ display: "中", code: "zhong" }])).index, 1);
assert.equal(typed("zhong4", zh([{ display: "中", code: "zhong" }])).index, 1);
assert.equal(typed("我是", woShi).index, 2);
assert.equal(typed("我", woShi).index, 1);

const nv = zh([{ display: "女", code: "nv" }]);
assert.equal(typed("nv", nv).index, 1);
assert.equal(typed("nü", nv).index, 1);
assert.equal(typed("nǚ", nv).index, 1);
assert.equal(typed("nu:", nv).index, 1);
const nu = typed("nu", nv);
assert.equal(nu.index, 0);
assert.equal(nu.errorsAdded, 1);
assert.equal(nu.leftover, "n");

assert.equal(typed("zhaoji", zh([
  { display: "着", code: "zhao" },
  { display: "急", code: "ji" },
])).index, 2);

assert.equal(typed("yīdiǎn", zh([
  { display: "一", code: "yi" },
  { display: "点", code: "dian" },
])).index, 2);

const comma = [{ display: "，", hint: ",", exact: ["，", ","] }];
assert.equal(consumeInput(",", comma, 0, "pinyin").index, 1);
assert.equal(consumeInput("，", comma, 0, "pinyin").index, 1);

const wo = zh([{ display: "我", code: "q" }]);
assert.equal(consumeInput("q", wo, 0, "wubi").index, 1);
assert.equal(consumeInput("Q", wo, 0, "wubi").index, 1);
const full = zh([{ display: "我", code: "trnt" }]);
assert.equal(consumeInput("trnt", full, 0, "wubi").index, 1);
assert.equal(consumeInput("tr", full, 0, "wubi").leftover, "tr");
const wrong = consumeInput("x", wo, 0, "wubi");
assert.equal(wrong.errorsAdded, 1);
assert.equal(wrong.leftover, "");

const hello: Token[] = [..."Hello"].map((ch) => ({ display: ch, hint: "", exact: [ch] }));
assert.equal(consumeInput("Hello", hello, 0, "english").index, 5);
const miss = consumeInput("h", hello, 0, "english");
assert.equal(miss.errorsAdded, 1);
assert.equal(miss.index, 0);
assert.equal(consumeInput("Hel", hello, 0, "english").index, 3);

const sentence = "don't";
const apostrophe: Token[] = [...sentence].map((ch) => ({
  display: ch,
  hint: "",
  exact: ch === "'" ? ["'", "’"] : [ch],
}));
assert.equal(consumeInput("don’t", apostrophe, 0, "english").index, sentence.length);

const level1: Record<string, string> = {
  一: "g", 地: "f", 在: "d", 要: "s", 工: "a",
  上: "h", 是: "j", 中: "k", 国: "l", 同: "m",
  和: "t", 的: "r", 有: "e", 人: "w", 我: "q",
  主: "y", 产: "u", 不: "i", 为: "o", 这: "p",
  民: "n", 了: "b", 发: "v", 以: "c", 经: "x",
};
for (const [ch, code] of Object.entries(level1)) {
  assert.equal(dictByChar[ch]?.short, code, ch);
  assert.ok(dictByChar[ch].full.length >= code.length);
}
assert.equal(dictByChar["发"].full, "ntcy");
assert.equal(dictByChar["为"].full, "ylyi");
assert.equal(dictByChar["以"].full, "nywy");
assert.ok(dictionary.length >= 80);

for (const passage of zhPassages) {
  for (const piece of passage.tokens) {
    if (!piece.base) continue;
    assert.ok(dictByChar[piece.ch], piece.ch);
    assert.equal(dictByChar[piece.ch].base.length > 0, true);
  }
  if (passage.id.startsWith("wb-b-")) {
    const tokens = toTokens({ ...passage, kind: "zh" }, "wubi");
    for (const token of tokens) {
      if (token.code) assert.equal(token.code.length, 1, passage.id + token.display);
    }
  }
}

const advanced = passagesFor("wubi", "advanced")[0];
const advancedTokens = toTokens(advanced, "wubi");
const firstCode = advancedTokens.find((token) => token.code);
assert.ok(firstCode?.code && firstCode.code.length >= 3);

for (const mode of ["english", "wubi", "pinyin"] as const) {
  for (const difficulty of ["beginner", "intermediate", "advanced"] as const) {
    assert.equal(passagesFor(mode, difficulty).length, 20, `${mode} ${difficulty}`);
  }
}
const midTitles = passagesFor("pinyin", "intermediate").map((item) => item.title);
for (const title of ["乌鸦喝水", "司马光", "守株待兔"]) {
  assert.ok(midTitles.includes(title), title);
}
assert.deepEqual(
  passagesFor("wubi", "intermediate").map((item) => item.title),
  midTitles,
);
const advTitles = passagesFor("pinyin", "advanced").map((item) => item.title);
assert.ok(advTitles.some((title) => title.startsWith("三字经")));
assert.ok(advTitles.some((title) => title.startsWith("百家姓")));
assert.ok(advTitles.some((title) => title.startsWith("论语")));
assert.ok(advTitles.some((title) => title.startsWith("弟子规")));
assert.deepEqual(
  passagesFor("wubi", "advanced").map((item) => item.title),
  advTitles,
);
assert.equal(passagesFor("english", "intermediate").length, 20);
assert.equal(passagesFor("wubi", "beginner").length, 20);

const wholePiece = new Set(["乌鸦喝水", "诗经·关雎", "诫子书·静以修身"]);
function counted(passage: ReturnType<typeof passagesFor>[number]) {
  if (passage.kind === "en") return (passage.text.match(/[A-Za-z]/g) ?? []).length;
  return passage.tokens.filter((token) => /[\u3400-\u9fff]/.test(token.ch)).length;
}
for (const mode of ["english", "wubi", "pinyin"] as const) {
  for (const difficulty of ["intermediate", "advanced"] as const) {
    for (const passage of passagesFor(mode, difficulty)) {
      if (wholePiece.has(passage.title)) continue;
      if (mode === "english") {
        assert.equal(passage.kind, "en");
        assert.ok([...passage.text].length >= 300, `${passage.title} ${passage.text.length}`);
      }
      assert.ok(counted(passage) >= (mode === "english" ? 300 : 100), `${passage.title} ${counted(passage)}`);
    }
  }
}
const crow = passagesFor("pinyin", "intermediate").find((item) => item.title === "乌鸦喝水");
const dove = passagesFor("pinyin", "advanced").find((item) => item.title === "诗经·关雎");
const letter = passagesFor("pinyin", "advanced").find((item) => item.title === "诫子书·静以修身");
assert.equal(crow?.kind === "zh" && crow.tokens.at(-2)?.ch, "了");
assert.equal(dove?.kind === "zh" && dove.tokens.at(-2)?.ch, "之");
assert.equal(letter?.kind === "zh" && letter.tokens.at(-2)?.ch, "及");

const lunyu = passagesFor("pinyin", "advanced").find((item) => item.title === "论语·学而");
if (!lunyu) throw new Error("missing lunyu");
const lunyuTokens = toTokens(lunyu, "pinyin");
assert.equal(lunyuTokens.find((token) => token.display === "说")?.code, "yue");
assert.equal(lunyuTokens.find((token) => token.display === "乐")?.code, "le");
const san = passagesFor("pinyin", "advanced").find((item) => item.title === "三字经·人之初");
if (!san) throw new Error("missing sanzijing");
assert.equal(toTokens(san, "pinyin").find((token) => token.display === "处")?.hint, "chǔ");
assert.equal(toTokens(advanced, "wubi")[0].display, "人");
assert.equal(toTokens(advanced, "wubi")[0].code, dictByChar["人"].full);

assert.equal(formatClock(400), "0:00.4");
assert.equal(formatClock(12500), "0:12.5");
assert.equal(formatClock(12500, true), "0:12");
assert.equal(formatClock(65000), "1:05");
assert.equal(resolveDifficulty("child", "english", "advanced"), "beginner");
assert.equal(resolveDifficulty("adult", "wubi", "advanced"), "advanced");
assert.equal(resolveDifficulty("elder", "pinyin", "beginner"), "intermediate");
assert.equal(resolveDifficulty("elder", "english", "advanced"), "advanced");
for (const mode of ["english", "wubi", "pinyin"] as const) {
  for (const passage of passagesFor(mode, "beginner")) assert.equal(isTiny(passage), true, passage.title);
  for (const difficulty of ["intermediate", "advanced"] as const) {
    for (const passage of passagesFor(mode, difficulty)) assert.equal(isTiny(passage), false, passage.title);
  }
  assert.deepEqual(
    passagesForAudience("child", mode, "advanced").map((item) => item.id),
    passagesFor(mode, "beginner").map((item) => item.id),
  );
  assert.deepEqual(
    passagesForAudience("adult", mode, "intermediate").map((item) => item.id),
    passagesFor(mode, "intermediate").map((item) => item.id),
  );
  assert.deepEqual(
    passagesForAudience("elder", mode, "beginner").map((item) => item.id),
    passagesFor(mode, "intermediate").map((item) => item.id),
  );
  assert.deepEqual(
    passagesForAudience("elder", mode, "advanced").map((item) => item.id),
    passagesFor(mode, "advanced").map((item) => item.id),
  );
}
assert.equal(easyMinutes(150, "pinyin"), 10);
assert.equal(easyMinutes(500, "english"), 10);
assert.equal(speedOf(25, 60000, "english"), 5);
assert.equal(speedOf(10, 60000, "pinyin"), 10);
assert.equal(speedOf(5, 100, "wubi"), 0);
assert.ok(speedOf(5, 800, "pinyin") > 0);

console.log(`match ok, dictionary ${dictionary.length}`);
