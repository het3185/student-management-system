const STORAGE_KEY = 'campuspulse_sms_students_v1';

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
    name: "Liam O'Connor",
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

const state = {
  students: [],
  stats: null,
  storageMode: 'api',
  filters: {
    q: '',
    department: 'All',
    year: 'All',
    status: 'All',
    sort: 'recent'
  }
};

const els = {
  statTotal: document.getElementById('statTotal'),
  statDepartmentsCount: document.getElementById('statDepartmentsCount'),
  statActive: document.getElementById('statActive'),
  statProbation: document.getElementById('statProbation'),
  statGpa: document.getElementById('statGpa'),
  statAttendance: document.getElementById('statAttendance'),
  searchInput: document.getElementById('searchInput'),
  departmentFilter: document.getElementById('departmentFilter'),
  yearFilter: document.getElementById('yearFilter'),
  statusFilter: document.getElementById('statusFilter'),
  sortSelect: document.getElementById('sortSelect'),
  studentsBody: document.getElementById('studentsBody'),
  resultCount: document.getElementById('resultCount'),
  apiStatus: document.getElementById('apiStatus'),
  addStudentBtn: document.getElementById('addStudentBtn'),
  exportCsvBtn: document.getElementById('exportCsvBtn'),
  resetDemoBtn: document.getElementById('resetDemoBtn'),
  studentModal: document.getElementById('studentModal'),
  modalTitle: document.getElementById('modalTitle'),
  closeModalBtn: document.getElementById('closeModalBtn'),
  cancelModalBtn: document.getElementById('cancelModalBtn'),
  studentForm: document.getElementById('studentForm'),
  editingId: document.getElementById('editingId'),
  studentName: document.getElementById('studentName'),
  studentEmail: document.getElementById('studentEmail'),
  studentDepartment: document.getElementById('studentDepartment'),
  studentYear: document.getElementById('studentYear'),
  studentGpa: document.getElementById('studentGpa'),
  studentAttendance: document.getElementById('studentAttendance'),
  studentStatus: document.getElementById('studentStatus'),
  studentEnrolledAt: document.getElementById('studentEnrolledAt'),
  formError: document.getElementById('formError'),
  toast: document.getElementById('toast')
};

function readLocalStudents() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // Ignore storage parse failures
  }
  const initial = SEED_STUDENTS.map((item) => ({ ...item }));
  writeLocalStudents(initial);
  return initial;
}

function writeLocalStudents(list) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Ignore quota errors
  }
}

function computeLocalStats(students) {
  const total = students.length;
  const active = students.filter((s) => s.status === 'Active').length;
  const probation = students.filter((s) => s.status === 'Probation').length;
  const avgGpa = total ? Math.round((students.reduce((sum, s) => sum + s.gpa, 0) / total) * 100) / 100 : 0;
  const avgAttendance = total ? Math.round(students.reduce((sum, s) => sum + s.attendance, 0) / total) : 0;
  const byDepartment = {};
  for (const s of students) {
    byDepartment[s.department] = (byDepartment[s.department] || 0) + 1;
  }
  return { total, active, probation, avgGpa, avgAttendance, byDepartment };
}

