"""Generate a BCA Project Report (Word document) for StudentStay.

Usage:
    pip install python-docx
    python generate_report.py

Output: Project_Report.docx
"""
import os
from docx import Document
from docx.shared import Pt, Inches, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml.ns import qn
from docx.oxml import OxmlElement

BASE = os.path.dirname(os.path.abspath(__file__))

# Files to embed as source code (relative paths)
CODE_FILES = [
    "app.py",
    "config.py",
    "init_db.py",
    "assets/js/db.js",
    "assets/js/slogin.js",
    "assets/js/booking.js",
    "assets/js/track.js",
    "assets/js/owner.js",
    "assets/js/admin.js",
    "assets/js/database.js",
    "assets/js/mybookings.js",
    "index.html",
    "slogin.html",
    "database.html",
    "booked-students/index.html",
]


def add_page_border(section):
    sectPr = section._sectPr
    pgBorders = OxmlElement("w:pgBorders")
    pgBorders.set(qn("w:offsetFrom"), "page")
    for edge in ("top", "left", "bottom", "right"):
        e = OxmlElement("w:" + edge)
        e.set(qn("w:val"), "single")
        e.set(qn("w:sz"), "6")
        e.set(qn("w:space"), "24")
        e.set(qn("w:color"), "1F3864")
        pgBorders.append(e)
    sectPr.append(pgBorders)


def set_base_styles(doc):
    normal = doc.styles["Normal"]
    normal.font.name = "Times New Roman"
    normal.font.size = Pt(12)
    normal.paragraph_format.space_after = Pt(6)
    normal.paragraph_format.line_spacing = 1.15


def heading(doc, text, level=1):
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(14 if level == 1 else 10)
    p.paragraph_format.space_after = Pt(6)
    p.paragraph_format.keep_with_next = True
    r = p.add_run(text)
    r.bold = True
    r.font.size = Pt(16 if level == 1 else 13)
    r.font.color.rgb = RGBColor(0x1F, 0x38, 0x64)
    if level == 1:
        p.paragraph_format.space_before = Pt(18)
    return p


def para(doc, text, bold=False, italic=False, size=12, align=None, space_after=6):
    p = doc.add_paragraph()
    p.paragraph_format.space_after = Pt(space_after)
    if align is not None:
        p.alignment = align
    r = p.add_run(text)
    r.bold = bold
    r.italic = italic
    r.font.size = Pt(size)
    return p


def bullet(doc, text, style="List Bullet"):
    p = doc.add_paragraph(style=style)
    p.paragraph_format.space_after = Pt(3)
    r = p.add_run(text)
    r.font.size = Pt(12)
    return p


def add_table(doc, headers, rows, widths=None):
    table = doc.add_table(rows=1, cols=len(headers))
    table.style = "Table Grid"
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    hdr = table.rows[0].cells
    for i, h in enumerate(headers):
        hdr[i].text = ""
        run = hdr[i].paragraphs[0].add_run(h)
        run.bold = True
        run.font.size = Pt(10)
    for row in rows:
        cells = table.add_row().cells
        for i, val in enumerate(row):
            cells[i].text = ""
            run = cells[i].paragraphs[0].add_run(str(val))
            run.font.size = Pt(10)
    if widths:
        for i, w in enumerate(widths):
            for row in table.rows:
                row.cells[i].width = Inches(w)
    doc.add_paragraph()
    return table


def title_page(doc):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = p.add_run("STUDENTSTAY")
    r.bold = True
    r.font.size = Pt(32)
    r.font.color.rgb = RGBColor(0x1F, 0x38, 0x64)
    p.paragraph_format.space_after = Pt(2)

    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = p.add_run("A Smart Lodge Finder for University Students")
    r.font.size = Pt(16)
    r.italic = True
    p.paragraph_format.space_after = Pt(24)

    para(doc, "A Project Report", bold=True, size=14, align=WD_ALIGN_PARAGRAPH.CENTER, space_after=4)
    para(doc, "Submitted in partial fulfillment of the requirements for the degree of",
         size=12, align=WD_ALIGN_PARAGRAPH.CENTER, space_after=4)
    para(doc, "Bachelor of Computer Applications (BCA)", bold=True, size=13,
         align=WD_ALIGN_PARAGRAPH.CENTER, space_after=24)

    for label, value in [
        ("Submitted By:", "[Your Name Here]"),
        ("Roll Number:", "[Your Roll Number]"),
        ("Course:", "BCA"),
        ("Institution:", "Veer Bahadur Singh Purvanchal University (VBSPU), Jaunpur"),
        ("Session:", "[2024-2027]"),
        ("Guide:", "[Guide Name]"),
    ]:
        p = doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p.paragraph_format.space_after = Pt(2)
        r = p.add_run(label + " "); r.bold = True; r.font.size = Pt(12)
        r = p.add_run(value); r.font.size = Pt(12)

    doc.add_page_break()


