# StudentStay Lodge Finder

## Project Report (BCA Practical)

**Project name:** StudentStay Lodge Finder
**Technology stack:** HTML5, CSS3, JavaScript, Python Flask, MySQL
**Prepared for:** BCA practical examination

---

## 1. Introduction

StudentStay Lodge Finder is a web application that helps students find and
book affordable lodges near their university. Students can browse the lodge
list, open a lodge detail page, create an account, log in and send a visit
request. The lodge administrator can log in to a protected dashboard and
manage all student accounts and booking requests.

---

## 2. Objectives

1. Provide a single website where students can compare lodges and monthly rent.
2. Allow students to register and log in securely.
3. Allow any visitor to send a lodge visit request without forcing a login.
4. Give the administrator one dashboard to view students, bookings and booking status.
5. Demonstrate a complete three-tier web application for the BCA practical exam.

---

## 3. Scope

**Included**

- Homepage with search by maximum rent and room type.
- Lodge list and individual lodge detail pages.
- Student registration and login with hashed passwords.
- Lodge visit / booking form with validation.
- Admin login, statistics, student list, booking list, status update and delete.

**Not included**

- Online payment.
- Real SMS or email notifications.
- Uploading lodge photos from the admin panel.
- Maps integration.

---

## 4. System Architecture (Three-Tier)

```
┌─────────────────────────────────────────────────────────────┐
│                    PRESENTATION LAYER                        │
│  HTML5 + CSS3 + JavaScript (runs in the browser)             │
│                                                              │
│  index.html      lodges.html      about.html                 │
│  slogin.html     admin.html       mybookings.html            │
│  Deepak.html ... (lodge detail pages)                        │
│  booking.js      slogin.js        admin.js     mybookings.js │
│  styleindex.css  lodges.css       booking.css  admin.css     │
│  mybookings.css                                              │
└──────────────────────────┬──────────────────────────────────┘
                           │ HTTP requests (GET / POST / DELETE)
                           │ JSON data
                           ▼
┌─────────────────────────────────────────────────────────────┐
│                    APPLICATION LAYER                         │
│  Python Flask (app.py)                                       │
│                                                              │
│  Student routes : /api/register, /api/login, /api/me,        │
│                   /api/bookings, /api/my-bookings,           │
│                   /api/my-bookings/<id>/cancel               │
│  Admin routes   : /api/admin/login, /api/admin/stats,        │
│                   /api/admin/students, /api/admin/bookings,  │
│                   /api/admin/bookings/<id>/status            │
│  Page routes    : /, /<file>.html, /<file>.css, /<file>.js   │
│                                                              │
│  Session management (Flask signed cookies)                   │
│  Password hashing (werkzeug.security)                        │
└──────────────────────────┬──────────────────────────────────┘
                           │ SQL queries (PyMySQL, parameterized)
                           ▼
┌─────────────────────────────────────────────────────────────┐
│                       DATA LAYER                             │
│  MySQL database: studentstay_db                              │
│                                                              │
│  students (id, full_name, roll_no, email, password,          │
│            created_at)                                       │
│  bookings (id, booking_id, student_id, student_name,         │
│            roll_no, phone, lodge_name, room_type,             │
│            visit_date, message, status, created_at)          │
│  admins   (id, username, password_hash, created_at)          │
└─────────────────────────────────────────────────────────────┘
```

---

## 5. DFD Level 0 (Context Diagram)

```
                 ┌───────────────────────┐
     Student ───►│                       │◄─── Admin
   (register,    │   StudentStay Lodge   │   (login, view students,
    login, book) │   Finder System       │    update/delete bookings)
                 │                       │
                 └───────────┬───────────┘
                             │
                             ▼
                 ┌───────────────────────┐
                 │   MySQL Database      │
                 │   studentstay_db      │
                 └───────────────────────┘
```

**External entities:** Student, Admin
**Data store:** MySQL database `studentstay_db`

---

## 6. DFD Level 1 (Main Processes)

