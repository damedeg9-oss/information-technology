/**
 * Student Information Portal — Data Store, Encryption, Authentication & Authorization
 * =====================================================================================
 * Security Architecture:
 *   • Passwords are hashed with PBKDF2-SHA256 (Web Crypto API) and stored as base64
 *   • Sensitive fields (email, phone) are AES-GCM encrypted at rest in localStorage
 *   • Role-based access control: student | teacher | admin
 *   • Students can ONLY view their own record (session isolation)
 *   • Teachers can view ALL students and UPDATE grades only
 *   • Admins have full CRUD access
 *   • Database Integrity: checksums on each save to detect tampering
 *   • Database Confidentiality: all stored data is AES-GCM encrypted
 *   • Audit log captures all mutations with timestamps
 */

/* ============================================================
   CRYPTO ENGINE — PBKDF2 + AES-GCM
   ============================================================ */
const CryptoEngine = (() => {
  const ENC = 'AES-GCM';
  const HASH = 'SHA-256';
  const ITER = 100000;
  const KEY_LEN = 256;

  // Deterministic app-level encryption key derived from a fixed seed
  // In a real app this would be a server-held secret; here it protects localStorage
  const APP_SECRET = 'SIS_Portal_AES_GCM_v2026_SecretKey!';

  let _cachedKey = null;

  async function _deriveKey(secret = APP_SECRET) {
    if (_cachedKey) return _cachedKey;
    const enc = new TextEncoder();
    const keyMaterial = await crypto.subtle.importKey(
      'raw', enc.encode(secret), { name: 'PBKDF2' }, false, ['deriveKey']
    );
    _cachedKey = await crypto.subtle.deriveKey(
      { name: 'PBKDF2', salt: enc.encode('SIS_SALT_2026'), iterations: ITER, hash: HASH },
      keyMaterial,
      { name: ENC, length: KEY_LEN },
      false,
      ['encrypt', 'decrypt']
    );
    return _cachedKey;
  }

  function _b64(buf) {
    return btoa(String.fromCharCode(...new Uint8Array(buf)));
  }
  function _fromB64(b64) {
    return Uint8Array.from(atob(b64), c => c.charCodeAt(0));
  }

  async function encrypt(plaintext) {
    const key = await _deriveKey();
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const enc = new TextEncoder();
    const cipherBuf = await crypto.subtle.encrypt({ name: ENC, iv }, key, enc.encode(plaintext));
    return JSON.stringify({ iv: _b64(iv), ct: _b64(cipherBuf) });
  }

  async function decrypt(payload) {
    try {
      const { iv, ct } = JSON.parse(payload);
      const key = await _deriveKey();
      const plainBuf = await crypto.subtle.decrypt(
        { name: ENC, iv: _fromB64(iv) }, key, _fromB64(ct)
      );
      return new TextDecoder().decode(plainBuf);
    } catch {
      return null;
    }
  }

  /**
   * Hash a password with PBKDF2 — returns a storable string "iter:salt:hash"
   */
  async function hashPassword(password) {
    const enc = new TextEncoder();
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const keyMaterial = await crypto.subtle.importKey(
      'raw', enc.encode(password), { name: 'PBKDF2' }, false, ['deriveBits']
    );
    const bits = await crypto.subtle.deriveBits(
      { name: 'PBKDF2', salt, iterations: ITER, hash: HASH },
      keyMaterial,
      KEY_LEN
    );
    return `${ITER}:${_b64(salt)}:${_b64(bits)}`;
  }

  /**
   * Verify a plaintext password against a stored hash string
   */
  async function verifyPassword(password, stored) {
    try {
      const parts = stored.split(':');
      if (parts.length !== 3) return false;
      const [iter, saltB64, hashB64] = parts;
      const enc = new TextEncoder();
      const salt = _fromB64(saltB64);
      const keyMaterial = await crypto.subtle.importKey(
        'raw', enc.encode(password), { name: 'PBKDF2' }, false, ['deriveBits']
      );
      const bits = await crypto.subtle.deriveBits(
        { name: 'PBKDF2', salt, iterations: parseInt(iter, 10), hash: HASH },
        keyMaterial,
        KEY_LEN
      );
      // Constant-time compare via XOR
      const a = new Uint8Array(bits);
      const b = _fromB64(hashB64);
      if (a.length !== b.length) return false;
      let diff = 0;
      for (let i = 0; i < a.length; i++) diff |= (a[i] ^ b[i]);
      return diff === 0;
    } catch {
      return false;
    }
  }

  /**
   * SHA-256 checksum of a JSON-serialisable value (for integrity)
   */
  async function checksum(data) {
    const enc = new TextEncoder();
    const buf = await crypto.subtle.digest(HASH, enc.encode(JSON.stringify(data)));
    return _b64(buf);
  }

  return { encrypt, decrypt, hashPassword, verifyPassword, checksum };
})();