def certificate_page(doc):
    heading(doc, "CERTIFICATE", 1)
    para(doc, "This is to certify that the project entitled \"StudentStay: A Smart Lodge Finder "
              "for University Students\" has been successfully completed by [Your Name], Roll No. "
              "[Your Roll Number], in partial fulfillment of the requirements for the award of the "
              "degree of Bachelor of Computer Applications (BCA) from Veer Bahadur Singh Purvanchal "
              "University (VBSPU), Jaunpur, under my supervision and guidance.", space_after=40)
    para(doc, "The work presented in this project is original and has not been submitted "
              "elsewhere for any other degree or diploma.", space_after=40)
    p = doc.add_paragraph(); p.paragraph_format.space_after = Pt(2)
    r = p.add_run("Guide Signature: ____________________"); r.font.size = Pt(12)
    p = doc.add_paragraph(); p.paragraph_format.space_after = Pt(2)
    r = p.add_run("Head of Department: ____________________"); r.font.size = Pt(12)
    p = doc.add_paragraph()
    r = p.add_run("Date: ____________________"); r.font.size = Pt(12)
    doc.add_page_break()


def declaration_page(doc):
    heading(doc, "DECLARATION", 1)
    para(doc, "I hereby declare that the project work entitled \"StudentStay: A Smart Lodge Finder "
              "for University Students\" submitted to Veer Bahadur Singh Purvanchal University "
              "(VBSPU), Jaunpur, is an original work carried out by me under the guidance of "
              "[Guide Name]. The information and data given in this project are true and correct "
              "to the best of my knowledge. This work has not been submitted to any other "
              "university or institution for any degree or diploma.", space_after=40)
    para(doc, "Signature: ____________________", space_after=2)
    para(doc, "Name: [Your Name]", space_after=2)
    para(doc, "Roll No.: [Your Roll Number]", space_after=2)
    para(doc, "Date: ____________________", space_after=2)
    doc.add_page_break()


def acknowledgement_page(doc):
    heading(doc, "ACKNOWLEDGEMENT", 1)
    para(doc, "I would like to express my sincere gratitude to my project guide [Guide Name] for "
              "their valuable guidance, encouragement and support throughout the development of "
              "this project. I am also thankful to the Head of Department and all the faculty "
              "members of the Computer Science department for providing the necessary facilities "
              "and an inspiring learning environment. Finally, I thank my family and friends for "
              "their constant motivation and support.", space_after=20)
    doc.add_page_break()


def screenshot_placeholder(doc, label):
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(6)
    p.paragraph_format.space_after = Pt(10)
    r = p.add_run("[ " + label + " ]")
    r.italic = True
    r.font.size = Pt(11)
    r.font.color.rgb = RGBColor(0x80, 0x80, 0x80)
    pPr = p._p.get_or_add_pPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:val"), "clear")
    shd.set(qn("w:color"), "auto")
    shd.set(qn("w:fill"), "F2F2F2")
    pPr.append(shd)
    pbdr = OxmlElement("w:pBdr")
    for edge in ("top", "left", "bottom", "right"):
        e = OxmlElement("w:" + edge)
        e.set(qn("w:val"), "single")
        e.set(qn("w:sz"), "4")
        e.set(qn("w:space"), "4")
        e.set(qn("w:color"), "999999")
        pbdr.append(e)
    pPr.append(pbdr)


def add_screenshot(doc, image_rel, caption):
    """Insert a screenshot image if the file exists, else a placeholder."""
    path = os.path.join(BASE, image_rel)
    if os.path.exists(path):
        try:
            doc.add_picture(path, width=Inches(6.0))
            cap = doc.add_paragraph()
            cap.alignment = WD_ALIGN_PARAGRAPH.CENTER
            r = cap.add_run(caption)
            r.italic = True
            r.font.size = Pt(10)
            r.font.color.rgb = RGBColor(0x59, 0x59, 0x59)
            cap.paragraph_format.space_after = Pt(12)
            return
        except Exception:
            pass
    screenshot_placeholder(doc, caption)


