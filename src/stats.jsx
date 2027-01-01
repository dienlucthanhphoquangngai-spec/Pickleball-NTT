import React, { useEffect, useState } from "react";

const num = v => v ? +Number(v).toFixed(3) : "–";

// scope: chỉ xem 1 giải + nội dung; không truyền thì có ô lọc
export default function Stats({ events, regs, players, pairs, token, api, run, scope }) {
  const [own, setOwn] = useState([]);
  const [filter, setFilter] = useState("");
  const [query, setQuery] = useState("");
  useEffect(() => { if (!pairs) run(async () => setOwn((await api("listPairing", {}, token)).pairs)); }, []);
  const options = events.flatMap(ev => String(ev.noiDung).split(", ").map(c => ({ key: ev.id + "|" + c, label: ev.tenGiai + " · " + c })));
  const chosen = scope ? scope.giaiId + "|" + scope.noiDung : filter;
  const match = x => { const key = x.giaiId + "|" + x.noiDung; return chosen ? key === chosen : options.some(o => o.key === key); };
  const list = regs.filter(match);
  const count = s => list.filter(r => r.trangThai === s).length;
  const person = id => players.find(p => p.id === id) || {};
  const active = (pairs || own).filter(match);
  const paired = new Set();
  const rows = active.map(p => {
    [p.a, p.b].forEach(x => paired.add(p.giaiId + p.noiDung + x.vdvId));
    return { key: p.id, noiDung: p.noiDung, a: p.a.ten, b: p.b.ten, da: p.a.trinhDo, db: p.b.trinhDo,
      status: p.trangThai === "DA_GHEP" ? "Đã ghép" : "Chờ xác nhận", tone: p.trangThai === "DA_GHEP" ? "ok" : "wait" };
  }).concat(list.filter(r => !paired.has(r.giaiId + r.noiDung + r.vdvId)).map(r => {
    const v = person(r.vdvId), single = r.noiDung === "Đơn nam";
    const [status, tone] = r.trangThai === "TU_CHOI" ? ["Đã hủy", "bad"] : r.trangThai === "CHO_DUYET" ? ["Chờ duyệt", "wait"] : single ? ["Đã duyệt", "ok"] : ["Chưa có cặp", "wait"];
    return { key: r.id, noiDung: r.noiDung, a: v.hoTen || "?", b: "", da: v.trinhDoXacNhan || v.trinhDoKhai, db: "", status, tone };
  }));
  const teams = active.filter(p => p.trangThai === "DA_GHEP").length + list.filter(r => r.noiDung === "Đơn nam" && r.trangThai === "DA_DUYET").length;
  const shown = rows.filter(r => (r.a + " " + r.b).toLowerCase().includes(query.trim().toLowerCase()));

  return <section className="panel">
    <h3>👥 {list.length} lượt đăng ký · {teams} đội</h3>
    {!scope && <select value={filter} onChange={e => setFilter(e.target.value)}><option value="">Tất cả nội dung</option>{options.map(o => <option key={o.key} value={o.key}>{o.label}</option>)}</select>}
    <div className="stat-cards">{[["Chờ duyệt", count("CHO_DUYET")], ["Đã duyệt", count("DA_DUYET")], ["Đã hủy", count("TU_CHOI")], ["Số đội", teams]].map(([label, value]) =>
      <div key={label}><small>{label}</small><b>{value}</b></div>)}</div>
    <input placeholder="Tìm theo tên vận động viên" value={query} onChange={e => setQuery(e.target.value)} />
    <div className="table-wrap"><table>
      <thead><tr><th>STT</th><th>Vận động viên</th><th>Đồng đội</th><th>Điểm VĐV</th><th>Điểm ĐĐ</th><th>Tổng</th><th>Nội dung</th><th>Trạng thái</th></tr></thead>
      <tbody>{shown.map((r, i) => <tr key={r.key}><td>{i + 1}</td><td><b>{r.a}</b></td><td>{r.b || "–"}</td><td>{num(r.da)}</td><td>{num(r.db)}</td>
        <td><b>{num(Number(r.da || 0) + Number(r.db || 0))}</b></td><td>{r.noiDung}</td><td><span className={"tag " + r.tone}>{r.status}</span></td></tr>)}</tbody>
    </table></div>
  </section>;
}