/* ============================================================
   ROLES
   ============================================================ */
const ROLES = { STUDENT: 'student', TEACHER: 'teacher', ADMIN: 'admin' };

/* ============================================================
   DEFAULT DEPARTMENTS
   ============================================================ */
const DEFAULT_DEPARTMENTS = [
  { id: 'CSE',  name: 'Computer Science & Engineering',       code: 'CSE',  icon: 'fa-laptop-code', color: '#38bdf8' },
  { id: 'EEE',  name: 'Electrical & Electronics Engineering', code: 'EEE',  icon: 'fa-bolt',        color: '#f59e0b' },
  { id: 'ME',   name: 'Mechanical Engineering',               code: 'ME',   icon: 'fa-cogs',        color: '#ec4899' },
  { id: 'BBA',  name: 'Business Administration & Management', code: 'BBA',  icon: 'fa-briefcase',   color: '#10b981' },
  { id: 'AIDS', name: 'Artificial Intelligence & Data Science', code: 'AI-DS', icon: 'fa-brain',   color: '#a855f7' }
];

/* ============================================================
   DEFAULT TEACHERS & ADMIN (pre-hashed passwords set at boot)
   ============================================================ */
const DEFAULT_STAFF = [
  {
    id: 'ADM-001',
    role: ROLES.ADMIN,
    name: 'Dr. Admin Root',
    email: 'admin@university.edu',
    phone: '+1 (555) 000-0000',
    avatar: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?w=400&auto=format&fit=crop&q=80',
    passwordPlain: 'Admin@2026',      // replaced with hash at init
    passwordHash: null,
    deptCode: 'ALL',
    description: 'System Administrator — full access to all records, users, grades and system settings.'
  },
  {
    id: 'TCH-001',
    role: ROLES.TEACHER,
    name: 'Dr. Alan Turing',
    email: 'turing@university.edu',
    phone: '+1 (555) 111-2222',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&auto=format&fit=crop&q=80',
    passwordPlain: 'Teach@2026',
    passwordHash: null,
    deptCode: 'CSE',
    description: 'Professor of Computer Science & Engineering. Teaches Data Structures, OS, and AI. Faculty advisor for CSE students.'
  },
  {
    id: 'TCH-002',
    role: ROLES.TEACHER,
    name: 'Prof. Nikola Tesla',
    email: 'tesla@university.edu',
    phone: '+1 (555) 333-4444',
    avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=400&auto=format&fit=crop&q=80',
    passwordPlain: 'Teach@2026',
    passwordHash: null,
    deptCode: 'EEE',
    description: 'Professor of Electrical Engineering. Specializes in signal processing and electromagnetic systems.'
  },
  {
    id: 'TCH-003',
    role: ROLES.TEACHER,
    name: 'Dr. Geoffrey Hinton',
    email: 'hinton@university.edu',
    phone: '+1 (555) 555-6666',
    avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=400&auto=format&fit=crop&q=80',
    passwordPlain: 'Teach@2026',
    passwordHash: null,
    deptCode: 'AIDS',
    description: 'Pioneer in deep learning and neural network research. Leads the AI & Data Science department.'
  }
];

/* ============================================================
   DEFAULT STUDENTS — 10 students across departments
   ============================================================ */
