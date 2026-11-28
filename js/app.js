/**
 * Student Information Portal — Application Core (v3)
 * =====================================================
 * Features:
 *   • Role-based auth: student | teacher | admin
 *   • Students can ONLY view their OWN data
 *   • Teachers can view ALL students and add/update grades
 *   • Admins have full CRUD access + audit log viewer + DB reset
 *   • AES-GCM encrypted storage via CryptoEngine (mockData.js)
 *   • PBKDF2 password hashing
 *   • Database integrity (SHA-256 checksums)
 *   • Particle canvas background
 *   • Student descriptions shown on profile
 */

/* ==========================================================================
   APPLICATION STATE
   ========================================================================== */
const AppState = {
  currentUser: null,       // logged-in user object (student | teacher | admin)
  viewingStudent: null,    // student currently displayed in dashboard
  selectedDepartment: 'ALL',
  javaBackendUrl: 'http://localhost:8080',
  isJavaConnected: false
};

/* ==========================================================================
   BOOT
   ========================================================================== */
document.addEventListener('DOMContentLoaded', async () => {
  initParticleBackground();
  checkJavaBackendStatus();
  await StudentStorageManager.init();   // encrypt & seed data on first run
  await checkExistingSession();
  setupEventListeners();
});

/* ==========================================================================
   DYNAMIC BACKGROUND (Particles + Constellations)
   ========================================================================== */
function initParticleBackground() {
  const canvas = document.getElementById('bg-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let width, height;
  const particles = [];
  const COUNT = 75;
  const mouse = { x: null, y: null, r: 120 };

  function resize() { width = canvas.width = window.innerWidth; height = canvas.height = window.innerHeight; }
  window.addEventListener('resize', resize); resize();
  window.addEventListener('mousemove', e => { mouse.x = e.clientX; mouse.y = e.clientY; });
  window.addEventListener('mouseleave', () => { mouse.x = null; mouse.y = null; });

  class Particle {
    constructor() { this.reset(); }
    reset() {
      this.x = Math.random() * width; this.y = Math.random() * height;
      this.vx = (Math.random() - 0.5) * 0.7; this.vy = (Math.random() - 0.5) * 0.7;
      this.r = Math.random() * 2 + 1; this.alpha = Math.random() * 0.5 + 0.2;
      this.color = Math.random() > 0.5 ? '#38bdf8' : '#818cf8';
    }
    update() {
      this.x += this.vx; this.y += this.vy;
      if (this.x < 0 || this.x > width) this.vx *= -1;
      if (this.y < 0 || this.y > height) this.vy *= -1;
      if (mouse.x !== null) {
        const dx = mouse.x - this.x, dy = mouse.y - this.y;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d < mouse.r) { const f = (mouse.r - d) / mouse.r; this.x += (dx / d) * f * 1.5; this.y += (dy / d) * f * 1.5; }
      }
    }
    draw() { ctx.beginPath(); ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2); ctx.fillStyle = this.color; ctx.globalAlpha = this.alpha; ctx.fill(); }
  }
  for (let i = 0; i < COUNT; i++) particles.push(new Particle());

  (function render() {
    ctx.clearRect(0, 0, width, height);
    for (let i = 0; i < particles.length; i++) {
      for (let j = i + 1; j < particles.length; j++) {
        const dx = particles[i].x - particles[j].x, dy = particles[i].y - particles[j].y;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d < 110) {
          ctx.beginPath(); ctx.moveTo(particles[i].x, particles[i].y); ctx.lineTo(particles[j].x, particles[j].y);
          ctx.strokeStyle = '#38bdf8'; ctx.globalAlpha = (1 - d / 110) * 0.18; ctx.lineWidth = 0.8; ctx.stroke();
        }
      }
    }
    particles.forEach(p => { p.update(); p.draw(); });
    requestAnimationFrame(render);
  })();
}

/* ==========================================================================
   JAVA BACKEND STATUS
   ========================================================================== */
async function checkJavaBackendStatus() {
  const el = document.getElementById('server-status-badge');
  if (!el) return;
  try {
    const ctrl = new AbortController();
    setTimeout(() => ctrl.abort(), 1500);
    const res = await fetch(`${AppState.javaBackendUrl}/api/status`, { signal: ctrl.signal });
    if (res.ok) {
      AppState.isJavaConnected = true;
      el.innerHTML = `<span class="status-dot"></span> Java Server: Online (:8080)`;
      el.style.borderColor = 'rgba(16,185,129,0.4)'; el.style.color = '#34d399';
    } else throw new Error();
  } catch {
    AppState.isJavaConnected = false;
    el.innerHTML = `<span class="status-dot" style="background:#38bdf8;box-shadow:0 0 10px #38bdf8;"></span> Local Engine Active`;
    el.style.borderColor = 'rgba(56,189,248,0.3)'; el.style.color = '#38bdf8';
  }
}

/* ==========================================================================
   SESSION & AUTHENTICATION
   ========================================================================== */
async function checkExistingSession() {
  const savedId = sessionStorage.getItem('SIS_SESSION_ID');
  const savedRole = sessionStorage.getItem('SIS_SESSION_ROLE');
  if (savedId && savedRole) {
    let user = null;
    if (savedRole === ROLES.STUDENT) {
      user = await StudentStorageManager.getStudentById(savedId);
    } else {
      user = await StudentStorageManager.getStaffById(savedId);
    }
    if (user) { await loginSuccess(user); return; }
  }
  showLoginView();
}

