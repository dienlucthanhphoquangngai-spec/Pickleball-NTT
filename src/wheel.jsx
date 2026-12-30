import React, { useEffect, useMemo, useState } from "react";

const COLORS = ["#c81e28", "#ffffff", "#f4aaaa", "#b87478"];
const letter = i => String.fromCharCode(65 + i);
const shuffled = a => [...a].sort(() => Math.random() - .5);

// Quay lần lượt theo danh sách order (kết quả đã có sẵn), mỗi lượt loại mục vừa trúng
function Spinner({ order, title, chosen, onDone }) {
  const [pool] = useState(() => shuffled(order).map((t, i) => ({ ...t, so: i + 1 })));
  const [done, setDone] = useState(0);
  const [turn, setTurn] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const current = order[done];
  const left = pool.filter(t => !order.slice(0, done).some(x => x.id === t.id));
  const step = 360 / Math.max(left.length, 1);

  useEffect(() => {
    onDone(done);
    if (!current) return;
    const start = setTimeout(() => {
      const angle = (left.findIndex(t => t.id === current.id) + .5) * step;
      setTurn(r => r + 1440 + (((90 - angle - r) % 360) + 360) % 360); // dừng ở mũi tên bên phải
      setSpinning(true);
    }, 900);
    const stop = setTimeout(() => setSpinning(false), 4000);
    const next = setTimeout(() => setDone(d => d + 1), 5400);
    return () => [start, stop, next].forEach(clearTimeout);
  }, [done]);

  if (!current) return null;
  const colors = left.map((_, i) => `${COLORS[(i === left.length - 1 && i % 4 === 0) ? 2 : i % 4]} ${i * step}deg ${(i + 1) * step}deg`).join(",");
  return <>
    <h3>{title(current)}</h3>
    <p>{spinning ? "Đang quay…" : turn ? chosen(current) : "Chuẩn bị…"}</p>
    <div className="wheel-wrap">
      <div className="wheel" style={{ background: `conic-gradient(${colors})`, transform: `rotate(${turn}deg)` }}>
        {left.map((t, i) => <span key={t.id} style={{ transform: `rotate(${(i + .5) * step - 90}deg)` }}>{t.so}. {t.ten}</span>)}
      </div>
      <div className="hub">NTT</div><div className="pointer">◀</div>
    </div>
    <button className="small-btn" onClick={() => setDone(order.length)}>Bỏ qua hiệu ứng</button>
  </>;
}

const Stage = ({ onClose, children }) => <div className="overlay stage"><div className="stage-box">
  <button className="small-btn" onClick={onClose}>✕ Đóng</button>{children}</div></div>;

export function PartnerList({ pairs }) {
  return <ol className="partners">{pairs.map(p => <li key={p.id}><b>{p.a}</b> + <span>{p.b}</span></li>)}</ol>;
}

export function PartnerWheel({ pairs, onClose }) {
  const [done, setDone] = useState(0);
  const order = useMemo(() => pairs.map(p => ({ id: p.id, ten: p.b, a: p.a })), []);
  return <Stage onClose={onClose}>
    <Spinner order={order} title={c => `Bốc đồng đội cho: ${c.a}`} chosen={c => `Đồng đội: ${c.ten}`} onDone={setDone} />
    {done >= order.length && <h3>🎉 Đã bốc xong đồng đội</h3>}
    <PartnerList pairs={pairs.slice(0, done)} />
  </Stage>;
}

export default function Wheel({ groups, onClose, onPublish, busy, publishLabel }) {
  // Lần lượt A, B, C, D…; thứ tự trong mỗi bảng được xáo để không lộ hạt giống
  const order = useMemo(() => {
    const lists = groups.map(shuffled), out = [];
    for (let r = 0; lists.some(l => l[r]); r++) lists.forEach((l, i) => l[r] && out.push({ ...l[r], group: i }));
    return out;
  }, []);
  const [done, setDone] = useState(0);
  return <Stage onClose={onClose}>
    <Spinner order={order} title={c => `Chọn đội cho Bảng ${letter(c.group)}`} chosen={c => `${c.ten} → Bảng ${letter(c.group)}`} onDone={setDone} />
    {done >= order.length && <h3>🎉 Đã bốc thăm xong</h3>}
    <div className="matches">{groups.map((_, i) => <div className="match" key={i}><b>Bảng {letter(i)}</b>
      {order.slice(0, done).filter(t => t.group === i).map(t => <div className="team" key={t.id}>{t.ten}</div>)}</div>)}</div>
    {done >= order.length && <button className="primary" disabled={busy} onClick={onPublish}>{publishLabel}</button>}
  </Stage>;
}