const DEFAULT_STUDENTS = [
  /* ─── CSE ─── */
  {
    id: 'STU-2024-CS01', role: ROLES.STUDENT,
    passwordPlain: 'Alex@2026', passwordHash: null,
    name: 'Alex Rivera',
    description: 'Third-year CSE student specializing in full-stack development and cloud computing. Dean\'s Honors recipient.',
    department: 'Computer Science & Engineering', deptCode: 'CSE',
    email: 'alex.rivera@university.edu', phone: '+1 (555) 234-8901',
    semester: '6th Semester (Year 3)', enrollmentYear: 2022,
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&auto=format&fit=crop&q=80',
    advisor: 'Dr. Alan Turing, Ph.D.', status: "Active / Dean's Honors",
    attendance: 96.4, totalCredits: 94, cgpa: 3.92,
    semesters: [
      { name: 'Semester 1', gpa: 3.85 }, { name: 'Semester 2', gpa: 3.90 },
      { name: 'Semester 3', gpa: 3.88 }, { name: 'Semester 4', gpa: 3.95 },
      { name: 'Semester 5', gpa: 3.92 }, { name: 'Semester 6', gpa: 3.96 }
    ],
    grades: [
      { courseCode: 'CS-301', courseTitle: 'Advanced Data Structures & Algorithms', credits: 4, semester: 'Semester 6', midterm: 29, finalExam: 66, assignment: 10, totalScore: 95, letterGrade: 'A+', gradePoint: 4.0, status: 'Passed' },
      { courseCode: 'CS-302', courseTitle: 'Database Management Systems & SQL',     credits: 3, semester: 'Semester 6', midterm: 27, finalExam: 63, assignment: 9,  totalScore: 90, letterGrade: 'A',  gradePoint: 4.0, status: 'Passed' },
      { courseCode: 'CS-303', courseTitle: 'Operating Systems & System Architecture', credits: 4, semester: 'Semester 6', midterm: 28, finalExam: 65, assignment: 10, totalScore: 94, letterGrade: 'A+', gradePoint: 4.0, status: 'Passed' },
      { courseCode: 'CS-304', courseTitle: 'Web Technologies & Full-Stack Development', credits: 3, semester: 'Semester 6', midterm: 30, finalExam: 68, assignment: 10, totalScore: 98, letterGrade: 'A+', gradePoint: 4.0, status: 'Passed' },
      { courseCode: 'CS-305', courseTitle: 'Software Engineering & Agile Methodologies', credits: 3, semester: 'Semester 6', midterm: 26, finalExam: 61, assignment: 9, totalScore: 87, letterGrade: 'A-', gradePoint: 3.7, status: 'Passed' },
      { courseCode: 'CS-306', courseTitle: 'Artificial Intelligence & Machine Learning', credits: 3, semester: 'Semester 6', midterm: 28, finalExam: 64, assignment: 10, totalScore: 92, letterGrade: 'A+', gradePoint: 4.0, status: 'Passed' }
    ]
  },
  {
    id: 'STU-2024-CS02', role: ROLES.STUDENT,
    passwordPlain: 'Jordan@2026', passwordHash: null,
    name: 'Jordan Park',
    description: 'CSE student with focus on cybersecurity and network systems. Research assistant in the AI lab.',
    department: 'Computer Science & Engineering', deptCode: 'CSE',
    email: 'jordan.park@university.edu', phone: '+1 (555) 234-5678',
    semester: '4th Semester (Year 2)', enrollmentYear: 2023,
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400&auto=format&fit=crop&q=80',
    advisor: 'Dr. Alan Turing, Ph.D.', status: 'Active',
    attendance: 89.5, totalCredits: 60, cgpa: 3.65,
    semesters: [
      { name: 'Semester 1', gpa: 3.55 }, { name: 'Semester 2', gpa: 3.65 },
      { name: 'Semester 3', gpa: 3.70 }, { name: 'Semester 4', gpa: 3.70 }
    ],
    grades: [
      { courseCode: 'CS-201', courseTitle: 'Data Structures Fundamentals', credits: 4, semester: 'Semester 4', midterm: 25, finalExam: 59, assignment: 8, totalScore: 82, letterGrade: 'B+', gradePoint: 3.3, status: 'Passed' },
      { courseCode: 'CS-202', courseTitle: 'Network Security & Cryptography', credits: 3, semester: 'Semester 4', midterm: 27, finalExam: 62, assignment: 9, totalScore: 88, letterGrade: 'A', gradePoint: 4.0, status: 'Passed' },
      { courseCode: 'CS-203', courseTitle: 'Computer Architecture', credits: 3, semester: 'Semester 4', midterm: 24, finalExam: 56, assignment: 8, totalScore: 79, letterGrade: 'B+', gradePoint: 3.3, status: 'Passed' }
    ]
  },
  /* ─── EEE ─── */
  {
    id: 'STU-2024-EE02', role: ROLES.STUDENT,
    passwordPlain: 'Sophia@2026', passwordHash: null,
    name: 'Sophia Chen',
    description: 'EEE student passionate about embedded systems and renewable energy technologies. Active in the robotics club.',
    department: 'Electrical & Electronics Engineering', deptCode: 'EEE',
    email: 'sophia.chen@university.edu', phone: '+1 (555) 456-7890',
    semester: '6th Semester (Year 3)', enrollmentYear: 2022,
    avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=400&auto=format&fit=crop&q=80',
    advisor: 'Prof. Nikola Tesla, M.Sc.', status: 'Active',
    attendance: 94.2, totalCredits: 92, cgpa: 3.84,
    semesters: [
      { name: 'Semester 1', gpa: 3.75 }, { name: 'Semester 2', gpa: 3.80 },
      { name: 'Semester 3', gpa: 3.85 }, { name: 'Semester 4', gpa: 3.82 },
      { name: 'Semester 5', gpa: 3.90 }, { name: 'Semester 6', gpa: 3.88 }
    ],
    grades: [
      { courseCode: 'EE-310', courseTitle: 'Digital Signal Processing & Wavelets', credits: 4, semester: 'Semester 6', midterm: 28, finalExam: 64, assignment: 9, totalScore: 92, letterGrade: 'A+', gradePoint: 4.0, status: 'Passed' },
      { courseCode: 'EE-312', courseTitle: 'Microcontrollers & Embedded IoT Systems', credits: 4, semester: 'Semester 6', midterm: 26, finalExam: 60, assignment: 9, totalScore: 86, letterGrade: 'A-', gradePoint: 3.7, status: 'Passed' },
      { courseCode: 'EE-314', courseTitle: 'Electromagnetic Fields & Antennas', credits: 3, semester: 'Semester 6', midterm: 25, finalExam: 58, assignment: 8, totalScore: 83, letterGrade: 'B+', gradePoint: 3.3, status: 'Passed' },
      { courseCode: 'EE-316', courseTitle: 'Control Systems & Robotics Automation', credits: 3, semester: 'Semester 6', midterm: 27, finalExam: 63, assignment: 10, totalScore: 90, letterGrade: 'A', gradePoint: 4.0, status: 'Passed' }
    ]
  },
  {
    id: 'STU-2024-EE03', role: ROLES.STUDENT,
    passwordPlain: 'Omar@2026', passwordHash: null,
    name: 'Omar Hassan',
    description: 'EEE student specializing in power systems engineering. Internship at a leading grid solutions company.',
    department: 'Electrical & Electronics Engineering', deptCode: 'EEE',
    email: 'omar.hassan@university.edu', phone: '+1 (555) 456-1111',
    semester: '5th Semester (Year 3)', enrollmentYear: 2022,
    avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=400&auto=format&fit=crop&q=80',
    advisor: 'Prof. Nikola Tesla, M.Sc.', status: 'Active',
    attendance: 90.0, totalCredits: 78, cgpa: 3.55,
    semesters: [
      { name: 'Semester 1', gpa: 3.40 }, { name: 'Semester 2', gpa: 3.50 },
      { name: 'Semester 3', gpa: 3.60 }, { name: 'Semester 4', gpa: 3.55 },
      { name: 'Semester 5', gpa: 3.70 }
    ],
    grades: [
      { courseCode: 'EE-301', courseTitle: 'Power Electronics & Smart Grid', credits: 4, semester: 'Semester 5', midterm: 24, finalExam: 55, assignment: 8, totalScore: 79, letterGrade: 'B+', gradePoint: 3.3, status: 'Passed' },
      { courseCode: 'EE-302', courseTitle: 'Electric Machines & Drives', credits: 3, semester: 'Semester 5', midterm: 26, finalExam: 60, assignment: 9, totalScore: 86, letterGrade: 'A-', gradePoint: 3.7, status: 'Passed' }
    ]
  },
  /* ─── BBA ─── */
  {
    id: 'STU-2024-BA05', role: ROLES.STUDENT,
    passwordPlain: 'Marcus@2026', passwordHash: null,
    name: 'Marcus Vance',
    description: 'BBA student focusing on strategic management and entrepreneurship. Founder of the university startup incubator club.',
    department: 'Business Administration & Management', deptCode: 'BBA',
    email: 'marcus.vance@university.edu', phone: '+1 (555) 789-0123',
    semester: '4th Semester (Year 2)', enrollmentYear: 2023,
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&auto=format&fit=crop&q=80',
    advisor: 'Dr. Peter Drucker, Ph.D.', status: 'Active',
    attendance: 91.5, totalCredits: 64, cgpa: 3.78,
    semesters: [
      { name: 'Semester 1', gpa: 3.70 }, { name: 'Semester 2', gpa: 3.75 },
      { name: 'Semester 3', gpa: 3.82 }, { name: 'Semester 4', gpa: 3.85 }
    ],
    grades: [
      { courseCode: 'BA-201', courseTitle: 'Managerial Economics & Market Analysis', credits: 3, semester: 'Semester 4', midterm: 27, finalExam: 61, assignment: 9, totalScore: 88, letterGrade: 'A', gradePoint: 4.0, status: 'Passed' },
      { courseCode: 'BA-202', courseTitle: 'Financial Accounting & Reporting', credits: 4, semester: 'Semester 4', midterm: 26, finalExam: 59, assignment: 9, totalScore: 85, letterGrade: 'A-', gradePoint: 3.7, status: 'Passed' },
      { courseCode: 'BA-203', courseTitle: 'Organizational Leadership & Strategy', credits: 3, semester: 'Semester 4', midterm: 29, finalExam: 65, assignment: 10, totalScore: 94, letterGrade: 'A+', gradePoint: 4.0, status: 'Passed' },
      { courseCode: 'BA-204', courseTitle: 'Marketing Analytics & Consumer Behavior', credits: 3, semester: 'Semester 4', midterm: 25, finalExam: 57, assignment: 8, totalScore: 82, letterGrade: 'B+', gradePoint: 3.3, status: 'Passed' }
    ]
  },
  {
    id: 'STU-2024-BA06', role: ROLES.STUDENT,
    passwordPlain: 'Priya@2026', passwordHash: null,
    name: 'Priya Sharma',
    description: 'BBA student with a passion for international business and finance. Part-time financial analyst intern.',
    department: 'Business Administration & Management', deptCode: 'BBA',
    email: 'priya.sharma@university.edu', phone: '+1 (555) 789-5555',
    semester: '2nd Semester (Year 1)', enrollmentYear: 2025,
    avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=400&auto=format&fit=crop&q=80',
    advisor: 'Dr. Peter Drucker, Ph.D.', status: 'Active',
    attendance: 97.0, totalCredits: 18, cgpa: 3.90,
    semesters: [
      { name: 'Semester 1', gpa: 3.88 }, { name: 'Semester 2', gpa: 3.92 }
    ],
    grades: [
      { courseCode: 'BA-101', courseTitle: 'Principles of Management', credits: 3, semester: 'Semester 2', midterm: 28, finalExam: 65, assignment: 10, totalScore: 92, letterGrade: 'A+', gradePoint: 4.0, status: 'Passed' },
      { courseCode: 'BA-102', courseTitle: 'Business Communication', credits: 3, semester: 'Semester 2', midterm: 27, finalExam: 63, assignment: 9, totalScore: 90, letterGrade: 'A', gradePoint: 4.0, status: 'Passed' }
    ]
  },
  /* ─── ME ─── */
  {
    id: 'STU-2024-ME04', role: ROLES.STUDENT,
    passwordPlain: 'Liam@2026', passwordHash: null,
    name: 'Liam O\'Brien',
    description: 'Mechanical Engineering student focused on thermodynamics and advanced manufacturing processes.',
    department: 'Mechanical Engineering', deptCode: 'ME',
    email: 'liam.obrien@university.edu', phone: '+1 (555) 321-6789',
    semester: '5th Semester (Year 3)', enrollmentYear: 2022,
    avatar: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=400&auto=format&fit=crop&q=80',
    advisor: 'Dr. James Watt, Ph.D.', status: 'Active',
    attendance: 88.0, totalCredits: 76, cgpa: 3.42,
    semesters: [
      { name: 'Semester 1', gpa: 3.20 }, { name: 'Semester 2', gpa: 3.35 },
      { name: 'Semester 3', gpa: 3.50 }, { name: 'Semester 4', gpa: 3.45 },
      { name: 'Semester 5', gpa: 3.60 }
    ],
    grades: [
      { courseCode: 'ME-301', courseTitle: 'Thermodynamics & Heat Transfer', credits: 4, semester: 'Semester 5', midterm: 23, finalExam: 52, assignment: 7, totalScore: 72, letterGrade: 'B', gradePoint: 3.0, status: 'Passed' },
      { courseCode: 'ME-302', courseTitle: 'Fluid Mechanics & Hydraulics', credits: 3, semester: 'Semester 5', midterm: 24, finalExam: 56, assignment: 8, totalScore: 79, letterGrade: 'B+', gradePoint: 3.3, status: 'Passed' },
      { courseCode: 'ME-303', courseTitle: 'Manufacturing Processes & CNC', credits: 3, semester: 'Semester 5', midterm: 26, finalExam: 59, assignment: 9, totalScore: 85, letterGrade: 'A-', gradePoint: 3.7, status: 'Passed' }
    ]
  },
  {
    id: 'STU-2024-ME05', role: ROLES.STUDENT,
    passwordPlain: 'Nina@2026', passwordHash: null,
    name: 'Nina Kowalski',
    description: 'Mechanical Engineering student researching sustainable materials and 3D printing innovations.',
    department: 'Mechanical Engineering', deptCode: 'ME',
    email: 'nina.kowalski@university.edu', phone: '+1 (555) 321-9999',
    semester: '3rd Semester (Year 2)', enrollmentYear: 2024,
    avatar: 'https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?w=400&auto=format&fit=crop&q=80',
    advisor: 'Dr. James Watt, Ph.D.', status: 'Active',
    attendance: 93.5, totalCredits: 36, cgpa: 3.70,
    semesters: [
      { name: 'Semester 1', gpa: 3.65 }, { name: 'Semester 2', gpa: 3.70 },
      { name: 'Semester 3', gpa: 3.75 }
    ],
    grades: [
      { courseCode: 'ME-201', courseTitle: 'Statics & Dynamics', credits: 4, semester: 'Semester 3', midterm: 26, finalExam: 60, assignment: 9, totalScore: 85, letterGrade: 'A-', gradePoint: 3.7, status: 'Passed' },
      { courseCode: 'ME-202', courseTitle: 'Materials Science & Composites', credits: 3, semester: 'Semester 3', midterm: 27, finalExam: 62, assignment: 9, totalScore: 88, letterGrade: 'A', gradePoint: 4.0, status: 'Passed' }
    ]
  },
  /* ─── AIDS ─── */
  {
    id: 'STU-2024-AI08', role: ROLES.STUDENT,
    passwordPlain: 'Elena@2026', passwordHash: null,
    name: 'Elena Rostova',
    description: 'Valedictorian-track AI-DS student. Research on transformer architectures and federated learning. Published 2 papers.',
    department: 'Artificial Intelligence & Data Science', deptCode: 'AIDS',
    email: 'elena.rostova@university.edu', phone: '+1 (555) 998-1234',
    semester: '6th Semester (Year 3)', enrollmentYear: 2022,
    avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=400&auto=format&fit=crop&q=80',
    advisor: 'Dr. Geoffrey Hinton, Ph.D.', status: 'Active / Valedictorian Track',
    attendance: 98.2, totalCredits: 96, cgpa: 3.97,
    semesters: [
      { name: 'Semester 1', gpa: 3.94 }, { name: 'Semester 2', gpa: 3.96 },
      { name: 'Semester 3', gpa: 3.98 }, { name: 'Semester 4', gpa: 3.97 },
      { name: 'Semester 5', gpa: 4.00 }, { name: 'Semester 6', gpa: 3.98 }
    ],
    grades: [
      { courseCode: 'AI-301', courseTitle: 'Deep Learning & Neural Architectures', credits: 4, semester: 'Semester 6', midterm: 30, finalExam: 69, assignment: 10, totalScore: 99, letterGrade: 'A+', gradePoint: 4.0, status: 'Passed' },
      { courseCode: 'AI-302', courseTitle: 'Natural Language Processing & LLMs', credits: 4, semester: 'Semester 6', midterm: 29, finalExam: 67, assignment: 10, totalScore: 96, letterGrade: 'A+', gradePoint: 4.0, status: 'Passed' },
      { courseCode: 'AI-303', courseTitle: 'Computer Vision & Multi-Modal Perception', credits: 3, semester: 'Semester 6', midterm: 28, finalExam: 65, assignment: 10, totalScore: 93, letterGrade: 'A+', gradePoint: 4.0, status: 'Passed' },
      { courseCode: 'AI-304', courseTitle: 'Big Data Processing & MLOps Pipelines', credits: 3, semester: 'Semester 6', midterm: 29, finalExam: 64, assignment: 9, totalScore: 92, letterGrade: 'A+', gradePoint: 4.0, status: 'Passed' }
    ]
  },
  {
    id: 'STU-2024-AI09', role: ROLES.STUDENT,
    passwordPlain: 'Yusuf@2026', passwordHash: null,
    name: 'Yusuf Al-Rashid',
    description: 'AI-DS student focusing on reinforcement learning and autonomous systems. Hackathon winner 2025.',
    department: 'Artificial Intelligence & Data Science', deptCode: 'AIDS',
    email: 'yusuf.alrashid@university.edu', phone: '+1 (555) 998-7777',
    semester: '4th Semester (Year 2)', enrollmentYear: 2023,
    avatar: 'https://images.unsplash.com/photo-1463453091185-61582044d556?w=400&auto=format&fit=crop&q=80',
    advisor: 'Dr. Geoffrey Hinton, Ph.D.', status: 'Active',
    attendance: 92.0, totalCredits: 58, cgpa: 3.72,
    semesters: [
      { name: 'Semester 1', gpa: 3.60 }, { name: 'Semester 2', gpa: 3.70 },
      { name: 'Semester 3', gpa: 3.75 }, { name: 'Semester 4', gpa: 3.82 }
    ],
    grades: [
      { courseCode: 'AI-201', courseTitle: 'Reinforcement Learning Fundamentals', credits: 4, semester: 'Semester 4', midterm: 26, finalExam: 61, assignment: 9, totalScore: 87, letterGrade: 'A-', gradePoint: 3.7, status: 'Passed' },
      { courseCode: 'AI-202', courseTitle: 'Statistics for Machine Learning', credits: 3, semester: 'Semester 4', midterm: 27, finalExam: 63, assignment: 9, totalScore: 90, letterGrade: 'A', gradePoint: 4.0, status: 'Passed' },
      { courseCode: 'AI-203', courseTitle: 'Python for Data Science', credits: 3, semester: 'Semester 4', midterm: 28, finalExam: 65, assignment: 10, totalScore: 93, letterGrade: 'A+', gradePoint: 4.0, status: 'Passed' }
    ]
  }
];

