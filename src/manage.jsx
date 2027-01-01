import React, { useEffect, useState } from "react";
import Stats from "./stats.jsx";
import { DateInput, isoDate } from "./date.jsx";
const CONTENTS = ["Đôi nam", "Đôi nữ", "Đôi nam nữ", "Đôi hỗn hợp"];

// Giảm dần kích thước đến khi ảnh vừa một ô Google Sheets
function shrink(file) {
  return new Promise((ok, no) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => {
      const c = document.createElement("canvas");
      let size = 900, out;
      do {
        const k = Math.min(1, size / Math.max(img.width, img.height));
        c.width = img.width * k; c.height = img.height * k;
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        out = c.toDataURL("image/jpeg", .72);
        size *= .85;
      } while (out.length > 47000);
      URL.revokeObjectURL(url); ok(out);
    };
    img.onerror = no; img.src = url;
  });
}

export function TournamentAdmin({ ev, busy, act, contents, setNotice }) {
  const [edit, setEdit] = useState(false);
  const closed = ev.trangThai === "DONG";
  async function save(e) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    if (await act("updateTournament", { ...Object.fromEntries(fd), thoiGian: isoDate(fd.get("thoiGian")), hanDangKy: isoDate(fd.get("hanDangKy")), id: ev.id, noiDung: fd.getAll("noiDung") }, "Đã lưu giải đấu.")) setEdit(false);
  }
  async function poster(file) {
    if (!file) return;
    try { await act("setPoster", { id: ev.id, anh: await shrink(file) }, "Đã tải áp phích."); }
    catch { setNotice("Không đọc được ảnh."); }
  }
  return <div>
    <button className="small-btn" onClick={() => setEdit(!edit)}>{edit ? "Hủy sửa" : "Sửa"}</button>{" "}
    <button className="small-btn" disabled={busy} onClick={() => act("updateTournament", { id: ev.id, trangThai: closed ? "MO" : "DONG" })}>{closed ? "Mở đăng ký" : "Đóng đăng ký"}</button>{" "}
    <label>Áp phích: <input type="file" accept="image/*" disabled={busy} onChange={e => { poster(e.target.files[0]); e.target.value = ""; }} /></label>
    {edit && <form className="form-grid" onSubmit={save}>
      <label>Tên giải<input name="tenGiai" defaultValue={ev.tenGiai} required /></label>
      <label>Địa điểm<input name="diaDiem" defaultValue={ev.diaDiem} required /></label>
      <label>Ngày tổ chức<DateInput name="thoiGian" defaultValue={ev.thoiGian} /></label>
      <label>Hạn đăng ký<DateInput name="hanDangKy" defaultValue={ev.hanDangKy} /></label>
      <label>Lệ phí (đ)<input name="lePhi" maxLength="100" defaultValue={ev.lePhi} /></label>
      <div className="full chips">{contents.map(c => <span key={c}><input type="checkbox" name="noiDung" value={c} defaultChecked={String(ev.noiDung).split(", ").includes(c)} /> {c}</span>)}</div>
      <label className="full">Điều lệ giải (nội quy)<textarea name="dieuLe" rows="10" maxLength="20000" defaultValue={ev.dieuLe} /></label>
      <div className="full"><button className="primary" disabled={busy}>Lưu thay đổi</button></div>
    </form>}
  </div>;
}