function filterLocalStudents(students) {
  const q = state.filters.q.trim().toLowerCase();
  return students.filter((s) => {
    if (q) {
      const hay = `${s.name} ${s.email} ${s.id} ${s.department}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    if (state.filters.department !== 'All' && s.department !== state.filters.department) return false;
    if (state.filters.year !== 'All' && s.year !== state.filters.year) return false;
    if (state.filters.status !== 'All' && s.status !== state.filters.status) return false;
    return true;
  });
}

function validateLocalStudent(payload, isUpdate, existing, currentId) {
  const name = String(payload.name || '').trim();
  const email = String(payload.email || '').trim().toLowerCase();
  const gpa = Number(payload.gpa);
  const attendance = Number(payload.attendance);
  if (!name || name.length < 2) return 'Full name must be at least 2 characters.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'A valid email address is required.';
  if (Number.isNaN(gpa) || gpa < 0 || gpa > 4) return 'GPA must be between 0.00 and 4.00.';
  if (Number.isNaN(attendance) || attendance < 0 || attendance > 100) return 'Attendance must be between 0 and 100%.';
  const duplicate = existing.some((s) => s.email === email && (!isUpdate || s.id !== currentId));
  if (duplicate) return 'A student with this email already exists.';
  return null;
}

function nextLocalId(existing) {
  let maxNum = 1000;
  for (const s of existing) {
    const match = /^STU-(\d+)$/.exec(s.id || '');
    if (match) maxNum = Math.max(maxNum, parseInt(match[1], 10));
  }
  return `STU-${maxNum + 1}`;
}

function showToast(message) {
  els.toast.textContent = message;
  els.toast.classList.remove('hidden');
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => {
    els.toast.classList.add('hidden');
  }, 3000);
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function statusBadgeClass(status) {
  switch (status) {
    case 'Active':
      return 'badge-active';
    case 'Probation':
      return 'badge-probation';
    case 'On Leave':
      return 'badge-leave';
    case 'Graduated':
      return 'badge-graduated';
    default:
      return 'badge-active';
  }
}

function sortStudents(list) {
  const copy = [...list];
  switch (state.filters.sort) {
    case 'name-asc':
      return copy.sort((a, b) => a.name.localeCompare(b.name));
    case 'gpa-desc':
      return copy.sort((a, b) => b.gpa - a.gpa);
    case 'attendance-desc':
      return copy.sort((a, b) => b.attendance - a.attendance);
    case 'id-asc':
      return copy.sort((a, b) => a.id.localeCompare(b.id));
    default:
      return copy;
  }
}

function renderStats(stats) {
  if (!stats) return;
  const deptCount = Object.keys(stats.byDepartment || {}).length;
  els.statTotal.textContent = stats.total;
  els.statDepartmentsCount.textContent = `Across ${deptCount} department${deptCount === 1 ? '' : 's'}`;
  els.statActive.textContent = stats.active;
  els.statProbation.textContent = `${stats.probation} on probation`;
  els.statGpa.textContent = Number(stats.avgGpa).toFixed(2);
  els.statAttendance.textContent = `${stats.avgAttendance}%`;
}

function renderTable() {
  const sorted = sortStudents(state.students);
  els.resultCount.textContent = sorted.length;

  if (!sorted.length) {
    els.studentsBody.innerHTML =
      '<tr><td colspan="8" class="empty-cell">No matching student records found. Try adjusting filters or add a new student.</td></tr>';
    return;
  }

  els.studentsBody.innerHTML = sorted
    .map((s) => {
      const attColor = s.attendance >= 85 ? '#059669' : s.attendance >= 75 ? '#d97706' : '#dc2626';
      return `
        <tr>
          <td><span class="id-code">${escapeHtml(s.id)}</span></td>
          <td>
            <span class="student-name">${escapeHtml(s.name)}</span>
            <span class="student-email">${escapeHtml(s.email)}</span>
          </td>
          <td>${escapeHtml(s.department)}</td>
          <td>${escapeHtml(s.year)}</td>
          <td><strong>${Number(s.gpa).toFixed(2)}</strong></td>
          <td>
            <div class="attendance-bar-wrap">
              <div class="attendance-track">
                <div class="attendance-fill" style="width:${Math.min(100, Math.max(0, s.attendance))}%;background:${attColor}"></div>
              </div>
              <span>${s.attendance}%</span>
            </div>
          </td>
          <td><span class="badge ${statusBadgeClass(s.status)}">${escapeHtml(s.status)}</span></td>
          <td class="row-actions">
            <button class="btn btn-secondary btn-sm" data-action="edit" data-id="${escapeHtml(s.id)}">Edit</button>
            <button class="btn btn-danger-outline btn-sm" data-action="delete" data-id="${escapeHtml(s.id)}">Delete</button>
          </td>
        </tr>
      `;
    })
    .join('');
}

async function fetchStudents() {
  if (state.storageMode === 'local') {
    const all = readLocalStudents();
    state.students = filterLocalStudents(all);
    state.stats = computeLocalStats(all);
    els.apiStatus.textContent = 'Browser Storage (Static Host)';
    els.apiStatus.style.color = '#2563eb';
    renderStats(state.stats);
    renderTable();
    return;
  }

  const params = new URLSearchParams();
  if (state.filters.q) params.set('q', state.filters.q);
  if (state.filters.department !== 'All') params.set('department', state.filters.department);
  if (state.filters.year !== 'All') params.set('year', state.filters.year);
  if (state.filters.status !== 'All') params.set('status', state.filters.status);

  try {
    const res = await fetch(`/api/students?${params.toString()}`);
    const contentType = res.headers.get('content-type') || '';
    if (!res.ok || !contentType.includes('application/json')) {
      throw new Error('Static host detected');
    }
    const data = await res.json();
    state.students = data.students || [];
    state.stats = data.stats || null;
    els.apiStatus.textContent = 'Connected (API)';
    els.apiStatus.style.color = '#059669';
    renderStats(state.stats);
    renderTable();
  } catch {
    state.storageMode = 'local';
    await fetchStudents();
  }
}

function openModal(student = null) {
  els.formError.classList.add('hidden');
  els.formError.textContent = '';

  if (student) {
    els.modalTitle.textContent = `Edit ${student.name}`;
    els.editingId.value = student.id;
    els.studentName.value = student.name;
    els.studentEmail.value = student.email;
    els.studentDepartment.value = student.department;
    els.studentYear.value = student.year;
    els.studentGpa.value = student.gpa;
    els.studentAttendance.value = student.attendance;
    els.studentStatus.value = student.status;
    els.studentEnrolledAt.value = student.enrolledAt || '';
  } else {
    els.modalTitle.textContent = 'Add New Student';
    els.editingId.value = '';
    els.studentForm.reset();
    els.studentGpa.value = '3.50';
    els.studentAttendance.value = '90';
    els.studentStatus.value = 'Active';
    els.studentEnrolledAt.value = new Date().toISOString().slice(0, 10);
  }

  els.studentModal.classList.remove('hidden');
  els.studentName.focus();
}

function closeModal() {
  els.studentModal.classList.add('hidden');
}

async function handleFormSubmit(event) {
  event.preventDefault();
  els.formError.classList.add('hidden');

  const editingId = els.editingId.value;
  const payload = {
    name: els.studentName.value.trim(),
    email: els.studentEmail.value.trim().toLowerCase(),
    department: els.studentDepartment.value,
    year: els.studentYear.value,
    gpa: Math.round(Number(els.studentGpa.value) * 100) / 100,
    attendance: Math.round(Number(els.studentAttendance.value)),
    status: els.studentStatus.value,
    enrolledAt: els.studentEnrolledAt.value || new Date().toISOString().slice(0, 10)
  };

  if (state.storageMode === 'local') {
    const all = readLocalStudents();
    const errMsg = validateLocalStudent(payload, Boolean(editingId), all, editingId);
    if (errMsg) {
      els.formError.textContent = errMsg;
      els.formError.classList.remove('hidden');
      return;
    }
    if (editingId) {
      const idx = all.findIndex((s) => s.id === editingId);
      if (idx !== -1) all[idx] = { ...all[idx], ...payload, id: editingId };
    } else {
      all.unshift({ id: nextLocalId(all), ...payload });
    }
    writeLocalStudents(all);
    closeModal();
    showToast(editingId ? 'Student record updated.' : 'New student enrolled.');
    await fetchStudents();
    return;
  }

  const url = editingId ? `/api/students/${encodeURIComponent(editingId)}` : '/api/students';
  const method = editingId ? 'PUT' : 'POST';

  try {
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) {
      els.formError.textContent = data.error || 'Could not save student.';
      els.formError.classList.remove('hidden');
      return;
    }

    closeModal();
    showToast(editingId ? 'Student record updated.' : 'New student enrolled.');
    await fetchStudents();
  } catch {
    els.formError.textContent = 'Network error while saving student.';
    els.formError.classList.remove('hidden');
  }
}

async function handleDeleteStudent(id) {
  const target = state.students.find((s) => s.id === id);
  if (!target) return;
  if (!window.confirm(`Remove ${target.name} (${target.id}) from the directory?`)) return;

  if (state.storageMode === 'local') {
    const all = readLocalStudents().filter((s) => s.id !== id);
    writeLocalStudents(all);
    showToast(`Removed ${target.name}.`);
    await fetchStudents();
    return;
  }

  try {
    const res = await fetch(`/api/students/${encodeURIComponent(id)}`, { method: 'DELETE' });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Delete failed');
    showToast(`Removed ${target.name}.`);
    await fetchStudents();
  } catch (err) {
    showToast(err.message);
  }
}

async function handleResetDemo() {
  if (!window.confirm('Reset all student records back to the default demo dataset?')) return;

  if (state.storageMode === 'local') {
    writeLocalStudents(SEED_STUDENTS.map((item) => ({ ...item })));
    showToast('Demo dataset restored.');
    await fetchStudents();
    return;
  }

  try {
    const res = await fetch('/api/students/reset', { method: 'POST' });
    if (!res.ok) throw new Error('Reset failed');
    showToast('Demo dataset restored.');
    await fetchStudents();
  } catch (err) {
    showToast(err.message);
  }
}

function exportCsv() {
  const rows = sortStudents(state.students);
  if (!rows.length) {
    showToast('No students to export.');
    return;
  }
  const headers = ['ID', 'Name', 'Email', 'Department', 'Year', 'GPA', 'Attendance', 'Status', 'EnrolledAt'];
  const csvLines = [
    headers.join(','),
    ...rows.map((s) =>
      [s.id, s.name, s.email, s.department, s.year, s.gpa, s.attendance, s.status, s.enrolledAt]
        .map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`)
        .join(',')
    )
  ];
  const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'students.csv';
  link.click();
  URL.revokeObjectURL(url);
  showToast('Exported CSV.');
}

