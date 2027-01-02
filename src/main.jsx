import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "./style.css";
import Banner from "./banner.jsx";
import Gallery from "./gallery.jsx";
import { DateInput, fmtDate, isoDate } from "./date.jsx";
import paddle from "./vot.jpg";
import ball from "./banh.png";
import Auth, { ChangePassword } from "./auth.jsx";
import Draw from "./draw.jsx";
import { UserMenu, ImportAthletes } from "./account.jsx";
import Pairing, { TournamentAdmin, PartnerView } from "./manage.jsx";

const API = "https://script.google.com/macros/s/AKfycbzZYVuxzXLjjgFhryqjc0_yLOVE4E50RynwH0ZG59s96M5xOA2O6_0GgBRua47mwzR4GA/exec";
const CONTENTS = ["Đôi nam", "Đôi nữ", "Đôi nam nữ", "Đôi hỗn hợp", "Đơn nam"];
const tabs = ["Tổng quan", "Giải đấu", "Vận động viên", "Đăng ký", "Ghép đôi", "Bốc thăm & lịch", "Kết quả", "Hình ảnh giải đấu"];
const load = (s, k, d) => { try { return JSON.parse(s.getItem(k)) ?? d; } catch { return d; } };

// text/plain để trình duyệt không gửi preflight (Apps Script không hỗ trợ OPTIONS)
async function api(action, data, token) {
  const res = await fetch(API, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ action, data, token }) });
  const out = await res.json();
  if (!out.ok) throw new Error(out.error);
  return out.data;
}
// Bỏ dấu để gõ "phung" vẫn tìm ra "Phụng"
const plain = v => String(v || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase();
const values = form => Object.fromEntries(new FormData(form));

function App() {
  const [tab, setTab] = useState("Tổng quan");
  const [session, setSession] = useState(() => load(sessionStorage, "pt-session", null));
  const [events, setEvents] = useState(() => load(localStorage, "pt-events", []));
  const [closedPoster, setClosedPoster] = useState(false);
  const [players, setPlayers] = useState([]);
  const [regs, setRegs] = useState([]);
  const [profile, setProfile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState("");
  const [pending, setPending] = useState(null); // kết quả bốc thử, chỉ có trên máy Admin
  const [notice, setNotice] = useState("");
  const admin = session?.vaiTro === "ADMIN" || session?.vaiTro === "ADMIN1";
  const limited = session?.vaiTro === "ADMIN1"; // Ghép đôi chỉ xem, đồng đội ẩn đến khi bốc

  function saveSession(s) {
    setSession(s); setPending(null); setPlayers([]); setRegs([]); setProfile(null);
    if (s) sessionStorage.setItem("pt-session", JSON.stringify(s)); else sessionStorage.removeItem("pt-session");
  }
  async function refresh(s = session) {
    const list = await api("listTournaments");
    setEvents(list);
    try { localStorage.setItem("pt-events", JSON.stringify(list)); } catch {}
    if (s?.vaiTro === "ADMIN" || s?.vaiTro === "ADMIN1") {
      setPlayers(await api("listAthletes", {}, s.token));
      setRegs(await api("listRegistrations", {}, s.token));
    } else if (s) {
      const me = await api("me", {}, s.token);
      setProfile(me.hoSo && { ...me.hoSo, soDienThoai: me.soDienThoai });
    }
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

  const name = id => players.find(p => p.id === id)?.hoTen || id;
  // Đăng xuất hoặc hết phiên thì rời tab chỉ dành cho Admin
  useEffect(() => { if (!admin && (tab === "Giải đấu" || tab === "Vận động viên")) setTab("Tổng quan"); }, [admin, tab]);
  const featured = events.find(ev => ev.apPhichUrl && ev.trangThai !== "DONG");
  const word = plain(search.trim()), digits = search.replace(/[\s.\-]/g, "");
  const found = players.filter(p => !word || plain(p.hoTen + " " + p.tenThuongGoi).includes(word) || (/^\d+$/.test(digits) && String(p.soDienThoai || "").includes(digits)));
  const eventList = events.length === 0 ? <p className="muted">Chưa có giải đấu.</p> : events.map(ev =>
    <section className="panel event-card" key={ev.id}><div>
      {ev.apPhichUrl && <img className="poster" src={ev.apPhichUrl} alt={"Áp phích " + ev.tenGiai} />}
      <h3>{ev.tenGiai} {ev.trangThai === "DONG" && <small>(Đã đóng đăng ký)</small>}</h3>
      <p>📅 {fmtDate(ev.thoiGian)}　📍 {ev.diaDiem}　· Lệ phí: {/^\d+$/.test(ev.lePhi) ? Number(ev.lePhi).toLocaleString("vi-VN") + " đ" : ev.lePhi || "–"}　· Hạn đăng ký: {fmtDate(ev.hanDangKy)}</p>
      {ev.dieuLe && <details className="rules"><summary>📋 Điều lệ giải đấu</summary><p>{ev.dieuLe}</p></details>}
      <div className="chips">{String(ev.noiDung).split(", ").map(c => session?.vaiTro === "VDV"
        ? <button className="small-btn" disabled={busy} key={c} onClick={() => act("registerTournament", { giaiId: ev.id, noiDung: c }, "Đã gửi đăng ký, chờ Admin duyệt.")}>Đăng ký {c}</button>
        : <span key={c}>{c}</span>)}
        {!session && ev.trangThai !== "DONG" && <button className="small-btn login-hint" onClick={() => setTab("Đăng ký")}>👉 Đăng nhập để đăng ký</button>}</div>
      {admin && tab === "Giải đấu" && <TournamentAdmin ev={ev} busy={busy} act={act} contents={CONTENTS} setNotice={setNotice} />}
    </div></section>);

  return <div className="app-shell">
    <header className="topbar"><div className="brand"><div className="brand-mark">P</div><div><strong>PICKLEBALL NTT</strong><small>HỆ THỐNG QUẢN LÝ GIẢI ĐẤU</small></div></div>
      {session ? <UserMenu admin={admin} profile={profile} token={session.token} api={api} run={run} busy={busy} submit={submit} refresh={refresh} logout={logout} /> : <button className="small-btn" onClick={() => setTab("Đăng ký")}>Đăng nhập</button>}</header>
    <Banner apiUrl={API} admin={admin} token={session?.token} api={api} run={run} busy={busy}
      fallback={<div className="hero-art"><img src={paddle} alt="Vợt pickleball" /><img className="ball" src={ball} alt="Bóng pickleball" /></div>}>
      <p className="eyebrow">NỀN TẢNG TỔ CHỨC THI ĐẤU</p><h1>Giải Pickleball NTT<br /><em>Giao lưu</em> Kết nối anh em </h1>
    </Banner>
    <div className="sticky-bar">
      <nav className="tabs">{tabs.filter(t => (admin || (t !== "Giải đấu" && t !== "Vận động viên"))).map(t => <button key={t} className={tab === t ? "tab active" : "tab"} onClick={() => setTab(t)}>{t}</button>)}</nav>
      {notice && <div className="notice" role="status">{notice}</div>}
    </div>
    <main>

      {(tab === "Tổng quan" || tab === "Giải đấu") && <>
        <div className="section-head"><h2>{tab === "Tổng quan" ? "Giải đấu" : "Quản lý giải đấu"}</h2></div>
        {tab === "Giải đấu" && admin && <form className="panel form-grid" onSubmit={e => submit(e, async (d, fd) => { await api("createTournament", { ...d, thoiGian: isoDate(d.thoiGian), hanDangKy: isoDate(d.hanDangKy), noiDung: fd.getAll("noiDung") }, session.token); await refresh(); }, "Đã tạo giải đấu.")}>
          <label>Tên giải<input name="tenGiai" required /></label>
          <label>Địa điểm<input name="diaDiem" required /></label>
          <label>Ngày tổ chức<DateInput name="thoiGian" /></label>
          <label>Hạn đăng ký<DateInput name="hanDangKy" /></label>
          <label>Lệ phí (đ)<input name="lePhi" maxLength="100" placeholder="Ví dụ: 500.000 đ/người hoặc Miễn phí" /></label>
          <div className="full chips">{CONTENTS.map(c => <span key={c}><input type="checkbox" name="noiDung" value={c} defaultChecked /> {c}</span>)}</div>
          <label className="full">Điều lệ giải (nội quy)<textarea name="dieuLe" rows="8" maxLength="20000" /></label>
          <div className="full"><button className="primary" disabled={busy}>Lưu giải đấu</button></div>
        </form>}
        {eventList}
      </>}

      {tab === "Vận động viên" && (!admin ? <section className="panel"><p>Chỉ Admin được xem danh sách vận động viên.</p></section> : <>
        <ImportAthletes events={events} token={session.token} api={api} run={run} busy={busy} refresh={refresh} />
        <input className="picker search" type="search" placeholder="🔍 Tìm theo tên hoặc số điện thoại" value={search} onChange={e => setSearch(e.target.value)} />
        <p className="muted">{found.length}/{players.length} vận động viên</p>
        <div className="panel table-wrap"><table><thead><tr><th>Họ và tên</th><th>Điện thoại</th><th>Giới tính</th><th>Trình độ</th><th></th></tr></thead>
          <tbody>{found.map(p => <tr key={p.id}><td>{p.anhDaiDien && <img className="avatar" src={p.anhDaiDien} alt="" />} <b>{p.hoTen}</b></td><td>{p.soDienThoai}</td><td>{p.gioiTinh}</td>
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

      {tab === "Ghép đôi" && limited && <PartnerView token={session.token} api={api} run={run} />}
      {tab === "Ghép đôi" && !limited && (session ? <Pairing regs={regs} players={players} token={session.token} admin={admin} events={events} api={api} run={run} busy={busy} />
        : <section className="panel"><p>Vui lòng đăng nhập để ghép đôi.</p></section>)}

      {tab === "Ghép đôi" && admin && !limited && <Draw setup admin pending={pending} setPending={setPending} goDraw={() => setTab("Bốc thăm & lịch")} token={session.token} events={events} api={api} run={run} busy={busy} />}

      {tab === "Hình ảnh giải đấu" && <Gallery apiUrl={API} admin={admin} token={session?.token} api={api} run={run} busy={busy} />}
      {(tab === "Bốc thăm & lịch" || tab === "Kết quả") && <Draw key={tab} pending={pending} setPending={setPending} result={tab === "Kết quả"} admin={admin} token={session?.token} events={events} api={api} run={run} busy={busy} />}
    </main>
    {featured && !admin && !closedPoster && <div className="overlay" role="dialog" aria-modal="true" aria-label={featured.tenGiai} onClick={() => setClosedPoster(true)}>
      <div className="overlay-box" onClick={e => e.stopPropagation()}>
        <button className="overlay-close" aria-label="Đóng" onClick={() => setClosedPoster(true)}>✕</button>
        <img src={featured.apPhichUrl} alt={"Áp phích " + featured.tenGiai} />
        <button className="primary" onClick={() => { setClosedPoster(true); setTab(session ? "Tổng quan" : "Đăng ký"); }}>{session ? "Xem giải đấu" : "Đăng nhập để đăng ký"}</button>
      </div>
    </div>}
    <footer>© 2027 PICKLEBALL TOURNAMENT <span>·</span> NTT</footer>
  </div>;
}
createRoot(document.getElementById("root")).render(<App />);
