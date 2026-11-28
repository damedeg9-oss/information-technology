# Student Information — Academic Portal & Grade Dashboard

A modern, full-featured web application designed for student academic information, department management, and real-time grade/score tracking.

Built with **HTML5**, **CSS3**, **JavaScript (ES6+)**, and a pure **Java (Standard Edition)** REST API server.

---

## 🌟 Key Highlights & Features

1. **Title & Branding:**
   - Official Title: **"Student Information"**
   - Subtitle: Academic Portal & Grade Dashboard

2. **Best Dynamic Background:**
   - Layered deep cosmos gradient mesh with glowing ambient illumination orbs (`#38bdf8`, `#818cf8`, `#06b6d4`).
   - Interactive HTML5 canvas particle constellation system that gently connects nodes and responds dynamically to mouse movement.

3. **Student Department and ID Display:**
   - Dedicated **Department Badge & Banner** prominently highlighting department affiliation (e.g. *Computer Science & Engineering*, *Electrical & Electronics Engineering*, *Business Administration*, *Artificial Intelligence & Data Science*).
   - Distinct **Student ID Badge** (e.g. `STU-2024-CS01`, `STU-2024-EE02`).
   - Full student profile header: Student Photo/Avatar, Enrollment Status, Semester, Email, and Assigned Faculty Advisor.

4. **Grade & Scorecard Display:**
   - Individual Course Codes & Course Titles.
   - Separate score columns: **Midterm Exam Score (30)**, **Final Exam Score (70)**, and **Assignment Score (10)**.
   - **Total Numeric Score (0 - 100)**.
   - Automated **Letter Grade Badges** (`A+`, `A`, `A-`, `B+`, `B`, `C`, `F`) with custom color gradients.
   - Grade Points (4.0, 3.7, 3.3, etc.) and Pass/Fail status pills.
   - Real-time search filter and semester dropdown filter.

5. **Executive Academic Dashboard:**
   - **Cumulative GPA (CGPA)** metric card with honors classification.
   - **Credits Earned** with progress tracker towards degree completion.
   - **Attendance Rate** indicator (e.g. 96.4%).
   - **Department Rank / Academic Standing** indicator (e.g. Top 3%).
   - **GPA Progression Chart:** Smooth HTML5 Canvas trajectory graph plotting GPA across semesters.
   - **Department Student Directory:** Interactive department selector pills allowing instant switching between students and departments.

6. **Authentication & Quick Demo Access:**
   - Secure Student Login modal.
   - **1-Click Quick Demo Login** buttons pre-configured for instant preview of multiple students across various departments.

7. **Interactive Operations:**
   - **"Add Course Grade" Modal:** Enter course code, title, credits, and scores to immediately recalculate CGPA and update records.
   - **"Add New Student" Modal:** Enroll new students directly into any department.
   - **"Print Transcript" Function:** Clean, professional print stylesheet for printing or exporting official grade transcripts.

---

## 📂 Project Architecture

```
df/
├── index.html                   # Main Portal & Dashboard Page
├── css/
│   └── style.css                # Glassmorphism, animations, responsive & print styles
├── js/
│   ├── app.js                   # Particles canvas, authentication, charts, event logic
│   └── mockData.js              # Pre-loaded students, departments, grading scale & storage
├── java-backend/
│   ├── src/
│   │   ├── Main.java            # Java SE HTTP server (Port 8080) & static file host
│   │   ├── models/
│   │   │   ├── Student.java     # Student model with JSON serialization
│   │   │   └── Grade.java       # Grade model with score & letter calculation
│   │   ├── controllers/
│   │   │   └── StudentController.java # REST API endpoints (/api/students, /api/login, etc.)
│   │   └── data/
│   │       └── StudentDataStore.java  # Thread-safe in-memory department database
│   ├── compile_and_run.bat      # 1-click Windows compiler & launcher
│   └── compile_and_run.sh       # 1-click Linux/macOS compiler & launcher
└── README.md                    # Project documentation
```

---

## 🚀 How to Run the Website

You can run the project in either of two ways:

### Option 1: Instant Browser Launch (Zero Installation Required)
1. Double-click `index.html` in your file explorer, or open it in Google Chrome, Microsoft Edge, Firefox, or Safari.
2. The website starts immediately with its full feature set, local data persistence, interactive charts, and animations!

### Option 2: Run with Java Backend Server
If you have Java JDK (Java 8 or newer) installed:
1. Open the `java-backend/` folder.
2. On Windows, double-click `compile_and_run.bat` (or in terminal run `javac -d bin -sourcepath src src/models/*.java src/data/*.java src/controllers/*.java src/Main.java && java -cp bin Main`).
3. Open your browser and navigate to:
   ```
   http://localhost:8080
   ```
4. The dashboard will display a green badge: **"Java Server: Online (:8080)"**.

---

## 🔑 Pre-Configured Demo Credentials

> Login uses **Student ID** + **Username (Full Name)**

| Student ID | Username (Full Name) | Department | CGPA |
| :--- | :--- | :--- | :--- |
| **`STU-2024-CS01`** | `Alex Rivera` | Computer Science & Engineering | **3.92** |
| **`STU-2024-EE02`** | `Sophia Chen` | Electrical & Electronics Engineering | **3.84** |
| **`STU-2024-BA05`** | `Marcus Vance` | Business Administration & Management | **3.78** |
| **`STU-2024-AI08`** | `Elena Rostova` | Artificial Intelligence & Data Science | **3.97** |
