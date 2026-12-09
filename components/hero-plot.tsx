const groups = [
  { name: "Nature", color: "nature", x: 160, y: 137, label: [96, 81], points: [[-38, 11], [-23, -4], [1, 3], [24, -16], [-1, 24], [38, 18], [11, -33], [-51, -14]] },
  { name: "Technology", color: "technology", x: 379, y: 124, label: [398, 68], points: [[-35, -7], [-14, -19], [0, 0], [32, 6], [23, -24], [46, -11], [27, 25], [-27, 25], [-54, 5]] },
  { name: "Emotion", color: "emotion", x: 366, y: 282, label: [406, 340], points: [[-45, 16], [-20, 2], [0, 0], [27, -15], [40, 16], [14, 34], [-9, -24], [-15, 25]] },
  { name: "Science", color: "science", x: 172, y: 290, label: [94, 347], points: [[-34, -21], [-27, 11], [0, 0], [13, -22], [24, 5], [40, 24], [-5, 34], [-40, 28]] },
];

export function HeroPlot() {
  return <figure className="hero-plot">
    <div className="plot-figure-header"><span><i /> Semantic space</span><span className="mono">2D view</span></div>
    <svg viewBox="0 0 540 390" role="img" aria-label="Illustrative point groups for nature, technology, science, and emotion">
      <defs>
        <pattern id="hero-grid" width="22" height="22" patternUnits="userSpaceOnUse">
          <path d="M22 0H0V22" fill="none" stroke="var(--hero-grid)" strokeWidth="1" />
        </pattern>
        <radialGradient id="hero-glow">
          <stop stopColor="var(--hero-glow)" stopOpacity=".66" /><stop offset="1" stopColor="var(--hero-glow)" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect x="18" y="12" width="504" height="366" rx="8" fill="url(#hero-grid)" />
      <ellipse cx="273" cy="190" rx="248" ry="166" fill="url(#hero-glow)" />
      <path d="M35 195H506M270 26V362" stroke="var(--hero-axis)" strokeDasharray="3 5" />
      <text className="hero-axis" x="491" y="186">x</text><text className="hero-axis" x="278" y="37">y</text>
      {groups.map((group) => <g key={group.name} style={{ color: `var(--hero-${group.color})` }}>
        <ellipse cx={group.x} cy={group.y} rx="72" ry="49" fill="currentColor" fillOpacity=".065" stroke="currentColor" strokeOpacity=".33" strokeDasharray="3 5"
          transform={`rotate(${group.name === "Technology" ? -12 : group.name === "Nature" ? 18 : -21} ${group.x} ${group.y})`} />
        {group.points.map(([x, y], index) => <g key={index}>
          {index % 2 === 0 && <path d={`M${group.x} ${group.y}L${group.x + x} ${group.y + y}`} fill="none" stroke="currentColor" opacity=".20" />}
          <circle cx={group.x + x} cy={group.y + y} r={index === 2 ? 6 : index % 3 === 0 ? 4.2 : 3} fill="currentColor" opacity={index === 2 ? 1 : .83} />
        </g>)}
        <circle cx={group.x} cy={group.y} r="11" fill="none" stroke="currentColor" strokeOpacity=".65" />
        <text className="hero-point-label" x={group.label[0]} y={group.label[1]} fill="currentColor">{group.name}</text>
      </g>)}
      <path d="M250 195h40m-20-20v40" stroke="var(--hero-axis)" />
      <circle cx="270" cy="195" r="4" fill="var(--hero-axis)" />
    </svg>
    <figcaption><span>Illustrative data</span><span>Groups represent assigned categories</span></figcaption>
  </figure>;
}