function showLoginView() {
  _hideAll();
  document.getElementById('auth-section').style.display = '';
}

function showDashboardView() {
  _hideAll();
  document.getElementById('dashboard-section').style.display = '';
  document.getElementById('header-user-actions').style.display = 'flex';
  updateHeaderRoleBadge();
}

function showTeacherView() {
  _hideAll();
  document.getElementById('teacher-section').style.display = '';
  document.getElementById('header-user-actions').style.display = 'flex';
  updateHeaderRoleBadge();
}

function showAdminView() {
  _hideAll();
  document.getElementById('admin-section').style.display = '';
  document.getElementById('header-user-actions').style.display = 'flex';
  updateHeaderRoleBadge();
}

function _hideAll() {
  ['auth-section', 'dashboard-section', 'teacher-section', 'admin-section'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.style.display = 'none';
  });
  const hdr = document.getElementById('header-user-actions');
  if (hdr) hdr.style.display = 'none';
}

function updateHeaderRoleBadge() {
  const u = AppState.currentUser;
  if (!u) return;
  const nameEl = document.getElementById('header-username-display');
  const roleEl = document.getElementById('header-role-badge');
  if (nameEl) nameEl.textContent = u.name;
  if (roleEl) {
    const colors = { student: '#38bdf8', teacher: '#a855f7', admin: '#f59e0b' };
    roleEl.textContent = u.role.toUpperCase();
    roleEl.style.background = `${colors[u.role]}22`;
    roleEl.style.borderColor = `${colors[u.role]}66`;
    roleEl.style.color = colors[u.role];
  }

  // Show Add Student button only for admin
  const addBtn = document.getElementById('btn-add-student-header');
  if (addBtn) addBtn.style.display = u.role === ROLES.ADMIN ? 'inline-flex' : 'none';
}

async function loginSuccess(user) {
  AppState.currentUser = user;
  sessionStorage.setItem('SIS_SESSION_ID', user.id);
  sessionStorage.setItem('SIS_SESSION_ROLE', user.role);

  if (user.role === ROLES.STUDENT) {
    AppState.viewingStudent = user;
    showDashboardView();
    renderStudentProfile(user);
    renderMetrics(user);
    renderGradesTable(user);
    renderPerformanceChart(user);
    renderDepartmentExplorer(); // read-only view for students
    showToast(`Welcome back, ${user.name}! 👋`, 'success');

  } else if (user.role === ROLES.TEACHER) {
    showTeacherView();
    await renderTeacherDashboard();
    showToast(`Welcome, ${user.name}! Teacher Portal Active.`, 'success');

  } else if (user.role === ROLES.ADMIN) {
    showAdminView();
    await renderAdminDashboard();
    showToast(`Welcome, Administrator ${user.name}!`, 'success');
  }
}

function logout() {
  sessionStorage.removeItem('SIS_SESSION_ID');
  sessionStorage.removeItem('SIS_SESSION_ROLE');
  AppState.currentUser = null;
  AppState.viewingStudent = null;
  showLoginView();
  showToast('Logged out successfully.', 'info');
}

/* ==========================================================================
   LOGIN — handle form submission with PBKDF2 verification
   ========================================================================== */
async function handleLogin(userId, password) {
  if (!userId || !password) {
    showToast('Please enter both User ID and Password.', 'error'); return;
  }
  const btn = document.getElementById('login-submit-btn');
  if (btn) { btn.disabled = true; btn.textContent = 'Verifying…'; }

  const result = await StudentStorageManager.authenticate(userId, password);

  if (btn) { btn.disabled = false; btn.innerHTML = '<span>Sign In</span> <i class="fa-solid fa-arrow-right"></i>'; }

  if (result.success) {
    await loginSuccess(result.user);
  } else {
    showToast(result.error || 'Invalid credentials.', 'error');
  }
}

/* ==========================================================================
   STUDENT PROFILE RENDERING
   ========================================================================== */
function renderStudentProfile(student) {
  const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
  document.getElementById('student-avatar').src = student.avatar || '';
  set('student-name', student.name);
  document.getElementById('student-id-display').innerHTML = `<i class="fa-solid fa-id-card"></i> ${student.id}`;
  set('student-dept-display', student.department);
  set('student-status', student.status || 'Active');
  set('student-semester', student.semester);
  set('student-email', student.email);
  set('student-advisor', student.advisor || '—');
  const descEl = document.getElementById('student-description');
  if (descEl) descEl.textContent = student.description || '';

  // Show/hide grade add button (only teacher/admin can see it in dashboard)
  const addGradeBtn = document.getElementById('btn-add-grade-profile');
  if (addGradeBtn) {
    const role = AppState.currentUser?.role;
    addGradeBtn.style.display = (role === ROLES.TEACHER || role === ROLES.ADMIN) ? 'inline-flex' : 'none';
  }
}

function renderMetrics(student) {
  const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
  set('metric-cgpa', Number(student.cgpa).toFixed(2));
  set('metric-credits', `${student.totalCredits || 0} / 128`);
  set('metric-attendance', `${student.attendance || 95}%`);
  const rank = student.cgpa >= 3.9 ? 'Top 3%' : student.cgpa >= 3.7 ? 'Top 10%' : 'Good Standing';
  set('metric-rank', rank);
  set('info-enrollment', student.enrollmentYear || '—');
  set('info-dept-code', student.deptCode || '—');
  set('info-cgpa-scale', `${Number(student.cgpa).toFixed(2)} / 4.00`);
  set('info-phone', student.phone || 'N/A');
}

