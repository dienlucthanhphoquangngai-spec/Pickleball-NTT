import React, { useEffect, useState } from "react";
import { useAlbum, ImageAdmin } from "./media.jsx";

export default function Banner({ children, fallback, apiUrl, admin, token, api, run, busy }) {
  const data = useAlbum(apiUrl, "banner");
  const slides = data.items;
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = slides.length, at = count ? index % count : 0;
  useEffect(() => {
    if (count < 2 || paused || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setTimeout(() => setIndex(at + 1), 3000);
    return () => clearTimeout(t);
  }, [at, count, paused]);
  const next = count > 1 ? Array.from({ length: Math.min(count - 1, 4) }, (_, i) => (at + 1 + i) % count) : [];

  return <>
    <div className={count ? "hero banner" : "hero"} onPointerEnter={() => setPaused(true)} onPointerLeave={() => setPaused(false)}>
      {count > 0 && <img key={slides[at].id} className="banner-bg" src={slides[at].src} alt="" />}
      <div className="banner-title">{children}{count > 0 && slides[at].chuThich && <p className="banner-caption">{slides[at].chuThich}</p>}</div>
      {!count ? fallback : <div className="banner-side">
        <div className="banner-cards" key={at}>{next.map(i => <button key={slides[i].id} onClick={() => setIndex(i)} aria-label={slides[i].chuThich || "Ảnh " + (i + 1)}>
          <img src={slides[i].src} alt="" /><span>{slides[i].chuThich}</span></button>)}</div>
        {count > 1 && <div className="banner-nav">
          <button aria-label="Ảnh trước" onClick={() => setIndex((at + count - 1) % count)}>‹</button>
          <button aria-label="Ảnh sau" onClick={() => setIndex(at + 1)}>›</button>
          <div className="banner-line"><i style={{ width: ((at + 1) / count) * 100 + "%" }} /></div><b>{at + 1}</b>
        </div>}
      </div>}
    </div>
    {admin && <ImageAdmin album="banner" max={50} side={1600} limit={140000} data={data} token={token} api={api} run={run} busy={busy} />}
  </>;
}
