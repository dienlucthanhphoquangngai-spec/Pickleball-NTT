import React, { useEffect, useState } from "react";

const MAX = 10;
// Thu nhỏ ảnh đến khi đủ nhẹ để lưu trong Google Sheets
function shrink(file) {
  return new Promise((ok, no) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => {
      const c = document.createElement("canvas");
      let size = 1600, out;
      do {
        const k = Math.min(1, size / Math.max(img.width, img.height));
        c.width = img.width * k; c.height = img.height * k;
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        out = c.toDataURL("image/jpeg", .75);
        size *= .85;
      } while (out.length > 170000);
      URL.revokeObjectURL(url); ok(out);
    };
    img.onerror = no; img.src = url;
  });
}
const cached = () => { try { return JSON.parse(localStorage.getItem("pt-banners")) || []; } catch { return []; } };

export default function Banner({ children, fallback, apiUrl, admin, token, api, run, busy }) {
  const [slides, setSlides] = useState(cached);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [caption, setCaption] = useState("");
  const count = slides.length, at = count ? index % count : 0;

  async function load() {
    const out = await (await fetch(apiUrl + "?banner=1")).json();
    if (!out.ok || !Array.isArray(out.banners)) return;
    setSlides(out.banners);
    try { localStorage.setItem("pt-banners", JSON.stringify(out.banners)); } catch {}
  }
  useEffect(() => { load().catch(() => {}); }, []);
  useEffect(() => {
    if (count < 2 || paused || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setTimeout(() => setIndex(at + 1), 5000);
    return () => clearTimeout(t);
  }, [at, count, paused]);

  const add = files => run(async () => {
    const list = [...files].slice(0, MAX - count);
    for (const f of list) await api("addBanner", { anh: await shrink(f), chuThich: caption }, token);
    setCaption(""); await load();
  }, "Đã thêm ảnh banner.");
  const remove = id => { if (confirm("Xóa ảnh banner này?")) run(async () => { await api("removeBanner", { id }, token); await load(); }, "Đã xóa ảnh."); };
  const next = count > 1 ? Array.from({ length: Math.min(count - 1, 4) }, (_, i) => (at + 1 + i) % count) : [];

  return <>
    <div className={count ? "hero banner" : "hero"} onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      {slides.map((s, i) => <img key={s.id} className={i === at ? "banner-bg on" : "banner-bg"} src={s.anh} alt="" />)}
      <div className="banner-title">{children}{count > 0 && slides[at].chuThich && <p key={at} className="banner-caption">{slides[at].chuThich}</p>}</div>
      {!count ? fallback : <div className="banner-side">
        <div className="banner-cards" key={at}>{next.map(i => <button key={slides[i].id} onClick={() => setIndex(i)} aria-label={slides[i].chuThich || "Ảnh " + (i + 1)}>
          <img src={slides[i].anh} alt="" /><span>{slides[i].chuThich}</span></button>)}</div>
        {count > 1 && <div className="banner-nav">
          <button aria-label="Ảnh trước" onClick={() => setIndex((at + count - 1) % count)}>‹</button>
          <button aria-label="Ảnh sau" onClick={() => setIndex(at + 1)}>›</button>
          <div className="banner-line"><i style={{ width: ((at + 1) / count) * 100 + "%" }} /></div><b>{at + 1}</b>
        </div>}
      </div>}
    </div>
    {admin && <details className="panel banner-admin"><summary>🖼 Quản lý ảnh banner ({count}/{MAX})</summary>
      {count < MAX && <><input placeholder="Chú thích cho ảnh (không bắt buộc)" maxLength="80" value={caption} onChange={e => setCaption(e.target.value)} />
        <label>Chọn ảnh (chọn được nhiều ảnh, nên dùng ảnh ngang)<input type="file" accept="image/*" multiple disabled={busy} onChange={e => { if (e.target.files.length) add(Array.from(e.target.files)); e.target.value = ""; }} /></label></>}
      <div className="banner-list">{slides.map(s => <figure key={s.id}><img src={s.anh} alt="" /><figcaption>{s.chuThich}</figcaption>
        <button className="small-btn" disabled={busy} onClick={() => remove(s.id)}>Xóa</button></figure>)}</div>
    </details>}
  </>;
}
