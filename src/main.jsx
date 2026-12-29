import React, { useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import "./style.css";

const initialEvents = [
  { id: 1, name: "GIẢI PICKLEBALL NTT MỞ RỘNG", date: "2027-01-20", place: "Quảng Ngãi", fee: 200000, status: "Đang mở đăng ký", categories: ["Đôi nam", "Đôi nữ", "Đôi nam nữ", "Đơn nam"] }
];
const initialPlayers = [
  { id: 1, name: "Nguyễn Văn An", phone: "0900000001", gender: "Nam", level: "3.0", approved: true },
  { id: 2, name: "Trần Minh Bình", phone: "0900000002", gender: "Nam", level: "3.5", approved: true },
  { id: 3, name: "Lê Thị Hoa", phone: "0900000003", gender: "Nữ", level: "2.5", approved: true },
  { id: 4, name: "Phạm Thị Lan", phone: "0900000004", gender: "Nữ", level: "2.0", approved: false }
];
const tabs = ["Tổng quan", "Giải đấu", "Vận động viên", "Đăng ký", "Bốc thăm & lịch", "Kết quả"];
const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };
function App() {
  const [tab, setTab] = useState("Tổng quan");
  const [events, setEvents] = useState(() => read("pt-events", initialEvents));
  const [players, setPlayers] = useState(() => read("pt-players", initialPlayers));
  const [registrations, setRegistrations] = useState(() => read("pt-regs", []));
  const [matches, setMatches] = useState(() => read("pt-matches", []));
  const [eventName, setEventName] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [eventPlace, setEventPlace] = useState("");
  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState("Dữ liệu bản thử nghiệm đang lưu trên trình duyệt này.");
  const persist = (key, value, setter) => { setter(value); localStorage.setItem(key, JSON.stringify(value)); };
  const activeEvent = events[0];
  const approvedCount = players.filter(p => p.approved).length;
  const pendingCount = registrations.filter(r => r.status === "Chờ duyệt").length;
  const filteredPlayers = useMemo(() => players.filter(p => (p.name + p.phone).toLowerCase().includes(search.toLowerCase())), [players, search]);
  function addEvent(e) {
    e.preventDefault();
    if (!eventName.trim() || !eventDate || !eventPlace.trim()) return;
    const next = [{ id: Date.now(), name: eventName.trim(), date: eventDate, place: eventPlace.trim(), fee: 0, status: "Chuẩn bị", categories: ["Đôi nam", "Đôi nữ", "Đôi nam nữ", "Đơn nam"] }, ...events];
    persist("pt-events", next, setEvents); setEventName(""); setEventDate(""); setEventPlace(""); setNotice("Đã tạo giải đấu trên bản thử nghiệm.");
  }
  function approvePlayer(id) { persist("pt-players", players.map(p => p.id === id ? {...p, approved:true} : p), setPlayers); }
  function registerDemo() {
    const name = prompt("Họ và tên vận động viên:");
    const phone = prompt("Số điện thoại đăng nhập:");
    if (!name || !phone) return;
    if (players.some(p => p.phone === phone)) { alert("Số điện thoại đã tồn tại."); return; }
    const next = [...players, {id:Date.now(),name,phone,gender:"Chưa cập nhật",level:"Chưa khai báo",approved:false}];
    persist("pt-players",next,setPlayers);
    const regs = [...registrations,{id:Date.now(),player:name,event:activeEvent?.name || "Chưa chọn giải",category:"Chưa chọn nội dung",status:"Chờ duyệt"}];
    persist("pt-regs",regs,setRegistrations); setNotice("Đã ghi nhận hồ sơ mẫu, chờ Admin duyệt.");
  }
  function drawGroups() {
    const eligible = players.filter(p => p.approved);
    if (eligible.length < 2) { alert("Cần ít nhất 2 vận động viên đã được duyệt."); return; }
    const shuffled = [...eligible].sort(() => Math.random() - .5);
    const groups = shuffled.map((p,i) => ({...p, group: "Bảng " + String.fromCharCode(65 + (i % Math.max(1,Math.ceil(shuffled.length/4))))}));
    const rows = groups.map((p,i) => ({id:Date.now()+i, home:p.name, away:groups[(i+1)%groups.length].name, group:p.group, score:"", status:"Chưa thi đấu"})).filter((m,i)=>i%2===0 && m.home!==m.away);
    persist("pt-matches",rows,setMatches); setNotice("Đã tạo lượt ghép cặp mẫu. Admin cần rà soát và chốt trước khi công bố.");
  }
  function updateScore(id) {
    const score = prompt("Nhập tỷ số (ví dụ 11-8):");
    if (!score) return;
    persist("pt-matches",matches.map(m=>m.id===id?{...m,score,status:"Đã có kết quả"}:m),setMatches);
  }
  return <div className="app-shell">
    <header className="topbar"><div className="brand"><div className="brand-mark">P</div><div><strong>PICKLEBALL TOURNAMENT</strong><small>HỆ THỐNG QUẢN LÝ GIẢI ĐẤU</small></div></div><span className="admin-pill">BẢN THỬ NGHIỆM</span></header>
    <div className="hero"><div><p className="eyebrow">NỀN TẢNG TỔ CHỨC THI ĐẤU</p><h1>Quản lý giải đấu<br/><em>Pickleball</em> chuyên nghiệp</h1><p className="hero-copy">Đăng ký vận động viên · Quản lý nội dung · Bốc thăm · Lịch thi đấu · Kết quả</p></div><div className="hero-ball">🏓</div></div>
    <nav className="tabs">{tabs.map(t=><button key={t} className={tab===t?"tab active":"tab"} onClick={()=>setTab(t)}>{t}</button>)}</nav>
    <main>
      <div className="notice"><span>ℹ</span>{notice}</div>
      {tab==="Tổng quan" && <><div className="section-head"><div><p className="eyebrow">DASHBOARD</p><h2>Tổng quan hệ thống</h2></div><button className="primary" onClick={()=>setTab("Giải đấu")}>＋ Tạo giải đấu</button></div><div className="stats"><Stat label="Giải đấu" value={events.length} icon="🏆"/><Stat label="Vận động viên" value={players.length} icon="👥"/><Stat label="Đã duyệt" value={approvedCount} icon="✓"/><Stat label="Chờ xử lý" value={pendingCount} icon="◷"/></div><section className="panel"><div className="panel-title"><h3>Giải đấu gần đây</h3><button className="text-btn" onClick={()=>setTab("Giải đấu")}>Xem tất cả →</button></div>{events.map(ev=><div className="event-row" key={ev.id}><div className="event-icon">🏆</div><div className="grow"><b>{ev.name}</b><small>📍 {ev.place}　·　📅 {ev.date}</small></div><span className="status">{ev.status}</span></div>)}</section><section className="quick-grid"><button onClick={registerDemo}>＋ Đăng ký vận động viên</button><button onClick={()=>setTab("Bốc thăm & lịch")}>▦ Quản lý bốc thăm</button><button onClick={()=>setTab("Kết quả")}>✓ Cập nhật kết quả</button></section></>}
      {tab==="Giải đấu" && <><div className="section-head"><div><p className="eyebrow">TOURNAMENTS</p><h2>Quản lý giải đấu</h2></div></div><form className="panel form-grid" onSubmit={addEvent}><h3 className="full">Tạo giải đấu mới</h3><label>Tên giải đấu<input value={eventName} onChange={e=>setEventName(e.target.value)} placeholder="Nhập tên giải" required/></label><label>Ngày tổ chức<input type="date" value={eventDate} onChange={e=>setEventDate(e.target.value)} required/></label><label className="full">Địa điểm<input value={eventPlace} onChange={e=>setEventPlace(e.target.value)} placeholder="Địa điểm tổ chức" required/></label><div className="full"><button className="primary">Lưu giải đấu</button></div></form>{events.map(ev=><section className="panel event-card" key={ev.id}><div><span className="status">{ev.status}</span><h3>{ev.name}</h3><p>📅 {ev.date}　 📍 {ev.place}</p><div className="chips">{ev.categories.map(c=><span key={c}>{c}</span>)}</div></div></section>)}</>}
      {tab==="Vận động viên" && <><div className="section-head"><div><p className="eyebrow">ATHLETES</p><h2>Danh sách vận động viên</h2></div><button className="primary" onClick={registerDemo}>＋ Thêm vận động viên</button></div><input className="search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Tìm theo họ tên hoặc số điện thoại..."/><div className="panel table-wrap"><table><thead><tr><th>Họ và tên</th><th>Số điện thoại</th><th>Giới tính</th><th>Trình độ</th><th>Trạng thái</th><th></th></tr></thead><tbody>{filteredPlayers.map(p=><tr key={p.id}><td><b>{p.name}</b></td><td>{p.phone}</td><td>{p.gender}</td><td>{p.level}</td><td><span className={p.approved?"status":"status pending"}>{p.approved?"Đã duyệt":"Chờ duyệt"}</span></td><td>{!p.approved&&<button className="small-btn" onClick={()=>approvePlayer(p.id)}>Duyệt</button>}</td></tr>)}</tbody></table></div></>}
      {tab==="Đăng ký" && <><div className="section-head"><div><p className="eyebrow">REGISTRATION</p><h2>Đăng ký tham gia</h2></div><button className="primary" onClick={registerDemo}>＋ Đăng ký mẫu</button></div><section className="panel"><h3>Thông tin đăng ký</h3><p>Vận động viên đăng ký bằng số điện thoại. Hồ sơ và nội dung thi đấu cần được Admin kiểm tra, duyệt trước khi đưa vào danh sách bốc thăm.</p><div className="chips">{["Đôi nam","Đôi nữ","Đôi nam nữ","Đơn nam"].map(c=><span key={c}>{c}</span>)}</div></section><section className="panel"><h3>Danh sách chờ duyệt</h3>{registrations.length===0?<p className="muted">Chưa có đăng ký nào.</p>:registrations.map(r=><div className="event-row" key={r.id}><div className="grow"><b>{r.player}</b><small>{r.event} · {r.category}</small></div><span className="status pending">{r.status}</span></div>)}</section></>}
      {tab==="Bốc thăm & lịch" && <><div className="section-head"><div><p className="eyebrow">DRAW & SCHEDULE</p><h2>Bốc thăm và lịch thi đấu</h2></div><button className="primary" onClick={drawGroups}>⤨ Tạo bốc thăm mẫu</button></div><div className="notice warning">Bản thử nghiệm: thuật toán ghép cặp hiện chỉ tạo dữ liệu minh họa. Chưa áp dụng quy tắc hạt giống chính thức, số đội vào vòng loại hoặc tiêu chí xếp hạng.</div><section className="panel"><h3>Danh sách trận đấu</h3>{matches.length===0?<p className="muted">Chưa có trận đấu. Chọn “Tạo bốc thăm mẫu” để thử.</p>:matches.map(m=><div className="match-row" key={m.id}><span className="match-group">{m.group}</span><b>{m.home}</b><span className="vs">VS</span><b>{m.away}</b><span className="muted">{m.status}</span></div>)}</section></>}
      {tab==="Kết quả" && <><div className="section-head"><div><p className="eyebrow">MATCH RESULTS</p><h2>Kết quả thi đấu</h2></div></div><section className="panel"><h3>Cập nhật tỷ số</h3>{matches.length===0?<p className="muted">Chưa có trận đấu để nhập kết quả.</p>:matches.map(m=><div className="event-row" key={m.id}><div className="grow"><b>{m.home}　–　{m.away}</b><small>{m.group} · {m.status} {m.score&&" · Tỷ số: "+m.score}</small></div><button className="small-btn" onClick={()=>updateScore(m.id)}>Nhập tỷ số</button></div>)}</section></>}
    </main>
    <footer>© 2027 PICKLEBALL TOURNAMENT <span>·</span> NTT</footer>
  </div>;
}
function Stat({label,value,icon}) { return <div className="stat-card"><span>{icon}</span><div><strong>{value}</strong><small>{label}</small></div></div>; }
createRoot(document.getElementById("root")).render(<App/>);