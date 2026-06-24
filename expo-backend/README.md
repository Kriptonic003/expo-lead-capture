# Expo Lead Capture — Backend API

> Mobile-first expo lead capture system — Task 14 (Team 1 & Team 2) | Tomatrix

---

## Tech Stack

| Layer        | Tech                              |
|-------------|-----------------------------------|
| Runtime      | Node.js 18+                       |
| Framework    | Express.js                        |
| Database     | SQLite (dev) / PostgreSQL (prod)  |
| ORM          | Prisma                            |
| Auth         | Email OTP + JWT                   |
| Payments     | Razorpay Sandbox (Test Mode)      |
| Email        | Nodemailer (Ethereal for dev)     |
| QR Codes     | `qrcode` npm package              |
| Export       | `json2csv`                        |
| Logging      | Winston + Morgan                  |

---

## Project Structure

```
expo-backend/
├── prisma/
│   ├── schema.prisma        # Database schema (User, Lead, Transaction, Payment)
│   └── seed.js              # Demo data seed
├── src/
│   ├── index.js             # Express app entry point
│   ├── controllers/
│   │   ├── authController.js      # OTP send/verify, profile complete
│   │   ├── profileController.js   # Profile CRUD + QR code
│   │   ├── leadsController.js     # Scan, list, enrich, export
│   │   ├── paymentsController.js  # Razorpay order + verify
│   │   ├── creditsController.js   # Balance + history
│   │   └── webhookController.js   # Razorpay webhook handler
│   ├── routes/
│   │   ├── auth.js
│   │   ├── profile.js
│   │   ├── leads.js
│   │   ├── payments.js
│   │   ├── credits.js
│   │   └── webhook.js
│   ├── middleware/
│   │   ├── auth.js          # JWT authenticate middleware
│   │   ├── errorHandler.js  # Global error + 404 handler
│   │   └── validate.js      # express-validator runner
│   └── utils/
│       ├── prisma.js        # Prisma client singleton
│       ├── jwt.js           # Sign / verify / extract tokens
│       ├── otp.js           # OTP generator + email sender
│       ├── qrcode.js        # QR code generator
│       ├── razorpay.js      # Order creation + signature verify
│       ├── csv.js           # Leads CSV export
│       └── logger.js        # Winston logger
├── .env.example             # Environment variable template
├── package.json
└── README.md
```

---

## Quick Start

### 1. Install dependencies

```bash
cd expo-backend
npm install
```

### 2. Configure environment

```bash
cp .env.example .env
# Edit .env with your values (see Configuration section)
```

### 3. Set up the database

```bash
npm run db:push      # Apply schema to SQLite (dev)
npm run db:generate  # Generate Prisma client
npm run db:seed      # (Optional) seed demo data
```

### 4. Start the server

```bash
npm run dev    # Development (nodemon, hot reload)
npm start      # Production
```

Server starts at: `http://localhost:5000`
Health check: `http://localhost:5000/health`

---

## Configuration

Copy `.env.example` to `.env` and fill in:

| Variable                  | Description                                      |
|--------------------------|--------------------------------------------------|
| `PORT`                   | Server port (default: 5000)                      |
| `NODE_ENV`               | `development` / `production`                     |
| `FRONTEND_URL`           | Frontend origin for CORS + QR URLs              |
| `DATABASE_URL`           | `file:./dev.db` for SQLite                       |
| `JWT_SECRET`             | Secret for signing JWTs                          |
| `JWT_EXPIRES_IN`         | Token lifetime (e.g., `7d`)                      |
| `OTP_EXPIRY_MINUTES`     | OTP validity window (default: 10)                |
| `EMAIL_HOST`             | SMTP host (use Ethereal for dev)                 |
| `EMAIL_PORT`             | SMTP port (587 for TLS)                          |
| `EMAIL_USER`             | SMTP username                                    |
| `EMAIL_PASS`             | SMTP password                                    |
| `EMAIL_FROM`             | Sender display name + email                      |
| `RAZORPAY_KEY_ID`        | Razorpay Test Key ID                             |
| `RAZORPAY_KEY_SECRET`    | Razorpay Test Key Secret                         |
| `RAZORPAY_WEBHOOK_SECRET`| Razorpay webhook signing secret                  |

### Getting Razorpay Sandbox Keys

