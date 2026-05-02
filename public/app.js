// ===== Smart Attendance Monitoring System - Frontend =====
const API = '/api';
let currentPage = 'dashboard';

// ===== AUTH =====
async function handleLogin(e) {
    e.preventDefault();
    const u = document.getElementById('username').value;
    const p = document.getElementById('password').value;
    const errEl = document.getElementById('login-error');
    errEl.style.display = 'none';
    try {
        const res = await fetch(`${API}/login`, {
            method: 'POST', headers: {'Content-Type':'application/json'},
            body: JSON.stringify({username: u, password: p})
        });
        const data = await res.json();
        if (data.success) {
            document.getElementById('login-screen').style.display = 'none';
            document.getElementById('app').style.display = 'flex';
            showToast('Welcome back, Admin!', 'success');
            navigateTo('dashboard');
        } else {
            errEl.textContent = data.message || 'Invalid credentials';
            errEl.style.display = 'block';
        }
    } catch(err) {
        errEl.textContent = 'Server connection failed. Is the backend running?';
        errEl.style.display = 'block';
    }
}
function handleLogout() {
    document.getElementById('app').style.display = 'none';
    document.getElementById('login-screen').style.display = 'flex';
    document.getElementById('login-form').reset();
    showToast('Logged out', 'info');
}

// ===== NAVIGATION =====
function navigateTo(page) {
    currentPage = page;
    document.querySelectorAll('.nav-item[data-page]').forEach(el => el.classList.toggle('active', el.dataset.page === page));
    document.getElementById('page-title').textContent = page.charAt(0).toUpperCase() + page.slice(1);
    const content = document.getElementById('page-content');
    content.style.animation = 'none'; content.offsetHeight; content.style.animation = '';
    const loaders = { dashboard: loadDashboard, students: loadStudents, staff: loadStaff, branches: loadBranches, attendance: loadAttendance, leaves: loadLeaves };
    if (loaders[page]) loaders[page]();
    // close mobile sidebar
    document.getElementById('sidebar').classList.remove('open');
}
function toggleSidebar() { document.getElementById('sidebar').classList.toggle('open'); }

// ===== TOAST =====
function showToast(msg, type='info') {
    const c = document.getElementById('toast-container');
    const t = document.createElement('div');
    t.className = `toast toast-${type}`;
    t.textContent = msg;
    c.appendChild(t);
    setTimeout(() => { t.style.opacity = '0'; setTimeout(() => t.remove(), 300); }, 3000);
}

// ===== MODAL =====
function openModal(title, bodyHTML) {
    document.getElementById('modal-title').textContent = title;
    document.getElementById('modal-body').innerHTML = bodyHTML;
    document.getElementById('modal-overlay').style.display = 'flex';
}
function closeModal(e) {
    if (e && e.target !== e.currentTarget) return;
    document.getElementById('modal-overlay').style.display = 'none';
}

// ===== API HELPERS =====
async function apiFetch(endpoint) {
    const r = await fetch(`${API}${endpoint}`); return r.json();
}
async function apiPost(endpoint, body) {
    const r = await fetch(`${API}${endpoint}`, { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(body) });
    return r.json();
}
async function apiDelete(endpoint) {
    const r = await fetch(`${API}${endpoint}`, { method:'DELETE' }); return r.json();
}

