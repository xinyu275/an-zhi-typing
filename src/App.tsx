import { useState } from "react";
import { Learn } from "./components/Learn";
import { Practice } from "./components/Practice";

type View = "practice" | "learn";

export function App() {
  const [view, setView] = useState<View>("practice");

  return (
    <div className="app">
      <header className="top">
        <div className="brand">
          <span className="seal" aria-hidden="true">
            安
          </span>
          <div>
            <p className="brand-name">安指</p>
            <p className="brand-tag">把字打准</p>
          </div>
        </div>
        <nav className="top-nav" aria-label="页面">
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
            新手入门
          </button>
        </nav>
      </header>
      <main>{view === "practice" ? <Practice /> : <Learn onStart={() => setView("practice")} />}</main>
      <footer className="foot">
        <p>练习只在这台浏览器里进行，不会上传。五笔是王码 86 版常用字。</p>
      </footer>
    </div>
  );
}