1. Sign up at [https://dashboard.razorpay.com](https://dashboard.razorpay.com)
2. Switch to **Test Mode** (toggle top-right)
3. Go to **Settings → API Keys → Generate Test Key**
4. For webhooks: **Settings → Webhooks → Add New Webhook**
   - URL: `https://your-domain.com/api/webhook/razorpay`
   - Events: `payment.captured`, `payment.failed`, `order.paid`

### Dev Email with Ethereal

```bash
# Visit https://ethereal.email and create a free test account
# Use the credentials in .env
# OTP emails will appear in Ethereal inbox (not sent to real email)
```

---

## API Reference

### Authentication

| Method | Endpoint                        | Auth | Description                    |
|--------|---------------------------------|------|-------------------------------|
| POST   | `/api/auth/send-otp`            | ❌   | Send OTP to email              |
| POST   | `/api/auth/verify-otp`          | ❌   | Verify OTP, receive JWT        |
| POST   | `/api/auth/complete-profile`    | ✅   | Set name, company, designation |
| GET    | `/api/auth/me`                  | ✅   | Get current user               |

### Profile

| Method | Endpoint                          | Auth | Description                  |
|--------|-----------------------------------|------|------------------------------|
| GET    | `/api/profile`                    | ✅   | Get full profile             |
| PATCH  | `/api/profile`                    | ✅   | Update profile               |
| GET    | `/api/profile/qr`                 | ✅   | Get QR code (base64 PNG)     |
| GET    | `/api/profile/public/:profileLink`| ❌   | Public visitor card          |

### Leads

| Method | Endpoint                   | Auth | Description                     |
|--------|----------------------------|------|---------------------------------|
| POST   | `/api/leads/scan`          | ✅   | Scan QR, capture lead (costs 1 credit) |
| GET    | `/api/leads`               | ✅   | List all leads (paginated)      |
| GET    | `/api/leads/export/csv`    | ✅   | Download leads as CSV           |
| GET    | `/api/leads/:id`           | ✅   | Get single lead                 |
| PATCH  | `/api/leads/:id/notes`     | ✅   | Add/update note on lead         |
| DELETE | `/api/leads/:id`           | ✅   | Delete a lead                   |

### Payments (Razorpay)

| Method | Endpoint                    | Auth | Description                         |
|--------|-----------------------------|------|-------------------------------------|
| GET    | `/api/payments/packages`    | ✅   | List credit packages                |
| POST   | `/api/payments/create-order`| ✅   | Create Razorpay order               |
| POST   | `/api/payments/verify`      | ✅   | Verify payment signature + add credits |
| GET    | `/api/payments/history`     | ✅   | Payment history                     |

### Credits

| Method | Endpoint               | Auth | Description            |
|--------|------------------------|------|------------------------|
| GET    | `/api/credits/balance` | ✅   | Current credit balance |
| GET    | `/api/credits/history` | ✅   | Credit transaction log |

### Webhook

| Method | Endpoint                    | Auth | Description               |
|--------|-----------------------------|------|---------------------------|
| POST   | `/api/webhook/razorpay`     | ❌   | Razorpay webhook receiver |

---

## Payment Flow

```
Frontend                    Backend                     Razorpay
   │                           │                            │
   │─── POST /payments/        │                            │
   │    create-order ─────────►│                            │
   │                           │──── createOrder() ────────►│
   │                           │◄─── { orderId, amount } ───│
   │◄─── { orderId, keyId } ───│                            │
   │                           │                            │
   │─── Open Razorpay Checkout ──────────────────────────────►
   │◄─── Payment success (paymentId, signature) ─────────────
   │                           │                            │
   │─── POST /payments/verify ►│                            │
   │                           │── verify signature ────────│
   │                           │── add credits to user      │
   │◄─── { credits } ──────────│                            │
   │                           │                            │
   │                           │◄── Webhook: payment.captured
   │                           │── (idempotent credit add)  │
```

---

## Credit Packages

| Package | Credits | Price (INR) |
|---------|---------|-------------|
| Starter | 10      | ₹499        |
| Growth  | 25      | ₹999        |
| Pro     | 60      | ₹1,999      |

---

## Production Deployment

1. Switch `DATABASE_URL` to a PostgreSQL connection string
2. Run `npm run db:migrate` (not `db:push`) in production
3. Set `NODE_ENV=production`
4. Use a process manager: `pm2 start src/index.js --name expo-api`
5. Set up Razorpay webhook URL pointing to your live domain
6. Use real SMTP credentials (SendGrid, AWS SES, etc.)

---

## License

MIT — Tomatrix Internship Task 14
