import React, { useEffect, useState } from "react";
import { useAlbum, ImageAdmin } from "./media.jsx";

const STYLES = ["🧩 Lưới ghép", "🎞 Dải phim", "✨ Trình chiếu"];
const FX = ["zoom", "flip", "whirl", "sweep"];

export default function Gallery({ apiUrl, admin, token, api, run, busy }) {
  const data = useAlbum(apiUrl, "gallery");
  const [style, setStyle] = useState(0);
  const [step, setStep] = useState(0);
  const [big, setBig] = useState(null);
  const [paused, setPaused] = useState(false);
  const { items, total } = data;
  useEffect(() => {
    if (style !== 2 || paused || big || items.length < 2) return;
    const t = setTimeout(() => setStep(step + 1), 3000);
    return () => clearTimeout(t);
  }, [style, step, paused, big, items.length]);
  const pic = (s, key, extra) => <img key={key} src={s.src} alt={s.chuThich || "Ảnh giải đấu"} title={s.chuThich} loading="lazy" onClick={() => setBig(s)} {...extra} />;
  const rows = [0, 1, 2].map(r => {
    let list = items.filter((_, i) => i % 3 === r);
    if (!list.length) list = items;
    while (list.length && list.length < 8) list = list.concat(list);
    return list;
  });
  const now = items.length ? items[step % items.length] : null;

  return <>
    <div className="section-head"><h2>Hình ảnh giải đấu</h2></div>
    {admin && <ImageAdmin album="gallery" max={100} side={1100} limit={90000} data={data} token={token} api={api} run={run} busy={busy} />}
    {!items.length ? <section className="panel"><p className="muted">{total ? "Đang tải ảnh…" : "Chưa có hình ảnh."}</p></section> : <>
      <div className="gallery-styles">{STYLES.map((name, i) => <button key={name} className={style === i ? "on" : ""} onClick={() => setStyle(i)}>{name}</button>)}
        {items.length < total && <span className="muted">Đang tải {items.length}/{total}…</span>}</div>
      {style === 0 && <div className="g-grid">{items.map((s, i) => pic(s, s.id, { style: { animationDelay: (i % 20) * 50 + "ms" } }))}</div>}
      {style === 1 && rows.map((list, r) => <div className="film" key={r}><div className="track" style={{ animationDuration: list.length * 5 + "s" }}>
        {list.concat(list).map((s, i) => pic(s, i))}</div></div>)}
      {style === 2 && now && <div className="g-show" onPointerEnter={() => setPaused(true)} onPointerLeave={() => setPaused(false)}>
        {pic(now, step, { style: { "--fx": FX[step % FX.length] } })}{now.chuThich && <p>{now.chuThich}</p>}</div>}
    </>}
    {big && <div className="overlay" onClick={() => setBig(null)}><figure className="g-big"><img src={big.src} alt="" /><figcaption>{big.chuThich}</figcaption></figure></div>}
  </>;
}