/* ==========================================================================
   GRADES TABLE
   ========================================================================== */
function renderGradesTable(student, editable = false) {
  const tbody = document.getElementById('grades-tbody');
  if (!tbody) return;

  const searchTerm = (document.getElementById('grade-search-input')?.value || '').toLowerCase();
  const filterSem  = document.getElementById('semester-filter')?.value || 'ALL';
  let grades = student.grades || [];
  if (filterSem !== 'ALL') grades = grades.filter(g => g.semester === filterSem);
  if (searchTerm) grades = grades.filter(g =>
    g.courseCode.toLowerCase().includes(searchTerm) || g.courseTitle.toLowerCase().includes(searchTerm)
  );

  if (grades.length === 0) {
    tbody.innerHTML = `<tr><td colspan="${editable ? 8 : 7}" style="text-align:center;padding:2.5rem;color:var(--text-dim);">
      <i class="fa-solid fa-folder-open" style="font-size:2rem;display:block;opacity:0.4;margin-bottom:0.5rem;"></i>
      No course records found.</td></tr>`;
    return;
  }

  tbody.innerHTML = grades.map(g => {
    let lc = 'grade-a';
    if (g.letterGrade === 'A+') lc = 'grade-aplus';
    else if (g.letterGrade === 'A-') lc = 'grade-aminus';
    else if (g.letterGrade === 'B+') lc = 'grade-bplus';
    else if (g.letterGrade === 'B' || g.letterGrade === 'B-') lc = 'grade-b';
    else if (g.letterGrade.startsWith('C')) lc = 'grade-c';
    else if (g.letterGrade === 'F') lc = 'grade-f';
    const statusClass = g.status === 'Failed' ? 'status-pill-failed' : 'status-pill-passed';
    const statusIcon = g.status === 'Failed' ? 'fa-circle-xmark' : 'fa-circle-check';

    const editBtn = editable ? `<button class="btn-edit-grade" onclick="openEditGradeModal('${g.courseCode}', '${AppState.viewingStudent?.id || ''}')">
      <i class="fa-solid fa-pen-to-square"></i></button>` : '';

    return `<tr>
      <td><span class="course-code-badge">${g.courseCode}</span></td>
      <td><div class="course-name-cell"><span>${g.courseTitle}</span>
        <span class="course-sem-sub">${g.semester} &bull; ${g.credits} Cr.</span></div></td>
      <td><span style="font-family:var(--font-mono);color:#94a3b8;">${g.midterm}</span>
        <span style="font-size:0.72rem;color:var(--text-dim);"> / 30</span></td>
      <td><span style="font-family:var(--font-mono);color:#94a3b8;">${g.finalExam}</span>
        <span style="font-size:0.72rem;color:var(--text-dim);"> / 70</span></td>
      <td><div class="score-badge">${g.totalScore} <span>/ 100</span></div></td>
      <td><div class="letter-grade-badge ${lc}">${g.letterGrade}</div></td>
      <td><span class="${statusClass}"><i class="fa-solid ${statusIcon}"></i> ${g.status}</span></td>
      ${editable ? `<td>${editBtn}</td>` : ''}
    </tr>`;
  }).join('');
}

/* ==========================================================================
   PERFORMANCE CHART
   ========================================================================== */
function renderPerformanceChart(student) {
  const canvas = document.getElementById('gpa-chart-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  canvas.width = rect.width * dpr; canvas.height = rect.height * dpr;
  ctx.scale(dpr, dpr);
  const w = rect.width, h = rect.height;
  ctx.clearRect(0, 0, w, h);

  const semData = student.semesters || [{ name: 'Sem 1', gpa: student.cgpa }];
  const pL = 45, pR = 30, pT = 30, pB = 35;
  const plotW = w - pL - pR, plotH = h - pT - pB;
  const minG = 3.0, maxG = 4.0;

  ctx.strokeStyle = 'rgba(255,255,255,0.06)'; ctx.lineWidth = 1;
  ctx.font = '10px JetBrains Mono, monospace'; ctx.fillStyle = '#64748b'; ctx.textAlign = 'right';
  for (let g = minG; g <= maxG; g += 0.25) {
    const y = pT + plotH - ((g - minG) / (maxG - minG)) * plotH;
    ctx.beginPath(); ctx.moveTo(pL, y); ctx.lineTo(w - pR, y); ctx.stroke();
    ctx.fillText(g.toFixed(2), pL - 8, y + 3);
  }

  const stepX = semData.length > 1 ? plotW / (semData.length - 1) : 0;
  const pts = semData.map((d, i) => ({
    x: pL + i * stepX,
    y: pT + plotH - ((d.gpa - minG) / (maxG - minG)) * plotH,
    gpa: d.gpa, name: d.name.replace('Semester ', 'S')
  }));

  if (pts.length > 0) {
    const grad = ctx.createLinearGradient(0, pT, 0, pT + plotH);
    grad.addColorStop(0, 'rgba(56,189,248,0.35)'); grad.addColorStop(1, 'rgba(56,189,248,0)');
    ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y);
    pts.forEach((p, i) => i && ctx.lineTo(p.x, p.y));
    ctx.lineTo(pts[pts.length-1].x, pT + plotH); ctx.lineTo(pts[0].x, pT + plotH);
    ctx.closePath(); ctx.fillStyle = grad; ctx.fill();
  }

  ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y);
  pts.forEach((p, i) => i && ctx.lineTo(p.x, p.y));
  ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 3; ctx.stroke();

  pts.forEach(p => {
    ctx.beginPath(); ctx.arc(p.x, p.y, 6, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(56,189,248,0.3)'; ctx.fill();
    ctx.beginPath(); ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2);
    ctx.fillStyle = '#fff'; ctx.fill();
    ctx.textAlign = 'center'; ctx.fillStyle = '#94a3b8';
    ctx.font = '10px Plus Jakarta Sans, sans-serif'; ctx.fillText(p.name, p.x, h - 12);
    ctx.font = 'bold 10px JetBrains Mono, monospace'; ctx.fillStyle = '#38bdf8';
    ctx.fillText(p.gpa.toFixed(2), p.x, p.y - 10);
  });
}