// ===== DASHBOARD =====
async function loadDashboard() {
    const [students, staff, branches, attendance, leaves] = await Promise.all([
        apiFetch('/students'), apiFetch('/staff'), apiFetch('/branches'), apiFetch('/attendance'), apiFetch('/leaves')
    ]);
    const presentCount = (attendance.data||[]).filter(a => a.attend === 'Present').length;
    const totalAtt = (attendance.data||[]).length;
    const rate = totalAtt ? Math.round(presentCount/totalAtt*100) : 0;
    document.getElementById('page-content').innerHTML = `
        <div class="stats-grid">
            <div class="stat-card"><div class="stat-label">Total Students</div><div class="stat-value">${(students.data||[]).length}</div><div class="stat-icon blue"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/></svg></div></div>
            <div class="stat-card"><div class="stat-label">Staff Members</div><div class="stat-value">${(staff.data||[]).length}</div><div class="stat-icon green"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg></div></div>
            <div class="stat-card"><div class="stat-label">Attendance Rate</div><div class="stat-value">${rate}%</div><div class="stat-icon orange"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg></div></div>
            <div class="stat-card"><div class="stat-label">Leave Requests</div><div class="stat-value">${(leaves.data||[]).length}</div><div class="stat-icon red"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/></svg></div></div>
        </div>
        <div class="section-header"><h3 class="section-title">Recent Attendance</h3></div>
        <div class="table-card"><table>
            <thead><tr><th>Enroll No</th><th>Status</th><th>Staff ID</th></tr></thead>
            <tbody>${(attendance.data||[]).slice(0,8).map(a => `<tr><td>${a.enroll_no}</td><td><span class="badge ${a.attend==='Present'?'badge-success':'badge-danger'}">${a.attend}</span></td><td>${a.staff}</td></tr>`).join('')}</tbody>
        </table></div>`;
}

// ===== STUDENTS =====
async function loadStudents() {
    const {data} = await apiFetch('/students');
    const rows = (data||[]).map(s => `<tr>
        <td>${s.s_id}</td><td>${s.enroll_no}</td><td style="color:var(--text-primary);font-weight:500">${s.name}</td><td>${s.address}</td><td><span class="badge badge-info">${s.branch}</span></td>
        <td><div class="action-btns"><button class="btn-view-stats" onclick="loadStudentStats('${s.enroll_no}')">Stats</button><button class="btn-edit" onclick="editStudent(${s.s_id},'${s.enroll_no}','${s.name}','${s.address}',${s.branch})">Edit</button><button class="btn-delete" onclick="deleteStudent(${s.s_id})">Delete</button></div></td></tr>`).join('');
    document.getElementById('page-content').innerHTML = `
        <div class="section-header"><h3 class="section-title">All Students</h3><button class="btn btn-primary btn-sm" onclick="addStudentModal()">+ Add Student</button></div>
        <div class="table-card"><table><thead><tr><th>ID</th><th>Enroll No</th><th>Name</th><th>Address</th><th>Branch</th><th>Actions</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}
function addStudentModal() {
    openModal('Add Student', `<form onsubmit="submitStudent(event)">
        <div class="form-group"><label>Enroll No</label><input id="m-enroll" required></div>
        <div class="form-group"><label>Name</label><input id="m-name" required></div>
        <div class="form-group"><label>Address</label><input id="m-addr" required></div>
        <div class="form-group"><label>Branch ID</label><input id="m-branch" type="number" required></div>
        <div class="modal-actions"><button type="button" class="btn btn-outline btn-sm" onclick="closeModal()">Cancel</button><button type="submit" class="btn btn-primary btn-sm">Save</button></div></form>`);
}
function editStudent(id,enroll,name,addr,branch) {
    openModal('Edit Student', `<form onsubmit="submitStudent(event,${id})">
        <div class="form-group"><label>Enroll No</label><input id="m-enroll" value="${enroll}" required></div>
        <div class="form-group"><label>Name</label><input id="m-name" value="${name}" required></div>
        <div class="form-group"><label>Address</label><input id="m-addr" value="${addr}" required></div>
        <div class="form-group"><label>Branch ID</label><input id="m-branch" type="number" value="${branch}" required></div>
        <div class="modal-actions"><button type="button" class="btn btn-outline btn-sm" onclick="closeModal()">Cancel</button><button type="submit" class="btn btn-primary btn-sm">Update</button></div></form>`);
}
async function submitStudent(e, id) {
    e.preventDefault();
    const body = { enroll_no: document.getElementById('m-enroll').value, name: document.getElementById('m-name').value, address: document.getElementById('m-addr').value, branch: parseInt(document.getElementById('m-branch').value) };
    const res = await apiPost(id ? `/students/${id}` : '/students', body);
    if (res.success) { closeModal(); showToast(id?'Student updated':'Student added','success'); loadStudents(); }
    else showToast(res.message||'Error','error');
}
async function deleteStudent(id) {
    if (!confirm('Delete this student?')) return;
    const res = await apiDelete(`/students/${id}`);
    if (res.success) { showToast('Student deleted','success'); loadStudents(); } else showToast(res.message||'Error','error');
}

// ===== STAFF =====
async function loadStaff() {
    const {data} = await apiFetch('/staff');
    const rows = (data||[]).map(s => `<tr>
        <td>${s.s_id}</td><td style="color:var(--text-primary);font-weight:500">${s.name}</td><td>${s.address}</td><td><span class="badge badge-info">${s.branch}</span></td>
        <td><div class="action-btns"><button class="btn-edit" onclick="editStaff(${s.s_id},'${s.name}','${s.address}',${s.branch})">Edit</button><button class="btn-delete" onclick="deleteStaff(${s.s_id})">Delete</button></div></td></tr>`).join('');
    document.getElementById('page-content').innerHTML = `
        <div class="section-header"><h3 class="section-title">All Staff</h3><button class="btn btn-primary btn-sm" onclick="addStaffModal()">+ Add Staff</button></div>
        <div class="table-card"><table><thead><tr><th>ID</th><th>Name</th><th>Address</th><th>Branch</th><th>Actions</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}
