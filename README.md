# Team 7: Lost and Found Portal

SE331: Software Engineering Design Capstone Project (DIU)

## Architecture & Team Workflow

```
Lab-final/
├── client/                  # React + Vite frontend (Forest Green & Beige theme)
│   └── src/
│       ├── api/             # Shared HTTP client (injects stub x-user-id header)
│       ├── components/      # Shared layout & UI primitives
│       ├── context/         # AuthContext (stubbed until Member 1 merges real auth)
│       ├── pages/
│       │   ├── auth/        # Member 1: F1 (Login, Register)
│       │   ├── admin/       # Member 1: F2 (Admin Dashboard & Stats)
│       │   ├── items/       # Member 2: F3 (Post Item), F4 (Browse & Search)
│       │   ├── claims/      # Member 3: F5 (Claim Item), F6 (Review Claims)
│       │   └── activity/    # Extra: F7 (My Activity)
│       └── styles/          # Shared design tokens (Forest Green & Beige)
└── server/                  # Node.js + Express + MySQL (XAMPP)
    ├── config/              # MySQL pool configuration
    ├── database/            # schema.sql and seed.js
    ├── middleware/          # auth.js (stub login -> replaced in one place by Member 1)
    └── routes/
        ├── auth.js          # Member 1: F1
        ├── admin.js         # Member 1: F2
        ├── items.js         # Member 2: F3 & F4
        ├── claims.js        # Member 3: F5 & F6
        └── activity.js      # Extra: F7
```

## Quick Start (XAMPP MySQL)

1. Start **Apache** and **MySQL** in XAMPP Control Panel.
2. Configure `server/.env` (defaults match XAMPP `root` with empty password):
   ```bash
   cp server/.env.example server/.env
   ```
3. Install dependencies and run the database schema + seed script:
   ```bash
   cd server
   npm install
   npm run seed
   npm run dev
   ```
4. Start the frontend in a separate terminal:
   ```bash
   cd client
   npm install
   npm run dev
   ```

## Seeded Accounts (Password: `Password123!`)

| ID | Name | Email | Role |
|----|------|-------|------|
| 1 | Campus Admin | `admin@diu.edu.bd` | `admin` |
| 2 | Mahmudul Hridoy | `mahmudul@diu.edu.bd` | `user` |
| 3 | Ayesha Rahman | `ayesha@diu.edu.bd` | `user` |
| 4 | Tanvir Ahmed | `tanvir@diu.edu.bd` | `user` |
| 5 | Nusrat Jahan | `nusrat@diu.edu.bd` | `user` |
| 6 | Rafiqul Islam | `rafiq@diu.edu.bd` | `user` |
