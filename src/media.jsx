import React, { useEffect, useState } from "react";

// Ảnh đã tải được giữ trên máy (IndexedDB) để lần sau mở nhanh
const db = new Promise(ok => {
  try {
    const r = indexedDB.open("pt-anh", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("anh");
    r.onsuccess = () => ok(r.result); r.onerror = () => ok(null);
  } catch { ok(null); }
});
async function store(mode, task) {
  const d = await db; if (!d) return;
  return new Promise(ok => { const r = task(d.transaction("anh", mode).objectStore("anh")); r.onsuccess = () => ok(r.result); r.onerror = () => ok(); });
}
const get = async url => { const out = await (await fetch(url)).json(); if (!out.ok) throw new Error(); return out; };

export function useAlbum(apiUrl, album) {
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  async function load() {
    const list = (await get(`${apiUrl}?album=${album}`)).list;
    if (!Array.isArray(list)) return;
    setTotal(list.length);
    const src = {};
    for (const x of list) src[x.id] = await store("readonly", s => s.get(x.id));
    const show = () => setItems(list.filter(x => src[x.id]).map(x => ({ ...x, src: src[x.id] })));
    show();
    const missing = list.filter(x => !src[x.id]).map(x => x.id);
    for (let i = 0; i < missing.length; i += 5) { // tải từng đợt, hiện dần
      const { images } = await get(`${apiUrl}?album=${album}&ids=${missing.slice(i, i + 5).join(",")}`);
      for (const id in images) { src[id] = images[id]; store("readwrite", s => s.put(images[id], id)); }
      show();
    }
  }
  useEffect(() => { load().catch(() => {}); }, []);
  return { items, total, load };
}

function shrink(file, side, limit) {
  return new Promise((ok, no) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => {
      const c = document.createElement("canvas");
      let size = side, out;
      do {
        const k = Math.min(1, size / Math.max(img.width, img.height));
        c.width = img.width * k; c.height = img.height * k;
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        out = c.toDataURL("image/jpeg", .75);
        size *= .85;
      } while (out.length > limit);
      URL.revokeObjectURL(url); ok(out);
    };
    img.onerror = no; img.src = url;
  });
}

export function ImageAdmin({ album, max, side, limit, data, token, api, run, busy }) {
  const [caption, setCaption] = useState("");
  const { items, total, load } = data;
  const add = files => run(async () => {
    const list = files.slice(0, max - total);
    try { for (const f of list) await api("addImage", { album, anh: await shrink(f, side, limit), chuThich: caption }, token); }
    finally { await load(); }
    setCaption("");
  }, "Đã thêm ảnh.");
  const remove = id => { if (confirm("Xóa ảnh này?")) run(async () => { await api("removeImage", { album, id }, token); await load(); }, "Đã xóa ảnh."); };
  return <details className="panel banner-admin"><summary>🖼 Quản lý ảnh ({total}/{max})</summary>
    {total < max && <><input placeholder="Chú thích cho ảnh (không bắt buộc)" maxLength="80" value={caption} onChange={e => setCaption(e.target.value)} />
      <label>Chọn ảnh (chọn được nhiều ảnh)<input type="file" accept="image/*" multiple disabled={busy} onChange={e => { const f = Array.from(e.target.files); e.target.value = ""; if (f.length) add(f); }} /></label></>}
    <div className="banner-list">{items.map(s => <figure key={s.id}><img src={s.src} alt="" loading="lazy" /><figcaption>{s.chuThich}</figcaption>
      <button className="small-btn" disabled={busy} onClick={() => remove(s.id)}>Xóa</button></figure>)}</div>
  </details>;
}
