import { useMemo, useState } from "react";
import { dictByChar, dictionary } from "../data/content";
import { KeyboardDiagram, PostureFigure } from "./Figures";

const EXAMPLES = ["中", "国", "我", "发", "为", "以"];

export function Learn({ onStart }: { onStart: () => void }) {
  const [query, setQuery] = useState("");
  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return dictionary;
    return dictionary.filter((entry) => {
      return (
        entry.ch.includes(query.trim()) ||
        entry.py.toLowerCase().includes(q) ||
        entry.base.includes(q) ||
        entry.short.includes(q) ||
        entry.full.includes(q)
      );
    });
  }, [query]);

  return (
    <article className="learn">
      <header className="learn-hero">
        <h1>新手入门</h1>
        <p>
          先把坐姿和手指放对，再开打。打字先求准，速度是准了以后自己来的。下面两节都是可以照着做的，不是空话。
        </p>
        <nav className="jump" aria-label="入门小节">
          <a href="#posture">坐姿</a>
          <a href="#fingers">指法</a>
          <a href="#codes">五笔码表</a>
        </nav>
      </header>

      <section id="posture" className="block">
        <h2>坐姿</h2>
        <p className="block-lead">椅子拉近一点，人坐到椅面后部。四个地方看一眼就够：屏幕、手腕、腰背、脚。</p>
        <PostureFigure />
        <div className="tips">
          <article>
            <h3>屏幕</h3>
            <p>离眼睛大约一臂，50 到 70 厘米。屏幕上沿和眼睛齐平，或者略低一点，视线轻轻往下，不要仰着看。</p>
          </article>
          <article>
            <h3>手腕</h3>
            <p>前臂和手背保持一条直线，手悬在键盘上方。不要把腕子压在桌沿上，也不要向上折着打。</p>
          </article>
          <article>
            <h3>腰背</h3>
            <p>腰靠住椅背，肩膀放松垂下来。背可以直，但不要绷硬，也不要塌下去够键盘。</p>
          </article>
          <article>
            <h3>双脚</h3>
            <p>两脚平放在地上，膝盖大约成直角。不要盘腿，也不要只踮着脚尖。脚不稳，肩就会跟着紧。</p>
          </article>
        </div>
        <h3 className="sub">四个常见毛病</h3>
        <ul className="plain">
          <li>手腕压在桌沿上，打一会儿就酸。</li>
          <li>低头找键，眼睛离开了屏幕。</li>
          <li>肩膀端着，脖子跟着紧。</li>
          <li>只用两根食指戳，其他手指悬空。</li>
        </ul>
      </section>

      <section id="fingers" className="block">
        <h2>指法</h2>
        <p className="block-lead">
          八个手指放在基准键上：左手 A S D F，右手 J K L 和分号。F 和 J 上有凸起，不用看也能摸回来。两个拇指负责空格。
        </p>
        <KeyboardDiagram />
        <div className="table-wrap">
          <table className="finger-table">
            <thead>
              <tr>
                <th>手指</th>
                <th>基准键</th>
                <th>还负责</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>左小指</td>
                <td>A</td>
                <td>Q、Z，以及 1</td>
              </tr>
              <tr>
                <td>左无名指</td>
                <td>S</td>
                <td>W、X，以及 2</td>
              </tr>
              <tr>
                <td>左中指</td>
                <td>D</td>
                <td>E、C，以及 3</td>
              </tr>
              <tr>
                <td>左食指</td>
                <td>F</td>
                <td>R、T、G、V、B，以及 4、5</td>
              </tr>
              <tr>
                <td>右食指</td>
                <td>J</td>
                <td>Y、U、H、N、M，以及 6、7</td>
              </tr>
              <tr>
                <td>右中指</td>
                <td>K</td>
                <td>I 和逗号，以及 8</td>
              </tr>
              <tr>
                <td>右无名指</td>
                <td>L</td>
                <td>O 和句点，以及 9</td>
              </tr>
              <tr>
                <td>右小指</td>
                <td>;</td>
                <td>P、撇号、斜杠，以及 0 和右边的符号</td>
              </tr>
              <tr>
                <td>拇指</td>
                <td>空格</td>
                <td>只打空格，不要用食指去点</td>
              </tr>
            </tbody>
          </table>
        </div>
        <ul className="plain">
          <li>手指从基准键出发，打完回到原位。够远处的键时，是手指伸出去，不是整只手挪过去。</li>
          <li>击键要轻，像把键按到底就松开，不要拍，也不要按着不放。</li>
          <li>英文需要大写时，用另一只手的小指按 Shift。不要同一只手又按 Shift 又按字母。</li>
          <li>五笔和拼音用的也是这些字母键，手指分工不变。</li>
        </ul>
      </section>

      <section className="block how">
        <h2>然后怎么练</h2>
        <ol className="steps">
          <li>初级先求准。打错了就停一下，看准当前这个字再打，不要连着错下去。</li>
          <li>英文照着字母打。五笔看字下面的编码。中文看汉字，打拼音，声调可以省略。</li>
          <li>一段打完看准确率。能稳定在九成以上，再换更长的。</li>
        </ol>
        <button type="button" className="btn primary" onClick={onStart}>
          去练习
        </button>
      </section>

      <section id="codes" className="block">
        <h2>五笔常用字</h2>
        <p className="block-lead">
          练习里收了 {dictionary.length} 个常用字的王码 86 码，不是全字库。简码是平时打的短码，全码是按字根拆完的码。有的一级简码并不是全码的开头。
        </p>
        <ul className="examples">
          {EXAMPLES.map((ch) => {
            const entry = dictByChar[ch];
            return (
              <li key={ch}>
                <b>{entry.ch}</b>
                <span>简码 {entry.short}</span>
                <span>全码 {entry.full}</span>
              </li>
            );
          })}
        </ul>
        <p className="aside">
          多音字在练习里按词语注音。「的」读 de，「了」读 le。「着」在「看着」里读 zhe，在「着急」里读 zháo。五笔不看读音，只看字形，所以同一个字的编码不变。
        </p>
        <label className="filter">
          <span>查找</span>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="汉字、拼音或编码"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
          />
        </label>
        <div className="table-wrap dict-wrap">
          <table className="dict">
            <thead>
              <tr>
                <th>汉字</th>
                <th>拼音</th>
                <th>简码</th>
                <th>全码</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((entry) => (
                <tr key={entry.ch}>
                  <td className="ch">{entry.ch}</td>
                  <td>{entry.py}</td>
                  <td className="code">{entry.short === entry.full ? "—" : entry.short}</td>
                  <td className="code">{entry.full}</td>
                </tr>
              ))}
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={4} className="empty">
                    没有这个字。词表只收了练习里的常用字。
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
        <p className="aside">当前显示 {rows.length} 字。简码和全码相同的字，简码一栏用「—」。</p>
      </section>
    </article>
  );
}