function addStaffModal() {
    openModal('Add Staff', `<form onsubmit="submitStaff(event)">
        <div class="form-group"><label>Name</label><input id="m-name" required></div>
        <div class="form-group"><label>Address</label><input id="m-addr" required></div>
        <div class="form-group"><label>Branch ID</label><input id="m-branch" type="number" required></div>
        <div class="modal-actions"><button type="button" class="btn btn-outline btn-sm" onclick="closeModal()">Cancel</button><button type="submit" class="btn btn-primary btn-sm">Save</button></div></form>`);
}
function editStaff(id,name,addr,branch) {
    openModal('Edit Staff', `<form onsubmit="submitStaff(event,${id})">
        <div class="form-group"><label>Name</label><input id="m-name" value="${name}" required></div>
        <div class="form-group"><label>Address</label><input id="m-addr" value="${addr}" required></div>
        <div class="form-group"><label>Branch ID</label><input id="m-branch" type="number" value="${branch}" required></div>
        <div class="modal-actions"><button type="button" class="btn btn-outline btn-sm" onclick="closeModal()">Cancel</button><button type="submit" class="btn btn-primary btn-sm">Update</button></div></form>`);
}
async function submitStaff(e, id) {
    e.preventDefault();
    const body = { name: document.getElementById('m-name').value, address: document.getElementById('m-addr').value, branch: parseInt(document.getElementById('m-branch').value) };
    const res = await apiPost(id ? `/staff/${id}` : '/staff', body);
    if (res.success) { closeModal(); showToast(id?'Staff updated':'Staff added','success'); loadStaff(); }
    else showToast(res.message||'Error','error');
}
async function deleteStaff(id) {
    if (!confirm('Delete this staff?')) return;
    const res = await apiDelete(`/staff/${id}`);
    if (res.success) { showToast('Staff deleted','success'); loadStaff(); } else showToast(res.message||'Error','error');
}