```
┌──────────┐  name, roll, email, password  ┌──────────────────┐
│ Student  │──────────────────────────────►│ 1.0 Registration │
│          │◄──────────────────────────────│     & Login      │
└──────────┘      success / error          └────────┬─────────┘
                                                   │ store / verify
                                                   ▼
                                          ┌──────────────────┐
                                          │ students table   │
                                          └──────────────────┘

┌──────────┐  name, phone, lodge, date     ┌──────────────────┐
│ Student  │──────────────────────────────►│ 2.0 Booking      │
│          │◄──────────────────────────────│     Request      │
└──────────┘      confirmation             └────────┬─────────┘
                                                   │ insert
                                                   ▼
                                          ┌──────────────────┐
                                          │ bookings table   │
                                          └────────┬─────────┘
                                                   │ read / update / delete
                                                   ▼
┌──────────┐  username, password            ┌──────────────────┐
│  Admin   │──────────────────────────────►│ 3.0 Admin        │
│          │◄──────────────────────────────│     Dashboard    │
└──────────┘   statistics + lists          └──────────────────┘
```

---

## 7. Data Flow Description

| Process | Input | Output | Data store |
|---|---|---|---|
| 1.0 Registration and Login | Name, roll number, email, password | Session cookie, success or error message | `students` |
| 2.0 Booking Request | Name, phone, lodge name, room type, visit date, message | Confirmation message and booking ID | `bookings` |
| 3.0 Admin Dashboard | Admin username and password | Statistics, student list, booking list | `admins`, `students`, `bookings` |

---

## 8. ER Diagram

```
STUDENTS                                  BOOKINGS
──────────                                ──────────
id            (PK)  ◄──────────────┐       id            (PK)
full_name                         │       booking_id    (UNIQUE)
roll_no       (UNIQUE)            │       student_id    (FK, NULL allowed)
email         (UNIQUE)            └────── student_name
password                                  roll_no
created_at                                phone
                                          lodge_name
                                          room_type
                                          visit_date
                                          message
                                          status
                                          created_at

ADMINS
──────────
id            (PK)
username      (UNIQUE)
password_hash
created_at
```

**Relationship:** one student can create many bookings (1 : N).
A booking can also be created without login, so `student_id` is optional.

---

## 9. Data Dictionary

### students

| Field | Type | Description |
|---|---|---|
| id | INT, PK, AUTO_INCREMENT | Student ID |
| full_name | VARCHAR(100) | Full name |
| roll_no | VARCHAR(30), UNIQUE | College roll number |
| email | VARCHAR(100), UNIQUE | Login email |
| password | VARCHAR(255) | Hashed password |
| created_at | TIMESTAMP | Registration time |

### bookings

| Field | Type | Description |
|---|---|---|
| id | INT, PK, AUTO_INCREMENT | Internal serial number |
| booking_id | VARCHAR(20), UNIQUE | Public tracking ID (BK-101) |
| student_id | INT, FK, NULL | Linked student (if logged in) |
| student_name | VARCHAR(100) | Name entered in the form |
| roll_no | VARCHAR(30) | Roll number entered in the form |
| phone | VARCHAR(15) | Contact number |
| lodge_name | VARCHAR(100) | Selected lodge |
| room_type | VARCHAR(50) | Single / Double / Triple / Flat / Any |
| visit_date | DATE | Requested visit date |
| message | TEXT | Optional message |
| status | VARCHAR(20) | Pending / Approved / Rejected |
| created_at | TIMESTAMP | Request time |

### admins

| Field | Type | Description |
|---|---|---|
| id | INT, PK, AUTO_INCREMENT | Admin ID |
| username | VARCHAR(50), UNIQUE | Login name |
| password_hash | VARCHAR(255) | Hashed password |
| created_at | TIMESTAMP | Creation time |

---

## 10. Use Case Diagram (Text)

```
Actor: Student
  • Register a new account
  • Login / Logout
  • Browse lodges
  • Search lodges by rent and room type
  • Open a lodge detail page
  • Send a booking / visit request from a lodge card or detail page
  • See success or error message
  • View all personal bookings on the "My Bookings" page
  • Cancel a pending booking

Actor: Admin
  • Login / Logout
  • View total students and bookings
  • View all registered students
  • View all booking requests
  • Update booking status
  • Delete a booking
```