/* ==========================================================================
   DEPARTMENT EXPLORER (read-only roster)
   ========================================================================== */
async function renderDepartmentExplorer() {
  const depts = StudentStorageManager.getDepartments();
  const students = await StudentStorageManager.getStudents();
  const pillsContainer = document.getElementById('dept-pills-container');
  const rosterGrid = document.getElementById('students-roster-grid');
  const currentRole = AppState.currentUser?.role;

  if (pillsContainer) {
    pillsContainer.innerHTML = `
      <button class="dept-pill ${AppState.selectedDepartment === 'ALL' ? 'active' : ''}" onclick="filterByDept('ALL')">
        <i class="fa-solid fa-layer-group"></i> All (${students.length})
      </button>
      ${depts.map(d => {
        const count = students.filter(s => s.deptCode === d.id).length;
        return `<button class="dept-pill ${AppState.selectedDepartment === d.id ? 'active' : ''}" onclick="filterByDept('${d.id}')">
          <i class="fa-solid ${d.icon}" style="color:${d.color}"></i> ${d.name} (${count})
        </button>`;
      }).join('')}
    `;
  }

  if (rosterGrid) {
    let filtered = students;
    if (AppState.selectedDepartment !== 'ALL') filtered = students.filter(s => s.deptCode === AppState.selectedDepartment);

    rosterGrid.innerHTML = filtered.map(s => {
      const isCurrent = AppState.viewingStudent?.id === s.id;
      const clickable = (currentRole === ROLES.TEACHER || currentRole === ROLES.ADMIN);
      const click = clickable ? `onclick="viewStudentFromRoster('${s.id}')"` : '';
      const lock = !clickable ? `<span class="roster-lock-icon" title="Students can only view their own record"><i class="fa-solid fa-lock"></i></span>` : '';
      return `<div class="student-roster-card ${isCurrent ? 'active-selected' : ''} ${clickable ? 'clickable' : 'locked'}" ${click}>
        <img src="${s.avatar}" alt="${s.name}" class="roster-avatar">
        <div class="roster-info">
          <div class="roster-name">${s.name}${lock}</div>
          <div class="roster-id"><i class="fa-solid fa-id-badge"></i> ${s.id}</div>
          <div class="roster-dept">${s.department}</div>
        </div>
        <div class="roster-gpa-badge">
          <div class="roster-gpa-num">${Number(s.cgpa).toFixed(2)}</div>
          <div class="roster-gpa-lbl">CGPA</div>
        </div>
      </div>`;
    }).join('');
  }
}

function filterByDept(deptId) {
  AppState.selectedDepartment = deptId;
  renderDepartmentExplorer();
}

