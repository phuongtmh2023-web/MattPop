# MattPop

Game toán học 3D chạy trên trình duyệt. Mỗi màn là một vấn đề có thật ở trên trời, mặt đường hoặc dưới biển. Người chơi ra quyết định rồi thấy ngay hậu quả, không có ô gõ đáp số.

**Trạng thái: bản thử, có đủ 3 map, mỗi map 12 vòng.** Qua vòng này mới mở vòng sau, đủ 12 vòng mới sang map kế. Nút "Bản thử: mở hết vòng để xem" ở màn hình chính là để duyệt nhanh, sẽ bỏ khi phát hành.

## Ba map

1. **Trên trời, phi công khinh khí cầu:** tự lái theo thời gian thực. W đốt lửa để lên, S xả khí để xuống, A và D bật quạt đẩy trái phải (điện thoại có nút). Quạt yếu hơn gió, nên vẫn phải chọn tầng gió và cộng vectơ. Gió giật từng cơn, mạnh dần theo vòng và theo độ cao; có vòng mưa làm vải ngấm nước, khí nguội nhanh. Ném dây neo (Pythagoras), thả kiện hàng có dù bị gió cuốn, đón khách, tránh mây dông. Vòng 2, 5, 7, 9, 11 phải tự chọn khách hoặc hàng: nhìn dáng ước lượng, cân người chưa chắc, tính tải còn chở được. Quạt A/D là phần thêm cho dễ chơi, khinh khí cầu thật không có.
   **Vòng thử, phóng máy bay giấy (5 vòng):** nhãn vở ở dưới bản đồ map trời. Đọc lịch gió, áo phơi, cờ và khói rồi chọn lúc phóng; tự lái qua xóm nhỏ, mượn khí nóng trên mái tôn để tới sân đích. Vòng sau gió xuôi ngắn hơn, gió ngược dài hơn, ít mái nóng và ít gợi ý hơn.
2. **Mặt đường, vua bắn bi (đang có 5 vòng để chơi thử):** đấu bi ve với robot cua theo hai kiểu chơi ngày xưa. Bi biển: hất bi ra khỏi vòng phấn. Bi lỗ: vào đủ lỗ rồi mới có quyền ăn, hết bi là thua. Bi lăn, trượt, xoáy, va chạm và rơi lỗ theo vật lý thật; đếm ô phấn và dùng Pythagoras để ước khoảng cách, dùng góc phản xạ để bắn dội. Bản xây cầu cũ nằm trong lịch sử git.
3. **Dưới biển, thợ trục vớt:** tự lái tàu ngầm: lấy nước vào để chìm, dùng khí nén đẩy nước ra để nổi. Định luật Archimedes, khí bị nén ở nước sâu, túi khí nở ra khi lên cao, dòng chảy, nước mặn.

## Chạy thử trên máy

Cần một máy chủ tĩnh vì game dùng ES module: `npx http-server .`, rồi mở địa chỉ nó in ra.

## Cấu trúc

- `engine.js`: camera, vòng lặp, nhãn, chạm, âm thanh, đo khung hình và tự giảm nét khi máy yếu.
- `water.js`: mô phỏng mặt nước 60 bước mỗi giây.
- `stage.js`: địa hình, sông biển, rừng, gió, robot dùng chung cho ba map.
- `drive.js`: buồng lái dùng chung (nút giữ, phím, máy quay).
- `air.js`: hình gió, mây, mưa, lá bay, ống gió của map trời.
- `sky.js`, `bi.js`, `sea.js`: ba map. Mảng `LV` ở đầu mỗi tệp mô tả 12 vòng.
- `marble.js`: vật lý bi ve và cách robot chọn nước đi, không dính tới đồ họa. `node dev/marble.mjs` để kiểm tra.
- `tuoitho.css`: lớp giao diện tuổi thơ (giấy ô ly, nhãn vở, nút nắp chai, bảng phấn, thước kẻ), nạp sau `style.css`.
- `giay.js`, `xom.js`, `paper.js`: vòng thử máy bay giấy, cảnh xóm nhỏ, và phần vật lý không dính đồ họa. `node dev/paper.mjs` để kiểm tra.
- `models.js`: đồ chơi 3D và cảnh màn hình chính. `main.js`: giao diện, bản đồ vòng, xu, cửa hàng.
- `guide.js`: bảng hướng dẫn có hình, tự mở lần đầu vào mỗi map, mở lại bằng nút dấu hỏi.
- `load.js`: màn chọn khách, chọn hàng và bàn cân. `home.js`: cảnh màn hình chính.
- `nature.js`: cây, cỏ, thác nước, chim, người, kiện hàng. `robo.js`: robot cua 3D.
- `anime.js`: tô kiểu anime cho map trên trời (mảng sáng tối, nét viền, trời, đảo).
- `audio.js`: nhạc và tiếng động, tệp nằm trong `snd/`.
- `img/`: logo, robot và ba ảnh nền. `dev/shot.mjs`: mở game bằng Chromium để chụp hình (cần `playwright-core`).

## Nguồn

- [three.js](https://threejs.org) r170, giấy phép MIT.
- Ảnh bề mặt trong `tex/`: [Poly Haven](https://polyhaven.com), CC0.
- Logo, robot và ảnh nền trong `img/`: do chủ dự án cung cấp, tạo bằng công cụ AI.
- Âm thanh trong `snd/`: đều CC0, lấy từ [OpenGameArt](https://opengameart.org): Up in the Sky (Memoraphile), A New Day, Deep Sea, Windy Ambient Noise, Ambient Bird Sounds (isaiah658), Amb Rain Loop 1, Rain Long Thunder, Fireplace Sound Loop, Compressed Gas Leak, Underwater or Space Engine Rumble, Bubble Sound Effects, Correct Bell, Interface Sounds (Kenney), 100 CC0 SFX 2.