def main():
    doc = Document()
    set_base_styles(doc)
    for section in doc.sections:
        section.top_margin = Inches(0.8)
        section.bottom_margin = Inches(0.8)
        section.left_margin = Inches(0.9)
        section.right_margin = Inches(0.9)
        add_page_border(section)

    title_page(doc)
    certificate_page(doc)
    declaration_page(doc)
    acknowledgement_page(doc)

    # ---------- 1. Introduction ----------
    heading(doc, "1. INTRODUCTION", 1)
    heading(doc, "1.1 Project Overview", 2)
    para(doc, "StudentStay is a web-based application designed to help university students find "
              "safe, affordable, and well-facilitated lodges near their campus. Students coming "
              "from distant towns and villages often face difficulty in finding verified "
              "accommodation. This project solves that problem by providing a single online "
              "portal where students can browse lodges, view real photos, check facilities, "
              "compare rent, and book a room or schedule a visit online.")
    add_screenshot(doc, "screenshots/index.png", "Figure: Home Page (index.html)")
    heading(doc, "1.2 Purpose of the Project", 2)
    para(doc, "The main purpose of this project is to replace the traditional, time-consuming "
              "method of physically visiting multiple lodges with a fast, digital, and "
              "user-friendly online platform.")
    heading(doc, "1.3 Objectives", 2)
    for t in [
        "To provide a centralized platform for lodge listing.",
        "To allow students to register, log in, and book lodge visits online.",
        "To display real photos and complete facility details of each lodge.",
        "To provide a portable, zero-installation system that works on any computer.",
        "To give lodge owners a dashboard to manage student booking requests.",
    ]:
        bullet(doc, t)

    # ---------- 2. Problem Statement ----------
    heading(doc, "2. PROBLEM STATEMENT", 1)
    para(doc, "Before this project, students had to visit many lodges physically to compare "
              "rent and facilities, rely on unreliable word-of-mouth information, face safety "
              "and security concerns, and waste a lot of time and money in searching. "
              "StudentStay solves all these problems by bringing everything online in one place.")

    # ---------- 3. Features ----------
    heading(doc, "3. FEATURES OF THE PROJECT", 1)
    heading(doc, "3.1 For Students", 2)
    for t in [
        "Lodge Browsing: view a list of all nearby lodges.",
        "Detailed Lodge Pages: photos, rent, facilities (Wi-Fi, RO Water, Electricity, Mess), address.",
        "Student Registration & Login: Name, Year, Roll Number, Email, Password.",
        "Smart Roll Number Rule: 1st Year -> Roll No hidden, saved as N/A; 2nd/3rd/4th Year -> mandatory.",
        "Online Booking: Book Visit form to schedule a lodge visit.",
        "Booking Tracking: track status using Booking ID (e.g. BK-101) or Phone Number.",
    ]:
        bullet(doc, t)
    add_screenshot(doc, "screenshots/lodges.png", "Figure: Lodges List (lodges.html)")
    heading(doc, "3.2 For Lodge Owners", 2)
    for t in [
        "Owner Dashboard: password-protected page showing all student booking requests.",
        "Approve/Reject Bookings: change status from Pending to Approved or Rejected.",
    ]:
        bullet(doc, t)
    add_screenshot(doc, "screenshots/owner.png", "Figure: Owner Dashboard (owner.html)")
    heading(doc, "3.3 For Admin / Viva Demo", 2)
    for t in [
        "Database Viewer (database.html): live tables of all students and bookings.",
        "Live SQL Console: run real SQL queries (SELECT, INSERT, UPDATE, DELETE).",
        "Export .SQL Button: downloads the entire database as a real .sql file.",
        "Import .SQL Button: restores data from a .sql file onto any computer.",
        "Zero Installation: runs by double-clicking index.html (SQL.js mode).",
    ]:
        bullet(doc, t)
    add_screenshot(doc, "screenshots/database.png", "Figure: Database Viewer (database.html)")

    # ---------- 4. Technology Stack ----------
    heading(doc, "4. TECHNOLOGY STACK", 1)
    add_table(doc,
        ["Layer", "Technology"],
        [
            ["Frontend", "HTML5, CSS3, JavaScript (Vanilla JS)"],
            ["Database Engine", "SQL.js (SQLite compiled to WebAssembly) / Python Flask + SQLite (backend mode)"],
            ["Data Storage", "Browser localStorage + .sql dump file (portable)"],
            ["Design", "Custom CSS, Glassmorphism, no external libraries"],
            ["Deployment", "Portable (USB Pendrive) & GitHub Pages ready"],
            ["OS Supported", "Windows, Linux, macOS"],
        ],
        widths=[2.0, 4.6])

    # ---------- 5. How the System Works ----------
    heading(doc, "5. HOW THE SYSTEM WORKS (WORKING PROCESS)", 1)
    steps = [
        "STEP 1: User opens the website. The student opens index.html. The SQL.js engine loads in the browser and the database is initialized automatically.",
        "STEP 2: Student browses lodges. The student goes to lodges.html and clicks on any lodge (e.g. Deepak.html) to view photos, facilities and rent.",
        "STEP 3: Registration / Login. On slogin.html a new student fills the registration form. JavaScript validates the Year and Roll Number. Data is inserted into the 'students' SQL table.",
        "STEP 4: Booking a Lodge. On any lodge page the student fills the Book Visit form (Name, Phone, Date, Lodge). JavaScript generates a unique Booking ID (e.g. BK-101) and saves it in the 'bookings' SQL table with status = Pending.",
        "STEP 5: Owner Approval. The lodge owner opens owner.html, enters the password, and sees all booking requests. He clicks Approve or Reject, which runs an UPDATE query on the bookings table.",
        "STEP 6: Tracking. The student opens track.html and enters their Booking ID or Phone Number. A SELECT query is run and the current status (Approved / Pending / Rejected) is displayed.",
        "STEP 7: Database Inspection & Portability. The admin opens database.html to view live tables, run SQL queries, and use the Export .SQL button to download the database file onto a pendrive. On another computer, the Load .SQL button restores the data instantly.",
    ]
    for s in steps:
        bullet(doc, s)
    add_screenshot(doc, "screenshots/Deepak.png", "Figure: Lodge Detail & Booking Form (Deepak.html)")
    add_screenshot(doc, "screenshots/database.png", "Figure: Export .SQL from Database Viewer")

    # ---------- 6. System Architecture ----------
    heading(doc, "6. SYSTEM ARCHITECTURE", 1)
    para(doc, "The project follows a Client-Side Serverless 3-Tier Architecture:")
    bullet(doc, "Presentation Layer: All HTML, CSS, JS pages (index, lodges, slogin, track, owner, database, lodge pages).")
    bullet(doc, "Application Logic Layer: JavaScript (db.js, app.js) - validation, XSS escaping, export/import, SQL query building.")
    bullet(doc, "Database Engine Layer: SQL.js (SQLite WebAssembly) in-browser database; auto-saves to localStorage and exports to .sql file.")
    screenshot_placeholder(doc, "INSERT SCREENSHOT OF SYSTEM ARCHITECTURE DIAGRAM HERE")

    # ---------- 7. Database Design ----------
    heading(doc, "7. DATABASE DESIGN", 1)
    heading(doc, "Table 1: students", 2)
    add_table(doc,
        ["Column", "Data Type", "Constraints", "Description"],
        [
            ["id", "INTEGER", "PRIMARY KEY AUTOINCREMENT", "Unique ID"],
            ["full_name", "TEXT", "NOT NULL", "Student name"],
            ["year", "TEXT", "NOT NULL, DEFAULT '1st Year'", "Academic year"],
            ["roll_no", "TEXT", "DEFAULT 'N/A'", "Roll number"],
            ["email", "TEXT", "UNIQUE, NOT NULL", "Email address"],
            ["password", "TEXT", "NOT NULL", "Password"],
            ["created_at", "DATETIME", "DEFAULT CURRENT_TIME", "Created time"],
        ],
        widths=[1.2, 1.0, 2.4, 2.0])
    heading(doc, "Table 2: bookings", 2)
    add_table(doc,
        ["Column", "Data Type", "Constraints", "Description"],
        [
            ["id", "INTEGER", "PRIMARY KEY AUTOINCREMENT", "Unique ID"],
            ["booking_id", "TEXT", "UNIQUE, NOT NULL", "e.g. BK-101"],
            ["student_name", "TEXT", "NOT NULL", "Student name"],
            ["roll_no", "TEXT", "DEFAULT 'N/A'", "Roll number"],
            ["phone", "TEXT", "NOT NULL", "Phone number"],
            ["lodge_name", "TEXT", "NOT NULL", "Lodge name"],
            ["visit_date", "TEXT", "NOT NULL", "Visit date"],
            ["status", "TEXT", "DEFAULT 'Pending'", "Pending/Approved/Rejected"],
        ],
        widths=[1.2, 1.0, 2.4, 2.0])
    add_screenshot(doc, "screenshots/database.png", "Figure: Live SQL Console")

    # ---------- 8. Roll Number Rule ----------
    heading(doc, "8. ROLL NUMBER RULE (SMART LOGIC)", 1)
    add_table(doc,
        ["Year Selected", "Roll No?", "Saved in Database"],
        [
            ["1st Year", "Hidden", "N/A"],
            ["2nd Year", "Required", "Actual Roll No"],
            ["3rd Year", "Required", "Actual Roll No"],
            ["4th Year", "Required", "Actual Roll No"],
        ],
        widths=[1.6, 1.6, 2.4])
    para(doc, "Reason: 1st Year students do not have a Roll Number immediately after admission, "
              "so it is not required. Higher-year students must enter their Roll Number.")

    # ---------- 9. DFD ----------
    heading(doc, "9. DATA FLOW DIAGRAM (DFD)", 1)
    heading(doc, "Level 0 (Context Diagram)", 2)
    para(doc, "Student <-> StudentStay Lodge Finder <-> Owner. The student browses, books and "
              "tracks; the owner approves/rejects bookings.")
    heading(doc, "Level 1 DFD (Main Processes)", 2)
    for t in [
        "Process 1: Student Registration -> INSERT INTO students table",
        "Process 2: Lodge Browsing -> SELECT from static HTML pages",
        "Process 3: Booking -> INSERT INTO bookings table (Status = Pending)",
        "Process 4: Owner Approval -> UPDATE bookings SET status = Approved/Rejected",
        "Process 5: Tracking -> SELECT from bookings table",
        "Process 6: Database View -> SELECT all records (via database.html)",
    ]:
        bullet(doc, t)
    screenshot_placeholder(doc, "INSERT SCREENSHOT OF DFD DIAGRAM HERE")

    # ---------- 10. Security ----------
    heading(doc, "10. SECURITY MEASURES", 1)
    for t in [
        "Parameterized SQL Queries: all INSERT/UPDATE/SELECT queries use ? placeholders to prevent SQL Injection.",
        "XSS Protection: all text rendered from the database is passed through escapeHTML() to prevent Cross-Site Scripting.",
        "Owner Password Protection: owner.html dashboard requires a password before allowing status changes.",
        "No Server-Side Exposure: since the entire database runs in the browser, no server is exposed to the internet.",
    ]:
        bullet(doc, t)

    # ---------- 11. Testing ----------
    heading(doc, "11. TESTING (TEST CASES)", 1)
    add_table(doc,
        ["Test ID", "Test Scenario", "Expected Output", "Status"],
        [
            ["TC-01", "1st Year Registration", "Saved with N/A", "Pass"],
            ["TC-02", "2nd Year no Roll No", "Error Message", "Pass"],
            ["TC-03", "2nd Year with Roll No", "Saved correctly", "Pass"],
            ["TC-04", "Lodge Booking Submit", "Saved with BK-ID", "Pass"],
            ["TC-05", "Owner Approve", "Status = Approved", "Pass"],
            ["TC-06", "Track by Booking ID", "Shows status", "Pass"],
            ["TC-07", "Live SQL Console", "Shows query rows", "Pass"],
            ["TC-08", "Export .SQL File", "File Downloads", "Pass"],
            ["TC-09", "Import .SQL File", "Data restored", "Pass"],
            ["TC-10", "Run on another PC", "Runs without install", "Pass"],
        ],
        widths=[0.9, 2.2, 2.0, 0.8])
    add_screenshot(doc, "screenshots/index.png", "Figure: Project running in browser")

    # ---------- 12. Advantages ----------
    heading(doc, "12. ADVANTAGES", 1)
    for t in [
        "Zero Installation: works on any computer by double-clicking index.html.",
        "Portable: the entire project can be carried on a pendrive.",
        "No Server Required: no Python, Node.js, MySQL or XAMPP installation needed (SQL.js mode).",
        "Real Database: uses real SQLite engine with actual SQL queries - perfect for BCA demonstration.",
        "Data Portability: export .sql file to transfer data to another computer easily.",
        "Cloud Ready: can be hosted on GitHub Pages for free.",
        "User-Friendly: clean, modern UI with glassmorphism design.",
    ]:
        bullet(doc, t)

    # ---------- 13. Limitations ----------
    heading(doc, "13. LIMITATIONS", 1)
    for t in [
        "Browser-Only Storage: data stored in browser localStorage. If cache cleared, data lost (unless exported as .sql).",
        "Single-User: no multi-user concurrent access (no server).",
        "No Real Email/SMS: no actual OTP or email verification sent.",
        "No Payment Gateway: rent payments cannot be made online.",
    ]:
        bullet(doc, t)

    # ---------- 14. Future Scope ----------
    heading(doc, "14. FUTURE SCOPE", 1)
    for t in [
        "Integration with Google Maps to show lodge locations.",
        "Real OTP-based mobile verification using Twilio or Firebase.",
        "Online rent payment using Razorpay / UPI.",
        "Cloud deployment with a real backend (Flask + MySQL) for multi-user access.",
        "Mobile app version using React Native.",
        "Rating and review system for lodges.",
    ]:
        bullet(doc, t)

    # ---------- 15. Conclusion ----------
    heading(doc, "15. CONCLUSION", 1)
    para(doc, "StudentStay is a complete, working, portable web application that solves a real "
              "problem faced by university students. By leveraging modern web technologies like "
              "SQL.js (WebAssembly) and a clean frontend design, this project delivers a robust "
              "lodge-finding portal that requires no installation, no server, and no database "
              "software. It is fully functional, portable on a pendrive, and ready for real-world "
              "demonstration in a BCA practical exam or viva.")

    # ---------- 16. SCREENSHOTS OF THE APPLICATION ----------
    heading(doc, "16. SCREENSHOTS OF THE APPLICATION", 1)
    para(doc, "The following screenshots show the key pages of the StudentStay application "
              "running in the browser.")
    for img, cap in [
        ("screenshots/slogin.png", "Figure: Student Login / Registration (slogin.html)"),
        ("screenshots/track.png", "Figure: Booking Tracking (track.html)"),
        ("screenshots/admin.png", "Figure: Admin Dashboard (admin.html)"),
        ("screenshots/booked-students-index.png", "Figure: Booked Students (booked-students/index.html)"),
        ("screenshots/mybookings.png", "Figure: My Bookings (mybookings.html)"),
        ("screenshots/about.png", "Figure: About Page (about.html)"),
        ("screenshots/register-demo.png", "Figure: Registration Demo (register-demo.html)"),
    ]:
        add_screenshot(doc, img, cap)

    # ---------- 17. Hardware & Software Requirements ----------
    heading(doc, "17. HARDWARE & SOFTWARE REQUIREMENTS", 1)
    heading(doc, "Hardware Requirements", 2)
    add_table(doc,
        ["Component", "Minimum", "Recommended"],
        [
            ["Processor", "Intel Core i3", "Intel Core i5 or above"],
            ["RAM", "4 GB", "8 GB"],
            ["Storage", "500 MB free", "1 GB free"],
            ["Display", "1024x768", "1920x1080"],
        ],
        widths=[1.6, 2.4, 2.6])
    heading(doc, "Software Requirements", 2)
    add_table(doc,
        ["Software", "Version"],
        [
            ["Operating System", "Windows 10 / Linux / macOS"],
            ["Web Browser", "Chrome / Firefox / Edge (latest)"],
            ["Code Editor (dev)", "VS Code"],
            ["Python (backend mode)", "3.8+"],
            ["Flask (backend mode)", "2.0+"],
        ],
        widths=[2.4, 4.2])

    # ---------- 17. Source Code ----------
    doc.add_page_break()
    heading(doc, "18. SOURCE CODE", 1)
    para(doc, "The following section contains the source code of the key files of the project. "
              "Code is shown in Courier New, 10pt.")
    for rel in CODE_FILES:
        path = os.path.join(BASE, rel)
        if not os.path.exists(path):
            continue
        heading(doc, rel, 2)
        try:
            with open(path, "r", encoding="utf-8", errors="replace") as f:
                code = f.read()
        except Exception as e:
            code = "Could not read file: " + str(e)
        p = doc.add_paragraph()
        p.paragraph_format.space_after = Pt(2)
        r = p.add_run(code)
        r.font.name = "Courier New"
        r.font.size = Pt(9)
        # set monospace for all runs in paragraph
        for run in p.runs:
            run.font.name = "Courier New"
            rPr = run._element.get_or_add_rPr()
            rFonts = rPr.get_or_add_rFonts()
            rFonts.set(qn("w:ascii"), "Courier New")
            rFonts.set(qn("w:hAnsi"), "Courier New")
            rFonts.set(qn("w:cs"), "Courier New")
        doc.add_paragraph()

    doc.save(os.path.join(BASE, "Project_Report.docx"))
    print("Created Project_Report.docx")


if __name__ == "__main__":
    main()