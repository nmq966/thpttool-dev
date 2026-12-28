# THPTTool

Cần Node 22.

    npm ci
    cp .env.example .env.local   # điền URL và anon/publishable key
    npm run dev

Deploy: Settings → Pages → Source: GitHub Actions. Thêm 2 biến trong
Settings → Secrets and variables → Actions → Variables.
Không bao giờ dùng service_role key.