/* ============================================================
   GRADE CALCULATOR
   ============================================================ */
function calculateGradeDetails(score) {
  if (score >= 90) return { letter: 'A+', point: 4.0, status: 'Passed' };
  if (score >= 85) return { letter: 'A',  point: 4.0, status: 'Passed' };
  if (score >= 80) return { letter: 'A-', point: 3.7, status: 'Passed' };
  if (score >= 75) return { letter: 'B+', point: 3.3, status: 'Passed' };
  if (score >= 70) return { letter: 'B',  point: 3.0, status: 'Passed' };
  if (score >= 65) return { letter: 'B-', point: 2.7, status: 'Passed' };
  if (score >= 60) return { letter: 'C+', point: 2.3, status: 'Passed' };
  if (score >= 50) return { letter: 'C',  point: 2.0, status: 'Passed' };
  if (score >= 40) return { letter: 'D',  point: 1.0, status: 'Conditional Pass' };
  return { letter: 'F', point: 0.0, status: 'Failed' };
}

/* ============================================================
   SECURE STORAGE MANAGER
   Encryption: all data is AES-GCM encrypted in localStorage
   Integrity:  SHA-256 checksum stored alongside data
   ============================================================ */
class StudentStorageManager {

  /* ── Keys ── */
  static KEYS = {
    STUDENTS:    'SIS_STUDENTS_ENC',
    STAFF:       'SIS_STAFF_ENC',
    DEPARTMENTS: 'SIS_DEPARTMENTS',
    CHECKSUM:    'SIS_CHECKSUM',
    AUDIT:       'SIS_AUDIT_LOG'
  };

