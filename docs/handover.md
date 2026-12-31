# Tài liệu bàn giao: Giặt Là Cô Ba

Người bàn giao: Đỗ Đức Cương                     Ngày: 2026-12-31

## App làm gì

Ứng dụng web quản lý tiệm giặt là **Giặt Là Cô Ba** gồm:
- Tạo phiếu giặt mới (tên khách, số điện thoại, dịch vụ: Giặt / Giặt sấy / Giặt ủi, số kg) với phần tạm tính tiền.
- Tìm kiếm phiếu theo tên/SĐT và lọc theo trạng thái.
- Chuyển trạng thái phiếu theo vòng đời (`Mới nhận` → `Đang giặt` → `Chờ trả` → `Đã trả`, hoặc `Đã huỷ` từ `Mới nhận`).
- Thống kê số phiếu đã trả và doanh thu trong ngày.

## Cách chạy và kiểm

- Cài dependencies (nếu chưa có): `npm install`
- Build giao diện React ra `dist/`: `npm run build`
- Chạy server (mặc định cổng `4310`, CSDL `shop.db`): `npm start`
  - Có thể cấu hình biến môi trường `PORT` và `DB_PATH`.
  - Mở trình duyệt tại `http://localhost:4310`.
- Chạy dev frontend (tùy chọn, cổng `4311`, proxy `/api` về `4310`): `npm run dev`

## Sơ đồ

```mermaid
flowchart LR
    User["Nhân viên quầy (Trình duyệt)"] -->|"Mở http://localhost:4310"| Static["Server tĩnh (dist/)"]
    User -->|"Tạo phiếu, lọc, đổi trạng thái"| UI["React App (src/App.jsx)"]
    UI -->|"GET/POST /api/orders, /api/report"| API["Node.js HTTP Server (server.js)"]
    API -->|"node:sqlite (DatabaseSync)"| DB[("SQLite (shop.db)")]
```

```mermaid
erDiagram
    ORDERS {
        INTEGER id PK
        TEXT customer
        TEXT phone
        TEXT service
        REAL weight
        INTEGER total
        TEXT status
        TEXT received_date
        TEXT pickup_date
        TEXT delivered_date
    }
```

```mermaid
stateDiagram-v2
    [*] --> received: POST /api/orders
    received --> washing: POST /api/orders/:id/status
    received --> cancelled: POST /api/orders/:id/status
    washing --> ready: POST /api/orders/:id/status
    ready --> delivered: POST /api/orders/:id/status
    delivered --> [*]
    cancelled --> [*]
```

Ba điều agent giải thích mà tôi đã tự đối chiếu:

| Điều agent nói | Tôi kiểm bằng cách | Đúng hay sai |
|---|---|---|
| (Bạn tự điền sau khi kiểm) | | |
| | | |
| | | |

## README cũ sai ở đâu

1. **Lệnh chạy sai**: README ghi `npm run server`, thực tế `package.json` dùng `npm start` (`node server.js`), không có script `server`.
2. **Cổng (Port) sai**: README ghi `http://localhost:3000`, thực tế `server.js` mặc định chạy ở `http://localhost:4310` (`PORT || 4310`).
3. **Ngưỡng giảm giá sai**: README ghi giảm 10% cho đơn từ `10 kg`, thực tế giao diện (`src/App.jsx`) giảm khi `>= 5 kg`, còn server (`server.js`) giảm khi `> 5 kg` (đang lệch nhau).
4. **Trạng thái phiếu thiếu**: README chỉ ghi `dang nhan -> dang giat -> da tra`, thực tế có 5 trạng thái: `received` (Mới nhận) → `washing` (Đang giặt) → `ready` (Chờ trả) → `delivered` (Đã trả) và `cancelled` (Đã huỷ).
5. **Xuất CSV không còn hoạt động**: README ghi có xuất CSV doanh thu cuối tháng, thực tế route `/api/export` đã bị comment bỏ trong `server.js`; app chỉ có `GET /api/report` thống kê theo ngày.
6. **Nơi lưu dữ liệu sai**: README ghi lưu trong `data.json`, thực tế dùng SQLite lưu ở `shop.db` (hoặc `DB_PATH`).
7. **Thiếu bước build & biến môi trường**: README chưa nhắc `npm run build` để tạo `dist/` và các biến môi trường `PORT`, `DB_PATH`.

## Phiếu lỗi #7

- Cách tái hiện: Chọn dịch vụ `Giặt sấy`, nhập `5` kg. Giao diện báo tạm tính `90.000 đ`, nhưng bấm `Lưu phiếu` thì phiếu lưu thành `100.000 đ`.
- Nguyên nhân (lời của tôi): Ở `src/App.jsx` giảm 10% khi `w >= 5`, còn ở `server.js` hàm `calc` lại kiểm tra `weight > 5` nên đơn đúng `5` kg không được giảm giá trên server.
- Đã sửa gì: Sửa điều kiện giảm giá trong `calc` tại `server.js` từ `weight > 5` thành `weight >= 5`, và thêm test tái hiện tại `test/orders.test.js` (commit `9d69414`).
- Test đỏ trước, xanh sau (dán kết quả):
  - Trước khi sửa (`node --test test/orders.test.js`): `not ok 1 - Bug #7: 5 kg orders receive 10% discount on server` (`Expected wash_dry 5kg to cost 90000, got 100000`).
  - Sau khi sửa (`node --test test/orders.test.js`): `ok 1 - Bug #7: 5 kg orders receive 10% discount on server` (`1/1 pass`).