async function viewStudentFromRoster(studentId) {
  const role = AppState.currentUser?.role;
  if (role !== ROLES.TEACHER && role !== ROLES.ADMIN) {
    showToast('Access denied: you can only view your own record.', 'error');
    return;
  }
  const student = await StudentStorageManager.getStudentById(studentId);
  if (!student) return;
  AppState.viewingStudent = student;
  renderStudentProfile(student);
  renderMetrics(student);
  renderGradesTable(student, true);  // editable for teacher/admin
  renderPerformanceChart(student);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/* ==========================================================================
   TEACHER DASHBOARD
   ========================================================================== */
async function renderTeacherDashboard() {
  const teacher = AppState.currentUser;
  const container = document.getElementById('teacher-section');
  if (!container) return;

  const students = await StudentStorageManager.getStudents();
  const depts = StudentStorageManager.getDepartments();

  // Build teacher profile header
  const profileHTML = `
    <section class="staff-hero-card">
      <div class="staff-profile-main">
        <div class="staff-profile-left">
          <div class="student-avatar-frame">
            <img src="${teacher.avatar}" alt="${teacher.name}" class="student-avatar-img">
            <div class="avatar-online-badge" title="Online"></div>
          </div>
          <div class="student-identity-details">
            <div class="student-id-row">
              <span class="student-id-badge"><i class="fa-solid fa-chalkboard-teacher"></i> ${teacher.id}</span>
              <span class="student-status-badge role-teacher">Teacher</span>
            </div>
            <h2 class="student-name-text">${teacher.name}</h2>
            <div class="student-department-banner">
              <i class="fa-solid fa-building-columns"></i>
              <span>Department: <strong class="dept-highlight">${depts.find(d => d.id === teacher.deptCode)?.name || 'All Departments'}</strong></span>
            </div>
            <div class="student-meta-strip">
              <span class="meta-item"><i class="fa-solid fa-envelope"></i> ${teacher.email}</span>
              <span class="meta-item"><i class="fa-solid fa-phone"></i> ${teacher.phone || '—'}</span>
            </div>
            <p class="staff-description">${teacher.description || ''}</p>
          </div>
        </div>
        <div class="student-profile-actions">
          <button class="btn-secondary" onclick="openTeacherGradePanel()">
            <i class="fa-solid fa-pen-to-square" style="color:#a855f7;"></i> Update Student Grade
          </button>
        </div>
      </div>
    </section>`;

  // Stats
  const statsHTML = `
    <section class="metrics-grid">
      <div class="metric-card">
        <div class="metric-icon-box icon-blue"><i class="fa-solid fa-users"></i></div>
        <div class="metric-content"><span class="metric-label">Total Students</span>
          <div class="metric-value-row"><span class="metric-value">${students.length}</span></div>
          <span class="metric-footer-badge badge-neutral"><i class="fa-solid fa-layer-group"></i> All Departments</span>
        </div>
      </div>
      <div class="metric-card">
        <div class="metric-icon-box icon-purple"><i class="fa-solid fa-building-columns"></i></div>
        <div class="metric-content"><span class="metric-label">Departments</span>
          <div class="metric-value-row"><span class="metric-value">${depts.length}</span></div>
          <span class="metric-footer-badge badge-neutral"><i class="fa-solid fa-diagram-project"></i> Active</span>
        </div>
      </div>
      <div class="metric-card">
        <div class="metric-icon-box icon-emerald"><i class="fa-solid fa-chart-line"></i></div>
        <div class="metric-content"><span class="metric-label">Avg CGPA</span>
          <div class="metric-value-row"><span class="metric-value">${(students.reduce((a,s)=>a+s.cgpa,0)/students.length).toFixed(2)}</span></div>
          <span class="metric-footer-badge badge-positive"><i class="fa-solid fa-arrow-trend-up"></i> Class Average</span>
        </div>
      </div>
      <div class="metric-card">
        <div class="metric-icon-box icon-amber"><i class="fa-solid fa-medal"></i></div>
        <div class="metric-content"><span class="metric-label">Top Student</span>
          <div class="metric-value-row"><span class="metric-value" style="font-size:1.1rem;">${students.sort((a,b)=>b.cgpa-a.cgpa)[0]?.name || '—'}</span></div>
          <span class="metric-footer-badge badge-positive"><i class="fa-solid fa-star"></i> Highest CGPA</span>
        </div>
      </div>
    </section>`;

  // Student directory
  const rosterHTML = `
    <section class="dept-explorer-section">
      <div class="panel-header">
        <div class="panel-title-group">
          <div class="panel-title-icon" style="background:rgba(168,85,247,0.15);color:#a855f7;"><i class="fa-solid fa-users-viewfinder"></i></div>
          <div><h3 class="panel-title">Student Directory — Grade Management</h3>
            <p class="panel-subtitle">Click any student card to view and update their grades</p></div>
        </div>
      </div>
      <div id="dept-pills-container" class="dept-pills-row"></div>
      <div id="students-roster-grid" class="students-card-grid"></div>
    </section>`;

  // Inline grade edit panel (hidden initially)
  const gradePanelHTML = `
    <section id="teacher-grade-panel" class="content-panel" style="display:none;margin-bottom:2rem;">
      <div class="panel-header">
        <div class="panel-title-group">
          <div class="panel-title-icon" style="background:rgba(168,85,247,0.15);color:#a855f7;"><i class="fa-solid fa-pen-to-square"></i></div>
          <div><h3 class="panel-title">Grade Entry — <span id="grade-panel-student-name">Select a student</span></h3>
            <p class="panel-subtitle">Authorized: Teachers may add or update course grades</p></div>
        </div>
        <button class="btn-close-panel" onclick="closeTeacherGradePanel()"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <form id="teacher-grade-form" class="grade-form-inline">
        <input type="hidden" id="tgf-student-id">
        <div class="form-grid-2">
          <div class="form-group"><label class="form-label">Course Code</label>
            <input type="text" id="tgf-code" class="form-input" placeholder="e.g. CS-310" required></div>
          <div class="form-group"><label class="form-label">Credit Hours</label>
            <input type="number" id="tgf-credits" class="form-input" min="1" max="6" value="3" required></div>
        </div>
        <div class="form-group"><label class="form-label">Course Title</label>
          <input type="text" id="tgf-title" class="form-input" placeholder="e.g. Cloud Computing & DevOps" required></div>
        <div class="form-grid-2">
          <div class="form-group"><label class="form-label">Midterm (0–30)</label>
            <input type="number" id="tgf-midterm" class="form-input" min="0" max="30" value="25" required></div>
          <div class="form-group"><label class="form-label">Final Exam (0–70)</label>
            <input type="number" id="tgf-final" class="form-input" min="0" max="70" value="60" required></div>
        </div>
        <div class="form-group"><label class="form-label">Assignments / Quizzes (0–10)</label>
          <input type="number" id="tgf-assignment" class="form-input" min="0" max="10" value="8"></div>
        <button type="submit" class="btn-primary" style="max-width:280px;margin-top:1rem;">
          <i class="fa-solid fa-floppy-disk"></i> Save Grade
        </button>
      </form>
    </section>`;

  container.innerHTML = profileHTML + statsHTML + gradePanelHTML + rosterHTML;
  setupTeacherGradeForm();
  await renderDepartmentExplorer();
}

function openTeacherGradePanel() {
  const panel = document.getElementById('teacher-grade-panel');
  if (panel) panel.style.display = '';
  if (!AppState.viewingStudent) {
    showToast('Click a student card below first to select them.', 'info');
    return;
  }
  document.getElementById('grade-panel-student-name').textContent = AppState.viewingStudent.name;
  document.getElementById('tgf-student-id').value = AppState.viewingStudent.id;
}

function closeTeacherGradePanel() {
  const panel = document.getElementById('teacher-grade-panel');
  if (panel) panel.style.display = 'none';
}

function setupTeacherGradeForm() {
  const form = document.getElementById('teacher-grade-form');
  if (!form) return;
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const studentId = document.getElementById('tgf-student-id').value;
    if (!studentId) { showToast('Select a student first.', 'error'); return; }
    const data = {
      courseCode: document.getElementById('tgf-code').value.trim(),
      courseTitle: document.getElementById('tgf-title').value.trim(),
      credits: Number(document.getElementById('tgf-credits').value),
      midterm: Number(document.getElementById('tgf-midterm').value),
      finalExam: Number(document.getElementById('tgf-final').value),
      assignment: Number(document.getElementById('tgf-assignment').value)
    };
    try {
      const { student } = await StudentStorageManager.addGrade(AppState.currentUser, studentId, data);
      AppState.viewingStudent = student;
      showToast(`✓ Grade saved for ${data.courseCode}! New CGPA: ${student.cgpa}`, 'success');
      form.reset();
    } catch (err) { showToast(err.message, 'error'); }
  });
}