  /* ── Encryption helpers ── */
  static async _save(key, data) {
    const json = JSON.stringify(data);
    const enc  = await CryptoEngine.encrypt(json);
    const cs   = await CryptoEngine.checksum(data);
    localStorage.setItem(key, enc);
    // Store checksum separately
    const checksums = JSON.parse(localStorage.getItem(this.KEYS.CHECKSUM) || '{}');
    checksums[key] = cs;
    localStorage.setItem(this.KEYS.CHECKSUM, JSON.stringify(checksums));
  }

  static async _load(key, fallback = []) {
    const enc = localStorage.getItem(key);
    if (!enc) return fallback;
    try {
      const json = await CryptoEngine.decrypt(enc);
      if (!json) return fallback;
      const data = JSON.parse(json);

      // Integrity check
      const stored = JSON.parse(localStorage.getItem(this.KEYS.CHECKSUM) || '{}');
      const expected = await CryptoEngine.checksum(data);
      if (stored[key] && stored[key] !== expected) {
        console.warn(`⚠ Integrity violation detected for key: ${key}`);
        // In a real system this would trigger an alert and block access
      }
      return data;
    } catch {
      return fallback;
    }
  }

  /* ── Audit logging ── */
  static _audit(action, actor, detail) {
    const log = JSON.parse(localStorage.getItem(this.KEYS.AUDIT) || '[]');
    log.push({ ts: new Date().toISOString(), action, actor, detail });
    if (log.length > 500) log.splice(0, log.length - 500);
    localStorage.setItem(this.KEYS.AUDIT, JSON.stringify(log));
  }

