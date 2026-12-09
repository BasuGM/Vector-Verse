"use client";

import { useId, useState } from "react";

export function AngleDiagram({ angle }: { angle: number }) {
  const marker = useId();
  const radians = angle * Math.PI / 180;
  const x = 180 + Math.cos(radians) * 112;
  const y = 153 - Math.sin(radians) * 112;
  const arcX = 180 + Math.cos(radians) * 40;
  const arcY = 153 - Math.sin(radians) * 40;

  return <svg className="angle-diagram" viewBox="0 0 360 180" role="img" aria-label={`Two unit vectors separated by ${angle.toFixed(1)} degrees`}>
    <defs>
      <marker id={marker} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="4" markerHeight="4" orient="auto">
        <path d="M0 0 8 4 0 8Z" fill="context-stroke" />
      </marker>
    </defs>
    <path d="M24 153 H336 M180 24 V166" fill="none" stroke="var(--graph-axis)" strokeDasharray="3 5" opacity=".7" />
    <path d="M68 153 A112 112 0 0 1 292 153" fill="none" stroke="var(--border)" strokeDasharray="2 5" />
    {angle > 0 && <path d={`M220 153 A40 40 0 0 0 ${arcX} ${arcY}`} fill="none" stroke="var(--foreground)" opacity=".65" />}
    <path d="M180 153 H292" stroke="var(--group-technology)" strokeWidth="3" markerEnd={`url(#${marker})`} />
    <path d={`M180 153 L${x} ${y}`} stroke="var(--group-emotion)" strokeWidth={angle === 0 ? 1.5 : 3} markerEnd={`url(#${marker})`} />
    <circle cx="180" cy="153" r="4" fill="var(--foreground)" />
    <text x="305" y="157" fill="var(--group-technology)">A</text>
    <text x={angle < 15 ? x + 4 : x + (angle > 145 ? -16 : 8)} y={y - 10} fill="var(--group-emotion)">B</text>
  </svg>;
}

export function CosineDemo() {
  const [angle, setAngle] = useState(45);
  const id = useId();
  const value = Math.cos(angle * Math.PI / 180);
  const explanation = angle === 0 ? "Aligned vectors point in the same direction."
    : angle === 90 ? "Orthogonal vectors meet at a right angle."
    : angle === 180 ? "Opposite vectors point in reverse directions."
    : angle < 90 ? "An acute angle gives a positive cosine."
    : "An obtuse angle gives a negative cosine.";
  return <div className="cosine-demo">
    <AngleDiagram angle={angle} />
    <div className="demo-controls">
      <label htmlFor={id}>Angle between vectors <strong>{angle}°</strong></label>
      <input id={id} type="range" min="0" max="180" value={angle} onChange={(event) => setAngle(Number(event.target.value))} />
      <div className="range-labels"><span>0°</span><span>90°</span><span>180°</span></div>
      <p><strong className="mono">cos(θ) = {value.toFixed(3)}</strong></p>
      <p className="muted">{explanation}</p>
    </div>
  </div>;
}
