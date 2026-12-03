export function RetroBackground() {
  return <div className="retro-background" aria-hidden="true">
    <svg className="retro-background__motifs" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" fill="none">
      <g className="retro-background__motif retro-background__motif--star" stroke="currentColor" strokeWidth="5" strokeLinejoin="round">
        <path d="M133 127h18v18h18v18h-18v18h-18v-18h-18v-18h18z" />
        <path d="M142 136v18h18" strokeWidth="3" />
      </g>
      <g className="retro-background__motif retro-background__motif--folder" stroke="currentColor" strokeWidth="5" strokeLinejoin="round">
        <path d="M1160 157h73l18 18h83v65h-174z" />
        <path d="M1174 143h61l17 14" strokeWidth="4" />
      </g>
      <g className="retro-background__motif retro-background__motif--maze" stroke="currentColor" strokeWidth="6" strokeLinejoin="miter">
        <path d="M1240 640h40v38h42v-38h42v-40h-42v-40h-40v42h-42v38h-42v40h42z" />
        <path d="M1259 641h40v18h42v-39h21" strokeWidth="3" />
      </g>
      <g className="retro-background__motif retro-background__motif--disk" stroke="currentColor" strokeWidth="5" strokeLinejoin="round">
        <path d="M217 678h70l20 20v92h-90z" />
        <path d="M237 678v38h50v-38M237 755h50v35h-50z" />
      </g>
    </svg>
  </div>;
}
