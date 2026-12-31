# Quản lý tiệm giặt — Giặt Là Cô Ba

Phần mềm ghi nhận và theo dõi đơn giặt cho tiệm **Giặt Là Cô Ba**.

## Cài đặt và chạy

```bash
npm install
npm run build
npm start
```

Mặc định server chạy tại `http://localhost:4310` và lưu dữ liệu tại `shop.db`.

- Biến môi trường hỗ trợ:
  - `PORT`: cổng HTTP (mặc định `4310`)
  - `DB_PATH`: đường dẫn tệp SQLite (mặc định `shop.db`)
- Chạy dev frontend (Vite cổng `4311`, proxy `/api` về `4310`): `npm run dev`
- Chạy test tự động: `node --test`

## Chức năng

- **Nhập đơn**: tên khách, số điện thoại (`10` số bắt đầu bằng `0`), số kg (`> 0` và `<= 100`), loại dịch vụ:
  - Giặt (`wash`): `15.000 đ/kg`
  - Giặt sấy (`wash_dry`): `20.000 đ/kg`
  - Giặt ủi (`wash_iron`): `30.000 đ/kg`
- **Giảm giá & Giặt gấp**:
  - Giảm **10%** cho đơn **từ 5 kg** trở lên.
  - Tùy chọn **Giặt gấp** (`express`): cộng thêm **30%** sau khi đã giảm giá (nếu có), hẹn trả **trong ngày** (phiếu thường hẹn trả sau 2 ngày), và gắn nhãn **GẤP** trên danh sách.
- **Trạng thái phiếu**: `received` (Mới nhận) → `washing` (Đang giặt) → `ready` (Chờ trả) → `delivered` (Đã trả), hoặc `cancelled` (Đã huỷ, từ `received`).
- **Tìm kiếm & Báo cáo**: Tìm theo tên/SĐT, lọc theo trạng thái, xem thống kê số phiếu đã trả và doanh thu trong ngày (`GET /api/report`).

## Dữ liệu

Dữ liệu được lưu trong cơ sở dữ liệu SQLite (`shop.db` hoặc theo `DB_PATH`). Khi bảng `orders` trống, server tự tạo 4 phiếu mẫu ban đầu.
