import React, { useState } from "react";

const PROVINCES = "Hà Nội,TP. Hồ Chí Minh,Hải Phòng,Đà Nẵng,Huế,Cần Thơ,An Giang,Bắc Ninh,Cà Mau,Cao Bằng,Đắk Lắk,Điện Biên,Đồng Nai,Đồng Tháp,Gia Lai,Hà Tĩnh,Hưng Yên,Khánh Hòa,Lai Châu,Lâm Đồng,Lạng Sơn,Lào Cai,Nghệ An,Ninh Bình,Phú Thọ,Quảng Ngãi,Quảng Ninh,Quảng Trị,Sơn La,Tây Ninh,Thái Nguyên,Thanh Hóa,Tuyên Quang,Vĩnh Long".split(",");
const fullPhone = p => { const s = p.replace(/\D/g, ""); return s.startsWith("0") ? s : "0" + s.replace(/^84/, ""); };
const saved = () => { try { return localStorage.getItem("pt-phone") || ""; } catch { return ""; } };

// Tự thêm dấu "/" khi gõ liền các số, ví dụ 29011987 thành 29/01/1987
function typeDate(e) {
  const el = e.target;
  el.setCustomValidity("");
  if (e.nativeEvent.inputType?.startsWith("delete")) return;
  if (/^\d+$/.test(el.value.replace(/\//g, "")) && !/^\d\//.test(el.value) && !/\/\d\//.test(el.value))
    el.value = el.value.replace(/\//g, "").slice(0, 8).replace(/^(\d{2})(\d)/, "$1/$2").replace(/^(\d{2}\/\d{2})(\d)/, "$1/$2");
}
// Đổi dd/mm/yyyy sang yyyy-mm-dd để lưu; trả về "" nếu ngày không có thật
function isoDate(v) {
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(String(v).trim());
  if (!m) return "";
  const iso = `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`, d = new Date(iso);
  return !isNaN(d) && d.toISOString().startsWith(iso) && +m[3] >= 1920 && d < new Date() ? iso : "";
}
function Phone(props) {
  return <div className="auth-row phone"><select aria-label="Mã quốc gia"><option>Vietnam +84</option></select>
    <input name="soDienThoai" type="tel" placeholder="Số điện thoại" autoComplete="username" required {...props} /></div>;
}
function Password({ name = "matKhau", placeholder = "Mật khẩu", ...rest }) {
  const [show, setShow] = useState(false);
  return <div className="pass"><input name={name} type={show ? "text" : "password"} placeholder={placeholder} required {...rest} />
    <button type="button" aria-label="Hiện hoặc ẩn mật khẩu" onClick={() => setShow(!show)}>👁</button></div>;
}
// Cắt vuông và nén ảnh còn 200px để lưu được trong một ô Google Sheets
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

export function ChangePassword({ busy, submit, save }) {
  return <form className="auth-card" onSubmit={e => submit(e, save, "Đã đổi mật khẩu.")}>
    <h2>Đổi mật khẩu</h2>
    <Password name="matKhauCu" placeholder="Mật khẩu hiện tại" />
    <Password name="matKhauMoi" placeholder="Mật khẩu mới (từ 8 ký tự)" minLength="8" />
    <button className="auth-btn" disabled={busy}>Lưu mật khẩu</button>
  </form>;
}

export default function Auth({ busy, submit, login, api, setNotice }) {
  const [view, setView] = useState("login");
  const [avatar, setAvatar] = useState("");
  async function pick(file) {
    if (!file?.type.startsWith("image/")) return;
    try { setAvatar(await shrink(file)); } catch { setNotice("Không đọc được ảnh, hãy chọn ảnh JPG hoặc PNG."); }
  }
  const go = v => { setView(v); setNotice(""); };
  const link = (v, text) => <button type="button" className="auth-link" onClick={() => go(v)}>{text}</button>;
  const head = title => <><div className="auth-icon">➜]</div><h2>{title}</h2></>;

  if (view === "forgot") return <form className="auth-card" onSubmit={e => submit(e, d => api("forgotPassword", d), "Nếu tài khoản có email, mật khẩu mới đã được gửi tới email đó.")}>
    {head("Quên mật khẩu")}
    <p>Nhập số điện thoại hoặc email. Mật khẩu mới sẽ được gửi qua email đã đăng ký. Nếu bạn không đăng ký email, hãy liên hệ Admin.</p>
    <input name="taiKhoan" placeholder="Số điện thoại hoặc email" required />
    <button className="auth-btn" disabled={busy}>Gửi mật khẩu mới</button>
    <div>{link("login", "Quay lại đăng nhập")}</div>
  </form>;

  if (view === "register") return <form className="auth-card" onPaste={e => pick(e.clipboardData.files[0])} onSubmit={e => {
    if (!avatar) { e.preventDefault(); return setNotice("Vui lòng chọn ảnh đại diện."); }
    if (!isoDate(e.currentTarget.ngaySinh.value)) { e.preventDefault(); return setNotice("Ngày sinh không hợp lệ, nhập theo dạng dd/mm/yyyy."); }
    submit(e, async d => {
      await api("register", { ...d, ngaySinh: isoDate(d.ngaySinh), soDienThoai: fullPhone(d.soDienThoai), dongY: d.dongY === "on", anhDaiDien: avatar });
      setAvatar(""); setView("login");
    }, "Đã đăng ký. Hồ sơ đang chờ Admin duyệt.");
  }}>
    {head("Đăng ký")}
    <p>Nhập thông tin của bạn. Hồ sơ sẽ được Admin duyệt.</p>
    <div className="avatar-row"><div className="avatar-box">{avatar ? <img src={avatar} alt="Ảnh đại diện" /> : "📷"}</div>
      <div><label className="pick">Chọn ảnh<input type="file" accept="image/*" hidden onChange={e => { pick(e.target.files[0]); e.target.value = ""; }} /></label>
        <button type="button" className="pick" onClick={() => setAvatar("")}>Xóa ảnh</button>
        <small>Ảnh đại diện (bắt buộc). Bạn cũng có thể dán ảnh (Ctrl+V).</small></div></div>
    <input name="hoTen" placeholder="Họ và tên" required />
    <input name="tenThuongGoi" placeholder="Tên thường gọi" />
    <Phone />
    <input name="email" type="email" placeholder="Email (không bắt buộc, dùng khi quên mật khẩu)" />
    <Password placeholder="Mật khẩu (từ 8 ký tự)" minLength="8" autoComplete="new-password" />
    <div className="auth-row">
      <label>Ngày sinh<input name="ngaySinh" inputMode="numeric" placeholder="dd/mm/yyyy" maxLength="10" autoComplete="bday" required onChange={typeDate} /></label>
      <label>Giới tính<select name="gioiTinh" required defaultValue=""><option value="" disabled>Giới tính</option><option>Nam</option><option>Nữ</option></select></label>
    </div>
    <input name="trinhDo" type="text" inputMode="decimal" pattern="[2-7]([.,][0-9]{1,3})?" title="Ví dụ 2.63 hoặc 2,63" placeholder="Trình độ (Nam 2.6–7, Nữ 2.0–7)" required />
    <select name="tinhThanh" required defaultValue=""><option value="" disabled>Chọn tỉnh thành</option>{PROVINCES.map(p => <option key={p}>{p}</option>)}</select>
    <label className="check"><input type="checkbox" name="dongY" required /> Tôi đồng ý với điều khoản sử dụng</label>
    <small>Điều khoản: thông tin và ảnh của bạn chỉ dùng để tổ chức giải, Ban tổ chức được xem.</small>
    <button className="auth-btn" disabled={busy}>Đăng ký</button>
    <div>{link("login", "Đã có tài khoản? Đăng nhập")}</div>
  </form>;

  return <form className="auth-card" onSubmit={e => submit(e, async d => {
    const phone = fullPhone(d.soDienThoai);
    await login({ soDienThoai: phone, matKhau: d.matKhau });
    try { d.nho ? localStorage.setItem("pt-phone", phone) : localStorage.removeItem("pt-phone"); } catch {}
  })}>
    {head("Đăng nhập")}
    <Phone defaultValue={saved()} />
    <Password autoComplete="current-password" />
    <label className="check"><input type="checkbox" name="nho" defaultChecked={!!saved()} /> Ghi nhớ số điện thoại</label>
    <button className="auth-btn" disabled={busy}>Đăng nhập</button>
    <div className="auth-links">{link("register", "Đăng ký")}{link("forgot", "Quên mật khẩu")}</div>
  </form>;
}
