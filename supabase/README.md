Galaxy Christmas Tree · Hướng dẫn triển khai Backend chia sẻ Supabase
Thư mục này cung cấp Backend chia sẻ cây thông Giáng sinh, được tách biệt hoàn toàn với hệ thống kệ sách du lịch.

Theo mặc định, hệ thống sử dụng lại dự án Supabase zpqbbawremufcxxszgde. Nếu muốn chuyển sang một dự án riêng biệt, chỉ cần cập nhật đồng bộ cấu hình tại src/config/supabase.js.
Danh sách tài nguyên được tách biệt
- Các bảng dữ liệu: public.tree_share_capacity, public.tree_share_quota, public.tree_shares, public.tree_share_sessions, public.tree_share_objects, public.tree_share_object_refs, public.tree_share_cleanup, public.tree_share_revoked_targets.
- Hàm RPC xử lý giao dịch: public.tree_share_transaction(p_action text, p_input jsonb).
- Storage Bucket riêng tư: tree-share-photos (chỉ cho phép định dạng image/jpeg, dung lượng tối đa mỗi tệp là 300 KiB).
- Edge Function: tree-share.
Các bước triển khai lên môi trường thực tế
1. Cài đặt cơ sở dữ liệu và Storage Bucket riêng tư: Truy cập Supabase SQL Editor và thực thi tệp tree-share.sql.

2. Kiểm tra chính sách Storage: Xác nhận rằng trong storage.objects không tồn tại các chính sách cũ cho phép người dùng có quyền anon hoặc authenticated đọc và ghi dữ liệu không giới hạn đối với Bucket tree-share-photos.

3. Triển khai Edge Function: Triển khai thư mục supabase/functions/tree-share/ lên Supabase.

4. Tắt xác thực JWT của cổng API cũ: Trong bảng điều khiển Supabase, tìm Edge Function tree-share và tắt tùy chọn Verify JWT with legacy secret.

Dự án đang sử dụng Publishable Key. Việc xác thực bên trong Function được thực hiện dựa trên thông tin xác thực của trình duyệt ẩn danh và quyền truy cập được kiểm tra thông qua bảng tree_shares.

5. Thực hiện kiểm tra nhanh tối thiểu trên môi trường thực tế (Smoke Test): Sử dụng một ảnh thử nghiệm nhỏ được tạo sẵn để kiểm tra toàn bộ quy trình:

begin → upload → finish → read → revoke → clear

Sau khi hoàn tất, hãy dọn dẹp toàn bộ dữ liệu thử nghiệm, sau đó mới tiến hành build và đẩy mã nguồn lên GitHub Pages.
Lưu ý: Các tên tài nguyên, API, bảng dữ liệu, đường dẫn và tham số kỹ thuật được giữ nguyên để tránh ảnh hưởng đến quá trình triển khai Supabase.