---

## 11. Modules

1. **Home module** - hero section, lodge search, popular lodges.
2. **Lodge module** - lodge list and 15 individual lodge detail pages.
3. **Student module** - registration, login, session handling.
4. **Booking module** - "Book" buttons on lodge cards (home + list) and a
   "Book Visit" popup on every lodge detail page.
5. **My Bookings module** - each logged-in student can see their own
   booking requests, their status and cancel a pending request.
6. **Admin module** - protected dashboard with statistics and tables.

---

## 12. Test Cases

| # | Test case | Input | Expected result | Actual result |
|---|---|---|---|---|
| 1 | Open homepage | `GET /` | Homepage loads | Pass |
| 2 | Open lodge page | `GET /Deepak.html` | Page + Book Visit button | Pass |
| 3 | Block private file | `GET /app.py` | 404 Not Found | Pass (404) |
| 4 | Register a student | Valid name, roll, email, password | Account created | Pass |
| 5 | Duplicate email | Same email again | "Already registered" | Pass (409) |
| 6 | Login with correct password | Valid email + password | Login success | Pass |
| 7 | Login with wrong password | Wrong password | "Invalid email or password" | Pass (401) |
| 8 | Send booking | Valid form data | Booking saved | Pass |
| 9 | Booking with short phone | Phone under 10 digits | Validation error | Pass |
| 10 | Admin login | admin / admin123 | Dashboard opens | Pass |
| 11 | Admin login with wrong password | Wrong password | Access denied | Pass (401) |
| 12 | Open admin API without login | `GET /api/admin/bookings` | 401 Unauthorized | Pass |
| 13 | Update booking status | Pending to Approved | Status changes | Pass |
| 14 | Delete booking | Delete booking #1 | Row removed | Pass |
| 15 | Logout | `POST /api/admin/logout` | Next request gets 401 | Pass |

---

## 13. Limitations

1. Passwords are hashed, but the project uses Flask's development server, not a production server.
2. There is no email or SMS notification after a booking.
3. Lodge data is stored directly in HTML pages, not in the database.
4. Only one admin account is created by default.
5. No online payment or room availability calendar.

---

## 14. Future Scope

1. Store lodge details and photos in MySQL and manage them from the admin panel.
2. Add email / SMS notifications for booking confirmation.
3. Add Google Maps for lodge location.
4. Add online rent payment.
5. Add reviews and ratings from students.
6. Deploy on a real hosting server with HTTPS.

---

## 15. Viva Questions and Answers

| Question | Answer |
|---|---|
| Why did you use Flask? | Flask is lightweight and easy to understand. It can serve the existing HTML pages and also provide JSON APIs without changing the frontend structure. |
| Why MySQL instead of SQLite? | MySQL is a standard server-based database used in real projects. It supports multiple users, foreign keys and a proper admin tool such as phpMyAdmin. |
| How are passwords protected? | Passwords are hashed with `werkzeug.security.generate_password_hash()` and checked with `check_password_hash()`. Plain passwords are never stored. |
| How is login maintained? | Flask creates a signed session cookie. After login, the student or admin ID is stored in `session`, and protected routes check it. |
| What is an API? | An API is a set of URLs that accept requests and return data. Here the frontend JavaScript calls `/api/login`, `/api/bookings`, etc., and receives JSON. |
| How is SQL injection prevented? | Every query uses `%s` placeholders with a separate values tuple, so user input is never joined directly into the SQL string. |
| Where is CRUD implemented? | Create: registration and booking. Read: admin lists. Update: booking status. Delete: admin deletes a booking. |
| Why is `student_id` nullable in bookings? | A visitor can send a booking without creating an account, so the booking is not always linked to a student. |
| What is a three-tier architecture? | Presentation (HTML/CSS/JS), application (Flask) and data (MySQL) are separated into three layers. |
| What happens if MySQL is stopped? | The Flask API returns an error and the frontend shows a friendly message. Start MySQL and reload the page. |

---

## 16. Default Login Details

| Role | Username / Email | Password |
|---|---|---|
| Admin | `admin` | `admin123` |
| Student | Create from the Register tab | Minimum 6 characters |
