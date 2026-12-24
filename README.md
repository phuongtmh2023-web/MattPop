# MattPop

Game toán học 3D chạy trên trình duyệt, cho người chơi từ 11 tuổi. Mỗi màn là một vấn đề có thật ở trên trời, mặt đường hoặc dưới biển. Người chơi ra quyết định rồi thấy ngay hậu quả, không có ô gõ đáp số.

**Trạng thái: bản nháp, chưa chơi được.**

- [x] Lõi dựng hình, chuyển động, chạm và âm thanh (`engine.js`)
- [x] Đồ chơi 3D và ba cảnh tạm (`models.js`)
- [ ] Chín màn chơi (`games.js`): đã viết nháp, mới kiểm tra cú pháp, chưa chạy thử
- [ ] Màn hình chính, chọn tuổi, bảng điều khiển (`main.js`, chưa có)
- [ ] Ảnh nền, logo và nhân vật chính thức

![Hình dựng thử các cảnh tạm](docs/xem-truoc-canh.jpg)

## Chín dạng toán

| Tuổi | Trên trời | Mặt đường | Dưới biển |
|---|---|---|---|
| 11–12 | Pin drone giao thuốc (phần trăm) | Xe cứu thương (quãng đường, vận tốc) | Bể cứu rùa (nồng độ) |
| 13–14 | Khí cầu phát sóng (Pythagoras) | Vá đường (thể tích, tỉ lệ) | Thợ lặn gỡ lưới (hàm bậc nhất, tối ưu) |
| 15+ | Thả dù cứu trợ (lượng giác, vectơ) | Tốc độ khi mưa (hàm bậc hai) | Tàu vào cảng (hàm lượng giác) |

## Ghi chú cho người viết mã

- `index.html` hiện chỉ là trang thử hình.
- `games.js` cần các hàm `ui`: `mission`, `slider`, `stepper`, `choice`, `go`, `goBtn` (có `enable`, `done`), `extra`, `note`, `nudge`, `compass`, `hud`.
- Trước mỗi màn, `main.js` phải trả `U.deep`, `U.harbor`, `U.wet`, `U.wind` về mặc định, hiện lại `decor` và đặt `E.area`.
- Chụp hình thử: `npm i --no-save playwright-core`, rồi `CHROMIUM=<đường dẫn Chromium> node dev/s1.mjs`.

## Nguồn

- [three.js](https://threejs.org) r170, giấy phép MIT.
- Ảnh bề mặt trong `tex/`: [Poly Haven](https://polyhaven.com), CC0.
