// Technical line drawings for the manufacturing chapter: generic,
// diagram-style illustrations of each process stage (not depictions of any
// real facility). Cream line work with teal/yellow accents; the dashed
// "flow" lines move (CSS, styles/sections/making.css; off with reduced motion).
const L = { fill: "none", stroke: "currentColor", strokeWidth: 3, strokeLinecap: "round", strokeLinejoin: "round" };
const A = { ...L, stroke: "var(--teal)" };
const Y = { ...L, stroke: "var(--yellow)" };

function Prep() {
  return (
    <>
      {/* crate */}
      <path d="M40 170h120v80H40z M40 195h120 M70 170v80 M130 170v80" {...L} />
      {[[62, 150], [92, 144], [122, 150], [77, 128], [107, 126]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="15" {...(i % 2 ? Y : A)} />
      ))}
      {/* scale with bowl */}
      <path d="M210 250h120 M230 250l10-40h80l10 40 M250 210v-10h60v10" {...L} />
      <path d="M235 196c6 24 84 24 90 0z" {...L} />
      <path d="M250 170c4-10 14-10 18 0M282 166c4-10 14-10 18 0" {...Y} />
      <circle cx="280" cy="230" r="9" {...A} />
      <path d="M280 230l5-5" {...A} />
      {/* measuring jug */}
      <path d="M350 160h30l-4 90h-22z M380 175h8v40h-8 M356 190h10M356 210h14M356 230h10" {...L} />
      <path className="flow" d="M160 210 C 185 210 190 230 210 230" {...Y} strokeDasharray="6 8" />
    </>
  );
}

function Mix() {
  return (
    <>
      <rect x="120" y="60" width="160" height="190" rx="40" {...L} />
      <path d="M200 30v150 M160 180h80 M170 150l60 0" {...L} />
      <path d="M150 196c20-14 80-14 100 0M150 214c20 14 80 14 100 0" {...A} />
      <path d="M185 30h30v-12h-30z" {...L} />
      {/* pipes */}
      <path d="M280 120h50v80h40 M120 210H70v-90H30" {...L} />
      <path className="flow" d="M280 120h50v80h40" {...Y} strokeDasharray="7 9" />
      <path className="flow flow--rev" d="M120 210H70v-90H30" {...A} strokeDasharray="7 9" />
      {/* swirl inside */}
      <path className="swirl" d="M200 120c22 0 30 22 14 32-14 8-32-4-24-18 6-10 20-6 20 2" {...Y} />
      <circle cx="330" cy="80" r="16" {...L} />
      <path d="M330 80l8-8" {...L} />
    </>
  );
}

function Check() {
  return (
    <>
      <rect x="70" y="50" width="160" height="210" rx="14" {...L} />
      <path d="M120 40h60v24h-60z" {...L} />
      {[100, 145, 190].map((y, i) => (
        <g key={y}>
          <rect x="95" y={y - 12} width="24" height="24" rx="6" {...L} />
          <path className="tick" d={`M100 ${y} l6 6 10-12`} {...(i === 2 ? Y : A)} />
          <path d={`M135 ${y}h70`} {...L} opacity="0.6" />
        </g>
      ))}
      {/* magnifier */}
      <circle cx="290" cy="150" r="52" {...L} />
      <path d="M327 187l46 46" {...L} strokeWidth="8" />
      <path d="M262 136c6-16 22-24 38-22" {...Y} />
      <path d="M268 165c12 10 32 10 44 0" {...A} />
    </>
  );
}

function Pack() {
  return (
    <>
      {/* conveyor */}
      <rect x="30" y="200" width="340" height="26" rx="13" {...L} />
      {[56, 110, 164, 218, 272, 326].map((x) => (
        <circle key={x} cx={x} cy="213" r="8" {...L} />
      ))}
      <path d="M60 226v40M340 226v40M40 266h320" {...L} />
      <g className="belt">
        {[60, 160, 260, 360].map((x, i) => (
          <g key={i} transform={`translate(${x} 0)`}>
            {/* a square box: front, lid and side in simple perspective */}
            <path d="M-28 150h44v50h-44z" {...L} />
            <path d="M-28 150l12-12h44l-12 12M16 150l12-12v50l-12 12" {...L} />
            <path d="M-28 158h44" {...(i % 2 ? A : Y)} />
          </g>
        ))}
      </g>
      {/* sealer arm */}
      <path d="M200 30v60 M170 90h60v20h-60z" {...L} />
      <path className="flow" d="M200 30h120" {...A} strokeDasharray="6 8" />
    </>
  );
}

function Ship() {
  return (
    <>
      {/* cold store */}
      <rect x="40" y="90" width="140" height="160" rx="10" {...L} />
      <path d="M110 90v160 M95 160v20 M125 160v20" {...L} />
      <path d="M110 40v34 M95 49l30 16 M95 65l30-16" {...A} />
      {/* boxes */}
      <path d="M210 190h50v60h-50z M270 210h40v40h-40z M225 150h40v40h-40z M210 190l8-8h50l-8 8M225 150l6-6h40l-6 6" {...L} />
      <path d="M210 210h50M270 226h40" {...Y} />
      {/* route to a pin */}
      <path className="flow" d="M290 150 C 300 90 340 110 350 70" {...Y} strokeDasharray="6 8" />
      <path d="M350 40c-12 0-20 9-20 20 0 15 20 32 20 32s20-17 20-32c0-11-8-20-20-20z" {...A} />
      <circle cx="350" cy="60" r="6" {...A} />
    </>
  );
}

function Floor() {
  // the wide establishing frame: a generic, schematic production line
  return (
    <>
      <path d="M0 250h900" {...L} opacity="0.5" />
      {[60, 180].map((x) => (
        <g key={x}>
          <rect x={x} y="80" width="90" height="150" rx="30" {...L} />
          <path d={`M${x + 45} 50v30 M${x + 20} 230v20 M${x + 70} 230v20`} {...L} />
        </g>
      ))}
      <path className="flow" d="M150 140h30 M270 150h60v40h40" {...A} strokeDasharray="7 9" />
      <rect x="370" y="160" width="300" height="24" rx="12" {...L} />
      {[400, 460, 520, 580, 640].map((x) => (
        <circle key={x} cx={x} cy="172" r="7" {...L} />
      ))}
      <g className="belt belt--wide">
        {[390, 470, 550, 630, 710].map((x, i) => (
          <path key={x} d={`M${x} 122h30v36h-30zM${x} 122l8-8h30l-8 8M${x + 30} 122l8-8v36l-8 8`} {...(i % 2 ? A : Y)} />
        ))}
      </g>
      <rect x="700" y="90" width="150" height="160" rx="10" {...L} />
      <path d="M775 90v160 M775 40v34 M760 49l30 16 M760 65l30-16" {...L} />
      <path d="M520 40v60 M490 100h60v14h-60z" {...L} />
    </>
  );
}

const ART = { prep: Prep, mix: Mix, check: Check, pack: Pack, ship: Ship, floor: Floor };

export default function ProcessArt({ name, className = "" }) {
  const Art = ART[name];
  if (!Art) return null;
  const wide = name === "floor";
  return (
    <svg className={`process-art ${className}`} viewBox={wide ? "0 0 900 300" : "0 0 400 300"} aria-hidden="true" focusable="false">
      <Art />
    </svg>
  );
}
