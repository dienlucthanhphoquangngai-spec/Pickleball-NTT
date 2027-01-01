import React, { useState } from "react";
import { ChangePassword } from "./auth.jsx";

const STATUS = { CHO_DUYET: "Chờ duyệt", DA_DUYET: "Đã duyệt", TU_CHOI: "Từ chối", CHO_XAC_NHAN: "Chờ xác nhận", DA_GHEP: "Đã ghép", HUY: "Đã hủy" };
function shrink(file) {
  return new Promise((ok, no) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => {
      const c = document.createElement("canvas"), n = Math.min(img.width, img.height);
      c.width = c.height = 200;
      c.getContext("2d").drawImage(img, (img.width - n) / 2, (img.height - n) / 2, n, n, 0, 0, 200, 200);
      URL.revokeObjectURL(url); ok(c.toDataURL("image/jpeg", .75));
    };
    img.onerror = no; img.src = url;
  });
}

export function UserMenu({ admin, profile, token, api, run, busy, submit, refresh, logout }) {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState("");
  const [history, setHistory] = useState([]);
  const [avatar, setAvatar] = useState("");
  const name = admin ? "Quản trị" : profile?.hoTen || "Vận động viên";
  const level = profile?.trinhDoXacNhan || profile?.trinhDoKhai;
  const face = src => src ? <img className="avatar" src={src} alt="" /> : <span className="avatar initial">{name[0]}</span>;
  const show = v => { setOpen(false); setView(v); setAvatar(""); if (v === "history") run(async () => setHistory(await api("myHistory", {}, token))); };
  return <div className="user-menu">
    <button className="user-btn" aria-expanded={open} onClick={() => setOpen(!open)}>{face(profile?.anhDaiDien)}<span>{name}</span> ▾</button>
    {open && <div className="dropdown">
      <div className="who">{face(profile?.anhDaiDien)}<div><b>{name}</b><small>{admin ? "Admin" : `VĐV · Trình ${level || "?"}${profile?.donVi ? " · " + profile.donVi : ""}`}</small></div></div>
      {!admin && <><button onClick={() => show("profile")}>👤 Hồ sơ của tôi</button><button onClick={() => show("history")}>🕘 Lịch sử thao tác</button></>}
      <button onClick={() => show("password")}>🔑 Đổi mật khẩu</button>
      <button onClick={logout}>↩ Đăng xuất</button>
    </div>}
    {view && <div className="overlay"><div className="modal">
      <button className="small-btn" onClick={() => setView("")}>✕ Đóng</button>
      {view === "password" && <ChangePassword busy={busy} submit={submit} save={d => api("changePassword", d, token)} />}
      {view === "history" && <><h3>Lịch sử thao tác</h3>{history.length === 0 && <p>Chưa có.</p>}{history.map((h, i) =>
        <p key={i}><b>{h.viec} {h.noiDung}</b><br />{h.giai} · {STATUS[h.trangThai] || h.trangThai}{h.ngay && " · " + new Date(h.ngay).toLocaleDateString("en-GB")}</p>)}</>}
      {view === "profile" && profile && <form className="form-grid" onSubmit={e => submit(e, async d => { await api("updateProfile", { ...d, anhDaiDien: avatar }, token); await refresh(); setView(""); }, "Đã lưu hồ sơ.")}>
        <label className="full">{face(avatar || profile.anhDaiDien)} Đổi ảnh<input type="file" accept="image/*" onChange={async e => { if (e.target.files[0]) setAvatar(await shrink(e.target.files[0])); }} /></label>
        <label>Họ và tên<input name="hoTen" defaultValue={profile.hoTen} required /></label>
        <label>Tên thường gọi<input name="tenThuongGoi" defaultValue={profile.tenThuongGoi} /></label>
        <label>Số điện thoại (đăng nhập)<input value={profile.soDienThoai} disabled /></label>
        <label>Email<input name="email" type="email" defaultValue={profile.email} /></label>
        <label>Đơn vị / CLB<input name="donVi" defaultValue={profile.donVi} /></label>
        <label>Trình độ<input name="trinhDo" defaultValue={level} disabled={profile.trangThai === "DA_DUYET"} /></label>
        <div className="full"><button className="primary" disabled={busy}>Lưu hồ sơ</button></div>
      </form>}
    </div></div>}
  </div>;
}

