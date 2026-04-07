<div align="center">

# 🔐 Secure Authentication System

**A production-grade authentication platform built with Node.js, Express, and SQLite**

[![Node.js](https://img.shields.io/badge/Node.js-22.x-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![Express](https://img.shields.io/badge/Express-4.x-000000?logo=express&logoColor=white)](https://expressjs.com/)
[![SQLite](https://img.shields.io/badge/SQLite-3-003B57?logo=sqlite&logoColor=white)](https://www.sqlite.org/)
[![License](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

<br>

*Featuring multi-factor authentication, admin dashboard, real-time audit logging, and a glassmorphism-inspired UI*

---

</div>

## 📋 Table of Contents

- [Overview](#-overview)
- [Key Features](#-key-features)
- [Architecture](#-architecture)
- [Application Workflow](#-application-workflow)
- [Tech Stack](#-tech-stack)
- [Project Structure](#-project-structure)
- [Database Schema](#-database-schema)
- [Security Mechanisms](#-security-mechanisms)
- [API Routes](#-api-routes)
- [Getting Started](#-getting-started)
- [Environment Variables](#-environment-variables)
- [Screenshots](#-screenshots)
- [Contributing](#-contributing)
- [License](#-license)

---

## 🌟 Overview

The **Secure Authentication System** is a full-featured, security-first web application that implements enterprise-grade authentication patterns. It goes beyond simple username/password login by incorporating **multi-factor authentication (MFA)**, **math-based CAPTCHA**, **account lockout policies**, and a comprehensive **admin audit dashboard**.

The application is designed as a learning reference and a functional prototype for secure system design — demonstrating real-world patterns for session management, password hashing, OTP verification, CSRF protection, and role-based access control.

---

## ✨ Key Features

| Category | Feature | Description |
|----------|---------|-------------|
| 🔑 **Authentication** | User Registration | Secure signup with email, username, and password validation |
| 🔑 **Authentication** | Login with MFA | Password verification followed by mandatory email OTP |
| 🔑 **Authentication** | Password Reset | OTP-based reset flow with password history enforcement |
| 🛡️ **Security** | bcrypt Hashing | 12-round salted password hashing |
| 🛡️ **Security** | Math CAPTCHA | Auto-expiring equation-based bot protection |
| 🛡️ **Security** | Rate Limiting | Per-endpoint request throttling (login, register, reset) |
| 🛡️ **Security** | Account Lockout | Automatic 20-minute lock after 5 failed attempts |
| 🛡️ **Security** | CSRF Protection | Session-bound token validation on all POST requests |
| 🛡️ **Security** | Input Sanitization | XSS prevention with password-safe filtering |
| 🛡️ **Security** | Helmet.js | HTTP security headers (CSP, HSTS, X-Frame, etc.) |
| 📊 **Admin** | Dashboard | Real-time user stats and management panel |
| 📊 **Admin** | User Management | Lock/unlock user accounts with audit trail |
| 📊 **Admin** | Audit Logs | Terminal-style event viewer with search and CSV export |
| 🎨 **UI/UX** | Responsive Design | Adapts to mobile (360px) through desktop (1440px+) |
| 🎨 **UI/UX** | Dark Glassmorphism | Modern aesthetic with blur effects and gradient accents |
| 🎨 **UI/UX** | Password Strength | Real-time animated strength meter with feedback |

---

## 🏗️ Architecture

### High-Level System Architecture

```mermaid
graph TB
    subgraph Client["🖥️ Client Browser"]
        UI["EJS Templates<br><small>HTML/CSS/JS</small>"]
        JS["Client Scripts<br><small>CAPTCHA, Password Meter</small>"]
    end

    subgraph Server["⚙️ Express.js Server"]
        direction TB
        MW["Middleware Stack"]
        RT["Route Layer"]
        CT["Controller Layer"]
        ML["Model Layer"]
    end

    subgraph Middleware["🛡️ Middleware"]
        HM["Helmet<br><small>Security Headers</small>"]
        SS["Express Session<br><small>+ SQLite Store</small>"]
        CS["CSRF Protection<br><small>csurf</small>"]
        RL["Rate Limiter<br><small>express-rate-limit</small>"]
        SN["Input Sanitizer<br><small>XSS Prevention</small>"]
        AU["Auth Guards<br><small>ensureAuthenticated<br>ensureAdmin</small>"]
    end

    subgraph Data["💾 Data Layer"]
        DB[("SQLite<br>database.sqlite")]
        SDB[("Sessions<br>sessions.sqlite")]
    end

    subgraph External["📧 External"]
        NM["Nodemailer<br><small>OTP Email Transport</small>"]
    end

    Client -->|"HTTP Request"| MW
    MW --> RT
    RT --> CT
    CT --> ML
    ML --> DB
    SS --> SDB
    CT --> NM

    style Client fill:#1e1b4b,stroke:#7c3aed,color:#fff
    style Server fill:#18181b,stroke:#7c3aed,color:#fff
    style Middleware fill:#18181b,stroke:#ec4899,color:#fff
    style Data fill:#18181b,stroke:#22c55e,color:#fff
    style External fill:#18181b,stroke:#f59e0b,color:#fff
```

### MVC Pattern Breakdown

```mermaid
graph LR
    subgraph Views["📄 Views (EJS)"]
        V1["login.ejs"]
        V2["register.ejs"]
        V3["verify.ejs"]
        V4["userDashboard.ejs"]
        V5["adminDashboard.ejs"]
        V6["resetRequest.ejs"]
        V7["resetVerify.ejs"]
    end

    subgraph Controllers["🎮 Controllers"]
        C1["authController.js"]
        C2["adminController.js"]
        C3["userController.js"]
    end

    subgraph Models["📦 Models"]
        M1["userModel.js"]
        M2["otpModel.js"]
        M3["resetModel.js"]
        M4["logModel.js"]
        M5["db.js"]
    end

    C1 --> V1 & V2 & V3 & V6 & V7
    C2 --> V5
    C3 --> V4
    C1 --> M1 & M2 & M3 & M4
    C2 --> M1 & M4
    C3 --> M1
    M1 & M2 & M3 & M4 --> M5

    style Views fill:#1e1b4b,stroke:#a78bfa,color:#fff
    style Controllers fill:#18181b,stroke:#ec4899,color:#fff
    style Models fill:#18181b,stroke:#22c55e,color:#fff
```

---

## 🔄 Application Workflow

### User Registration Flow

```mermaid
sequenceDiagram
    actor User
    participant Browser
    participant Server
    participant DB as SQLite

    User->>Browser: Fill registration form
    Browser->>Server: POST /register
    Server->>Server: Validate inputs (express-validator)
    Server->>Server: Verify math CAPTCHA
    Server->>Server: Check password policy (9 criteria)
    Server->>Server: Reject reserved usernames
    Server->>DB: Check duplicate username/email
    Server->>Server: Hash password (bcrypt, 12 rounds)
    Server->>DB: INSERT new user
    Server->>DB: Log 'user-registered' event
    Server-->>Browser: Render login page with success message
    User->>Browser: Now proceeds to login
```

### Login + MFA Flow

```mermaid
sequenceDiagram
    actor User
    participant Browser
    participant Server
    participant DB as SQLite
    participant Email as Nodemailer

    User->>Browser: Enter credentials + CAPTCHA
    Browser->>Server: POST /login
    Server->>Server: Validate CAPTCHA (check expiry + answer)
    Server->>DB: Find user by username
    
    alt Account Locked
        Server-->>Browser: "Account temporarily locked"
    end

    Server->>Server: bcrypt.compare(password, hash)
    
    alt Invalid Password
        Server->>DB: Increment failed_attempts
        alt 5+ failures
            Server->>DB: Set lock_until (20 min)
        end
        Server-->>Browser: "Invalid credentials"
    end

    Server->>Server: Generate 6-digit OTP
    Server->>DB: Save OTP with expiration
    Server->>Email: Send OTP email
    Server->>Server: Set session.pendingUser
    Server-->>Browser: Redirect to /verify

    User->>Browser: Enter OTP code
    Browser->>Server: POST /verify
    Server->>DB: Validate OTP (code + expiry + attempts)
    Server->>DB: Delete used OTP
    Server->>DB: Update last_login, reset failed_attempts
    Server->>Server: Set session.user + session.isVerified
    Server-->>Browser: Redirect to dashboard
```

### Password Reset Flow

```mermaid
sequenceDiagram
    actor User
    participant Browser
    participant Server
    participant DB as SQLite
    participant Email as Nodemailer

    User->>Browser: Enter username + CAPTCHA
    Browser->>Server: POST /reset
    Server->>Server: Validate CAPTCHA
    Server->>DB: Find user by username
    Server->>Server: Generate 6-digit reset OTP
    Server->>DB: Save reset OTP with expiration
    Server->>Email: Send reset OTP email
    Server-->>Browser: Redirect to /reset/verify

    User->>Browser: Enter OTP + new password
    Browser->>Server: POST /reset/verify
    Server->>DB: Validate reset OTP
    Server->>Server: Check password policy
    Server->>Server: Check password history (no reuse)
    Server->>Server: Hash new password (bcrypt)
    Server->>DB: Update password + previous_password_hash
    Server->>DB: Delete used reset OTP
    Server->>DB: Log 'password-reset-success'
    Server-->>Browser: Render login with success message
```

### Admin Dashboard Flow

```mermaid
sequenceDiagram
    actor Admin
    participant Browser
    participant Server
    participant DB as SQLite

    Admin->>Browser: Enter admin credentials
    Browser->>Server: POST /admin/login
    Server->>DB: Find user (must have role='admin')
    Server->>Server: bcrypt.compare password
    Server->>Server: Set admin session
    Server-->>Browser: Redirect to /admin/dashboard

    Browser->>Server: GET /admin/dashboard
    Server->>Server: ensureAdmin middleware check
    Server->>DB: Fetch all users
    Server->>DB: Fetch all logs (last 500)
    Server->>DB: Compute stats (total, active, locked)
    Server-->>Browser: Render dashboard with data

    Admin->>Browser: Click "Lock" on a user
    Browser->>Server: POST /admin/user/:username/lock
    Server->>DB: Set lock_until (30 min)
    Server->>DB: Log 'admin-lock' event
    Server-->>Browser: Redirect back to dashboard
```

---

## 🛠️ Tech Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Runtime** | Node.js 22.x | JavaScript server runtime |
| **Framework** | Express.js 4.x | Web application framework |
| **Database** | SQLite 3 | Embedded relational database |
| **Template Engine** | EJS | Server-side HTML rendering |
| **Session Store** | connect-sqlite3 | Persistent session storage |
| **Password Hashing** | bcrypt | Salted password hashing (12 rounds) |
| **Email** | Nodemailer | OTP delivery (JSON transport for dev) |
| **Security** | Helmet.js | HTTP security headers |
| **Security** | csurf | CSRF token validation |
| **Security** | express-rate-limit | Request throttling |
| **Validation** | express-validator | Input validation and sanitization |
| **Styling** | Vanilla CSS | Glassmorphism design system |
| **Fonts** | Inter (Google Fonts) | Modern typography |

---

## 📁 Project Structure

```
secure-auth-system/
├── app.js                          # Express application entry point
├── .env                            # Environment configuration
├── package.json                    # Dependencies and scripts
├── database.sqlite                 # SQLite database (auto-created)
├── sessions.sqlite                 # Session storage (auto-created)
│
├── controllers/
│   ├── authController.js           # Login, register, verify, reset logic
│   ├── adminController.js          # Admin dashboard, user management
│   └── userController.js           # User dashboard
│
├── models/
│   ├── db.js                       # Database connection, schema, seeding
│   ├── userModel.js                # User CRUD operations
│   ├── otpModel.js                 # Login OTP storage
│   ├── resetModel.js               # Password reset OTP storage
│   └── logModel.js                 # Audit event logging
│
├── middleware/
│   ├── security.js                 # CSRF, sanitization, auth guards
│   └── rateLimiter.js              # Rate limiting configurations
│
├── routes/
│   ├── authRoutes.js               # Auth endpoints (login, register, etc.)
│   ├── adminRoutes.js              # Admin panel endpoints
│   └── userRoutes.js               # User dashboard endpoint
│
├── views/
│   ├── login.ejs                   # Login page
│   ├── register.ejs                # Registration page
│   ├── verify.ejs                  # OTP verification page
│   ├── resetRequest.ejs            # Password reset request
│   ├── resetVerify.ejs             # Reset OTP + new password
│   ├── adminLogin.ejs              # Admin login page
│   ├── adminDashboard.ejs          # Admin dashboard (stats, users, logs)
│   ├── userDashboard.ejs           # User profile dashboard
│   ├── 404.ejs                     # Not found page
│   └── error.ejs                   # Generic error page
│
└── public/
    ├── css/
    │   └── styles.css              # Complete design system (responsive)
    └── js/
        ├── captchaRefresh.js       # CAPTCHA refresh handler
        └── passwordStrength.js     # Real-time password strength meter
```

---

## 🗄️ Database Schema

```mermaid
erDiagram
    USERS {
        int id PK "Auto-increment"
        text username UK "Unique, NOT NULL"
        text email UK "Unique"
        text password_hash "bcrypt, NOT NULL"
        text role "DEFAULT 'user'"
        datetime created_at "DEFAULT CURRENT_TIMESTAMP"
        datetime last_login "Nullable"
        int failed_attempts "DEFAULT 0"
        datetime lock_until "Nullable"
        text previous_password_hash "For reuse prevention"
    }

    OTPS {
        int id PK "Auto-increment"
        text username FK "NOT NULL"
        text otp_code "6-digit code"
        datetime expires_at "NOT NULL"
        int attempts "DEFAULT 0"
        datetime created_at "DEFAULT CURRENT_TIMESTAMP"
    }

    PASSWORD_RESETS {
        int id PK "Auto-increment"
        text username FK "NOT NULL"
        text otp_code "6-digit code"
        datetime expires_at "NOT NULL"
        datetime created_at "DEFAULT CURRENT_TIMESTAMP"
    }

    LOGS {
        int id PK "Auto-increment"
        text event_type "NOT NULL"
        text username "Nullable"
        text details "Event description"
        datetime created_at "DEFAULT CURRENT_TIMESTAMP"
    }

    USERS ||--o{ OTPS : "has login OTPs"
    USERS ||--o{ PASSWORD_RESETS : "has reset OTPs"
    USERS ||--o{ LOGS : "generates events"
```

---

## 🔒 Security Mechanisms

### Defense-in-Depth Layers

```mermaid
graph TB
    REQ["Incoming Request"] --> L1

    subgraph L1["Layer 1: Network"]
        RL["Rate Limiting<br><small>8 login / 6 register / 5 reset<br>per 15-minute window</small>"]
    end

    L1 --> L2
    subgraph L2["Layer 2: Transport"]
        HLM["Helmet.js<br><small>CSP, HSTS, X-Frame-Options,<br>X-Content-Type-Options</small>"]
    end

    L2 --> L3
    subgraph L3["Layer 3: Session"]
        SESS["Express Session<br><small>httpOnly, sameSite: lax<br>1-hour expiry, SQLite store</small>"]
        CSRF["CSRF Token<br><small>Per-request validation</small>"]
    end

    L3 --> L4
    subgraph L4["Layer 4: Input"]
        SAN["Sanitization<br><small>Strip dangerous chars<br>(password fields excluded)</small>"]
        VAL["Validation<br><small>express-validator<br>Type & format checks</small>"]
    end

    L4 --> L5
    subgraph L5["Layer 5: Authentication"]
        BCRYPT["bcrypt<br><small>12-round salted hashing</small>"]
        OTP["Email OTP MFA<br><small>6-digit, 120s expiry<br>3-attempt limit</small>"]
        CAPTCHA["Math CAPTCHA<br><small>2-minute expiry<br>Auto-refresh</small>"]
        LOCK["Account Lockout<br><small>20 min after 5 failures</small>"]
    end

    L5 --> L6
    subgraph L6["Layer 6: Authorization"]
        RBAC["Role-Based Access<br><small>ensureAuthenticated<br>ensureAdmin</small>"]
    end

    L6 --> L7
    subgraph L7["Layer 7: Audit"]
        LOG["Event Logging<br><small>Every auth action logged<br>with timestamp + details</small>"]
    end

    style L1 fill:#7c3aed,stroke:#a78bfa,color:#fff
    style L2 fill:#6d28d9,stroke:#a78bfa,color:#fff
    style L3 fill:#5b21b6,stroke:#a78bfa,color:#fff
    style L4 fill:#4c1d95,stroke:#a78bfa,color:#fff
    style L5 fill:#3b0764,stroke:#ec4899,color:#fff
    style L6 fill:#2e1065,stroke:#ec4899,color:#fff
    style L7 fill:#1e1b4b,stroke:#22c55e,color:#fff
```

### Password Policy (9 Criteria)

| # | Rule | Requirement |
|---|------|-------------|
| 1 | Minimum length | ≥ 8 characters |
| 2 | Strong length | ≥ 12 characters (bonus) |
| 3 | Uppercase | At least one `A-Z` |
| 4 | Lowercase | At least one `a-z` |
| 5 | Numeric | At least one `0-9` |
| 6 | Special character | At least one symbol |
| 7 | Not common | Not in top 100+ common passwords list |
| 8 | No repeats | No 3+ consecutive identical chars (e.g., `aaa`) |
| 9 | No sequences | No sequential patterns (e.g., `123`, `abc`) |

### Audit Log Events

| Event Type | Trigger |
|------------|---------|
| `user-registered` | Successful user registration |
| `login-failed` | Invalid credentials or unknown username |
| `otp-generated` | Login OTP sent to user email |
| `otp-verified` | Successful OTP verification |
| `otp-failed` | Invalid/expired OTP entry |
| `login-success` | Complete login (after OTP) |
| `logout` | User sign-out |
| `captcha-expired` | CAPTCHA timeout |
| `captcha-failed` | Wrong CAPTCHA answer |
| `reset-request` | Password reset OTP generated |
| `password-reset-success` | Password successfully changed |
| `admin-login-success` | Admin panel access |
| `admin-lock` | Admin locked a user account |
| `admin-unlock` | Admin unlocked a user account |
| `admin-seeded` | Admin account created on first run |

---

## 🛣️ API Routes

### Authentication Routes (`/`)

| Method | Path | Middleware | Description |
|--------|------|-----------|-------------|
| `GET` | `/login` | — | Login page |
| `POST` | `/login` | `loginLimiter` | Process login credentials |
| `GET` | `/register` | — | Registration page |
| `POST` | `/register` | `registerLimiter` | Process registration |
| `GET` | `/verify` | — | OTP verification page |
| `POST` | `/verify` | — | Validate OTP |
| `GET` | `/reset` | — | Password reset request page |
| `POST` | `/reset` | `resetLimiter` | Send reset OTP |
| `GET` | `/reset/verify` | — | Reset OTP entry page |
| `POST` | `/reset/verify` | — | Process password reset |
| `POST` | `/logout` | — | Destroy session |

### Admin Routes (`/admin`)

| Method | Path | Middleware | Description |
|--------|------|-----------|-------------|
| `GET` | `/admin/login` | — | Admin login page |
| `POST` | `/admin/login` | — | Process admin login |
| `GET` | `/admin/dashboard` | `ensureAdmin` | Admin dashboard |
| `GET` | `/admin/logs/export` | `ensureAdmin` | Export audit logs as CSV |
| `POST` | `/admin/user/:username/lock` | `ensureAdmin` | Lock a user account |
| `POST` | `/admin/user/:username/unlock` | `ensureAdmin` | Unlock a user account |

### User Routes (`/user`)

| Method | Path | Middleware | Description |
|--------|------|-----------|-------------|
| `GET` | `/user/dashboard` | `ensureAuthenticated` | User profile dashboard |

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** 18.x or higher
- **npm** 9.x or higher

### Installation

```bash
# 1. Clone the repository
git clone <repository-url>
cd secure-auth-system

# 2. Install dependencies
npm install

# 3. Configure environment
cp .env.example .env
# Edit .env with your settings (see Environment Variables below)

# 4. Start the development server
npm run dev

# 5. Open in browser
# → http://localhost:3001
```

### First Run

On first startup, the application automatically:
1. Creates the SQLite database with all required tables
2. Seeds an admin user using credentials from `.env`
3. Starts listening on the configured port

### Default Admin Credentials

| Field | Value |
|-------|-------|
| Username | `admin` |
| Password | `Admin@1234` |

> ⚠️ **Change these immediately** via the `.env` file before any deployment.

---

## ⚙️ Environment Variables

Create a `.env` file in the project root:

```env
# Session encryption secret (use a long random string)
SESSION_SECRET=your-secure-random-secret-here

# Admin credentials for the seeded admin account
ADMIN_USERNAME=admin
ADMIN_PASSWORD=Admin@1234

# OTP expiration time in seconds (default: 120)
OTP_EXPIRE_SECONDS=120

# Application port (default: 3001)
PORT=3001
```

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `SESSION_SECRET` | ✅ | — | Secret key for session encryption |
| `ADMIN_USERNAME` | ❌ | `admin` | Seeded admin username |
| `ADMIN_PASSWORD` | ❌ | `Admin@1234` | Seeded admin password |
| `OTP_EXPIRE_SECONDS` | ❌ | `120` | OTP validity window (seconds) |
| `PORT` | ❌ | `3001` | HTTP server port |

---

## 🤝 Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## 📄 License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details.

---

<div align="center">
<br>

**Built with 💜 for secure system design education**

<sub>Node.js • Express • SQLite • EJS • bcrypt • Helmet</sub>

</div>
