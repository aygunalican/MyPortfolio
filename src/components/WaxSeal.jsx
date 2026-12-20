const TAU = Math.PI * 2;
const bump = (a, c, w) => {
  const d = Math.atan2(Math.sin(a - c), Math.cos(a - c));
  return Math.exp(-(d * d) / (2 * w * w));
};

const blobPath = (() => {
  const N = 44;
  const pts = [];
  for (let i = 0; i < N; i++) {
    const a = (i / N) * TAU;
    const r =
      38 +
      2.6 * Math.sin(3 * a + 0.6) +
      1.8 * Math.sin(5 * a + 1.9) +
      1.1 * Math.sin(9 * a + 0.3) +
      4.2 * bump(a, 0.9, 0.18) +
      3.4 * bump(a, 3.9, 0.22) +
      2.8 * bump(a, 5.5, 0.12);
    pts.push([50 + Math.cos(a) * r, 50 + Math.sin(a) * r]);
  }
  let d = `M${pts[0][0].toFixed(2)} ${pts[0][1].toFixed(2)}`;
  for (let i = 0; i < N; i++) {
    const p0 = pts[(i - 1 + N) % N];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % N];
    const p3 = pts[(i + 2) % N];
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += `C${c1x.toFixed(2)} ${c1y.toFixed(2)} ${c2x.toFixed(2)} ${c2y.toFixed(2)} ${p2[0].toFixed(2)} ${p2[1].toFixed(2)}`;
  }
  return d + "Z";
})();


const lit = (id, blur, scale, noiseFreq, noiseAmt, seed) => (
  <filter
    id={id}
    x="-15%"
    y="-15%"
    width="130%"
    height="130%"
    colorInterpolationFilters="sRGB"
  >
    <feGaussianBlur in="SourceAlpha" stdDeviation={blur} result="blur" />
    <feTurbulence
      type="fractalNoise"
      baseFrequency={noiseFreq}
      numOctaves="3"
      seed={seed}
      result="noise"
    />
    <feComposite
      in="blur"
      in2="noise"
      operator="arithmetic"
      k1="0"
      k2="1"
      k3={noiseAmt}
      k4="0"
      result="height"
    />
    <feDiffuseLighting
      in="height"
      surfaceScale={scale}
      diffuseConstant="1.3"
      lightingColor="#ffffff"
      result="diff"
    >
      <feDistantLight azimuth="225" elevation="52" />
    </feDiffuseLighting>
    <feSpecularLighting
      in="height"
      surfaceScale={scale}
      specularConstant="0.5"
      specularExponent="18"
      lightingColor="#ffd2c0"
      result="spec"
    >
      <feDistantLight azimuth="225" elevation="52" />
    </feSpecularLighting>
    <feComposite
      in="diff"
      in2="SourceGraphic"
      operator="arithmetic"
      k1="1"
      k2="0"
      k3="0"
      k4="0"
      result="shaded"
    />
    <feComposite
      in="shaded"
      in2="spec"
      operator="arithmetic"
      k1="0"
      k2="1"
      k3="1"
      k4="0"
      result="shaded2"
    />
    <feComposite in="shaded2" in2="SourceAlpha" operator="in" />
  </filter>
);

const WaxSeal = () => (
  <svg className="wax" viewBox="0 0 100 100" aria-hidden="true">
    <defs>
      <radialGradient id="wax-body" cx="40%" cy="34%" r="80%">
        <stop offset="0" stopColor="#c2342a" />
        <stop offset=".5" stopColor="#8f1712" />
        <stop offset="1" stopColor="#5a0a08" />
      </radialGradient>
      <radialGradient id="wax-face" cx="42%" cy="36%" r="75%">
        <stop offset="0" stopColor="#a3231b" />
        <stop offset="1" stopColor="#6a0e0b" />
      </radialGradient>

      {lit("wax-lit", 1.7, 6, 0.06, 0.24, 11)}
      {lit("wax-lit-rim", 0.9, 5, 0.1, 0.15, 5)}

      <filter id="wax-warp" x="-15%" y="-15%" width="130%" height="130%">
        <feTurbulence
          type="fractalNoise"
          baseFrequency="0.045"
          numOctaves="2"
          seed="3"
          result="warp"
        />
        <feDisplacementMap
          in="SourceGraphic"
          in2="warp"
          scale="7"
          xChannelSelector="R"
          yChannelSelector="G"
        />
      </filter>

  
      <filter id="wax-worn" x="-10%" y="-10%" width="120%" height="120%">
        <feTurbulence
          type="fractalNoise"
          baseFrequency="0.9"
          numOctaves="2"
          seed="2"
          result="n"
        />
        <feDisplacementMap
          in="SourceGraphic"
          in2="n"
          scale="1.4"
          xChannelSelector="R"
          yChannelSelector="G"
        />
      </filter>

      <filter id="wax-blur" x="-20%" y="-20%" width="140%" height="140%">
        <feGaussianBlur stdDeviation="1.4" />
      </filter>
      <filter id="wax-soft" x="-30%" y="-30%" width="160%" height="160%">
        <feGaussianBlur stdDeviation="3" />
      </filter>

      <clipPath id="wax-clip">
        <circle cx="50" cy="50" r="27.4" />
      </clipPath>
    </defs>


    <ellipse
      cx="53"
      cy="58"
      rx="40"
      ry="37"
      fill="#000"
      opacity=".5"
      filter="url(#wax-soft)"
    />

   
    <g filter="url(#wax-warp)">
      <path d={blobPath} fill="url(#wax-body)" filter="url(#wax-lit)" />
    </g>


    <g filter="url(#wax-lit-rim)">
      <circle
        cx="50"
        cy="50"
        r="29.5"
        fill="none"
        stroke="#a3261c"
        strokeWidth="4.2"
      />
    </g>

    {/* basılmış üz */}
    <circle cx="50" cy="50" r="27.4" fill="url(#wax-face)" />
    <g clipPath="url(#wax-clip)">
      <circle
        cx="51.6"
        cy="51.6"
        r="27.4"
        fill="none"
        stroke="#1d0202"
        strokeWidth="5"
        opacity=".55"
        filter="url(#wax-blur)"
      />
      <circle
        cx="48.4"
        cy="48.4"
        r="27.4"
        fill="none"
        stroke="#ff8a70"
        strokeWidth="3"
        opacity=".2"
        filter="url(#wax-blur)"
      />
    </g>

    <g
      filter="url(#wax-worn)"
      style={{ fontFamily: "GameOfThrones, serif" }}
      textAnchor="middle"
      fontSize="38"
    >
      <text x="50.9" y="63.9" fill="#e0675a" opacity=".38">A</text>
      <text x="49.5" y="62.5" fill="#2a0303" opacity=".6">A</text>
      <text x="50" y="63.2" fill="#6d100c">A</text>
    </g>
  </svg>
);

export default WaxSeal;