import React, { useEffect, useState } from "react";
import Wheel, { PartnerWheel } from "./wheel.jsx";

function Match({ m, result, canScore, busy, onSave, onForfeit }) {
  const [a, setA] = useState(m.diem1), [b, setB] = useState(m.diem2);
  const edit = result && canScore && m.a && m.b;
  const played = m.diem1 !== "";
  return <div className="match">
    <div className="team">{m.a || "Chờ đội thắng"}</div>
    {edit ? <div className="scores">
      <input aria-label={"Điểm " + m.a} type="number" min="0" value={a} onChange={e => setA(e.target.value)} />
      <input aria-label={"Điểm " + m.b} type="number" min="0" value={b} onChange={e => setB(e.target.value)} />
      <button className="small-btn" disabled={busy || a === "" || b === ""} onClick={() => onSave(a, b)}>Lưu</button>
      <select value="" disabled={busy} onChange={e => onForfeit(Number(e.target.value))}><option value="">Bỏ cuộc…</option><option value="1">{m.a}</option><option value="2">{m.b}</option></select>
    </div> : <div className="versus">{played ? `${m.diem1} - ${m.diem2}` : "gặp"}</div>}
    <div className="team">{m.b || "Chờ đội thắng"}</div>
  </div>;
}

export default function Draw({ pending, setPending, goDraw, setup, result, admin, token, events, api, run, busy }) {
  const [pick, setPick] = useState("");
  const [data, setData] = useState(null);
  const [show, setShow] = useState(false);
  const [showPartners, setShowPartners] = useState(false);
  const [form, setForm] = useState({ soBang: 4, diem: 11, vaoVong: 2, seeds: [] });
  const [teams, setTeams] = useState([]);
  const [logs, setLogs] = useState([]);
  const [ready, setReady] = useState(null); // kết quả bốc thử lưu trên máy chủ
  const options = events.flatMap(ev => String(ev.noiDung).split(", ").map(c => ({ giaiId: ev.id, noiDung: c, label: ev.tenGiai + " · " + c })));
  const waiting = pending ? options.findIndex(o => o.giaiId === pending.giaiId && o.noiDung === pending.noiDung) : -1;
  const scope = options[pick === "" ? Math.max(waiting, 0) : pick];
  const id = scope ? { giaiId: scope.giaiId, noiDung: scope.noiDung } : null;
  const mine = pending && scope && pending.giaiId === scope.giaiId && pending.noiDung === scope.noiDung ? pending : null;
  const preview = mine?.groups;
  const setPreview = groups => setPending(groups ? { ...id, form: { ...form }, groups } : null);
  const publish = () => {
    let lyDo = "";
    if (data?.groups.length) { lyDo = (prompt("CẢNH BÁO: bảng và lịch đã công bố sẽ bị thay bằng kết quả mới. Nhập lý do bốc thăm lại:") || "").trim(); if (!lyDo) return; }
    run(async () => {
      await api("saveDraw", { ...id, fromPending: true, lyDo }, token);
      setShow(false); setPending?.(null); await load();
    }, "Đã công bố bốc thăm.");
  };
  const [pairs, setPairs] = useState([]);
  // Chỉ trình diễn các cặp đã ghép, không thay đổi dữ liệu
  const drawPartners = () => run(async () => {
    const list = await api("revealPartners", id, token);
    setPairs(list.map(t => { const [a, ...b] = t.ten.split(" + "); return { id: t.id, a, b: b.join(" + ") }; }));
    setShowPartners(true);
  });
  const load = async () => {
    setData(await api("getDraw", id));
    if (setup) setLogs(await api("history", id, token));
    else if (admin && !result) setReady(await api("getPending", id, token));
  };
  useEffect(() => {
    setData(null); setShow(false); setShowPartners(false); setTeams([]); setLogs([]); setReady(null); setForm(f => ({ ...f, seeds: [] }));
    if (id) run(async () => {
      await load();
      if (setup) setTeams((await api("previewDraw", { ...id, soBang: 1 }, token).catch(() => [[]]))[0]);
    });
  }, [scope?.label]);
  const send = (action, body, done) => run(async () => { await api(action, body, token); await load(); }, done);
  if (!scope) return <section className="panel"><p>Chưa có giải đấu.</p></section>;

  const send_ = () => run(async () => {
    await api("savePending", { ...id, form: mine.form, groups: preview.map(g => g.map(t => t.id)) }, token);
    goDraw();
  });
  const move = (team, from, to) => setPending({ ...mine, groups: preview.map((g, i) => i === from ? g.filter(t => t.id !== team.id) : i === to ? [...g, team] : g) });
  const ko = data ? data.matches.filter(m => m.vong !== "BANG") : [];
  const rounds = [...new Set(ko.map(m => m.vong))].sort((x, y) => x - y);
  const roundName = r => { const left = rounds.length - rounds.indexOf(r); return left === 1 ? "Chung kết" : left === 2 ? "Bán kết" : left === 3 ? "Tứ kết" : "Vòng " + r; };
  const final = rounds.length && ko.find(m => m.vong === rounds[rounds.length - 1]);
  const champion = final && final.diem1 !== "" ? (final.diem1 > final.diem2 ? final.a : final.b) : "";
  const match = m => <Match key={m.id + m.a + m.b + m.diem1 + m.diem2} m={m} result={result} canScore={admin} busy={busy}
    onSave={(a, b) => send("enterScore", { tranId: m.id, diem1: a, diem2: b }, "Đã lưu tỷ số.")}
    onForfeit={side => { const d = data.cfg.diem; if (confirm((side === 1 ? m.a : m.b) + " bỏ cuộc? Đối thủ thắng " + d + "-0.")) send("enterScore", { tranId: m.id, diem1: side === 1 ? 0 : d, diem2: side === 1 ? d : 0, boCuoc: true }, "Đã xử bỏ cuộc."); }} />;
  const choose = (name, label, list) => <label>{label}<select value={form[name]} onChange={e => { setForm({ ...form, [name]: Number(e.target.value) }); setPreview(null); }}>
    {list.map(v => <option key={v} value={v}>{v}</option>)}</select></label>;

  return <>
    {setup && <h3>🎲 Bốc thăm chia bảng (chỉ Admin)</h3>}
    <select className="picker" value={pick} onChange={e => setPick(e.target.value)}>{options.map((o, i) => <option key={o.label} value={i}>{o.label}</option>)}</select>
    {setup && <section className="panel form-grid">
      {choose("soBang", "Số bảng", [1, 2, 3, 4, 6, 8])}{choose("diem", "Điểm mỗi trận", [11, 15, 21])}
      <label>Số đội mỗi bảng vào trong<input type="number" min="1" value={form.vaoVong} onChange={e => { setForm({ ...form, vaoVong: Number(e.target.value) }); setPreview(null); }} /></label>
      {Array.from({ length: form.soBang }, (_, i) => <label key={i}>🔒 Hạt giống bảng {String.fromCharCode(65 + i)}{form.soBang > 1 && (i === 0 ? " (số 1)" : i === form.soBang - 1 ? " (số 2)" : "")}
        <select value={form.seeds[i] || ""} onChange={e => { const seeds = Array.from({ length: form.soBang }, (_, k) => form.seeds[k] || ""); seeds[i] = e.target.value; setForm({ ...form, seeds }); setPreview(null); }}>
          <option value="">Không chọn</option>{teams.filter(t => t.id === form.seeds[i] || !form.seeds.slice(0, form.soBang).includes(t.id)).map(t => <option key={t.id} value={t.id}>{t.ten} ({Math.round(t.diem * 1000) / 1000})</option>)}</select></label>)}
      <p className="full muted">Hạt giống số 1 và số 2 nếu cùng nhất bảng chỉ gặp nhau ở chung kết.</p>
      <div className="full"><button className="primary" disabled={busy} onClick={() => run(async () => setPreview(await api("previewDraw", { ...id, ...form }, token)))}>⤨ Bốc thăm thử</button></div>
    </section>}
    {setup && preview && <section className="panel"><h3>Xem trước (chưa công bố)</h3>
      {preview.map((g, i) => <div key={i}><h4>Bảng {String.fromCharCode(65 + i)}</h4>{g.map(t => <div className="event-row" key={t.id}>
        <div className="grow"><b>{t.ten}</b><small>Trình {Math.round(t.diem * 1000) / 1000}{t.hatGiong ? " · Hạt giống " + t.hatGiong : ""}</small></div>
        <select value={i} disabled={!!t.hatGiong} onChange={e => move(t, i, Number(e.target.value))}>{preview.map((_, j) => <option key={j} value={j}>Bảng {String.fromCharCode(65 + j)}</option>)}</select>
      </div>)}</div>)}
      <button className="primary" disabled={busy} onClick={send_}>➡ Đưa sang tab Bốc thăm &amp; lịch</button>
    </section>}
    {!setup && !result && admin && ready && <div className="draw-actions">
      {scope.noiDung !== "Đơn nam" && <button className="primary" disabled={busy || !data} onClick={drawPartners}>🤝 Bốc thăm đồng đội</button>}
      <button className="primary" disabled={busy || !data} onClick={() => setShow(true)}>🎡 Bắt đầu bốc thăm</button></div>}
    {showPartners && <PartnerWheel pairs={pairs} onClose={() => setShowPartners(false)} />}
    {show && ready && <Wheel groups={ready.groups} busy={busy} onClose={() => setShow(false)} onPublish={publish} publishLabel={data?.groups.length ? "Công bố bốc thăm lại" : "Công bố kết quả"} />}
    {setup && data?.groups.length > 0 && <p className="notice">Đã công bố {data.groups.length} bảng. Xem lịch ở tab Bốc thăm &amp; lịch.</p>}
    {!setup && data && !data.groups.length && <section className="panel"><p className="muted">Lịch thi đấu sẽ hiển thị tại đây.</p></section>}
    {!setup && champion && <div className="notice">🏆 Vô địch: <b>{champion}</b></div>}
    {result && rounds.length > 0 && <section className="panel bracket">{rounds.map(r => <div key={r}><h4>{roundName(r)}</h4>{ko.filter(m => m.vong === r).sort((x, y) => x.bang - y.bang).map(match)}</div>)}</section>}
    {!setup && data?.groups.map(g => <section className="panel table-wrap" key={g.ten}><h3>Bảng {g.ten}</h3>
      <table><thead><tr><th>Hạng</th><th>Đội</th><th>Trận</th><th>Thắng</th><th>Hiệu số</th></tr></thead>
        <tbody>{g.hang.map((t, i) => <tr key={t.id}><td>{i + 1}</td><td>{t.ten}</td><td>{t.tran}</td><td>{t.thang}</td><td>{t.hieuSo}</td></tr>)}</tbody></table>
      <div className="matches">{data.matches.filter(m => m.vong === "BANG" && m.bang === g.ten).map(match)}</div>
    </section>)}
    {setup && logs.length > 0 && <details className="panel rules"><summary>🕘 Lịch sử bốc thăm và thay đổi ({logs.length})</summary>
      {logs.map(l => <p key={l.id}><b>{l.hanhDong}</b> · {new Date(l.ngayTao).toLocaleString("vi-VN")}{"\n"}{l.chiTiet}</p>)}</details>}
    {result && data?.groups.length > 0 && !rounds.length && <p className="muted">Nhánh loại trực tiếp tự tạo khi vòng bảng đủ kết quả.</p>}
  </>;
}
