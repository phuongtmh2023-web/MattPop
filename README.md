# MattPop

Game toán học 3D chạy trên trình duyệt, cho người chơi từ 11 tuổi. Mỗi màn là một vấn đề có thật ở trên trời, mặt đường hoặc dưới biển. Người chơi ra quyết định rồi thấy ngay hậu quả, không có ô gõ đáp số.

**Trạng thái: chơi thử được một màn, "Thợ lặn gỡ lưới" (13–14 tuổi, dưới biển).** Tám màn còn lại mới là bản nháp trong `games.js`, đang khóa bằng danh sách `READY` trong `main.js`.

## Chín dạng toán

| Tuổi | Trên trời | Mặt đường | Dưới biển |
|---|---|---|---|
| 11–12 | Pin drone giao thuốc (phần trăm) | Xe cứu thương (quãng đường, vận tốc) | Bể cứu rùa (nồng độ) |
| 13–14 | Khí cầu phát sóng (Pythagoras) | Vá đường (thể tích, tỉ lệ) | Thợ lặn gỡ lưới (hàm bậc nhất, tối ưu) |
| 15+ | Thả dù cứu trợ (lượng giác, vectơ) | Tốc độ khi mưa (hàm bậc hai) | Tàu vào cảng (hàm lượng giác) |

## Chạy thử trên máy

Cần một máy chủ tĩnh vì game dùng ES module: `npx http-server .`, rồi mở địa chỉ nó in ra.

## Cấu trúc

- `engine.js`: camera, vòng lặp, nhãn, chạm, âm thanh, đo khung hình và tự giảm nét khi máy yếu.
- `water.js`: mô phỏng mặt nước 60 bước mỗi giây, vật nổi, vân nắng.
- `physics.js`: sinh vật và robot bơi bằng lực đẩy, lưới dây.
- `models.js`: đồ chơi 3D và ba cảnh. `games.js`: các màn chơi. `main.js`: giao diện và luồng chơi.
- `img/`: logo, robot và ba ảnh nền. Thay file cùng tên là đổi được hình.
- `dev/shot.mjs`: mở game bằng Chromium để chụp hình (cần `playwright-core`). Đặt `window.__manual = 1` trước khi tải để tự bước thời gian.

## Nguồn

- [three.js](https://threejs.org) r170, giấy phép MIT.
- Ảnh bề mặt trong `tex/`: [Poly Haven](https://polyhaven.com), CC0.
- Logo, robot và ảnh nền trong `img/`: do chủ dự án cung cấp, tạo bằng công cụ AI.
