THE WELLBEING HUB — FULL-STACK COURSEWORK PROTOTYPE
=================================================

OVERVIEW
A responsive multi-page community wellbeing website built with HTML5, CSS3,
vanilla JavaScript, Node.js and SQLite. The local backend stores event bookings
and contact messages in a SQLite database. No third-party database or npm
dependencies are required.

PAGES
- index.html       Homepage and service/event highlights
- services.html    Mental wellbeing, physical activity and family support
- events.html      Event listing with category filter and keyword search
- booking.html     Event registration connected to SQLite
- contact.html     Contact/support form connected to SQLite
- stories.html     Community news and clearly labelled illustrative stories
- admin.html       Token-protected local dashboard for submissions

REQUIREMENTS
- Node.js 22.5 or later (uses the built-in node:sqlite module).
- Windows, macOS or Linux.
- No npm install step is needed.

RUN ON WINDOWS POWERSHELL
1. Extract the ZIP.
2. Open PowerShell in the folder containing this README.txt and server.js.
3. Set a private token for this local session:
   $env:ADMIN_TOKEN="Use-A-Long-Private-Token-For-Your-Demo"
4. Start the website:
   npm start
5. Open http://127.0.0.1:3000
6. Admin dashboard: http://127.0.0.1:3000/admin.html
   Enter the exact token set in step 3.
7. API health check: http://127.0.0.1:3000/api/health
8. Stop the server with Ctrl+C.

RUN ON MAC / LINUX
1. Open a terminal in this folder.
2. Set a private token: export ADMIN_TOKEN='Use-A-Long-Private-Token-For-Your-Demo'
3. Run: npm start
4. Open http://127.0.0.1:3000

FUNCTIONALITY
- POST /api/bookings validates and saves event registrations.
- POST /api/messages validates and saves contact messages.
- GET /api/admin/bookings returns records after admin-token authentication.
- GET /api/admin/messages returns records after admin-token authentication.
- GET /api/health reports whether the local API is running.
- SQLite is created automatically at data/wellbeing.db.
- Parameterised SQL, server-side validation, timing-safe token comparison,
  request-size limits, basic per-IP rate limiting and security headers are used.
- The admin dashboard escapes submitted values before rendering them.
- Event filtering and keyword search work in the browser.
- Mobile navigation supports keyboard Escape and exposes its expanded state.

TESTING
See TESTING_CHECKLIST.md. Complete it using your own tests and record actual
results. Do not claim tests, accessibility scores or user feedback that you
have not personally collected. Use fictional data only.

PRIVACY AND DEPLOYMENT LIMITATIONS
This is a local coursework prototype, not a production-ready public service.
The server binds to 127.0.0.1 and is not configured for public hosting. The
SQLite database is stored locally and is not encrypted. Do not enter real
personal information, health information or sensitive access requirements.
There is no email notification, account system, booking capacity management,
record deletion workflow, backup process or production privacy/retention policy.

Event dates, venues, contact details and service descriptions are illustrative
placeholders and must be verified or clearly described as prototype content.
Community stories are illustrative samples, not genuine testimonials.

AI USE RECORD
AI assistance was used to generate and refine implementation code and technical
ideas. The student must inspect, understand, test, adapt and be able to explain
all submitted code, and declare AI tools and their use in the assignment AI Use
Statement. The written report, wireframes and design artefacts must remain the
student's own work in accordance with the module brief.
