import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import type { Difficulty } from "../types";
import { consumeInput, matchedCount, type Mode } from "../lib/match";
import {
  accuracyOf,
  codeNote,
  countChars,
  formatClock,
  passagesFor,
  remark,
  speedOf,
  speedUnit,
  toTokens,
  type PracticePassage,
} from "../lib/passage";

const MODES: { id: Mode; label: string; note: string }[] = [
  {
    id: "english",
    label: "英文打字",
    note: "照着英文打，大小写和标点都要一致。",
  },
  {
    id: "wubi",
    label: "五笔打字",
    note: "看汉字，打字下面的五笔 86 码。初级是一级简码，中级是日常简码，高级是全码。",
  },
  {
    id: "pinyin",
    label: "中文打字",
    note: "看汉字，打拼音。声调可打可不打；输入法上屏出这个字也算对。",
  },
];

const DIFFS: { id: Difficulty; label: string; note: string }[] = [
  { id: "beginner", label: "初级", note: "短词和单字，先把手指放稳。" },
  { id: "intermediate", label: "中级", note: "完整的句子。" },
  { id: "advanced", label: "高级", note: "更长的段落。英文含标点和大小写，五笔打全码。" },
];

export function Practice() {
  const [mode, setMode] = useState<Mode>("pinyin");
  const [difficulty, setDifficulty] = useState<Difficulty>("beginner");
  const [passageId, setPassageId] = useState<string | null>(null);
  const [showPy, setShowPy] = useState(true);

  const list = passagesFor(mode, difficulty);
  const passage = list.find((item) => item.id === passageId) ?? list[0];

  function chooseMode(next: Mode) {
    setMode(next);
    setPassageId(null);
    setShowPy(true);
  }

  function chooseDifficulty(next: Difficulty) {
    setDifficulty(next);
    setPassageId(null);
    setShowPy(next !== "advanced");
  }

  function choosePassage(id: string) {
    setPassageId(id);
  }

  function nextPassage() {
    const index = list.findIndex((item) => item.id === passage.id);
    const following = list[(index + 1) % list.length];
    setPassageId(following.id);
  }

  const modeCopy = MODES.find((item) => item.id === mode) ?? MODES[0];
  const diffCopy = DIFFS.find((item) => item.id === difficulty) ?? DIFFS[0];

  return (
    <div className="practice">
      <div className="switch-row">
        <div className="seg" role="tablist" aria-label="练习种类">
          {MODES.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={item.id === mode}
              className={item.id === mode ? "seg-btn on" : "seg-btn"}
              onClick={() => chooseMode(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
        <div className="seg" role="tablist" aria-label="难度">
          {DIFFS.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={item.id === difficulty}
              className={item.id === difficulty ? "seg-btn on" : "seg-btn"}
              onClick={() => chooseDifficulty(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>
      <p className="lede">
        {modeCopy.note}
        {diffCopy.note}
      </p>

      <div className="chips" role="tablist" aria-label="这一档的段落">
        {list.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={item.id === passage.id}
            className={item.id === passage.id ? "chip on" : "chip"}
            onClick={() => choosePassage(item.id)}
          >
            {item.title}
          </button>
        ))}
      </div>

      <Session
        key={`${mode}:${passage.id}`}
        passage={passage}
        mode={mode}
        showPy={showPy}
        onTogglePy={() => setShowPy((value) => !value)}
        onNext={nextPassage}
      />
    </div>
  );
}

function Session({
  passage,
  mode,
  showPy,
  onTogglePy,
  onNext,
}: {
  passage: PracticePassage;
  mode: Mode;
  showPy: boolean;
  onTogglePy: () => void;
  onNext: () => void;
}) {
  const tokens = useMemo(() => toTokens(passage, mode), [passage, mode]);
  const inputRef = useRef<HTMLInputElement>(null);
  const indexRef = useRef(0);
  const tokensRef = useRef(tokens);
  tokensRef.current = tokens;
  const modeRef = useRef(mode);
  modeRef.current = mode;
  const pendingRaw = useRef<string | null>(null);
  const leftoverRef = useRef("");
  const startedRef = useRef<number | null>(null);
  const composing = useRef(false);

  const [index, setIndex] = useState(0);
  const [errors, setErrors] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [leftover, setLeftover] = useState("");
  const [preview, setPreview] = useState("");
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [finishedAt, setFinishedAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [rejected, setRejected] = useState("");
  const [badTick, setBadTick] = useState(0);
  const [badOn, setBadOn] = useState(false);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!startedAt || finishedAt) return;
    const id = window.setInterval(() => setNow(Date.now()), 200);
    return () => window.clearInterval(id);
  }, [startedAt, finishedAt]);

  useEffect(() => {
    if (!badTick) return;
    setBadOn(true);
    const id = window.setTimeout(() => setBadOn(false), 420);
    return () => window.clearTimeout(id);
  }, [badTick]);

  useEffect(() => {
    document.getElementById("caret")?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [index]);

  function markStart() {
    if (startedRef.current != null) return;
    const t = Date.now();
    startedRef.current = t;
    setStartedAt(t);
  }

  function apply(raw: string) {
    if (pendingRaw.current !== null) {
      const pending = pendingRaw.current;
      pendingRaw.current = null;
      if (raw === pending || raw === leftoverRef.current) return;
    }
    const tokensNow = tokensRef.current;
    const at = indexRef.current;
    if (at >= tokensNow.length) {
      if (inputRef.current && inputRef.current.value !== "") inputRef.current.value = "";
      return;
    }
    const result = consumeInput(raw, tokensNow, at, modeRef.current);
    if (result.errorsAdded > 0) {
      setErrors((n) => n + result.errorsAdded);
      setRejected(result.rejectedChar);
      setBadTick((n) => n + 1);
    }
    if (result.correctKeystrokesAdded) setCorrect((n) => n + result.correctKeystrokesAdded);
    if (result.index !== at) {
      indexRef.current = result.index;
      setIndex(result.index);
    }
    leftoverRef.current = result.leftover;
    setLeftover(result.leftover);
    if (result.index > at || result.errorsAdded > 0 || result.leftover) markStart();
    if (result.index >= tokensNow.length) {
      setFinishedAt((prev) => prev ?? Date.now());
      setNow(Date.now());
    }
    const el = inputRef.current;
    if (el && el.value !== result.leftover) {
      pendingRaw.current = raw;
      el.value = result.leftover;
    }
  }

  function undo() {
    if (indexRef.current <= 0) return;
    const token = tokensRef.current[indexRef.current - 1];
    const giveBack = token.code ? token.code.length : Math.max(1, token.exact[0]?.length ?? 1);
    indexRef.current -= 1;
    setIndex(indexRef.current);
    setCorrect((n) => Math.max(0, n - giveBack));
    setFinishedAt(null);
    setNow(Date.now());
    leftoverRef.current = "";
    setLeftover("");
    if (inputRef.current) inputRef.current.value = "";
  }

  function restart() {
    indexRef.current = 0;
    leftoverRef.current = "";
    startedRef.current = null;
    pendingRaw.current = null;
    setIndex(0);
    setErrors(0);
    setCorrect(0);
    setLeftover("");
    setPreview("");
    setStartedAt(null);
    setFinishedAt(null);
    setRejected("");
    setBadOn(false);
    if (inputRef.current) inputRef.current.value = "";
    inputRef.current?.focus();
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing || composing.current) return;
    if (event.key === "Escape") {
      event.preventDefault();
      restart();
      return;
    }
    if (event.key === "Enter") event.preventDefault();
    if (event.key === "Backspace" && event.currentTarget.value === "") {
      event.preventDefault();
      undo();
    }
  }

  const finished = index >= tokens.length && tokens.length > 0;
  const elapsed = !startedAt ? 0 : (finishedAt ?? now) - startedAt;
  const units = index;
  const speed = speedOf(units, elapsed, mode);
  const accuracy = accuracyOf(correct, errors);
  const note = codeNote(passage, mode);
  const current = tokens[index];
  const shown = preview || leftover;
  const matched = current?.code ? matchedCount(shown, current.code, mode) : 0;
  const inputLabel = mode === "english" ? "输入英文" : mode === "wubi" ? "输入五笔编码" : "输入拼音";

  function focusCatcher(event: PointerEvent) {
    const target = event.target as HTMLElement;
    if (target.closest("button, a, input, textarea, label")) return;
    inputRef.current?.focus();
  }

  return (
    <section className="sheet" onPointerDown={focusCatcher}>
      <div className="sheet-inner">
        <div className="sheet-head">
          <div>
            <h1>{passage.title}</h1>
            <p className="blurb">{passage.blurb}</p>
          </div>
          <p className="count">
            {units}
            <span> / {countChars(passage)}</span>
          </p>
        </div>

        <div className="progress" aria-hidden="true">
          <span style={{ width: `${tokens.length ? (index / tokens.length) * 100 : 0}%` }} />
        </div>

        <div className="tool-row">
          {note ? <span className="pill">{note}</span> : <span />}
          {mode === "pinyin" ? (
            <button type="button" className="text-btn" aria-pressed={showPy} onClick={onTogglePy}>
              {showPy ? "隐藏拼音" : "显示拼音"}
            </button>
          ) : null}
        </div>

        {passage.kind === "en" ? (
          <p className="en-line" lang="en" aria-label="练习文本">
            {tokens.map((token, i) => {
              const state = i < index ? "done" : i === index ? "current" : "wait";
              const space = token.display === " ";
              return (
                <span
                  key={i}
                  id={i === index ? "caret" : undefined}
                  className={`${state}${space ? " space" : ""}${i === index && badOn ? " bad" : ""}`}
                >
                  {space ? "\u00a0" : token.display}
                </span>
              );
            })}
          </p>
        ) : (
          <div className="zh-line" aria-label="练习文本">
            {tokens.map((token, i) => {
              const state = i < index ? "done" : i === index ? "current" : "wait";
              const showHint = token.code ? (mode === "wubi" ? true : showPy) : Boolean(token.hint);
              return (
                <span
                  key={i}
                  id={i === index ? "caret" : undefined}
                  className={`cell ${state}${token.gap ? " gap" : ""}${!token.code ? " punct" : ""}${i === index && badOn ? " bad" : ""}`}
                >
                  <span className="glyph">{token.display}</span>
                  <span className="hint">{showHint ? token.hint : ""}</span>
                </span>
              );
            })}
          </div>
        )}

        <div className="live">
          <label htmlFor="catcher">{inputLabel}</label>
          <div className="live-box">
            <input
              id="catcher"
              ref={inputRef}
              className="catcher"
              autoCapitalize="none"
              autoCorrect="off"
              autoComplete="off"
              spellCheck={false}
              inputMode="text"
              lang={mode === "english" ? "en" : "zh-CN"}
              placeholder={finished ? "这一段打完了" : "点这里开始"}
              aria-describedby="live-help"
              onKeyDown={onKeyDown}
              onCompositionStart={() => {
                composing.current = true;
              }}
              onCompositionEnd={(event) => {
                composing.current = false;
                setPreview("");
                apply(event.currentTarget.value);
              }}
              onInput={(event) => {
                const native = event.nativeEvent as InputEvent;
                if (composing.current || native.isComposing) {
                  setPreview(event.currentTarget.value);
                  return;
                }
                setPreview("");
                apply(event.currentTarget.value);
              }}
            />
          </div>
          <p id="live-help" className="live-help">
            {current?.code ? (
              <span className="ghost" aria-hidden="true">
                当前 <span className="hit">{current.code.slice(0, matched)}</span>
                <span className="rest">{current.code.slice(matched)}</span>
              </span>
            ) : null}
            {badOn && rejected ? (
              <span className="miss">没接住「{rejected}」</span>
            ) : (
              <span>{current?.code ? " · " : ""}退格可以回退，Esc 重新开始</span>
            )}
          </p>
        </div>

        <dl className="stats">
          <div>
            <dt>时间</dt>
            <dd>{formatClock(elapsed)}</dd>
          </div>
          <div>
            <dt>速度</dt>
            <dd>
              {speed}
              <small>{speedUnit(mode)}</small>
            </dd>
          </div>
          <div>
            <dt>准确率</dt>
            <dd>
              {startedAt ? accuracy : 100}
              <small>%</small>
            </dd>
          </div>
          <div>
            <dt>错误</dt>
            <dd className={errors ? "err" : ""}>{errors}</dd>
          </div>
        </dl>

        {finished ? (
          <div className="results" role="status">
            <p className="results-kicker">这段打完了</p>
            <p className="results-acc">
              {accuracy}
              <small>% 准确</small>
            </p>
            <p className="results-line">
              用时 {formatClock(elapsed)} · {speed} {speedUnit(mode)} · 错 {errors} 下
            </p>
            <p className="results-note">{remark(accuracy)}</p>
            <div className="actions">
              <button type="button" className="btn primary" onClick={restart}>
                再练一次
              </button>
              <button type="button" className="btn" onClick={onNext}>
                下一段
              </button>
            </div>
          </div>
        ) : (
          <div className="actions">
            <button type="button" className="btn" onClick={restart}>
              重新开始
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
