const students = [
  { name: "Sophia Carter", id: "STU-2026-104", department: "Computer Science", email: "sophia@educore.edu", status: "Active", initials: "SC", color: "#7479d8" },
  { name: "James Wilson", id: "STU-2026-087", department: "Business", email: "james@educore.edu", status: "Active", initials: "JW", color: "#67a99a" },
  { name: "Emma Thompson", id: "STU-2026-092", department: "Engineering", email: "emma@educore.edu", status: "Pending", initials: "ET", color: "#d59a78" },
  { name: "Noah Anderson", id: "STU-2026-115", department: "Education", email: "noah@educore.edu", status: "Active", initials: "NA", color: "#7296bd" }
];

const icons = {
  students: '<svg viewBox="0 0 24 24"><path d="M16 11c1.66 0 3-1.34 3-3s-1.34-3-3-3-3 1.34-3 3 1.34 3 3 3ZM8 11c1.66 0 3-1.34 3-3S9.66 5 8 5 5 6.34 5 8s1.34 3 3 3Zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5C15 14.17 10.33 13 8 13Z"/></svg>',
  department: '<svg viewBox="0 0 24 24"><path d="M12 7V3H2v18h20V7H12ZM6 17H4v-2h2v2Zm0-4H4v-2h2v2Zm0-4H4V7h2v2Zm14 8h-6v-2h6v2Zm0-4h-6v-2h6v2Zm0-4h-6V7h6v2Z"/></svg>',
  course: '<svg viewBox="0 0 24 24"><path d="M21 5c-1.11-.35-2.33-.5-3.5-.5-1.95 0-4.05.4-5.5 1.5-1.45-1.1-3.55-1.5-5.5-1.5S2.45 4.9 1 6v14.65c0 .25.25.5.5.5.1 0 .15-.05.25-.05C3.1 20.45 5.05 20 6.5 20c1.95 0 4.05.4 5.5 1.5V8c1.35-.85 3.8-1.5 5.5-1.5 1.2 0 2.4.15 3.5.5v11.5Z"/></svg>',
  teacher: '<svg viewBox="0 0 24 24"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4Zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4Z"/></svg>'
};

function studentRows(list = students) {
  if (!list.length) return '<tr><td colspan="5" class="empty-search">No matching records found</td></tr>';
  return list.map(s => `
    <tr>
      <td><div class="student-cell"><div class="student-avatar" style="background:${s.color}">${s.initials}</div><div><strong>${s.name}</strong><span>${s.id}</span></div></div></td>
      <td>${s.department}</td>
      <td>${s.email}</td>
      <td><span class="status ${s.status === "Pending" ? "pending" : ""}">${s.status}</span></td>
      <td><button class="text-button" aria-label="View ${s.name}">View</button></td>
    </tr>`).join("");
}

function dashboardView() {
  return `
    <div class="stats-grid">
      ${statCard("purple", icons.students, "Total Students", "1,248", "+12.5% this month")}
      ${statCard("green", icons.department, "Departments", "8", "+2 this year")}
      ${statCard("orange", icons.course, "Active Courses", "42", "+6.4% this month")}
      ${statCard("blue", icons.teacher, "Teachers", "76", "+4 this month")}
    </div>
    <div class="dashboard-grid">
      <section class="panel">
        <div class="panel-header"><h2>Recent Students</h2><button class="text-button" data-go="students">View all</button></div>
        <div class="table-wrap"><table><thead><tr><th>Student</th><th>Department</th><th>Email</th><th>Status</th><th></th></tr></thead><tbody>${studentRows(students.slice(0,4))}</tbody></table></div>
      </section>
      <section class="panel">
        <div class="panel-header"><h2>Recent Activity</h2><button class="text-button">View all</button></div>
        <div class="activity-list">
          ${activity("Sophia Carter registered", "Student registration", "2 minutes ago", "")}
          ${activity("Grade report published", "Computer Science", "18 minutes ago", "green")}
          ${activity("New course created", "Advanced Mathematics", "1 hour ago", "orange")}
          ${activity("James Wilson updated", "Student profile", "3 hours ago", "")}
        </div>
      </section>
    </div>`;
}

