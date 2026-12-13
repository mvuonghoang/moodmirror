# MoodMirror

AI nhìn khuôn mặt qua camera và cho biết bạn đang **Bình thường**, **Buồn ngủ** hay **Ngáp**, kèm tỉ lệ % cho từng trạng thái. Khi không có khuôn mặt trong khung hình, AI báo "Không thấy khuôn mặt" thay vì đoán bừa.

**Dùng thử:** https://mvuonghoang.github.io/moodmirror/ (mở bằng điện thoại hoặc máy tính có camera)

**Bảng tự thử:** [Google Sheets](https://docs.google.com/spreadsheets/d/1L-alY4WMA8HYAqqrJwd7AZQ2nqZeN0jAhrc3N5ruD5M/edit?gid=0#gid=0)

## Dành cho ai

Học sinh, sinh viên muốn biết mình đã buồn ngủ chưa khi học khuya, và bất kỳ ai tò mò AI nhìn mặt người như thế nào, giỏi ở đâu, sai ở đâu.

## Cách dùng

1. Mở trang, kéo tới phần **Trải nghiệm**, bấm **Bắt đầu** và cho phép dùng camera.
2. Ngồi cách camera khoảng 40–60 cm, nhìn thẳng, đủ ánh sáng phía trước mặt.
3. Làm biểu cảm: mặt thả lỏng (Bình thường), mắt lim dim (Buồn ngủ), há to miệng (Ngáp).
4. Chơi mini game **Thử thách biểu cảm**: AI ra đề một biểu cảm, bạn có 5 giây để làm đúng và giữ trong 1 giây để ghi điểm.

## AI của nhóm

| | Phiên bản 1 | Phiên bản 2 (đang dùng) |
|---|---|---|
| Lớp | bình thường, ngáp, ngủ | bình thường, ngủ gật, ngáp, nonface |
| Ảnh tự thu | bình thường 98, ngáp 100, ngủ 100 | bình thường 197, ngủ gật 133, ngáp 135, nonface 42 |
| Ảnh bổ sung từ Internet | không có | bình thường 2500, ngủ gật 2493, ngáp 2503, nonface 2502 |
| Đã sửa gì | | Thêm lớp `nonface`, thêm ảnh tự thu (gồm ảnh của Trinh), bổ sung ảnh từ Internet rồi train lại |
| Kết quả bộ thử (24 ảnh) | 14/24 đúng, vật lạ 1/4 | 21/24 đúng, vật lạ 3/4 |
| Model | [r2G0A_Fv6](https://teachablemachine.withgoogle.com/models/r2G0A_Fv6/) | [-TO1ljzt0](https://teachablemachine.withgoogle.com/models/-TO1ljzt0/) |

Bộ thử 24 ảnh được giữ riêng, không đưa vào train.

### Dữ liệu bổ sung từ Internet

Dùng cho mục đích học tập:

- [Driver Drowsiness Dataset (DDD)](https://www.kaggle.com/datasets/ismailnasri20/driver-drowsiness-dataset-ddd): ngủ gật, bình thường
- [YawDD](https://ieee-dataport.org/open-access/yawdd-yawning-detection-dataset) (Abtahi và cộng sự, 2014), tải qua [bản sao trên Kaggle](https://www.kaggle.com/datasets/enider/yawdd-dataset): ngáp, bình thường
- [COIL-100](http://www1.cs.columbia.edu/CAVE/software/softlib/coil-100.php) (Columbia University): nonface

Mở trang với `?v=1` (https://mvuonghoang.github.io/moodmirror/?v=1) để chạy lại bộ thử bằng phiên bản 1.

Dưới 70% thì trang hiện "AI chưa chắc". Kết quả là trung bình của 5 khung hình gần nhất để số không nhảy liên tục.

## Công nghệ

- Teachable Machine: huấn luyện model ảnh
- TensorFlow.js: chạy model ngay trong trình duyệt, ảnh camera không gửi đi đâu
- HTML, CSS, JavaScript tự viết (có nhờ AI hỗ trợ)
- GitHub Pages: đưa web lên mạng

## Cấu trúc code

| File | Nội dung |
|---|---|
| `index.html` | Khung trang và 5 phần: Giới thiệu, Hướng dẫn, Trải nghiệm, AI sai khi nào?, Đội ngũ |
| `style.css` | Giao diện cho điện thoại và máy tính |
| `app.js` | Tải model, bật camera trước, dự đoán, ngưỡng tin cậy |
| `ui.js` | Hiển thị kết quả (tên lớp, emoji, thanh %), menu, danh sách "AI sai khi nào?" |
| `game.js` | Mini game "Thử thách biểu cảm" |
| `models/v2/` | Bản phiên bản 2 cũ ngày 10/12 (`model.json`, `weights.bin`, `metadata.json`), giữ để dự phòng |

`app.js` phát sự kiện trên `window`, còn `ui.js` và `game.js` chỉ đọc:

- `mm:loading`, `mm:ready`, `mm:error`
- `mm:prediction` gồm `label`, `probability`, `confident`, `noFace`, `all`
- Giá trị gần nhất: `window.MoodMirror.latest`; phiên bản model: `window.MoodMirror.version`

## Thành viên

| Thành viên | Phụ trách |
|---|---|
| Trần Ngọc Mỹ Trinh (nhóm trưởng) | Giao diện, `index.html`, `style.css`, `ui.js`, Nội dung trang, Dữ liệu, Bộ thử, Poster, README |
| Nguyễn Kim Thủy | Huấn luyện model, `app.js`, Dữ liệu, Bộ thử, Poster |
| Đinh Trần Nguyên Phong | Dữ liệu, Bộ thử, Các trường hợp AI sai, Poster, README |
| Trần Lê Minh Trí | Mini game `game.js`, README, poster, Dữ liệu, Bộ thử |

## Quyền riêng tư

Hình ảnh từ camera được xử lý ngay trên máy của bạn, không lưu và không gửi lên máy chủ. Repo không chứa ảnh mặt người hay thông tin cá nhân.