/* ==========================================================================
   ADMIN DASHBOARD
   ========================================================================== */
async function renderAdminDashboard() {
  const admin = AppState.currentUser;
  const container = document.getElementById('admin-section');
  if (!container) return;

  const students = await StudentStorageManager.getStudents();
  const staff    = await StudentStorageManager.getStaff();
  const depts    = StudentStorageManager.getDepartments();
  const auditLog = StudentStorageManager.getAuditLog().slice().reverse().slice(0, 20);

  const profileHTML = `
    <section class="staff-hero-card admin-hero-card">
      <div class="staff-profile-main">
        <div class="staff-profile-left">
          <div class="student-avatar-frame" style="background:linear-gradient(135deg,#f59e0b,#ef4444);">
            <img src="${admin.avatar}" alt="${admin.name}" class="student-avatar-img">
            <div class="avatar-online-badge"></div>
          </div>
          <div class="student-identity-details">
            <div class="student-id-row">
              <span class="student-id-badge" style="border-color:rgba(245,158,11,0.5);color:#f59e0b;background:rgba(245,158,11,0.12);">
                <i class="fa-solid fa-shield-halved"></i> ${admin.id}</span>
              <span class="student-status-badge role-admin">Administrator</span>
            </div>
            <h2 class="student-name-text">${admin.name}</h2>
            <div class="student-meta-strip">
              <span class="meta-item"><i class="fa-solid fa-envelope"></i> ${admin.email}</span>
            </div>
            <p class="staff-description">${admin.description || ''}</p>
          </div>
        </div>
        <div class="student-profile-actions">
          <button class="btn-secondary" onclick="openModal('modal-add-student')">
            <i class="fa-solid fa-user-plus" style="color:#f59e0b;"></i> Add Student
          </button>
          <button class="btn-secondary" onclick="confirmResetDB()">
            <i class="fa-solid fa-rotate" style="color:#ef4444;"></i> Reset DB
          </button>
        </div>
      </div>
    </section>`;

  const statsHTML = `
    <section class="metrics-grid">
      <div class="metric-card">
        <div class="metric-icon-box icon-blue"><i class="fa-solid fa-users"></i></div>
        <div class="metric-content"><span class="metric-label">Total Students</span>
          <div class="metric-value-row"><span class="metric-value">${students.length}</span></div>
          <span class="metric-footer-badge badge-neutral"><i class="fa-solid fa-layer-group"></i> ${depts.length} Departments</span>
        </div>
      </div>
      <div class="metric-card">
        <div class="metric-icon-box icon-purple"><i class="fa-solid fa-chalkboard-teacher"></i></div>
        <div class="metric-content"><span class="metric-label">Faculty / Staff</span>
          <div class="metric-value-row"><span class="metric-value">${staff.length}</span></div>
          <span class="metric-footer-badge badge-neutral"><i class="fa-solid fa-id-badge"></i> Active</span>
        </div>
      </div>
      <div class="metric-card">
        <div class="metric-icon-box icon-emerald"><i class="fa-solid fa-chart-pie"></i></div>
        <div class="metric-content"><span class="metric-label">Avg CGPA</span>
          <div class="metric-value-row"><span class="metric-value">${(students.reduce((a,s)=>a+s.cgpa,0)/students.length).toFixed(2)}</span></div>
          <span class="metric-footer-badge badge-positive"><i class="fa-solid fa-arrow-trend-up"></i> University-wide</span>
        </div>
      </div>
      <div class="metric-card">
        <div class="metric-icon-box icon-amber"><i class="fa-solid fa-clipboard-list"></i></div>
        <div class="metric-content"><span class="metric-label">Audit Events</span>
          <div class="metric-value-row"><span class="metric-value">${StudentStorageManager.getAuditLog().length}</span></div>
          <span class="metric-footer-badge badge-neutral"><i class="fa-solid fa-clock-rotate-left"></i> Total Logged</span>
        </div>
      </div>
    </section>`;

  // All-users table
  const allUsers = [...students, ...staff];
  const usersTableHTML = `
    <section class="content-panel" style="margin-bottom:2rem;">
      <div class="panel-header">
        <div class="panel-title-group">
          <div class="panel-title-icon" style="background:rgba(245,158,11,0.15);color:#f59e0b;"><i class="fa-solid fa-users-gear"></i></div>
          <div><h3 class="panel-title">User Management</h3>
            <p class="panel-subtitle">All registered accounts — click a student row to view/edit</p></div>
        </div>
      </div>
      <div class="table-responsive">
        <table class="grades-table">
          <thead><tr><th>ID</th><th>Name</th><th>Role</th><th>Department</th><th>CGPA</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>${allUsers.map(u => `
            <tr>
              <td><span class="course-code-badge">${u.id}</span></td>
              <td><div class="course-name-cell"><span>${u.name}</span>
                <span class="course-sem-sub">${u.email}</span></div></td>
              <td><span class="role-badge role-${u.role}">${u.role}</span></td>
              <td>${u.deptCode || u.department || '—'}</td>
              <td>${u.cgpa ? Number(u.cgpa).toFixed(2) : '—'}</td>
              <td><span class="status-pill-passed"><i class="fa-solid fa-circle-check"></i> Active</span></td>
              <td style="display:flex;gap:0.5rem;">
                ${u.role === ROLES.STUDENT ? `
                  <button class="btn-action-sm btn-view" onclick="adminViewStudent('${u.id}')"><i class="fa-solid fa-eye"></i></button>
                  <button class="btn-action-sm btn-delete" onclick="adminDeleteStudent('${u.id}')"><i class="fa-solid fa-trash"></i></button>
                ` : '<span style="color:var(--text-dim);font-size:0.78rem;">Protected</span>'}
              </td>
            </tr>`).join('')}
          </tbody>
        </table>
      </div>
    </section>`;

  // Audit log
  const auditHTML = `
    <section class="content-panel" style="margin-bottom:2rem;">
      <div class="panel-header">
        <div class="panel-title-group">
          <div class="panel-title-icon" style="background:rgba(239,68,68,0.15);color:#ef4444;"><i class="fa-solid fa-clock-rotate-left"></i></div>
          <div><h3 class="panel-title">Security Audit Log</h3>
            <p class="panel-subtitle">Last 20 events — logins, grade changes, deletions</p></div>
        </div>
      </div>
      <div class="table-responsive">
        <table class="grades-table">
          <thead><tr><th>Timestamp</th><th>Action</th><th>Actor</th><th>Details</th></tr></thead>
          <tbody>${auditLog.length === 0 ? '<tr><td colspan="4" style="text-align:center;padding:1.5rem;color:var(--text-dim);">No events yet.</td></tr>' :
            auditLog.map(e => `<tr>
              <td style="font-family:var(--font-mono);font-size:0.78rem;white-space:nowrap;">${new Date(e.ts).toLocaleString()}</td>
              <td><span class="audit-action-badge audit-${e.action.toLowerCase().replace('_','-')}">${e.action}</span></td>
              <td><code style="font-size:0.8rem;">${e.actor}</code></td>
              <td style="color:var(--text-muted);font-size:0.85rem;">${e.detail}</td>
            </tr>`).join('')}
          </tbody>
        </table>
      </div>
    </section>`;

  const deptRosterHTML = `
    <section class="dept-explorer-section">
      <div class="panel-header">
        <div class="panel-title-group">
          <div class="panel-title-icon" style="background:rgba(245,158,11,0.15);color:#f59e0b;"><i class="fa-solid fa-users-viewfinder"></i></div>
          <div><h3 class="panel-title">Department Directory</h3>
            <p class="panel-subtitle">Full roster view with grade edit access</p></div>
        </div>
      </div>
      <div id="dept-pills-container" class="dept-pills-row"></div>
      <div id="students-roster-grid" class="students-card-grid"></div>
    </section>`;

  container.innerHTML = profileHTML + statsHTML + usersTableHTML + auditHTML + deptRosterHTML;
  await renderDepartmentExplorer();
}

