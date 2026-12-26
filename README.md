# Lò Rubik

Web học và giải Rubik bằng tiếng Việt, chạy hoàn toàn trong trình duyệt. Hình camera không rời khỏi máy.

## Chức năng

- Quét khối 3×3 bằng camera hoặc 6 ảnh, tự tìm khối trong hình và chỉ hướng xoay
- Ba cách giải: từng lớp, CFOP và lời giải ngắn
- Giải thích từng nước, làm nổi mảnh đang xử lý, có âm thanh
- 26 bài học, 41 F2L, 57 OLL, 21 PLL
- Đồng hồ, thống kê, đố thế
- Khối ảo từ 2×2 đến 7×7
- Cài lên màn hình chính, dùng được khi mất mạng

## Chạy thử

```
python3 -m http.server 8000
```

Mở http://localhost:8000. Camera chỉ chạy trên `localhost` hoặc `https`. Không cần bước build.

## Đưa lên GitHub Pages

Vào Settings → Pages, chọn Deploy from a branch, nhánh `main`, thư mục `/ (root)`.

## Cấu trúc

| File | Việc |
|---|---|
| `core.js` | Mô hình khối, kiểm tra hợp lệ, giải từng lớp và CFOP |
| `scan.js` | Tìm mặt khối, đọc màu |
| `coach.js` | Giải thích từng nước |
| `stage.js` | Khối 3D |
| `algs.js`, `lessons.js` | Công thức và bài học |
| `sfx.js` | Âm thanh |
| `worker.js` | Tìm lời giải ngắn |
| `app.js` | Giao diện |

Kiểm tra bộ giải: `node test/test.js 500`

## Thư viện

- [three.js](https://github.com/mrdoob/three.js) r128, giấy phép MIT
- [cubejs](https://github.com/ldez/cubejs) 1.3.2, giấy phép MIT
