# Expo Lead Capture — Full Stack App

> Task 14 (Team 1 & Team 2) | Tomatrix Internship

A mobile-first web app that captures expo leads in under 10 seconds.

---

## Structure

```
expo-lead-capture/
├── expo-backend/    — Node.js + Express + Prisma API
└── expo-frontend/   — React mobile-first web app
```

---

## Quick Start

### 1. Backend

```bash
cd expo-backend
npm install
cp .env.example .env        # fill in your values
npm run db:push
npm run db:generate
npm run dev                  # starts on http://localhost:5000
```

### 2. Frontend

```bash
cd expo-frontend
npm install
cp .env.example .env         # set REACT_APP_API_URL and REACT_APP_RAZORPAY_KEY_ID
npm start                    # starts on http://localhost:3000
```

---

## Key Configuration

| Variable                      | Where     | Description                        |
|------------------------------|-----------|------------------------------------|
| `DATABASE_URL`               | Backend   | SQLite path or PostgreSQL URL      |
| `JWT_SECRET`                 | Backend   | Random secret string               |
| `EMAIL_*`                    | Backend   | SMTP credentials (Ethereal for dev)|
| `RAZORPAY_KEY_ID`            | Backend   | Razorpay Test Key ID               |
| `RAZORPAY_KEY_SECRET`        | Backend   | Razorpay Test Key Secret           |
| `RAZORPAY_WEBHOOK_SECRET`    | Backend   | Razorpay webhook signing secret    |
| `REACT_APP_API_URL`          | Frontend  | Backend API base URL               |
| `REACT_APP_RAZORPAY_KEY_ID`  | Frontend  | Same Razorpay Test Key ID          |

---

## App Screens

| Screen            | Route              | Description                              |
|------------------|--------------------|------------------------------------------|
| Login            | `/login`           | Email input to request OTP               |
| OTP Verify       | `/otp`             | 6-digit OTP entry with auto-submit       |
| Complete Profile | `/complete-profile`| Name, company, designation setup         |
| Dashboard        | `/dashboard`       | Stats, quick actions, recent leads       |
| QR Scanner       | `/scan`            | Camera interface to scan visitor QR      |
| Leads List       | `/leads`           | All captured leads with search + export  |
| Lead Detail      | `/leads/:id`       | Contact info + notes enrichment          |
| My QR Code       | `/my-qr`           | Personal QR + download + share           |
| Credits          | `/credits`         | Balance, buy packs (Razorpay), history   |
| Public Profile   | `/profile/:link`   | Visitor card (no login required)         |

---

## API Endpoints (Backend)

See `expo-backend/README.md` for the full API reference table.

---

## Tech Stack

**Backend:** Node.js · Express · Prisma · SQLite/PostgreSQL · JWT · Nodemailer · Razorpay · QRCode

**Frontend:** React 18 · React Router v6 · Axios · qr-scanner · react-hot-toast · lucide-react · date-fns

---

## Razorpay Test Cards

Use these in sandbox mode:

| Card             | Number              | CVV  | Expiry  |
|-----------------|---------------------|------|---------|
| Visa (success)  | 4111 1111 1111 1111 | Any  | Any     |
| Mastercard      | 5267 3181 8797 5449 | Any  | Any     |
| UPI (success)   | `success@razorpay`  | —    | —       |

---

## License

MIT — Tomatrix Internship Task 14