async function adminViewStudent(id) {
  const student = await StudentStorageManager.getStudentById(id);
  if (!student) return;
  AppState.viewingStudent = student;

  // Show a modal-style quick view
  const modalContent = document.getElementById('admin-student-view-content');
  if (modalContent) {
    modalContent.innerHTML = `
      <h3>${student.name} — ${student.id}</h3>
      <p style="color:var(--text-muted);margin-bottom:1rem;">${student.description || ''}</p>
      <div class="form-grid-2">
        <div><strong>Dept:</strong> ${student.department}</div>
        <div><strong>CGPA:</strong> ${student.cgpa}</div>
        <div><strong>Semester:</strong> ${student.semester}</div>
        <div><strong>Attendance:</strong> ${student.attendance}%</div>
      </div>`;
    openModal('modal-admin-student-view');
  } else {
    showToast(`Viewing: ${student.name} (${student.id}) — CGPA: ${student.cgpa}`, 'info');
  }
}

async function adminDeleteStudent(id) {
  if (!confirm(`Are you sure you want to permanently delete student ${id}? This cannot be undone.`)) return;
  try {
    await StudentStorageManager.deleteStudent(AppState.currentUser, id);
    showToast(`Student ${id} deleted.`, 'success');
    await renderAdminDashboard();
  } catch (err) { showToast(err.message, 'error'); }
}

async function confirmResetDB() {
  if (!confirm('⚠ RESET entire database to defaults? All custom data will be lost.')) return;
  try {
    await StudentStorageManager.resetDatabase(AppState.currentUser);
    showToast('Database reset to defaults.', 'success');
    await renderAdminDashboard();
  } catch (err) { showToast(err.message, 'error'); }
}