function statCard(color, icon, label, value, trend) {
  return `<article class="stat-card"><div class="stat-icon ${color}">${icon}</div><div class="stat-copy"><span>${label}</span><strong>${value}</strong><div class="trend">${trend}</div></div></article>`;
}

function activity(text, detail, time, color) {
  return `<div class="activity"><div class="activity-icon ${color}">${icons.students}</div><div class="activity-copy"><p><strong>${text}</strong><br>${detail}</p><span>${time}</span></div></div>`;
}

function tableView(title, columns, rows) {
  return `<section class="panel content-panel"><div class="toolbar"><h2 style="margin:0;font:800 15px Manrope">${title}</h2><input class="filter-input" id="tableFilter" placeholder="Search ${title.toLowerCase()}..."></div><div class="table-wrap"><table><thead><tr>${columns.map(c => `<th>${c}</th>`).join("")}</tr></thead><tbody>${rows}</tbody></table></div></section>`;
}

function getView(view) {
  if (view === "dashboard") return dashboardView();
  if (view === "students") return tableView("Students", ["Student", "Department", "Email", "Status", ""], studentRows());
  if (view === "departments") return tableView("Departments", ["Department", "Head", "Courses", "Students", "Status"], `
    <tr><td>Computer Science</td><td>Dr. Susan Lee</td><td>14</td><td>342</td><td><span class="status">Active</span></td></tr>
    <tr><td>Business</td><td>Prof. Mark Davis</td><td>10</td><td>278</td><td><span class="status">Active</span></td></tr>
    <tr><td>Engineering</td><td>Dr. Emily Brooks</td><td>12</td><td>312</td><td><span class="status">Active</span></td></tr>`);
  if (view === "courses") return tableView("Courses", ["Course", "Code", "Department", "Credits", "Status"], `
    <tr><td>Data Structures</td><td>CS-204</td><td>Computer Science</td><td>4</td><td><span class="status">Active</span></td></tr>
    <tr><td>Marketing Strategy</td><td>BUS-310</td><td>Business</td><td>3</td><td><span class="status">Active</span></td></tr>
    <tr><td>Thermodynamics</td><td>ENG-220</td><td>Engineering</td><td>4</td><td><span class="status">Active</span></td></tr>`);
  if (view === "teachers") return tableView("Teachers", ["Teacher", "Department", "Courses", "Email", "Status"], `
    <tr><td>Dr. Susan Lee</td><td>Computer Science</td><td>4</td><td>susan@educore.edu</td><td><span class="status">Active</span></td></tr>
    <tr><td>Prof. Mark Davis</td><td>Business</td><td>3</td><td>mark@educore.edu</td><td><span class="status">Active</span></td></tr>
    <tr><td>Dr. Emily Brooks</td><td>Engineering</td><td>5</td><td>emily@educore.edu</td><td><span class="status">Active</span></td></tr>`);
  if (view === "grades") return tableView("Grades", ["Student", "Course", "Score", "Grade", "Status"], `
    <tr><td>Sophia Carter</td><td>Data Structures</td><td>92%</td><td>A</td><td><span class="status">Published</span></td></tr>
    <tr><td>James Wilson</td><td>Marketing Strategy</td><td>86%</td><td>B+</td><td><span class="status">Published</span></td></tr>
    <tr><td>Emma Thompson</td><td>Thermodynamics</td><td>78%</td><td>C+</td><td><span class="status pending">Draft</span></td></tr>`);
  return tableView("Reports", ["Report", "Category", "Period", "Status", "Action"], `
    <tr><td>Enrollment Summary</td><td>Students</td><td>Fall 2026</td><td><span class="status">Ready</span></td><td><button class="text-button">Download</button></td></tr>
    <tr><td>Academic Performance</td><td>Grades</td><td>Fall 2026</td><td><span class="status">Ready</span></td><td><button class="text-button">Download</button></td></tr>
    <tr><td>Department Overview</td><td>Departments</td><td>2026</td><td><span class="status pending">Preparing</span></td><td><button class="text-button">View</button></td></tr>`);
}