// ===== BRANCHES =====
async function loadBranches() {
    const {data} = await apiFetch('/branches');
    const rows = (data||[]).map(b => `<tr>
        <td>${b.b_id}</td><td style="color:var(--text-primary);font-weight:500">${b.bname}</td><td>${b.seat}</td>
        <td><div class="action-btns"><button class="btn-edit" onclick="editBranch(${b.b_id},'${b.bname}',${b.seat})">Edit</button><button class="btn-delete" onclick="deleteBranch(${b.b_id})">Delete</button></div></td></tr>`).join('');
    document.getElementById('page-content').innerHTML = `
        <div class="section-header"><h3 class="section-title">All Branches</h3><button class="btn btn-primary btn-sm" onclick="addBranchModal()">+ Add Branch</button></div>
        <div class="table-card"><table><thead><tr><th>ID</th><th>Branch Name</th><th>Seats</th><th>Actions</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}
function addBranchModal() {
    openModal('Add Branch', `<form onsubmit="submitBranch(event)">
        <div class="form-group"><label>Branch Name</label><input id="m-bname" required></div>
        <div class="form-group"><label>Seats</label><input id="m-seat" type="number" required></div>
        <div class="modal-actions"><button type="button" class="btn btn-outline btn-sm" onclick="closeModal()">Cancel</button><button type="submit" class="btn btn-primary btn-sm">Save</button></div></form>`);
}
function editBranch(id,name,seat) {
    openModal('Edit Branch', `<form onsubmit="submitBranch(event,${id})">
        <div class="form-group"><label>Branch Name</label><input id="m-bname" value="${name}" required></div>
        <div class="form-group"><label>Seats</label><input id="m-seat" type="number" value="${seat}" required></div>
        <div class="modal-actions"><button type="button" class="btn btn-outline btn-sm" onclick="closeModal()">Cancel</button><button type="submit" class="btn btn-primary btn-sm">Update</button></div></form>`);
}
async function submitBranch(e, id) {
    e.preventDefault();
    const body = { bname: document.getElementById('m-bname').value, seat: parseInt(document.getElementById('m-seat').value) };
    const res = await apiPost(id ? `/branches/${id}` : '/branches', body);
    if (res.success) { closeModal(); showToast(id?'Branch updated':'Branch added','success'); loadBranches(); }
    else showToast(res.message||'Error','error');
}
async function deleteBranch(id) {
    if (!confirm('Delete this branch?')) return;
    const res = await apiDelete(`/branches/${id}`);
    if (res.success) { showToast('Branch deleted','success'); loadBranches(); } else showToast(res.message||'Error','error');
}

// ===== ATTENDANCE =====
async function loadAttendance() {
    const {data} = await apiFetch('/attendance');
    const rows = (data||[]).map(a => `<tr>
        <td>${a.a_id}</td><td>${a.enroll_no}</td><td><span class="badge ${a.attend==='Present'?'badge-success':'badge-danger'}">${a.attend}</span></td><td>${a.staff}</td>
        <td><div class="action-btns"><button class="btn-edit" onclick="editAttendance(${a.a_id},'${a.enroll_no}','${a.attend}',${a.staff})">Edit</button><button class="btn-delete" onclick="deleteAttendance(${a.a_id})">Delete</button></div></td></tr>`).join('');
    document.getElementById('page-content').innerHTML = `
        <div class="section-header"><h3 class="section-title">Attendance Records</h3><button class="btn btn-primary btn-sm" onclick="addAttendanceModal()">+ Mark Attendance</button></div>
        <div class="table-card"><table><thead><tr><th>ID</th><th>Enroll No</th><th>Status</th><th>Staff</th><th>Actions</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}
function addAttendanceModal() {
    openModal('Mark Attendance', `<form onsubmit="submitAttendance(event)">
        <div class="form-group"><label>Enroll No</label><input id="m-enroll" required></div>
        <div class="form-group"><label>Status</label><select id="m-attend"><option value="Present">Present</option><option value="Absent">Absent</option></select></div>
        <div class="form-group"><label>Staff ID</label><input id="m-staff" type="number" required></div>
        <div class="modal-actions"><button type="button" class="btn btn-outline btn-sm" onclick="closeModal()">Cancel</button><button type="submit" class="btn btn-primary btn-sm">Save</button></div></form>`);
}
function editAttendance(id,enroll,attend,staff) {
    openModal('Edit Attendance', `<form onsubmit="submitAttendance(event,${id})">
        <div class="form-group"><label>Enroll No</label><input id="m-enroll" value="${enroll}" required></div>
        <div class="form-group"><label>Status</label><select id="m-attend"><option value="Present" ${attend==='Present'?'selected':''}>Present</option><option value="Absent" ${attend==='Absent'?'selected':''}>Absent</option></select></div>
        <div class="form-group"><label>Staff ID</label><input id="m-staff" type="number" value="${staff}" required></div>
        <div class="modal-actions"><button type="button" class="btn btn-outline btn-sm" onclick="closeModal()">Cancel</button><button type="submit" class="btn btn-primary btn-sm">Update</button></div></form>`);
}
async function submitAttendance(e, id) {
    e.preventDefault();
    const body = { enroll_no: document.getElementById('m-enroll').value, attend: document.getElementById('m-attend').value, staff: parseInt(document.getElementById('m-staff').value) };
    const res = await apiPost(id ? `/attendance/${id}` : '/attendance', body);
    if (res.success) { closeModal(); showToast(id?'Record updated':'Attendance marked','success'); loadAttendance(); }
    else showToast(res.message||'Error','error');
}
async function deleteAttendance(id) {
    if (!confirm('Delete this record?')) return;
    const res = await apiDelete(`/attendance/${id}`);
    if (res.success) { showToast('Record deleted','success'); loadAttendance(); } else showToast(res.message||'Error','error');
}