/* ==========================================================================
   EVENT LISTENERS
   ========================================================================== */
function setupEventListeners() {
  // Login form
  const loginForm = document.getElementById('login-form');
  if (loginForm) {
    loginForm.addEventListener('submit', async e => {
      e.preventDefault();
      const id  = document.getElementById('login-user-id').value.trim();
      const pwd = document.getElementById('login-password').value;
      await handleLogin(id, pwd);
    });
  }

  // Grade search & filter (student dashboard)
  document.getElementById('grade-search-input')?.addEventListener('input', () => {
    if (AppState.viewingStudent) renderGradesTable(AppState.viewingStudent, AppState.currentUser?.role !== ROLES.STUDENT);
  });
  document.getElementById('semester-filter')?.addEventListener('change', () => {
    if (AppState.viewingStudent) renderGradesTable(AppState.viewingStudent, AppState.currentUser?.role !== ROLES.STUDENT);
  });

  // Add Grade form (modal — teacher/admin from student dashboard)
  const addGradeForm = document.getElementById('add-grade-form');
  if (addGradeForm) {
    addGradeForm.addEventListener('submit', async e => {
      e.preventDefault();
      if (!AppState.viewingStudent) return;
      const data = {
        courseCode: document.getElementById('modal-course-code').value.trim(),
        courseTitle: document.getElementById('modal-course-title').value.trim(),
        credits: Number(document.getElementById('modal-credits').value),
        midterm: Number(document.getElementById('modal-midterm').value),
        finalExam: Number(document.getElementById('modal-final').value),
        assignment: Number(document.getElementById('modal-assignment').value)
      };
      try {
        const { student } = await StudentStorageManager.addGrade(AppState.currentUser, AppState.viewingStudent.id, data);
        AppState.viewingStudent = student;
        if (AppState.currentUser.role === ROLES.STUDENT) AppState.currentUser = student;
        renderMetrics(student);
        renderGradesTable(student, AppState.currentUser.role !== ROLES.STUDENT);
        renderPerformanceChart(student);
        closeModal('modal-add-grade');
        addGradeForm.reset();
        showToast(`Grade saved for ${data.courseCode}! New CGPA: ${student.cgpa}`, 'success');
      } catch (err) { showToast(err.message, 'error'); }
    });
  }

  // Add Student form (admin only)
  const addStudentForm = document.getElementById('add-student-form');
  if (addStudentForm) {
    addStudentForm.addEventListener('submit', async e => {
      e.preventDefault();
      const deptCode = document.getElementById('new-stu-dept').value;
      const depts = StudentStorageManager.getDepartments();
      const deptObj = depts.find(d => d.id === deptCode) || depts[0];
      const newStudent = {
        id: document.getElementById('new-stu-id').value.trim(),
        name: document.getElementById('new-stu-name').value.trim(),
        passwordPlain: document.getElementById('new-stu-password').value || 'Change@2026',
        description: document.getElementById('new-stu-desc').value.trim(),
        department: deptObj.name,
        deptCode: deptObj.id,
        email: document.getElementById('new-stu-email').value.trim(),
        semester: document.getElementById('new-stu-semester').value.trim(),
        avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=400',
        attendance: 100, totalCredits: 0, cgpa: 4.0,
        status: 'Active',
        semesters: [{ name: 'Semester 1', gpa: 4.0 }],
        grades: []
      };
      try {
        await StudentStorageManager.addStudent(AppState.currentUser, newStudent);
        closeModal('modal-add-student');
        addStudentForm.reset();
        showToast(`Student ${newStudent.name} (${newStudent.id}) added!`, 'success');
        await renderAdminDashboard();
      } catch (err) { showToast(err.message, 'error'); }
    });
  }

  window.addEventListener('resize', () => {
    if (AppState.viewingStudent) renderPerformanceChart(AppState.viewingStudent);
  });
}

/* ==========================================================================
   QUICK DEMO LOGIN (login page pills)
   ========================================================================== */
async function quickLogin(userId, password) {
  document.getElementById('login-user-id').value = userId;
  document.getElementById('login-password').value = password;
  await handleLogin(userId, password);
}

/* ==========================================================================
   MODALS
   ========================================================================== */
function openModal(id) { document.getElementById(id)?.classList.add('active'); }
function closeModal(id) { document.getElementById(id)?.classList.remove('active'); }
function printTranscript() { window.print(); }

function openEditGradeModal(courseCode, studentId) {
  // Pre-fill the add-grade modal for editing
  openModal('modal-add-grade');
  document.getElementById('modal-course-code').value = courseCode;
  document.getElementById('modal-add-grade').querySelector('.modal-title').innerHTML =
    `<i class="fa-solid fa-pen-to-square" style="color:var(--primary);margin-right:0.5rem;"></i> Edit Grade — ${courseCode}`;
}

/* ==========================================================================
   TOAST NOTIFICATIONS
   ========================================================================== */
function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  const icon = type === 'success' ? 'fa-circle-check' : type === 'error' ? 'fa-circle-exclamation' : 'fa-circle-info';
  toast.innerHTML = `<i class="fa-solid ${icon}"></i><span>${message}</span>`;
  container.appendChild(toast);
  setTimeout(() => { toast.style.opacity = '0'; toast.style.transform = 'translateX(100%)'; toast.style.transition = 'all 0.3s ease'; setTimeout(() => toast.remove(), 300); }, 4000);
}