const HEAD = ["Họ và tên", "Giới tính", "Số điện thoại", "Đơn vị/CLB", "Trình độ", "Nội dung thi đấu", "Email"];
function download(filename, rows) {
  const csv = "\uFEFF" + rows.map(r => r.map(v => `"${String(v ?? "").replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`).join(",")).join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" })); a.download = filename; a.click();
}
// Tách bảng: dán từ Excel dùng tab, tệp CSV dùng "," hoặc ";" và có thể có dấu nháy
function split(text) {
  const first = text.split("\n")[0], sep = first.includes("\t") ? "\t" : first.includes(";") ? ";" : ",";
  const rows = [[""]]; let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i], row = rows[rows.length - 1];
    if (c === '"' && (quoted || !row[row.length - 1])) { if (quoted && text[i + 1] === '"') { row[row.length - 1] += c; i++; } else quoted = !quoted; }
    else if (c === sep && !quoted) row.push("");
    else if (c === "\n" && !quoted) rows.push([""]);
    else if (c !== "\r") row[row.length - 1] += c;
  }
  return rows.map(r => r.map(v => v.trim())).filter(r => r.some(Boolean) && r[0] !== HEAD[0]);
}
function parse(text, contents) {
  const seen = new Set();
  return split(text.replace(/^\uFEFF/, "")).map(([hoTen, gt, sdt = "", donVi = "", trinhDo = "", nd = "", email = ""]) => {
    let soDienThoai = sdt.replace(/[^\d]/g, "");
    if (soDienThoai.length === 9) soDienThoai = "0" + soDienThoai; // Excel làm mất số 0 đầu
    const gioiTinh = { nam: "Nam", "nữ": "Nữ" }[String(gt).toLowerCase().normalize("NFC")];
    const noiDung = nd.split(/[;,+]/).map(x => x.trim()).filter(Boolean).map(x => contents.find(c => c.toLowerCase() === x.toLowerCase().normalize("NFC")) || x);
    const errors = [];
    if (!hoTen) errors.push("thiếu tên");
    if (!gioiTinh) errors.push("sai giới tính");
    if (!/^0\d{9}$/.test(soDienThoai)) errors.push("sai SĐT");
    else if (seen.has(soDienThoai)) errors.push("trùng SĐT trong danh sách");
    seen.add(soDienThoai);
    const level = Number(trinhDo.replace(",", "."));
    if (!(level >= (gioiTinh === "Nữ" ? 2 : 2.6) && level <= 7)) errors.push("sai trình độ");
    if (noiDung.length && !contents.length) errors.push("chưa chọn giải ở ô \"Đăng ký vào giải\"");
    else if (noiDung.some(c => !contents.includes(c))) errors.push("nội dung không có trong giải đã chọn");
    return { hoTen, gioiTinh, soDienThoai, donVi, trinhDo, noiDung, email, errors };
  });
}

export function ImportAthletes({ events, token, api, run, busy, refresh }) {
  const [picked, setGiai] = useState(null);
  const giaiId = picked ?? events.find(e => e.trangThai !== "DONG")?.id ?? ""; // mặc định chọn giải đang mở
  const [text, setText] = useState("");
  const [result, setResult] = useState([]);
  const ev = events.find(e => e.id === giaiId);
  const rows = text ? parse(text, ev ? String(ev.noiDung).split(", ") : []) : [];
  const good = rows.filter(r => !r.errors.length);
  const save = () => run(async () => {
    let done = [];
    for (let i = 0; i < good.length; i += 10) { // chia nhỏ để máy chủ không quá tải
      done = done.concat(await api("importAthletes", { giaiId, rows: good.slice(i, i + 10) }, token));
      setResult(done);
    }
    setText(""); await refresh();
  }, "Đã nhập xong. Hãy tải danh sách mật khẩu trước khi rời trang.");
  return <section className="panel"><h3>Nhập danh sách vận động viên</h3>
    <p><button className="small-btn" onClick={() => download("mau-van-dong-vien.csv", [HEAD, ["Nguyễn Văn A", "Nam", "0901234567", "CLB NTT", "3.0", "Đôi nam; Đơn nam", ""]])}>⬇ Tải file mẫu</button></p>
    <label>Đăng ký vào giải<select value={giaiId} onChange={e => setGiai(e.target.value)}><option value="">Không đăng ký giải</option>{events.map(e => <option key={e.id} value={e.id}>{e.tenGiai}</option>)}</select></label>
    <p><input type="file" accept=".csv,.txt,.tsv" onChange={async e => { const f = e.target.files[0]; e.target.value = ""; if (f) setText(await f.text()); }} /></p>
    <textarea rows="5" placeholder={"Hoặc dán từ Excel, đúng thứ tự cột:\n" + HEAD.join(" | ")} value={text} onChange={e => setText(e.target.value)} />
    {rows.length > 0 && <><div className="table-wrap"><table><thead><tr><th>Họ tên</th><th>SĐT</th><th>Trình</th><th>Kiểm tra</th></tr></thead>
      <tbody>{rows.map((r, i) => <tr key={i}><td>{r.hoTen}</td><td>{r.soDienThoai}</td><td>{r.trinhDo}</td><td className={r.errors.length ? "bad" : ""}>{r.errors.join(", ") || "✓"}</td></tr>)}</tbody></table></div>
      <button className="primary" disabled={busy || !good.length} onClick={save}>Xác nhận nhập {good.length}/{rows.length} dòng hợp lệ</button></>}
    {result.length > 0 && <><p>Thành công {result.filter(r => r.ok).length}/{result.length}.
      <button className="small-btn" onClick={() => download("ket-qua-nhap.csv", [["Họ tên", "Số điện thoại", "Mật khẩu", "Ghi chú"], ...result.map(r => [r.hoTen, r.soDienThoai, r.matKhau, r.ok ? (r.matKhau ? "Tài khoản mới" : "Đã có tài khoản") : r.loi])])}>⬇ Tải danh sách mật khẩu</button></p>
      {result.filter(r => !r.ok).map((r, i) => <p className="bad" key={i}>{r.hoTen}: {r.loi}</p>)}</>}
  </section>;
}
