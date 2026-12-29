import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "./style.css";
import Auth, { ChangePassword } from "./auth.jsx";
import Pairing, { TournamentAdmin } from "./manage.jsx";

const API = "https://script.google.com/macros/s/AKfycbzZYVuxzXLjjgFhryqjc0_yLOVE4E50RynwH0ZG59s96M5xOA2O6_0GgBRua47mwzR4GA/exec";
const CONTENTS = ["Đôi nam", "Đôi nữ", "Đôi nam nữ", "Đôi hỗn hợp", "Đơn nam"];
const tabs = ["Tổng quan", "Giải đấu", "Vận động viên", "Đăng ký", "Ghép đôi", "Bốc thăm & lịch", "Kết quả"];
const load = (s, k, d) => { try { return JSON.parse(s.getItem(k)) ?? d; } catch { return d; } };

// text/plain để trình duyệt không gửi preflight (Apps Script không hỗ trợ OPTIONS)
async function api(action, data, token) {
  const res = await fetch(API, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ action, data, token }) });
  const out = await res.json();
  if (!out.ok) throw new Error(out.error);
  return out.data;
}
const values = form => Object.fromEntries(new FormData(form));

function App() {
  const [tab, setTab] = useState("Tổng quan");
  const [session, setSession] = useState(() => load(sessionStorage, "pt-session", null));
  const [events, setEvents] = useState([]);
  const [players, setPlayers] = useState([]);
  const [regs, setRegs] = useState([]);
  const [profile, setProfile] = useState(null);
  const [matches, setMatches] = useState(() => load(localStorage, "pt-matches", []));
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const admin = session?.vaiTro === "ADMIN";

  function saveSession(s) {
    setSession(s); setPlayers([]); setRegs([]); setProfile(null);
    if (s) sessionStorage.setItem("pt-session", JSON.stringify(s)); else sessionStorage.removeItem("pt-session");
  }
  async function refresh(s = session) {
    setEvents(await api("listTournaments"));
    if (s?.vaiTro === "ADMIN") {
      setPlayers(await api("listAthletes", {}, s.token));
      setRegs(await api("listRegistrations", {}, s.token));
    } else if (s) setProfile((await api("me", {}, s.token)).hoSo);
  }
  async function run(task, done) {
    setBusy(true); setNotice("Đang xử lý…");
    try { await task(); setNotice(done || ""); return true; }
    catch (e) {
      if (e.message === "Vui lòng đăng nhập lại.") saveSession(null);
      setNotice(e instanceof TypeError || e instanceof SyntaxError ? "Không kết nối được máy chủ dữ liệu." : e.message);
      return false;
    } finally { setBusy(false); }
  }
  useEffect(() => { run(() => refresh()); }, []);

  const act = (action, data, done) => run(async () => { await api(action, data, session?.token); await refresh(); }, done);
  async function submit(e, task, done) {
    e.preventDefault();
    const form = e.currentTarget;
    if (await run(() => task(values(form), new FormData(form)), done)) form.reset();
  }
  const login = d => api("login", d).then(async s => { saveSession(s); await refresh(s); });
  const logout = () => { api("logout", {}, session.token).catch(() => {}); saveSession(null); };

  function saveMatches(m) { setMatches(m); localStorage.setItem("pt-matches", JSON.stringify(m)); }
  function draw() {
    const list = players.filter(p => p.trangThai === "DA_DUYET").sort(() => Math.random() - .5);
    if (list.length < 2) return setNotice("Cần ít nhất 2 vận động viên đã được duyệt.");
    const rows = [];
    for (let i = 0; i + 1 < list.length; i += 2) rows.push({ id: Date.now() + i, home: list[i].hoTen, away: list[i + 1].hoTen, score: "" });
    saveMatches(rows);
  }
  function score(id) {
    const s = prompt("Nhập tỷ số (ví dụ 11-8):");
    if (s) saveMatches(matches.map(m => m.id === id ? { ...m, score: s } : m));
  }
  const name = id => players.find(p => p.id === id)?.hoTen || id;
  const eventList = events.length === 0 ? <p className="muted">Chưa có giải đấu.</p> : events.map(ev =>
    <section className="panel event-card" key={ev.id}><div>
      {ev.apPhichUrl && <img className="poster" src={ev.apPhichUrl} alt={"Áp phích " + ev.tenGiai} />}
      <h3>{ev.tenGiai} {ev.trangThai === "DONG" && <small>(Đã đóng đăng ký)</small>}</h3>
      <p>📅 {ev.thoiGian}　📍 {ev.diaDiem}　· Lệ phí: {Number(ev.lePhi).toLocaleString("vi-VN")} đ　· Hạn đăng ký: {ev.hanDangKy}</p>
      <div className="chips">{String(ev.noiDung).split(", ").map(c => session?.vaiTro === "VDV"
        ? <button className="small-btn" disabled={busy} key={c} onClick={() => act("registerTournament", { giaiId: ev.id, noiDung: c }, "Đã gửi đăng ký, chờ Admin duyệt.")}>Đăng ký {c}</button>
        : <span key={c}>{c}</span>)}</div>
      {admin && tab === "Giải đấu" && <TournamentAdmin ev={ev} busy={busy} act={act} contents={CONTENTS} setNotice={setNotice} />}
    </div></section>);

  return <div className="app-shell">
    <header className="topbar"><div className="brand"><div className="brand-mark">P</div><div><strong>PICKLEBALL TOURNAMENT</strong><small>HỆ THỐNG QUẢN LÝ GIẢI ĐẤU</small></div></div>
      {session ? <button className="small-btn" onClick={logout}>Đăng xuất ({session.vaiTro})</button> : <button className="small-btn" onClick={() => setTab("Đăng ký")}>Đăng nhập</button>}</header>
    <div className="hero"><div><p className="eyebrow">NỀN TẢNG TỔ CHỨC THI ĐẤU</p><h1>Quản lý giải đấu<br /><em>Pickleball</em> chuyên nghiệp</h1></div><div className="hero-ball">🏓</div></div>
    <nav className="tabs">{tabs.map(t => <button key={t} className={tab === t ? "tab active" : "tab"} onClick={() => setTab(t)}>{t}</button>)}</nav>
    <main>
      {notice && <div className="notice" role="status">{notice}</div>}

      {(tab === "Tổng quan" || tab === "Giải đấu") && <>
        <div className="section-head"><h2>{tab === "Tổng quan" ? "Giải đấu" : "Quản lý giải đấu"}</h2></div>
        {tab === "Giải đấu" && admin && <form className="panel form-grid" onSubmit={e => submit(e, async (d, fd) => { await api("createTournament", { ...d, noiDung: fd.getAll("noiDung") }, session.token); await refresh(); }, "Đã tạo giải đấu.")}>
          <label>Tên giải<input name="tenGiai" required /></label>
          <label>Địa điểm<input name="diaDiem" required /></label>
          <label>Ngày tổ chức<input type="date" name="thoiGian" required /></label>
          <label>Hạn đăng ký<input type="date" name="hanDangKy" required /></label>
          <label>Lệ phí (đ)<input type="number" min="0" name="lePhi" defaultValue="0" /></label>
          <div className="full chips">{CONTENTS.map(c => <span key={c}><input type="checkbox" name="noiDung" value={c} defaultChecked /> {c}</span>)}</div>
          <div className="full"><button className="primary" disabled={busy}>Lưu giải đấu</button></div>
        </form>}
        {eventList}
      </>}

      {tab === "Vận động viên" && (!admin ? <section className="panel"><p>Chỉ Admin được xem danh sách vận động viên.</p></section> : <>
        <div className="panel table-wrap"><table><thead><tr><th>Họ và tên</th><th>Điện thoại</th><th>Giới tính</th><th>Trình độ</th><th></th></tr></thead>
          <tbody>{players.map(p => <tr key={p.id}><td>{p.anhDaiDien && <img className="avatar" src={p.anhDaiDien} alt="" />} <b>{p.hoTen}</b></td><td>{p.soDienThoai}</td><td>{p.gioiTinh}</td>
            <td>{p.trangThai === "DA_DUYET" ? p.trinhDoXacNhan : <input id={"lv" + p.id} type="text" inputMode="decimal" defaultValue={p.trinhDoKhai} />}</td>
            <td>{p.trangThai === "DA_DUYET" ? <span className="status">Đã duyệt</span> : <button className="small-btn" disabled={busy} onClick={() => act("approveAthlete", { vdvId: p.id, trinhDo: document.getElementById("lv" + p.id).value }, "Đã duyệt.")}>Duyệt</button>}
              <button className="small-btn" disabled={busy} onClick={() => { if (confirm("Cấp mật khẩu mới cho " + p.hoTen + "?")) run(async () => { const r = await api("adminResetPassword", { vdvId: p.id }, session.token); prompt("Sao chép và gửi cho vận động viên:", r.matKhau); }); }}>Cấp lại MK</button></td></tr>)}</tbody></table></div>
        <section className="panel"><h3>Đăng ký giải</h3>{regs.map(r => <div className="event-row" key={r.id}>
          <div className="grow"><b>{name(r.vdvId)}</b><small>{events.find(e => e.id === r.giaiId)?.tenGiai} · {r.noiDung} · {r.trangThai}</small></div>
          {r.trangThai === "CHO_DUYET" && <><button className="small-btn" disabled={busy} onClick={() => act("reviewRegistration", { id: r.id, duyet: true })}>Duyệt</button>
            <button className="small-btn" disabled={busy} onClick={() => act("reviewRegistration", { id: r.id, duyet: false })}>Từ chối</button></>}
        </div>)}</section>
      </>)}

      {tab === "Đăng ký" && (session ? <><section className="panel"><h3>Tài khoản</h3>
        {admin ? <p>Bạn đang đăng nhập với quyền Admin.</p> : profile && <p>{profile.anhDaiDien && <img className="avatar" src={profile.anhDaiDien} alt="" />} {profile.hoTen} · Trình độ {profile.trinhDoXacNhan || profile.trinhDoKhai} · {profile.trangThai === "DA_DUYET" ? "Đã duyệt" : "Chờ duyệt"}</p>}
      </section><ChangePassword busy={busy} submit={submit} save={d => api("changePassword", d, session.token)} /></>
        : <Auth busy={busy} submit={submit} login={login} api={api} setNotice={setNotice} />)}

      {tab === "Ghép đôi" && (session ? <Pairing token={session.token} admin={admin} events={events} api={api} run={run} busy={busy} />
        : <section className="panel"><p>Vui lòng đăng nhập để ghép đôi.</p></section>)}

      {(tab === "Bốc thăm & lịch" || tab === "Kết quả") && <>
        <div className="notice warning">Bản minh họa: trận đấu và tỷ số chỉ lưu trên trình duyệt này, chưa theo nội dung, bảng hay hạt giống.</div>
        {tab === "Bốc thăm & lịch" && admin && <button className="primary" onClick={draw}>⤨ Tạo bốc thăm mẫu</button>}
        <section className="panel">{matches.length === 0 ? <p className="muted">Chưa có trận đấu.</p> : matches.map(m => <div className="event-row" key={m.id}>
          <div className="grow"><b>{m.home} – {m.away}</b><small>{m.score || "Chưa có kết quả"}</small></div>
          {tab === "Kết quả" && admin && <button className="small-btn" onClick={() => score(m.id)}>Nhập tỷ số</button>}
        </div>)}</section>
      </>}
    </main>
    <footer>© 2027 PICKLEBALL TOURNAMENT <span>·</span> NTT</footer>
  </div>;
}
createRoot(document.getElementById("root")).render(<App />);
