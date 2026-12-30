import React, { useEffect, useMemo, useState } from "react";

const COLORS = ["#ed1c24", "#ffffff", "#f7a5a0", "#d9666b"];
const letter = i => String.fromCharCode(65 + i);

// Chỉ trình diễn kết quả đã bốc thử, không bốc lại
export default function Wheel({ groups, onClose, onPublish, busy, publishLabel }) {
  // Lần lượt A, B, C, D…; thứ tự trong mỗi bảng được xáo để không lộ hạt giống
  const order = useMemo(() => {
    const lists = groups.map(g => [...g].sort(() => Math.random() - .5));
    const out = [];
    for (let r = 0; lists.some(l => l[r]); r++) lists.forEach((l, i) => l[r] && out.push({ ...l[r], group: i }));
    return out;
  }, []);
  const [pool] = useState(() => [...order].sort(() => Math.random() - .5));
  const [done, setDone] = useState(0);
  const [turn, setTurn] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const current = order[done];
  const left = pool.filter(t => !order.slice(0, done).some(x => x.id === t.id));
  const step = 360 / Math.max(left.length, 1);

  useEffect(() => {
    if (!current) return;
    const start = setTimeout(() => {
      const angle = (left.findIndex(t => t.id === current.id) + .5) * step;
      setTurn(r => r + 1440 + (((90 - angle - r) % 360) + 360) % 360); // dừng ở mũi tên bên phải
      setSpinning(true);
    }, 700);
    const stop = setTimeout(() => setSpinning(false), 3800);
    const next = setTimeout(() => setDone(d => d + 1), 5000);
    return () => [start, stop, next].forEach(clearTimeout);
  }, [done]);

  const colors = left.map((_, i) => `${COLORS[(i === left.length - 1 && i % 4 === 0) ? 2 : i % 4]} ${i * step}deg ${(i + 1) * step}deg`).join(",");
  return <div className="overlay stage"><div className="stage-box">
    <button className="small-btn" onClick={onClose}>✕ Đóng</button>
    {current ? <>
      <h3>{spinning ? "Đang bốc thăm…" : turn ? `${current.ten} → Bảng ${letter(current.group)}` : "Chuẩn bị…"}</h3>
      <div className="wheel-wrap">
        <div className="wheel" style={{ background: `conic-gradient(${colors || "#ed1c24 0 360deg"})`, transform: `rotate(${turn}deg)` }}>
          {left.map((t, i) => <span key={t.id} style={{ transform: `rotate(${(i + .5) * step - 90}deg)` }}>{t.ten}</span>)}
        </div>
        <div className="hub">NTT</div><div className="pointer">◀</div>
      </div>
      <button className="small-btn" onClick={() => setDone(order.length)}>Bỏ qua hiệu ứng</button>
    </> : <h3>🎉 Đã bốc thăm xong</h3>}
    <div className="matches">{groups.map((_, i) => <div className="match" key={i}><b>Bảng {letter(i)}</b>
      {order.slice(0, done).filter(t => t.group === i).map(t => <div className="team" key={t.id}>{t.ten}</div>)}</div>)}</div>
    {!current && <button className="primary" disabled={busy} onClick={onPublish}>{publishLabel}</button>}
  </div></div>;
}
