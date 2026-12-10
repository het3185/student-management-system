const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');

const SEED_STUDENTS = [
  {
    id: 'STU-1001',
    name: 'Aarav Sharma',
    email: 'aarav.sharma@university.edu',
    department: 'Computer Science',
    year: '3rd Year',
    gpa: 3.85,
    attendance: 94,
    status: 'Active',
    enrolledAt: '2024-08-15'
  },
  {
    id: 'STU-1002',
    name: 'Maya Patel',
    email: 'maya.patel@university.edu',
    department: 'Data Science',
    year: '2nd Year',
    gpa: 3.92,
    attendance: 97,
    status: 'Active',
    enrolledAt: '2025-08-18'
  },
  {
    id: 'STU-1003',
    name: 'Liam O\'Connor',
    email: 'liam.oconnor@university.edu',
    department: 'Electrical Engineering',
    year: '4th Year',
    gpa: 3.45,
    attendance: 86,
    status: 'Active',
    enrolledAt: '2023-08-20'
  },
  {
    id: 'STU-1004',
    name: 'Sofia Rodriguez',
    email: 'sofia.rodriguez@university.edu',
    department: 'Computer Science',
    year: '1st Year',
    gpa: 3.72,
    attendance: 91,
    status: 'Active',
    enrolledAt: '2026-08-14'
  },
  {
    id: 'STU-1005',
    name: 'Ethan Kim',
    email: 'ethan.kim@university.edu',
    department: 'Mechanical Engineering',
    year: '3rd Year',
    gpa: 2.35,
    attendance: 71,
    status: 'Probation',
    enrolledAt: '2024-08-15'
  },
  {
    id: 'STU-1006',
    name: 'Zara Ali',
    email: 'zara.ali@university.edu',
    department: 'Business Analytics',
    year: '4th Year',
    gpa: 3.88,
    attendance: 95,
    status: 'Graduated',
    enrolledAt: '2022-08-19'
  }
];

let memoryCache = null;

function resolveDataFilePath() {
  const localDir = path.join(process.cwd(), 'data');
  const localFile = path.join(localDir, 'students.json');
  try {
    if (!fs.existsSync(localDir)) {
      fs.mkdirSync(localDir, { recursive: true });
    }
    fs.accessSync(localDir, fs.constants.W_OK);
    return localFile;
  } catch {
    return path.join(os.tmpdir(), 'sms-students.json');
  }
}

function readStudents() {
  const filePath = resolveDataFilePath();
  try {
    if (fs.existsSync(filePath)) {
      const raw = fs.readFileSync(filePath, 'utf8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        memoryCache = parsed;
        return parsed;
      }
    }
  } catch {
    // Fall back to in-memory cache or seed data when disk read fails
  }

  if (memoryCache) {
    return memoryCache;
  }

  const initial = SEED_STUDENTS.map((item) => ({ ...item }));
  writeStudents(initial);
  return initial;
}

function writeStudents(students) {
  memoryCache = students;
  const filePath = resolveDataFilePath();
  try {
    fs.writeFileSync(filePath, JSON.stringify(students, null, 2), 'utf8');
  } catch {
    // Serverless read-only fallback keeps memoryCache updated
  }
}

function generateStudentId(existing) {
  let maxNum = 1000;
  for (const s of existing) {
    const match = /^STU-(\d+)$/.exec(s.id || '');
    if (match) {
      const num = parseInt(match[1], 10);
      if (num > maxNum) maxNum = num;
    }
  }
  return `STU-${maxNum + 1}`;
}

