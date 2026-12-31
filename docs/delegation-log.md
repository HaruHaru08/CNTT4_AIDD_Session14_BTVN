# Nhật ký giao việc

| STT | Lời giao (chép hoặc tóm tắt) | Agent làm gì | Tôi kiểm bằng cách | Nhận, sửa lại hay bỏ, vì sao | Commit |
|---|---|---|---|---|---|
| 1 | Giải thích app, vẽ sơ đồ Mermaid (chưa sửa code) | Đọc `server.js`, `src/App.jsx`, `package.json`, giải thích kiến trúc và vẽ 3 sơ đồ Mermaid | | | |
| 2 | Soát README cũ và ghi các chỗ sai vào `docs/handover.md` | Đối chiếu `README.md` với app đang chạy, tạo `docs/handover.md` và `docs/delegation-log.md` | | | |
| 3 | Viết test tái hiện Phiếu lỗi #7, chạy đỏ rồi sửa `server.js` và commit riêng | Tạo `test/orders.test.js` (chạy trượt 100000 !== 90000), sửa `weight >= 5` trong `server.js`, chạy lại xanh | Chạy `node --test test/orders.test.js` | | `9d69414` |
| 4 | Lập kế hoạch tính năng Giặt gấp, sao lưu `shop.db`, triển khai và commit riêng | Trình bày kế hoạch chờ duyệt, sao lưu `shop.db.bak`, cập nhật `server.js`, `src/App.jsx`, `src/style.css`, `test/orders.test.js`, build `dist/` | Chạy `npm run build`, `node --test test/orders.test.js` (3/3 pass), thử `GET /api/orders` với `shop.db` | | `5988b84` |
| 5 | Cập nhật `README.md` và hoàn thiện `docs/handover.md`, `docs/delegation-log.md` | Cập nhật `README.md` đúng với app hiện tại, điền đầy đủ thông tin bàn giao | Đối chiếu các mục với `git log` và kết quả chạy | | (chưa commit) |
