# MoodMirror

Đồ án 2 -Nhập môn Công nghệ Thông tin.

<!-- TODO (Người 4): giới thiệu ngắn, cách dùng, công nghệ, thành viên -->

AI sử dụng camera để nhận diện biểu cảm gương mặt theo thời gian thực, hiện tại đã có thể nhận diện được 5 trạng thái: Vui, Buồn, Tức giận, Ngạc nhiên và Bình thường.

Phát triển bởi 4 sinh viên: 

Người dùng chỉ cần cho phép trình duyệt sử dụng camera trên thiết bị, AI sẽ tự động phân tích và dự đoán biểu cảm dựa trên hình ảnh theo thời gian thực, cho phép nó đưa ra kết quả liên tục và nhanh chóng.

**Dùng thử:** https://mvuonghoang.github.io/moodmirror/

## Công nghệ

- Teachable Machine (huấn luyện model ảnh)
- TensorFlow.js (chạy model ngay trong trình duyệt, ảnh không gửi đi đâu)
- HTML, CSS, JavaScript
- GitHub Pages

## Ai sửa file nào

| File | Người phụ trách | Nội dung |
|---|---|---|
| `index.html` | Leader | Khung trang, 5 phần, các `id` cố định |
| `style.css` | Leader | Giao diện điện thoại và máy tính |
| `ui.js` | Leader | Hiển thị kết quả: tên lớp, emoji, thanh % |
| `app.js` | Người 2 | Tải model, bật camera trước, dự đoán, ngưỡng tin cậy |
| `game.js` | Người 4 | Mini game "Làm mặt theo đề" |
| `README.md` | Người 4 | Giới thiệu dự án |

Nội dung "AI sai khi nào?" do Người 3 soạn và gửi Leader gắn vào `index.html`.

## Giao kèo giữa các file

`app.js` phát sự kiện, `ui.js` và `game.js` chỉ đọc.

- `mm:loading`, `mm:ready`, `mm:error`
- `mm:prediction` gồm `label`, `probability`, `confident`, `all`
- Đọc nhanh giá trị gần nhất: `window.MoodMirror.latest`

## Quy tắc làm việc

1. **Không đẩy code trực tiếp lên `main`.** Mỗi người làm trên branch riêng của mình, xong thì mở Pull Request (PR) vào `main`.
2. Chỉ sửa file của mình. Cần sửa file người khác thì nhắn người đó.
3. Không đổi `id` trong `index.html`. Cần thêm `id` thì báo Leader.
4. Tên 5 lớp phải khớp chính xác với Teachable Machine: `Vui`, `Buồn`, `Tức giận`, `Bình thường`, `Thất vọng`.
5. Mỗi người có ít nhất 2 commit trên branch của mình. Sửa trực tiếp trên web GitHub cũng được tính.
6. Không đưa ảnh mặt người hoặc thông tin cá nhân lên repo (repo công khai).
7. Không đổi tên repo sau khi đã in mã QR.

## Quy trình branch và Pull Request

### Tên branch
 
Cách đặt tên branch: **`tên-thành-viên/việc`**
 
- `tên-thành-viên`: tên của bạn, viết thường, không dấu (ví dụ `an`, `binh`).
- `việc`: việc bạn đang làm, viết thường, không dấu, nối bằng dấu gạch ngang.
- Không dùng khoảng trắng hay ký tự đặc biệt.
 
Ví dụ (thay bằng tên thật của từng người):
 
| Việc | Ví dụ tên branch |
|---|---|
| Làm giao diện | `an/ui` |
| Viết nội dung các phần | `an/noi-dung` |
| Viết lõi AI | `binh/app` |
| Cập nhật model bản 2 | `binh/model-v2` |
| Soạn nội dung "AI sai khi nào?" | `chi/ai-sai` |
| Viết game | `dung/game` |
| Viết README | `dung/readme` |
 
Làm xong một việc, merge xong thì tạo branch mới cho việc tiếp theo.

### Các bước

1. Tạo branch từ `main` (trên web: bấm nút branch ở góc trái trên của trang Code, gõ tên mới, chọn **Create branch**).
2. Sửa file trên branch đó và commit (mỗi commit một dòng mô tả rõ việc đã làm).
3. Bấm **Compare & pull request**, ghi tiêu đề và mô tả ngắn: đã làm gì, sửa file nào.
4. Chờ người duyệt. Có góp ý thì sửa tiếp trên cùng branch, PR tự cập nhật.
5. Được duyệt thì bấm **Merge pull request**.
6. Sau khi merge, bấm **Delete branch** và cập nhật lại bản mới từ `main` trước khi làm việc tiếp.

### Ai duyệt

- PR của Người 2, 3, 4: **Leader** duyệt và merge.
- PR của Leader: **một thành viên khác** duyệt.
- Mỗi PR cần ít nhất 1 người duyệt trước khi merge.

### Lưu ý quan trọng

- **Chọn "Create a merge commit" khi merge, không chọn "Squash and merge".** Squash gộp tất cả commit của PR thành một, làm số commit của bạn bị giảm và có thể không đủ 2 commit theo yêu cầu của đề.
- **Phải merge hết vào `main` trước hạn nộp.** GV chỉ xem `main` và web trên GitHub Pages, nên code còn nằm ở branch hoặc PR chưa merge sẽ không được tính.
- Email trong commit phải gắn với tài khoản GitHub của bạn, nếu không commit không hiện tên bạn trong lịch sử. Sửa trực tiếp trên web GitHub thì tự đúng.
- Hai người sửa cùng một dòng sẽ gây xung đột (conflict) khi merge. Vì vậy mỗi người chỉ sửa file của mình.
- PR nhỏ, merge sớm và thường xuyên, đừng để dồn thành một PR lớn cuối kỳ.

### Cài đặt bảo vệ `main` (Leader làm một lần)

1. Vào **Settings > Branches** (hoặc **Rules > Rulesets**), thêm quy tắc cho nhánh `main`.
2. Bật **Require a pull request before merging** và đặt số người duyệt là 1.
3. Lưu lại. Từ đó không ai đẩy thẳng lên `main` được nữa.

Nên bật quy tắc này sau khi đã đưa 6 file khung đầu tiên lên `main`, để bước upload ban đầu không bị chặn.

## Cách commit trên web GitHub

1. Chuyển sang branch của mình (nút branch ở góc trái trên trang Code).
2. Mở file cần sửa, bấm biểu tượng bút chì và sửa nội dung.
3. Bấm **Commit changes**, chọn **Commit directly to the `<tên-branch>` branch** (không chọn `main`), ghi một dòng mô tả việc đã làm.
4. Khi xong việc, mở Pull Request theo quy trình ở trên.
