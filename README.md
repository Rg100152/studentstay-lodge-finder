# StudentStay Lodge Finder

A BCA practical project made with **HTML, CSS, JavaScript, Python Flask and MySQL**.

Students can browse lodges, create an account, login, send a lodge visit
request and track their own bookings on the **My Bookings** page. The admin
can login and see all students and booking requests.

---

## 1. Project structure

```
lodge/
├── app.py               Flask application and all API routes
├── config.py            MySQL connection settings
├── init_db.py           Creates the database, tables and default admin
├── database.sql         Same database structure for phpMyAdmin import
├── requirements.txt     Python packages needed by the project
│
├── index.html           Homepage
├── lodges.html          All lodges
├── slogin.html          Student login / register
├── admin.html           Admin login + dashboard
├── mybookings.html      Student "My Bookings" page
├── Deepak.html, Naina.html, ...   Lodge detail pages
├── booking.js / booking.css       "Book" buttons + popup (cards and detail pages)
├── mybookings.js / mybookings.css Student booking history
├── admin.js / admin.css           Admin panel
│
└── *.jpg, *.jpeg, *.png, *.css, *.js   Original website files
```

---

## 2. How to run the project

### Step 1 - Start MySQL

Start MySQL from XAMPP (or your normal MySQL service).

### Step 2 - Install Python packages

```bash
pip install -r requirements.txt
```

If `pip` does not allow installation on your computer, create a virtual
environment first:

```bash
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
```

### Step 3 - Create the database (only the first time)

```bash
python init_db.py
```

This creates the `studentstay_db` database, all tables and a default admin.

### Step 4 - Start the website

```bash
python app.py
```

Open **http://127.0.0.1:5000** in the browser.

---

## 3. Default admin login

| Field | Value |
|---|---|
| Username | `admin` |
| Password | `admin123` |

Open `admin.html` from the website (there is an **Admin** link in the
homepage menu).

---

## 4. Database settings

Edit `config.py` if your MySQL settings are different:

```python
DB_HOST = "127.0.0.1"
DB_PORT = 3306
DB_USER = "root"
DB_PASSWORD = ""
DB_NAME = "studentstay_db"
```

You can also use environment variables without editing the file:

```bash
DB_PORT=3307 DB_PASSWORD=mypassword python app.py
```

---

## 5. Main API routes

| Method | Route | Purpose |
|---|---|---|
| POST | `/api/register` | Create a student account |
| POST | `/api/login` | Student login |
| POST | `/api/logout` | Student logout |
| GET | `/api/me` | Current logged-in student |
| POST | `/api/book` or `/api/bookings` | Send a lodge visit request |
| GET | `/api/track/<query>` | Track a booking by Booking ID or Roll Number |
| GET | `/api/my-bookings` | Student's own booking requests |
| POST | `/api/my-bookings/<id>/cancel` | Student cancels a pending booking |
| POST | `/api/admin/login` or `/api/owner/login` | Admin / owner login |
| GET | `/api/admin/stats` | Dashboard numbers |
| GET | `/api/admin/students` | List all students |
| GET | `/api/admin/bookings` | List all bookings |
| POST | `/api/admin/bookings/<id>/status` | Update booking status |
| DELETE | `/api/admin/bookings/<id>` | Delete a booking |
| GET | `/api/owner/bookings` | Owner's booking list (optional `?lodge=`) |
| POST | `/api/owner/update-status` | Owner approves or rejects a booking |

---

## 6. Security notes (useful for viva)

- Passwords are stored as **hashes** using `werkzeug.security`, never as plain text.
- All SQL queries use **parameter placeholders** (`%s`) to prevent SQL injection.
- Admin API routes check the **Flask session** before returning data.
- The static file route only allows safe file types (`.html`, `.css`, `.js`, images).

---

## 7. If something does not work

| Problem | Solution |
|---|---|
| `Access denied for user 'root'` | Set the correct `DB_PASSWORD` in `config.py` |
| `Can't connect to MySQL server` | Start MySQL from XAMPP / services |
| `Unknown database 'studentstay_db'` | Run `python init_db.py` |
| Booking popup says "Could not reach the server" | Start the project with `python app.py`, do not open HTML files directly |
| Port 5000 already in use | Change the port in `app.py` (`app.run(..., port=5001)`) |