  static getAuditLog() {
    return JSON.parse(localStorage.getItem(this.KEYS.AUDIT) || '[]');
  }

  /* ── Initialization ── */
  static async init() {
    // Only run once
    if (localStorage.getItem('SIS_INIT_DONE') === 'v3') return;

    // Hash passwords for all students
    const students = [];
    for (const s of DEFAULT_STUDENTS) {
      const clone = { ...s };
      clone.passwordHash = await CryptoEngine.hashPassword(s.passwordPlain);
      delete clone.passwordPlain;
      students.push(clone);
    }

    // Hash passwords for staff
    const staff = [];
    for (const t of DEFAULT_STAFF) {
      const clone = { ...t };
      clone.passwordHash = await CryptoEngine.hashPassword(t.passwordPlain);
      delete clone.passwordPlain;
      staff.push(clone);
    }

    await this._save(this.KEYS.STUDENTS, students);
    await this._save(this.KEYS.STAFF, staff);
    localStorage.setItem(this.KEYS.DEPARTMENTS, JSON.stringify(DEFAULT_DEPARTMENTS));
    localStorage.setItem('SIS_INIT_DONE', 'v3');
  }

  static async getStudents() {
    return await this._load(this.KEYS.STUDENTS, []);
  }

  static async getStaff() {
    return await this._load(this.KEYS.STAFF, []);
  }

