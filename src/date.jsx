import React from "react";

// Hiển thị yyyy-mm-dd thành dd/mm/yyyy
export const fmtDate = v => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(v || "")); return m ? `${m[3]}/${m[2]}/${m[1]}` : v || ""; };

// Đổi dd/mm/yyyy sang yyyy-mm-dd để lưu; trả về "" nếu ngày không có thật
export function isoDate(v) {
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(String(v).trim());
  if (!m) return "";
  const iso = `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`, d = new Date(iso);
  return !isNaN(d) && d.toISOString().startsWith(iso) ? iso : "";
}

// Tự thêm dấu "/" khi gõ liền các số, ví dụ 29011987 thành 29/01/1987
function typeDate(e) {
  const el = e.target;
  if (!e.nativeEvent.inputType?.startsWith("delete") && /^\d+$/.test(el.value.replace(/\//g, "")) && !/^\d\//.test(el.value) && !/\/\d\//.test(el.value))
    el.value = el.value.replace(/\//g, "").slice(0, 8).replace(/^(\d{2})(\d)/, "$1/$2").replace(/^(\d{2}\/\d{2})(\d)/, "$1/$2");
  el.setCustomValidity(!el.value || isoDate(el.value) ? "" : "Nhập ngày đúng theo dạng dd/mm/yyyy");
}

export function DateInput({ defaultValue, ...rest }) {
  return <input inputMode="numeric" placeholder="dd/mm/yyyy" maxLength="10" required defaultValue={fmtDate(defaultValue)} onChange={typeDate} {...rest} />;
}
