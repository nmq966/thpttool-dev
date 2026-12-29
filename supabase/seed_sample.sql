-- Dữ liệu mẫu (is_sample = true). Chạy trong SQL Editor, chạy lại không tạo trùng.
insert into public.textbook_series (name, is_sample)
select 'Kết nối tri thức với cuộc sống', true
where not exists (select 1 from public.textbook_series where name = 'Kết nối tri thức với cuộc sống');