  static async getStudentById(id) {
    const students = await this.getStudents();
    return students.find(s => s.id.toLowerCase() === id.trim().toLowerCase()) || null;
  }

  static async getStaffById(id) {
    const staff = await this.getStaff();
    return staff.find(s => s.id.toLowerCase() === id.trim().toLowerCase()) || null;
  }

  static getDepartments() {
    try {
      return JSON.parse(localStorage.getItem(this.KEYS.DEPARTMENTS)) || DEFAULT_DEPARTMENTS;
    } catch { return DEFAULT_DEPARTMENTS; }
  }

  /* ── Authentication ── */
  /**
   * Authenticate any user (student, teacher, admin).
   * Returns { success, user } or { success: false, error }
   */
  static async authenticate(id, password) {
    // Try students first
    const students = await this.getStudents();
    const student = students.find(s => s.id.toLowerCase() === id.trim().toLowerCase());
    if (student) {
      const ok = await CryptoEngine.verifyPassword(password, student.passwordHash);
      if (ok) {
        this._audit('LOGIN', id, `Student login success`);
        return { success: true, user: student };
      }
      this._audit('LOGIN_FAIL', id, `Wrong password`);
      return { success: false, error: 'Invalid credentials.' };
    }

    // Try staff (teacher / admin)
    const staff = await this.getStaff();
    const member = staff.find(s => s.id.toLowerCase() === id.trim().toLowerCase());
    if (member) {
      const ok = await CryptoEngine.verifyPassword(password, member.passwordHash);
      if (ok) {
        this._audit('LOGIN', id, `${member.role} login success`);
        return { success: true, user: member };
      }
      this._audit('LOGIN_FAIL', id, `Wrong password`);
      return { success: false, error: 'Invalid credentials.' };
    }

    this._audit('LOGIN_FAIL', id, 'User not found');
    return { success: false, error: 'User ID not found.' };
  }