// ===== LEAVES =====
async function loadLeaves() {
    const {data} = await apiFetch('/leaves');
    const rows = (data||[]).map(l => `<tr>
        <td>${l.l_id}</td><td>${l.enroll_no}</td><td>${l.days}</td>
        <td><div class="action-btns"><button class="btn-edit" onclick="editLeave(${l.l_id},'${l.enroll_no}',${l.days})">Edit</button><button class="btn-delete" onclick="deleteLeave(${l.l_id})">Delete</button></div></td></tr>`).join('');
    document.getElementById('page-content').innerHTML = `
        <div class="section-header"><h3 class="section-title">Leave Records</h3><button class="btn btn-primary btn-sm" onclick="addLeaveModal()">+ Add Leave</button></div>
        <div class="table-card"><table><thead><tr><th>ID</th><th>Enroll No</th><th>Days</th><th>Actions</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}
function addLeaveModal() {
    openModal('Add Leave', `<form onsubmit="submitLeave(event)">
        <div class="form-group"><label>Enroll No</label><input id="m-enroll" required></div>
        <div class="form-group"><label>Days</label><input id="m-days" type="number" required></div>
        <div class="modal-actions"><button type="button" class="btn btn-outline btn-sm" onclick="closeModal()">Cancel</button><button type="submit" class="btn btn-primary btn-sm">Save</button></div></form>`);
}
function editLeave(id,enroll,days) {
    openModal('Edit Leave', `<form onsubmit="submitLeave(event,${id})">
        <div class="form-group"><label>Enroll No</label><input id="m-enroll" value="${enroll}" required></div>
        <div class="form-group"><label>Days</label><input id="m-days" type="number" value="${days}" required></div>
        <div class="modal-actions"><button type="button" class="btn btn-outline btn-sm" onclick="closeModal()">Cancel</button><button type="submit" class="btn btn-primary btn-sm">Update</button></div></form>`);
}
async function submitLeave(e, id) {
    e.preventDefault();
    const body = { enroll_no: document.getElementById('m-enroll').value, days: parseInt(document.getElementById('m-days').value) };
    const res = await apiPost(id ? `/leaves/${id}` : '/leaves', body);
    if (res.success) { closeModal(); showToast(id?'Leave updated':'Leave added','success'); loadLeaves(); }
    else showToast(res.message||'Error','error');
}
async function deleteLeave(id) {
    if (!confirm('Delete this record?')) return;
    const res = await apiDelete(`/leaves/${id}`);
    if (res.success) { showToast('Leave deleted','success'); loadLeaves(); } else showToast(res.message||'Error','error');
}

// ===== INDIVIDUAL DASHBOARD =====
let studentChart1 = null;
let studentChart2 = null;

async function loadStudentStats(enrollNo) {
    document.getElementById('page-title').textContent = 'Student Profile';
    
    // Fetch all data
    const [students, attendance, staff, leaves] = await Promise.all([
        apiFetch('/students'), apiFetch('/attendance'), apiFetch('/staff'), apiFetch('/leaves')
    ]);
    
    const student = (students.data||[]).find(s => s.enroll_no === enrollNo);
    if (!student) { showToast('Student not found', 'error'); return; }
    
    const studentAtt = (attendance.data||[]).filter(a => a.enroll_no === enrollNo);
    const presentCount = studentAtt.filter(a => a.attend === 'Present').length;
    const absentCount = studentAtt.filter(a => a.attend === 'Absent').length;
    const totalSessions = studentAtt.length;
    
    const studentLeaves = (leaves.data||[]).filter(l => l.enroll_no === enrollNo);
    const totalLeaveDays = studentLeaves.reduce((sum, l) => sum + l.days, 0);
    
    // Group attendance by staff
    const staffMap = {};
    (staff.data||[]).forEach(st => staffMap[st.s_id] = st.name);
    
    const attByStaff = {};
    studentAtt.forEach(a => {
        const sName = staffMap[a.staff] || `Staff ${a.staff}`;
        if(!attByStaff[sName]) attByStaff[sName] = { Present: 0, Absent: 0 };
        attByStaff[sName][a.attend]++;
    });

    document.getElementById('page-content').innerHTML = `
        <div class="profile-header">
            <div class="profile-avatar">${student.name.charAt(0)}</div>
            <div class="profile-info">
                <h2>${student.name}</h2>
                <p>${student.enroll_no} • ${student.address}</p>
                <span class="badge badge-info">Branch: ${student.branch}</span>
            </div>
            <div style="margin-left:auto"><button class="btn btn-outline" onclick="navigateTo('students')">Back to Students</button></div>
        </div>
        
        <div class="stats-grid">
            <div class="stat-card"><div class="stat-label">Total Sessions</div><div class="stat-value">${totalSessions}</div></div>
            <div class="stat-card"><div class="stat-label">Sessions Present</div><div class="stat-value" style="color:var(--success)">${presentCount}</div></div>
            <div class="stat-card"><div class="stat-label">Sessions Absent</div><div class="stat-value" style="color:var(--danger)">${absentCount}</div></div>
            <div class="stat-card"><div class="stat-label">Leave Days Taken</div><div class="stat-value" style="color:var(--warning)">${totalLeaveDays}</div></div>
        </div>
        
        <div class="charts-grid">
            <div class="chart-card">
                <h4>Overall Attendance</h4>
                <div class="chart-container"><canvas id="pieChart"></canvas></div>
            </div>
            <div class="chart-card">
                <h4>Attendance by Staff</h4>
                <div class="chart-container"><canvas id="barChart"></canvas></div>
            </div>
        </div>
    `;

    // Render charts
    if(studentChart1) studentChart1.destroy();
    if(studentChart2) studentChart2.destroy();
    
    Chart.defaults.color = '#94a3b8';
    Chart.defaults.font.family = "'Inter', sans-serif";

    const ctxPie = document.getElementById('pieChart').getContext('2d');
    studentChart1 = new Chart(ctxPie, {
        type: 'doughnut',
        data: {
            labels: ['Present', 'Absent'],
            datasets: [{
                data: [presentCount, absentCount],
                backgroundColor: ['#22c55e', '#ef4444'],
                borderWidth: 0,
                hoverOffset: 4
            }]
        },
        options: { responsive: true, maintainAspectRatio: false, cutout: '70%', plugins: { legend: { position: 'bottom' } } }
    });

    const staffLabels = Object.keys(attByStaff);
    const staffPresent = staffLabels.map(s => attByStaff[s].Present);
    const staffAbsent = staffLabels.map(s => attByStaff[s].Absent);

    const ctxBar = document.getElementById('barChart').getContext('2d');
    studentChart2 = new Chart(ctxBar, {
        type: 'bar',
        data: {
            labels: staffLabels.length ? staffLabels : ['No Data'],
            datasets: [
                { label: 'Present', data: staffLabels.length ? staffPresent : [0], backgroundColor: '#22c55e', borderRadius: 4 },
                { label: 'Absent', data: staffLabels.length ? staffAbsent : [0], backgroundColor: '#ef4444', borderRadius: 4 }
            ]
        },
        options: {
            responsive: true, maintainAspectRatio: false,
            scales: {
                y: { beginAtZero: true, stacked: true, grid: { color: 'rgba(255,255,255,0.05)' } },
                x: { stacked: true, grid: { display: false } }
            },
            plugins: { legend: { position: 'bottom' } }
        }
    });
}
