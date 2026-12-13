import { useEffect, useState } from "react";
import { Learn } from "./components/Learn";
import { Practice } from "./components/Practice";
import { AUDIENCES, loadAudience, saveAudience, type Audience } from "./lib/audience";

type View = "practice" | "learn";

export function App() {
  const [view, setView] = useState<View>("practice");
  const [audience, setAudience] = useState<Audience | null>(() => loadAudience());
  const [picking, setPicking] = useState(false);
  const showGate = audience == null || picking;
  const current = AUDIENCES.find((item) => item.id === audience);

  useEffect(() => {
    if (showGate || !audience) delete document.body.dataset.audience;
    else document.body.dataset.audience = audience;
  }, [audience, showGate]);

  function pick(next: Audience) {
    saveAudience(next);
    setAudience(next);
    setPicking(false);
    setView("practice");
  }

  return (
    <div className="app">
      <header className="top">
        <p className="brand-name">安指</p>
        {showGate ? null : (
          <nav className="top-nav" aria-label="页面">
            <button type="button" className="nav" aria-label={`重新选择，当前是${current?.label ?? ""}`} onClick={() => setPicking(true)}>
              {current?.label}
            </button>
            <button
              type="button"
              className={view === "practice" ? "nav on" : "nav"}
              aria-current={view === "practice" ? "page" : undefined}
              onClick={() => setView("practice")}
            >
              练习
            </button>
            <button
              type="button"
              className={view === "learn" ? "nav on" : "nav"}
              aria-current={view === "learn" ? "page" : undefined}
              onClick={() => setView("learn")}
            >
              入门
            </button>
          </nav>
        )}
      </header>
      <main>
        {showGate ? (
          <Gate onPick={pick} />
        ) : view === "practice" ? (
          <Practice audience={audience} />
        ) : (
          <Learn onStart={() => setView("practice")} />
        )}
      </main>
      <footer className="foot">
        <p>练习只在这台浏览器里进行，不会上传。五笔是王码 86 版常用字。</p>
      </footer>
    </div>
  );
}

function Gate({ onPick }: { onPick: (audience: Audience) => void }) {
  return (
    <section className="gate">
      <h1>先选一个</h1>
      <p className="gate-lead">这次打开会记住。</p>
      <div className="gate-choices">
        {AUDIENCES.map((item) => (
          <button key={item.id} type="button" className="gate-choice" onClick={() => onPick(item.id)}>
            <b>{item.label}</b>
            <span>{item.note}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
