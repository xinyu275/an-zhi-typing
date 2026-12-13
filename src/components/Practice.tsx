import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import type { Difficulty } from "../types";
import { easyMinutes, passagesForAudience, resolveDifficulty, type Audience } from "../lib/audience";
import { consumeInput, matchedCount, type Mode } from "../lib/match";
import {
  accuracyOf,
  codeNote,
  countChars,
  formatClock,
  speedOf,
  speedUnit,
  toTokens,
  type PracticePassage,
} from "../lib/passage";

const MODES: { id: Mode; label: string }[] = [
  { id: "english", label: "英文" },
  { id: "wubi", label: "五笔" },
  { id: "pinyin", label: "中文" },
];

const DIFFS: { id: Difficulty; label: string }[] = [
  { id: "beginner", label: "初级" },
  { id: "intermediate", label: "中级" },
  { id: "advanced", label: "高级" },
];

export function Practice({ audience }: { audience: Audience }) {
  const [mode, setMode] = useState<Mode>("pinyin");
  const [difficulty, setDifficulty] = useState<Difficulty>(() =>
    resolveDifficulty(audience, "pinyin", audience === "elder" ? "intermediate" : "beginner"),
  );
  const [passageId, setPassageId] = useState<string | null>(null);
  const [showPy, setShowPy] = useState(true);

  useEffect(() => {
    const next = resolveDifficulty(audience, mode, difficulty);
    setDifficulty(next);
    setShowPy(next !== "advanced");
    setPassageId(null);
    // 只在换人时重算。难度和文种的切换走下面的选择函数。
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [audience]);

  const level = resolveDifficulty(audience, mode, difficulty);
  const list = passagesForAudience(audience, mode, difficulty);
  const passage = list.find((item) => item.id === passageId) ?? list[0];

  function chooseMode(next: Mode) {
    setMode(next);
    setDifficulty((current) => resolveDifficulty(audience, next, current));
    setPassageId(null);
    setShowPy(true);
  }

  function chooseDifficulty(next: Difficulty) {
    const resolved = resolveDifficulty(audience, mode, next);
    if (resolved !== next) return;
    setDifficulty(resolved);
    setPassageId(null);
    setShowPy(resolved !== "advanced");
  }

  function choosePassage(id: string) {
    setPassageId(id);
  }

  function nextPassage() {
    const index = list.findIndex((item) => item.id === passage.id);
    const following = list[(index + 1) % list.length];
    setPassageId(following.id);
  }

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
              aria-selected={item.id === level}
              className={item.id === level ? "seg-btn on" : "seg-btn"}
              disabled={resolveDifficulty(audience, mode, item.id) !== item.id}
              onClick={() => chooseDifficulty(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <label className="passage-pick">
        篇幅
        <select
          id="passage"
          aria-label="篇幅"
          value={passage.id}
          onChange={(event) => choosePassage(event.target.value)}
        >
          {list.map((item) => (
            <option key={item.id} value={item.id}>
              {item.title}
            </option>
          ))}
        </select>
      </label>

      <Session
        key={`${audience}:${mode}:${passage.id}`}
        passage={passage}
        mode={mode}
        audience={audience}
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
  audience,
  showPy,
  onTogglePy,
  onNext,
}: {
  passage: PracticePassage;
  mode: Mode;
  audience: Audience;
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
    if (audience === "child" || !startedAt || finishedAt) return;
    const id = window.setInterval(() => setNow(Date.now()), 200);
    return () => window.clearInterval(id);
  }, [audience, startedAt, finishedAt]);

  useEffect(() => {
    if (!badTick) return;
    setBadOn(true);
    const id = window.setTimeout(() => setBadOn(false), 420);
    return () => window.clearTimeout(id);
  }, [badTick]);

  const viewRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const view = viewRef.current;
    const caret = view?.querySelector("#caret");
    if (!view || !(caret instanceof HTMLElement)) return;
    const caretRect = caret.getBoundingClientRect();
    const viewRect = view.getBoundingClientRect();
    if (caretRect.top < viewRect.top) {
      view.scrollTop -= viewRect.top - caretRect.top;
    } else if (caretRect.bottom > viewRect.bottom) {
      view.scrollTop += caretRect.bottom - viewRect.bottom;
    }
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

        <div className="passage-view" ref={viewRef}>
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
        </div>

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

        <dl className={audience === "child" ? "stats stats-focus" : "stats"}>
          {audience === "child" ? null : (
            <>
              <div>
                <dt>时间</dt>
                <dd>{formatClock(elapsed, audience === "elder")}</dd>
              </div>
              <div>
                <dt>速度</dt>
                <dd>
                  {speed}
                  <small>{speedUnit(mode)}</small>
                </dd>
              </div>
            </>
          )}
          <div>
            <dt>准确率</dt>
            <dd>
              {startedAt ? accuracy : 100}
              <small>%</small>
            </dd>
          </div>
          <div>
            <dt>错误</dt>
            <dd className={errors && audience !== "elder" ? "err" : ""}>{errors}</dd>
          </div>
        </dl>
        {audience === "elder" ? (
          <p className="pace-note">大约 {easyMinutes(countChars(passage), mode)} 分钟，不限时</p>
        ) : null}

        <div className="actions">
          <button type="button" className="btn" onClick={restart}>
            重新开始
          </button>
          {finished ? (
            <button type="button" className="btn" onClick={onNext}>
              下一段
            </button>
          ) : null}
        </div>
      </div>
    </section>
  );
}
