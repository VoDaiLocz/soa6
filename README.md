# SOA6 - Kết nối quy trình bán hàng

Hệ thống gồm 4 dịch vụ Spring Boot (kế thừa bài thực hành 2–5) và giao diện web client:

| Service | Port | Chức năng |
| --- | --- | --- |
| `auth-service` | `8080` | Đăng nhập, cấp JWT (`admin` / `123456`) |
| `product-service` | `8081` | Quản lý sản phẩm, cập nhật tồn kho |
| `order-service` | `8082` | Tạo đơn hàng, chi tiết đơn, cập nhật trạng thái |
| `report-service` | `8083` | Tạo và thống kê báo cáo đơn hàng, sản phẩm |
| `client` | `3000` | Giao diện web gọi quy trình bán hàng |

## Chạy bằng Docker Compose

```bash
docker compose up -d --build
```

Mở trình duyệt tại `http://localhost:3000`.

Dừng hệ thống:

```bash
docker compose down
```

## Danh sách API quy trình

1. **Đăng nhập:** `POST http://localhost:8080/login`
2. **Xem sản phẩm:** `GET http://localhost:8081/products`
3. **Tạo đơn & trừ tồn kho:**
   - `POST http://localhost:8082/orders`
   - `POST http://localhost:8082/order_items`
   - `PUT http://localhost:8081/products/{id}`
4. **Hoàn tất đơn hàng:** `PUT http://localhost:8082/orders/{id}` (`{"status": "completed"}`)
5. **Tạo báo cáo:**
   - `POST http://localhost:8083/reports/orders`
   - `POST http://localhost:8083/reports/products`
6. **Thống kê bán hàng:**
   - `GET http://localhost:8083/reports/orders` · `GET http://localhost:8083/reports/orders/{id}`
   - `GET http://localhost:8083/reports/products` · `GET http://localhost:8083/reports/products/{id}`