let searchDebounce = null;
els.searchInput.addEventListener('input', (e) => {
  state.filters.q = e.target.value;
  clearTimeout(searchDebounce);
  searchDebounce = setTimeout(fetchStudents, 200);
});

els.departmentFilter.addEventListener('change', (e) => {
  state.filters.department = e.target.value;
  fetchStudents();
});

els.yearFilter.addEventListener('change', (e) => {
  state.filters.year = e.target.value;
  fetchStudents();
});

els.statusFilter.addEventListener('change', (e) => {
  state.filters.status = e.target.value;
  fetchStudents();
});

els.sortSelect.addEventListener('change', (e) => {
  state.filters.sort = e.target.value;
  renderTable();
});

els.studentsBody.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-action]');
  if (!btn) return;
  const { action, id } = btn.dataset;
  if (action === 'edit') {
    const student = state.students.find((s) => s.id === id);
    if (student) openModal(student);
  } else if (action === 'delete') {
    handleDeleteStudent(id);
  }
});

els.addStudentBtn.addEventListener('click', () => openModal(null));
els.closeModalBtn.addEventListener('click', closeModal);
els.cancelModalBtn.addEventListener('click', closeModal);
els.studentForm.addEventListener('submit', handleFormSubmit);
els.exportCsvBtn.addEventListener('click', exportCsv);
els.resetDemoBtn.addEventListener('click', handleResetDemo);

els.studentModal.addEventListener('click', (e) => {
  if (e.target === els.studentModal) closeModal();
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !els.studentModal.classList.contains('hidden')) {
    closeModal();
  }
});

fetchStudents();
