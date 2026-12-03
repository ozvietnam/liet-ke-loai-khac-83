# Liệt kê hàng thật cho dòng "Loại khác" Chương 83 — việc cho thợ Google AI Studio (QT 2/12)

Đây là repo DỮ LIỆU, không phải ứng dụng. Không tạo `package.json`, không dựng dev server; thông báo "dev server didn't start" là bình thường, bỏ qua. Chỉ ghi vào `ket-qua/`.

## Bài toán
Dòng "Loại khác" là phần bù: hàng thuộc dòng cha nhưng KHÔNG thuộc anh em cùng cấp. LLM của khách hay bỏ sót dòng này vì không biết hàng thật nào nằm trong đó. `muc.jsonl` có 36 dòng "Loại khác" của Chương 83, chia 3 phần (`phan` = 1, 2, 3). Mỗi dòng có `chuoiCha` (các cấp cha, tên nguyên văn) và `anhEm` (các dòng anh em mà "Loại khác" loại trừ).

Việc của bạn: với MỖI dòng của phần được giao, liệt kê 2–8 mặt hàng CỤ THỂ có thật trên thị trường (tên người mua bán hay gọi) rơi đúng vào dòng "Loại khác" đó.

## Ghi một dòng vào `ket-qua/phan-N.jsonl` cho mỗi mục
```json
{"id":"(xem muc.jsonl)","so":"3901.10.19",
 "hang":[
  {"ten":"Hạt nhựa LDPE tái sinh dạng viên",
   "moTa":"polyetylen tỷ trọng < 0,94, dạng hạt, không phải loại dùng sản xuất dây cáp",
   "canCu":[{"idCau":"bieu:390110#1","trich":"Polyetylen có trọng lượng riêng dưới 0,94"}],
   "viSaoKhongThuocAnhEm":[{"anhEm":"bieu:39011012","lyDo":"…"}]}],
 "moHinh":"gemini-4-carbon-high"}
```
- `hang[].ten`: tên hàng thị trường (không viết lại tên dòng biểu). `moTa`: đặc điểm nào làm hàng rơi vào dòng này.
- `canCu`: ít nhất 1 câu luật chứng minh hàng thuộc dòng CHA (`idCau` đúng id trong `luat/*.jsonl`, `trich` là đoạn NGUYÊN VĂN có trong `text` của câu đó). Ưu tiên chú giải chương/nhóm, SEN có nhắc tên hàng.
- `viSaoKhongThuocAnhEm`: với MỖI anh em trong `anhEm` của mục, một câu vì sao hàng này không thuộc anh em đó.
- Nếu dòng "Loại khác" gần như không có hàng thật: `"hang":[]`, `"khongCoHangCuThe":true`, `"lyDo":"…"`.
- `moHinh`: đúng tên mô hình bạn đang chạy (vd `gemini-4-carbon-high`). Không bịa mã; không dùng trí nhớ biểu thuế thay cho câu luật.

## Cổng
`node kiem.mjs N` (N = phần được giao) tới 0 lỗi và đủ mục. Làm theo thứ tự `muc.jsonl`, ghi dần, mỗi 10 mục chạy cổng một lần. Hết lượt thì tự tiếp. Xong ghi HẾT HÀNG CHỜ.

## Vòng phản biện (khi QT giao)
Người phản biện phải chạy DÒNG mô hình khác người soạn. Thêm vào mỗi dòng khối `"phanBien":{"nguoiPhanBien":"gemini-4-<dòng>-high","ketLuan":"GIU"|"SUA","lyDo":"…","boHang":[{"ten":"<trùng tên hàng>","lyDo":"…"}],"hangThem":[<như hang>]}`. Không sửa trường cũ. `lyDo` phải viết riêng cho từng dòng (≥ 60 ký tự, nêu hàng và anh em cụ thể đã soát); cổng chặn khi hơn 2 dòng dùng chung một lý do.

## Vòng chốt (khi QT giao)
Người soạn (cùng DÒNG mô hình với `moHinh`) đọc lại các dòng có phanBien.ketLuan = SUA và thêm `"chotNguoiDoc":{"nguoiChot":"gemini-4-<dòng>-high","dongYPhanBien":true|false,"lyDo":"…"}`. Bác phản biện nếu hàng thêm/bỏ không có câu luật nguyên văn chống đỡ. Dòng GIU không cần chốt. Không sửa trường cũ.
