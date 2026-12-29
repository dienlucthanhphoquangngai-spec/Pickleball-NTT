# PICKLEBALL TOURNAMENT

Web app quản lý giải đấu Pickleball, triển khai trên GitHub + Vercel.

## Chạy thử tại máy tính

1. Cài Node.js phiên bản LTS.
2. Tải repository về máy.
3. Mở Terminal tại thư mục dự án và chạy:

```bash
npm install
npm run dev
```

4. Mở địa chỉ localhost mà Vite hiển thị.

## Triển khai Vercel

1. Đăng nhập Vercel bằng GitHub.
2. Chọn **Add New → Project** và import repository `dienlucthanhphoquangngai-spec/Pickleball-NTT`.
3. Framework: Vite; Build Command: `npm run build`; Output Directory: `dist`.
4. Nhấn Deploy.

## Phạm vi bản khởi tạo

- Giao diện responsive, tông xanh #004B87, cam #F37021, đỏ #ED1C24.
- Các màn hình tổng quan, giải đấu, vận động viên, đăng ký, bốc thăm/lịch và kết quả.
- Có dữ liệu mẫu để xem giao diện và thao tác.
- Hiện dữ liệu thử nghiệm lưu trong localStorage của trình duyệt; chưa phải dữ liệu dùng chung giữa nhiều người và chưa kết nối Google Sheets.
- Màn bốc thăm hiện là minh họa, chưa áp dụng quy tắc hạt giống và thể thức chính thức. Admin phải rà soát trước khi công bố.

## Việc cần hoàn thiện trước khi vận hành thật

1. Backend xác thực số điện thoại + mật khẩu (mật khẩu phải hash; không lưu mật khẩu rõ trong Sheets).
2. Phân quyền Admin / vận động viên / trọng tài.
3. Cơ sở dữ liệu dùng chung và tích hợp Google Sheets theo cấu trúc bảng đã thống nhất.
4. Hoàn thiện ghép đôi, duyệt đăng ký, hạt giống, chia bảng, lịch và quy tắc tính điểm theo cấu hình giải.
5. Kiểm thử bảo mật, dữ liệu và luồng thi đấu trước khi mở đăng ký chính thức.

## Màu giao diện

- EVN blue: `#004B87`
- Orange: `#F37021`
- Red: `#ED1C24`