function validateStudentPayload(payload, isUpdate = false) {
  const errors = [];
  const clean = {};

  if (!isUpdate || payload.name !== undefined) {
    const name = String(payload.name || '').trim();
    if (!name || name.length < 2) errors.push('Full name must be at least 2 characters.');
    clean.name = name;
  }

  if (!isUpdate || payload.email !== undefined) {
    const email = String(payload.email || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.push('A valid email address is required.');
    clean.email = email;
  }

  if (!isUpdate || payload.department !== undefined) {
    const department = String(payload.department || '').trim();
    if (!department) errors.push('Department is required.');
    clean.department = department;
  }

  if (!isUpdate || payload.year !== undefined) {
    const year = String(payload.year || '').trim();
    if (!year) errors.push('Academic year is required.');
    clean.year = year;
  }

  if (!isUpdate || payload.gpa !== undefined) {
    const gpa = Number(payload.gpa);
    if (Number.isNaN(gpa) || gpa < 0 || gpa > 4.0) errors.push('GPA must be between 0.00 and 4.00.');
    clean.gpa = Math.round(gpa * 100) / 100;
  }

  if (!isUpdate || payload.attendance !== undefined) {
    const attendance = Number(payload.attendance);
    if (Number.isNaN(attendance) || attendance < 0 || attendance > 100) {
      errors.push('Attendance must be between 0 and 100%.');
    }
    clean.attendance = Math.round(attendance);
  }

  if (!isUpdate || payload.status !== undefined) {
    const allowedStatuses = ['Active', 'Probation', 'On Leave', 'Graduated'];
    const status = String(payload.status || 'Active').trim();
    if (!allowedStatuses.includes(status)) {
      errors.push(`Status must be one of: ${allowedStatuses.join(', ')}.`);
    }
    clean.status = status;
  }

  if (payload.id !== undefined) {
    const customId = String(payload.id).trim().toUpperCase();
    if (customId) clean.id = customId;
  }

  if (payload.enrolledAt !== undefined) {
    clean.enrolledAt = String(payload.enrolledAt).trim();
  }

  return { errors, clean };
}

function listStudents(filters = {}) {
  let list = readStudents();
  const q = (filters.q || '').trim().toLowerCase();
  const department = (filters.department || '').trim();
  const year = (filters.year || '').trim();
  const status = (filters.status || '').trim();

  if (q) {
    list = list.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        s.id.toLowerCase().includes(q) ||
        s.department.toLowerCase().includes(q)
    );
  }
  if (department && department !== 'All') {
    list = list.filter((s) => s.department === department);
  }
  if (year && year !== 'All') {
    list = list.filter((s) => s.year === year);
  }
  if (status && status !== 'All') {
    list = list.filter((s) => s.status === status);
  }
  return list;
}

function getStats() {
  const students = readStudents();
  const total = students.length;
  const active = students.filter((s) => s.status === 'Active').length;
  const probation = students.filter((s) => s.status === 'Probation').length;
  const avgGpa = total ? Math.round((students.reduce((sum, s) => sum + s.gpa, 0) / total) * 100) / 100 : 0;
  const avgAttendance = total
    ? Math.round(students.reduce((sum, s) => sum + s.attendance, 0) / total)
    : 0;

  const byDepartment = {};
  for (const s of students) {
    byDepartment[s.department] = (byDepartment[s.department] || 0) + 1;
  }

  return { total, active, probation, avgGpa, avgAttendance, byDepartment };
}

function createStudent(payload) {
  const { errors, clean } = validateStudentPayload(payload, false);
  if (errors.length) return { error: errors.join(' '), status: 400 };

  const students = readStudents();
  if (students.some((s) => s.email === clean.email)) {
    return { error: 'A student with this email already exists.', status: 409 };
  }

  const newStudent = {
    id: clean.id || generateStudentId(students) || `STU-${crypto.randomBytes(2).toString('hex').toUpperCase()}`,
    name: clean.name,
    email: clean.email,
    department: clean.department,
    year: clean.year,
    gpa: clean.gpa,
    attendance: clean.attendance,
    status: clean.status || 'Active',
    enrolledAt: clean.enrolledAt || new Date().toISOString().slice(0, 10)
  };

  if (students.some((s) => s.id === newStudent.id)) {
    return { error: `Student ID ${newStudent.id} already exists.`, status: 409 };
  }

  const updated = [newStudent, ...students];
  writeStudents(updated);
  return { data: newStudent, status: 201 };
}

function updateStudent(id, payload) {
  const { errors, clean } = validateStudentPayload(payload, true);
  if (errors.length) return { error: errors.join(' '), status: 400 };

  const students = readStudents();
  const idx = students.findIndex((s) => s.id === id);
  if (idx === -1) return { error: 'Student not found.', status: 404 };

  if (clean.email && students.some((s, i) => i !== idx && s.email === clean.email)) {
    return { error: 'Another student already uses this email.', status: 409 };
  }

  const updatedStudent = { ...students[idx], ...clean, id: students[idx].id };
  students[idx] = updatedStudent;
  writeStudents(students);
  return { data: updatedStudent, status: 200 };
}

function deleteStudent(id) {
  const students = readStudents();
  const idx = students.findIndex((s) => s.id === id);
  if (idx === -1) return { error: 'Student not found.', status: 404 };

  const [removed] = students.splice(idx, 1);
  writeStudents(students);
  return { data: removed, status: 200 };
}

function resetStudents() {
  const initial = SEED_STUDENTS.map((item) => ({ ...item }));
  writeStudents(initial);
  return initial;
}

module.exports = {
  listStudents,
  getStats,
  createStudent,
  updateStudent,
  deleteStudent,
  resetStudents
};
