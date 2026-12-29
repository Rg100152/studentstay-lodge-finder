# 🏠 StudentStay — Smart Lodge Finder for University Students

<p align="center">
  <img src="studentstay-logo.png" alt="StudentStay Logo" width="120">
</p>

<p align="center">
  <b>A web-based portal that helps university students find safe, affordable and well-facilitated lodges near campus.</b>
</p>

<p align="center">
  <a href="https://rg100152.github.io/studentstay-lodge-finder/"><img src="https://img.shields.io/badge/Live%20Demo-GitHub%20Pages-blue?style=for-the-badge" alt="Live Demo"></a>
  <img src="https://img.shields.io/badge/BCA-Project-success?style=for-the-badge" alt="BCA Project">
  <img src="https://img.shields.io/badge/Python-Flask-3776AB?style=for-the-badge&logo=python&logoColor=white" alt="Python Flask">
  <img src="https://img.shields.io/badge/SQL.js-SQLite-orange?style=for-the-badge" alt="SQL.js">
</p>

---

## ✨ Features

### For Students
- 🏘️ Browse all nearby lodges with photos, rent, facilities and address
- 📝 Register & login (smart roll-number rule: 1st Year → N/A, 2nd/3rd/4th → mandatory)
- 📅 Book a lodge visit online (auto-generated Booking ID like `BK-101`)
- 🔎 Track booking status by Booking ID or phone number

### For Lodge Owners
- 🔐 Password-protected dashboard
- ✅ Approve / ❌ Reject student booking requests

### For Admin / Viva Demo
- 🗄️ Live Database Viewer (students & bookings tables)
- 💻 Live SQL Console (run real SQL queries)
- 📤 Export `.SQL` / 📥 Import `.SQL` for portability
- ⚡ Zero-installation mode (SQL.js) **or** Python/Flask backend mode

---

## 🖼️ Screenshots

| Home Page | Lodges List |
|---|---|
| ![Home](screenshots/index.png) | ![Lodges](screenshots/lodges.png) |

| Lodge Detail & Booking | Student Login |
|---|---|
| ![Lodge Detail](screenshots/Deepak.png) | ![Login](screenshots/slogin.png) |

| Booking Tracking | Owner Dashboard |
|---|---|
| ![Track](screenshots/track.png) | ![Owner](screenshots/owner.png) |

| Database Viewer | Booked Students |
|---|---|
| ![Database](screenshots/database.png) | ![Booked Students](screenshots/booked-students-index.png) |

| Admin Dashboard | My Bookings |
|---|---|
| ![Admin](screenshots/admin.png) | ![My Bookings](screenshots/mybookings.png) |

---

## 🛠️ Tech Stack

- **Frontend:** HTML5, CSS3, Vanilla JavaScript
- **Database (offline):** SQL.js (SQLite compiled to WebAssembly) + localStorage
- **Database (server mode):** Python Flask + SQLite
- **Design:** Custom CSS, Glassmorphism, no external libraries

---

## 🚀 How to Run

### Option A — Python/Flask backend (recommended for full features)

```bash
pip install -r requirements.txt
python init_db.py          # first time only
python app.py
```

Then open **http://localhost:5000**

### Option B — Zero-installation (offline, double-click)

Just double-click `index.html`. It runs entirely in the browser using SQL.js — no Python, no server, no database needed.

**Demo credentials**
- Admin/owner accounts are seeded on first run. Override the defaults with the `ADMIN_PASSWORD` and `OWNER_PASSWORD` environment variables before running `init_db.py`.

---

## 📁 Project Structure

```
├── index.html              # Home page
├── lodges.html             # All lodges
├── slogin.html             # Student login / register
├── track.html              # Track booking
├── owner.html              # Owner dashboard
├── admin.html              # Admin dashboard
├── database.html           # DB viewer + SQL console
├── mybookings.html         # Student bookings
├── booked-students/        # Booked students folder
├── assets/js/              # Frontend + DB layer
├── app.py                  # Flask backend
├── config.py / init_db.py  # Backend config
├── database/schema.sql     # SQLite schema
├── screenshots/            # App screenshots
├── Project_Report.docx     # Full BCA project report
└── README.md
```

---

## 🗄️ Database Schema

**students** — `id, full_name, year, roll_no, email, password, created_at`

**bookings** — `id, booking_id, student_name, roll_no, phone, lodge_name, visit_date, status`

---

## 🔒 Security

- Parameterized SQL queries (no SQL injection)
- `escapeHTML()` sanitization (XSS protection)
- Owner password protection
- Default admin/owner credentials are for local demo only; override with ADMIN_PASSWORD and OWNER_PASSWORD
- No server-side exposure in offline mode

---

## 👨‍💻 Author

**Rg100152** — BCA Project, VBSPU Jaunpur

---

## 📜 License

This project is for educational purposes. Feel free to use and modify.