const pageTitle = document.getElementById("pageTitle");
const viewContent = document.getElementById("viewContent");
const addButton = document.getElementById("addButton");

function setView(view) {
  document.querySelectorAll(".nav-item").forEach(b => b.classList.toggle("active", b.dataset.view === view));
  const titles = { dashboard: "Good morning, Olivia", students: "Students", departments: "Departments", courses: "Courses", teachers: "Teachers", grades: "Grades", reports: "Reports" };
  pageTitle.textContent = titles[view];
  viewContent.innerHTML = getView(view);
  addButton.style.display = ["dashboard", "students"].includes(view) ? "" : "none";
  addButton.innerHTML = view === "dashboard" ? "<span>+</span> Add new student" : "<span>+</span> Add student";
  document.getElementById("sidebar").classList.remove("open");
  attachTableFilter();
}

document.querySelectorAll(".nav-item").forEach(button => button.addEventListener("click", () => setView(button.dataset.view)));
document.getElementById("menuButton").addEventListener("click", () => document.getElementById("sidebar").classList.toggle("open"));

viewContent.addEventListener("click", event => {
  const go = event.target.closest("[data-go]");
  if (go) setView(go.dataset.go);
});

const modal = document.getElementById("modalBackdrop");
function openModal() { modal.classList.add("open"); modal.setAttribute("aria-hidden", "false"); modal.querySelector("input").focus(); }
function closeModal() { modal.classList.remove("open"); modal.setAttribute("aria-hidden", "true"); document.getElementById("studentForm").reset(); }
addButton.addEventListener("click", openModal);
document.getElementById("closeModal").addEventListener("click", closeModal);
document.getElementById("cancelModal").addEventListener("click", closeModal);
modal.addEventListener("click", event => { if (event.target === modal) closeModal(); });

document.getElementById("studentForm").addEventListener("submit", event => {
  event.preventDefault();
  const data = new FormData(event.currentTarget);
  const name = data.get("name");
  const initials = name.split(/\s+/).map(p => p[0]).join("").slice(0,2).toUpperCase();
  students.unshift({ name, id: data.get("id"), department: data.get("department"), email: data.get("email"), status: "Active", initials, color: "#7479d8" });
  closeModal();
  setView("students");
  showToast("Student registered successfully");
});

function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2600);
}

function attachTableFilter() {
  const filter = document.getElementById("tableFilter");
  if (!filter) return;
  filter.addEventListener("input", () => {
    const query = filter.value.trim().toLowerCase();
    const rows = Array.from(document.querySelectorAll("#viewContent tbody tr"));
    let visible = 0;
    rows.forEach(row => {
      const match = row.textContent.toLowerCase().includes(query);
      row.style.display = match ? "" : "none";
      if (match) visible++;
    });
    if (!visible && query) {
      const tbody = document.querySelector("#viewContent tbody");
      if (!tbody.querySelector(".empty-search")) {
        tbody.insertAdjacentHTML("beforeend", '<tr><td colspan="5" class="empty-search">No matching records found</td></tr>');
      }
    } else {
      const empty = document.querySelector("#viewContent tbody .empty-search");
      if (empty && empty.closest("tr").querySelector("td")?.textContent === "No matching records found") empty.closest("tr").remove();
    }
  });
}

document.getElementById("globalSearch").addEventListener("input", event => {
  const query = event.target.value.trim().toLowerCase();
  if (!query) return;
  setView("students");
  const filtered = students.filter(s => Object.values(s).some(v => String(v).toLowerCase().includes(query)));
  document.querySelector("#viewContent tbody").innerHTML = studentRows(filtered);
});

document.getElementById("logoutBtn").addEventListener("click", () => {
  showToast("Signed out successfully");
  setTimeout(() => showToast("Demo session ended"), 1000);
});

setView("dashboard");