- Phiếu đã lưu sai trước đó: xử lý thế nào, ai quyết: Phiếu `#4` của Chị Hạnh trong `shop.db` vẫn đang lưu `100000` (trạng thái `received`); chưa tự ý sửa dữ liệu cũ, cần chủ tiệm/nhân viên quầy quyết định chỉnh tay hay hoàn lại 10.000 đ khi trả đồ.

## Yêu cầu đổi: giặt gấp

- Đã đổi gì:
  - `server.js`: Thêm cột `express` (`INTEGER NOT NULL DEFAULT 0`) vào bảng `orders` kèm migration `ALTER TABLE` tự động nếu DB cũ chưa có cột này; cập nhật `calc(service, weight, express)` cộng thêm 30% sau giảm giá; `POST /api/orders` nhận `express` (`true`/`false`, mặc định `false`), phiếu gấp hẹn trả trong ngày (`day(0)`); `toJson` trả về thêm trường `express` (boolean).
  - `src/App.jsx` & `src/style.css`: Thêm checkbox **Giặt gấp (+30%)**, cập nhật tạm tính khớp server, hiển thị nhãn **GẤP** trên danh sách phiếu, và build lại `dist/` (`npm run build`).
  - `test/orders.test.js`: Thêm test kiểm tra 3 kg gấp (`78.000`), 5 kg gấp (`117.000`), hẹn trả trong ngày, mặc định `express: false`, và migration trên DB cũ (commit `5988b84`).
- Dữ liệu cũ được giữ bằng cách nào, tôi đã thử ra sao:
  - Đã sao lưu `shop.db` ra `shop.db.bak` trước khi chạy bản mới.
  - Migration chỉ dùng `ALTER TABLE orders ADD COLUMN express INTEGER NOT NULL DEFAULT 0` khi thiếu cột, không ghi đè `total` hay `pickup_date` của các phiếu cũ.
  - Đã chạy thử server mới với `shop.db` hiện có (trên cổng `4320`): cả 5 phiếu cũ (`#1`–`#5`) đều giữ nguyên giá, ngày hẹn trả và có `express: false`; đồng thời test tự động cũng xác nhận migration giữ nguyên dữ liệu cũ.
- Cách quay lại bản trước:
  - Khôi phục dữ liệu: `Copy-Item shop.db.bak shop.db -Force`
  - Quay lại code trước tính năng giặt gấp: `git checkout 9d69414` (hoặc `git revert 5988b84`) rồi chạy `npm run build`.

## Rủi ro và nợ kỹ thuật (chưa làm)

### Rủi ro kỹ thuật sau khi triển khai các chức năng giảm giá và giặt gấp

1. **Trùng lặp logic tính tiền:** Công thức tính tiền đang tồn tại đồng thời ở backend (`server.js`) và frontend (`src/App.jsx`). Khi thay đổi chính sách giá, hai phía có thể không đồng bộ, dẫn đến sai lệch giữa giá xem trước và giá thực tế. Hướng xử lý: cân nhắc tập trung logic tính giá tại một nguồn dùng chung hoặc đảm bảo có bộ test đối chiếu hai phía.

2. **Cổng kiểm thử cố định:** Các test tích hợp đang sử dụng các port cố định `4398`, `4399`, `4400`, `4401`, `4402`. Có nguy cơ xung đột khi port đã được sử dụng hoặc khi chạy nhiều test đồng thời. Hướng xử lý: chuyển sang cấp phát port động và quản lý vòng đời server trong test.

3. **Thiếu kiểm thử giao diện:** Các chức năng mới trên frontend như checkbox giặt gấp, cập nhật giá xem trước, badge GẤP và reset biểu mẫu chưa có test tự động. Hướng xử lý: bổ sung kiểm thử component và các luồng tương tác UI.

4. **Nguy cơ sử dụng bản frontend cũ khi triển khai:** Khi thay đổi `src/App.jsx` hoặc `src/style.css`, cần chạy `npm run build` để cập nhật thư mục `dist/`. Nếu bỏ qua bước này, backend có thể phục vụ giao diện cũ. Hướng xử lý: tích hợp build vào quy trình triển khai tự động.

5. **Bản ghi cũ trong `shop.db` chưa tự động hiệu chỉnh:** Việc sửa dữ liệu seed của `Chị Hạnh` (`100000` → `90000`) trong `server.js` chỉ áp dụng khi khởi tạo CSDL mới từ đầu. Bản ghi `#4` đã tồn tại sẵn trong `shop.db` vẫn lưu `total = 100000`, cần chủ tiệm/nhân viên quyết định xử lý thủ công nếu cần.

6. **Cần khởi động lại server đang chạy khi cập nhật backend:** Nếu một tiến trình `server.js` cũ vẫn đang chạy trên cổng `4310`, các thay đổi mới ở backend (như validate `express`) sẽ chưa có hiệu lực cho tới khi khởi động lại server.