export default function Pairing({ regs, players, token, admin, events, api, run, busy }) {
  const [data, setData] = useState(null);
  const [first, setFirst] = useState({});
  const refresh = async () => setData(await api("listPairing", {}, token));
  useEffect(() => { run(refresh); }, [token]);
  const send = (action, body, done) => run(async () => { await api(action, body, token); await refresh(); }, done);
  if (!data) return <p className="muted">Đang tải…</p>;
  const groups = events.flatMap(ev => CONTENTS.filter(c => String(ev.noiDung).split(", ").includes(c)).map(c => ({ ev, c, key: ev.id + c,
    free: data.free.filter(f => f.giaiId === ev.id && f.noiDung === c),
    pairs: data.pairs.filter(p => p.giaiId === ev.id && p.noiDung === c) }))).filter(g => g.free.length || g.pairs.length);
  const label = p => `${p.ten} (${p.trinhDo})`;
  const stats = admin && <Stats events={events} regs={regs} players={players} pairs={data.pairs} />;
  if (!groups.length) return <>{stats}<section className="panel"><p>Hiện không có nội dung đôi nào cần ghép.</p></section></>;

  const cards = groups.map(({ ev, c, key, free, pairs }) => {
    const chosen = admin ? free.find(f => f.vdvId === first[key]) : free.find(f => f.vdvId === data.me);
    const partners = chosen ? free.filter(f => f.vdvId !== chosen.vdvId && (c === "Đôi hỗn hợp" || (c === "Đôi nam nữ" ? f.gioiTinh !== chosen.gioiTinh : f.gioiTinh === chosen.gioiTinh))) : [];
    return <section className="panel" key={key}>
      <h3>{ev.tenGiai} · {c}</h3>
      {pairs.map((p, i) => <div className="event-row" key={p.id}><span className="stt">{i + 1}.</span>
        <div className="grow"><b>{label(p.a)} + {label(p.b)}</b><small>{p.trangThai === "DA_GHEP" ? "Đã ghép" : "Chờ xác nhận"}</small></div>
        {!admin && p.trangThai === "CHO_XAC_NHAN" && p.b.vdvId === data.me && <button className="small-btn" disabled={busy} onClick={() => send("respondPair", { id: p.id, dongY: true }, "Đã ghép đôi.")}>Đồng ý</button>}
        {admin && p.trangThai === "CHO_XAC_NHAN" && <button className="small-btn" disabled={busy} onClick={() => send("respondPair", { id: p.id, dongY: true }, "Đã duyệt cặp.")}>Duyệt cặp</button>}
        {(admin || p.trangThai === "CHO_XAC_NHAN") && <button className="small-btn" disabled={busy} onClick={() => { if (confirm("Hủy cặp " + p.a.ten + " + " + p.b.ten + "? Nếu đã bốc thăm, cặp này bị rút khỏi bảng; bảng thiếu đội thì phải bốc lại.")) send("respondPair", { id: p.id, dongY: false }, "Đã hủy cặp."); }}>Hủy cặp</button>}
        {admin && p.trangThai === "DA_GHEP" && <select value="" disabled={busy || !free.length} onChange={e => {
          const [oldId, newId] = e.target.value.split("|");
          const old = [p.a, p.b].find(x => x.vdvId === oldId), next = free.find(f => f.vdvId === newId);
          if (next && confirm("Thay " + old.ten + " bằng " + next.ten + "?")) send("replaceMember", { id: p.id, oldId, newId }, "Đã thay vận động viên.");
        }}>
          <option value="">Thay VĐV…</option>
          {[[p.a, p.b], [p.b, p.a]].map(([old, keep]) => <optgroup key={old.vdvId} label={"Thay " + old.ten}>
            {free.filter(f => c === "Đôi hỗn hợp" || (f.gioiTinh === keep.gioiTinh) === (c !== "Đôi nam nữ")).map(f => <option key={f.vdvId} value={old.vdvId + "|" + f.vdvId}>{label(f)}</option>)}
          </optgroup>)}
        </select>}
      </div>)}
      {admin && free.length > 1 && <label>Người thứ nhất<select value={first[key] || ""} onChange={e => setFirst({ ...first, [key]: e.target.value })}>
        <option value="">Chọn vận động viên</option>{free.map(f => <option key={f.vdvId} value={f.vdvId}>{label(f)}</option>)}</select></label>}
      {partners.map(f => <div className="event-row" key={f.vdvId}><div className="grow"><b>{label(f)}</b></div>
        <button className="small-btn" disabled={busy} onClick={() => send("pair", { giaiId: ev.id, noiDung: c, vdv1Id: chosen.vdvId, vdv2Id: f.vdvId }, admin ? "Đã ghép đôi." : "Đã gửi lời mời.")}>{admin ? "Ghép" : "Mời ghép đôi"}</button></div>)}
      {admin && <p className="muted">Chưa có cặp: {free.length} người.</p>}
    </section>;
  });
  return <>{stats}{cards}</>;
}

// admin1: chỉ thấy vận động viên, đồng đội hiện sau khi bốc thăm đồng đội
export function PartnerView({ token, api, run }) {
  const [list, setList] = useState(null);
  useEffect(() => { run(async () => setList(await api("partnerView", {}, token))); }, [token]);
  if (!list) return <p className="muted">Đang tải…</p>;
  if (!list.length) return <section className="panel"><p>Chưa có cặp đấu.</p></section>;
  return list.map(g => <section className="panel table-wrap" key={g.key}><h3>{g.label}</h3>
    <table><thead><tr><th>STT</th><th>Vận động viên</th><th>Đồng đội</th></tr></thead>
      <tbody>{g.rows.map((r, i) => <tr key={r.id}><td>{i + 1}</td><td><b>{r.a}</b></td><td>{r.b || <span className="muted">Chờ bốc thăm</span>}</td></tr>)}</tbody></table>
  </section>);
}