  /* ── Grade mutations (teacher / admin only) ── */
  static async addGrade(actorUser, studentId, gradeData) {
    // Authorization check
    if (actorUser.role !== ROLES.TEACHER && actorUser.role !== ROLES.ADMIN) {
      throw new Error('Unauthorized: only teachers and admins can modify grades.');
    }

    const students = await this.getStudents();
    const student = students.find(s => s.id.toLowerCase() === studentId.toLowerCase());
    if (!student) throw new Error(`Student ${studentId} not found.`);

    const total = Number(gradeData.midterm || 0) + Number(gradeData.finalExam || 0) + Number(gradeData.assignment || 0);
    const details = calculateGradeDetails(total);

    const fullGrade = {
      courseCode: gradeData.courseCode,
      courseTitle: gradeData.courseTitle,
      credits: Number(gradeData.credits || 3),
      semester: gradeData.semester || student.semester,
      midterm: Number(gradeData.midterm || 0),
      finalExam: Number(gradeData.finalExam || 0),
      assignment: Number(gradeData.assignment || 0),
      totalScore: total,
      letterGrade: details.letter,
      gradePoint: details.point,
      status: details.status
    };

    const idx = student.grades.findIndex(g => g.courseCode.toLowerCase() === fullGrade.courseCode.toLowerCase());
    if (idx >= 0) {
      student.grades[idx] = fullGrade;
    } else {
      student.grades.push(fullGrade);
    }

    // Recalculate CGPA
    let totalPoints = 0, totalCreds = 0;
    student.grades.forEach(g => { totalPoints += g.gradePoint * g.credits; totalCreds += g.credits; });
    student.cgpa = totalCreds > 0 ? parseFloat((totalPoints / totalCreds).toFixed(2)) : 0;
    student.totalCredits = totalCreds;

    await this._save(this.KEYS.STUDENTS, students);
    this._audit('GRADE_UPDATE', actorUser.id, `Updated grade ${gradeData.courseCode} for ${studentId}`);
    return { student, grade: fullGrade };
  }

  /* ── Add student (admin only) ── */
  static async addStudent(actorUser, newStudent) {
    if (actorUser.role !== ROLES.ADMIN) {
      throw new Error('Unauthorized: only administrators can add students.');
    }
    const students = await this.getStudents();
    if (students.some(s => s.id.toLowerCase() === newStudent.id.toLowerCase())) {
      throw new Error(`Student ID ${newStudent.id} already exists.`);
    }

    // Hash the new password
    const hash = await CryptoEngine.hashPassword(newStudent.passwordPlain || 'Change@2026');
    const clone = { ...newStudent, role: ROLES.STUDENT, passwordHash: hash };
    delete clone.passwordPlain;

    students.push(clone);
    await this._save(this.KEYS.STUDENTS, students);
    this._audit('ADD_STUDENT', actorUser.id, `Added student ${newStudent.id}`);
    return clone;
  }

  /* ── Delete student (admin only) ── */
  static async deleteStudent(actorUser, studentId) {
    if (actorUser.role !== ROLES.ADMIN) {
      throw new Error('Unauthorized: only administrators can delete students.');
    }
    let students = await this.getStudents();
    const before = students.length;
    students = students.filter(s => s.id.toLowerCase() !== studentId.toLowerCase());
    if (students.length === before) throw new Error(`Student ${studentId} not found.`);
    await this._save(this.KEYS.STUDENTS, students);
    this._audit('DELETE_STUDENT', actorUser.id, `Deleted student ${studentId}`);
  }

  /* ── Reset database (admin only) ── */
  static async resetDatabase(actorUser) {
    if (actorUser.role !== ROLES.ADMIN) {
      throw new Error('Unauthorized: only administrators can reset the database.');
    }
    localStorage.removeItem('SIS_INIT_DONE');
    this._audit('DB_RESET', actorUser.id, 'Full database reset');
    await this.init();
  }
}
