const FINGERS = {
  lp: "左小指",
  lr: "左无名指",
  lm: "左中指",
  li: "左食指",
  ri: "右食指",
  rm: "右中指",
  rr: "右无名指",
  rp: "右小指",
  th: "拇指",
} as const;

type Finger = keyof typeof FINGERS;

function fingerOf(key: string): Finger {
  const map: Record<string, Finger> = {
    "`": "lp",
    "1": "lp",
    Q: "lp",
    A: "lp",
    Z: "lp",
    "2": "lr",
    W: "lr",
    S: "lr",
    X: "lr",
    "3": "lm",
    E: "lm",
    D: "lm",
    C: "lm",
    "4": "li",
    "5": "li",
    R: "li",
    T: "li",
    F: "li",
    G: "li",
    V: "li",
    B: "li",
    "6": "ri",
    "7": "ri",
    Y: "ri",
    U: "ri",
    H: "ri",
    J: "ri",
    N: "ri",
    M: "ri",
    "8": "rm",
    I: "rm",
    K: "rm",
    ",": "rm",
    "9": "rr",
    O: "rr",
    L: "rr",
    ".": "rr",
    "0": "rp",
    "-": "rp",
    "=": "rp",
    P: "rp",
    "[": "rp",
    "]": "rp",
    ";": "rp",
    "'": "rp",
    "/": "rp",
  };
  return map[key] ?? "rp";
}

const ROWS = [
  ["`", "1", "2", "3", "4", "5", "6", "7", "8", "9", "0", "-", "="],
  ["Q", "W", "E", "R", "T", "Y", "U", "I", "O", "P", "[", "]"],
  ["A", "S", "D", "F", "G", "H", "J", "K", "L", ";", "'"],
  ["Z", "X", "C", "V", "B", "N", "M", ",", ".", "/"],
];

const HOME = new Set(["A", "S", "D", "F", "J", "K", "L", ";"]);

export function KeyboardDiagram() {
  return (
    <figure className="kb-figure">
      <div className="kb" aria-hidden="true">
        {ROWS.map((row, rowIndex) => (
          <div className={`kb-row indent-${rowIndex}`} key={row.join("")}>
            {row.map((key) => {
              const finger = fingerOf(key);
              return (
                <span key={key} className={`key f-${finger}${HOME.has(key) ? " home" : ""}`} title={FINGERS[finger]}>
                  {HOME.has(key) && (key === "F" || key === "J") ? <i className="bump" /> : null}
                  {key}
                </span>
              );
            })}
          </div>
        ))}
        <div className="kb-row space-row">
          <span className="key f-th space">空格</span>
        </div>
      </div>
      <figcaption className="legend">
        {(
          [
            ["lp", "左小指"],
            ["lr", "左无名指"],
            ["lm", "左中指"],
            ["li", "左食指"],
            ["th", "拇指"],
            ["ri", "右食指"],
            ["rm", "右中指"],
            ["rr", "右无名指"],
            ["rp", "右小指"],
          ] as const
        ).map(([id, label]) => (
          <span key={id}>
            <i className={`swatch f-${id}`} />
            {label}
          </span>
        ))}
      </figcaption>
      <p className="figure-note">色块是这根手指负责的键。深色键是基准键，F 和 J 上的短横是凸起。</p>
    </figure>
  );
}

function Mark({ n, x, y }: { n: string; x: number; y: number }) {
  return (
    <g className="mark">
      <circle cx={x} cy={y} r="11" />
      <text x={x} y={y + 4} textAnchor="middle">
        {n}
      </text>
    </g>
  );
}

export function PostureFigure() {
  return (
    <figure className="posture">
      <svg viewBox="0 0 640 320" role="img" aria-label="坐姿侧视图。1 眼睛离屏幕约一臂。2 手腕平直。3 腰背靠椅。4 双脚着地。">
        <line className="floor" x1="20" y1="292" x2="620" y2="292" />
        <path className="furniture" d="M72 124 v104" />
        <path className="furniture" d="M72 226 h128" />
        <path className="furniture" d="M80 226 v66 M188 226 v66" />
        <path className="desk" d="M300 198 h286" />
        <path className="furniture" d="M318 198 v26 M566 198 v26" />
        <rect className="screen" x="418" y="68" width="146" height="100" rx="8" />
        <path className="furniture" d="M491 168 v30 M460 198 h62" />
        <circle className="body" cx="124" cy="90" r="26" />
        <path className="body" d="M116 114 C106 148 92 172 92 220" />
        <path className="body" d="M92 220 H206" />
        <path className="body" d="M206 220 V278" />
        <path className="body" d="M186 280 H258" />
        <path className="body arm" d="M112 148 L176 186 L304 182" />
        <rect className="body" x="298" y="172" width="36" height="16" rx="6" />
        <path className="leader" d="M150 82 H418" />
        <Mark n="1" x={286} y={62} />
        <Mark n="2" x={250} y={162} />
        <Mark n="3" x={52} y={168} />
        <Mark n="4" x={286} y={262} />
      </svg>
      <ol className="callouts">
        <li>眼睛离屏幕大约一臂，屏幕上沿差不多在眼睛的高度。</li>
        <li>手腕和前臂成一条直线，手悬在键盘上。</li>
        <li>腰背靠住椅背，肩膀放松。</li>
        <li>两脚平放在地上。</li>
      </ol>
      <div className="wrists">
        <svg viewBox="0 0 280 78" role="img" aria-label="正确：手腕放平">
          <path className="body" d="M18 46 H150 L236 50" />
          <text className="label" x="18" y="24">
            手腕放平
          </text>
        </svg>
        <svg viewBox="0 0 280 78" role="img" aria-label="错误：手腕向上折">
          <path className="body bad-wrist" d="M18 58 H140 L210 22" />
          <text className="label" x="18" y="24">
            不要向上折
          </text>
        </svg>
      </div>
    </figure>
  );
}
