
/* ============================================================
   STATE & STORAGE
============================================================ */
let appState = {
  user: null,
  transactions: [],
  investments: [],
  goals: [],
  settings: { theme: 'dark', toastEnabled: true },
  selectedCategory: 'Gaji',
  selectedTxType: 'income',
  selectedGoalIcon: '💰',
  calYear: new Date().getFullYear(),
  calMonth: new Date().getMonth(),
};

let charts = {};

/* ============================================================
   UTILS
============================================================ */
const fmt = (n) => {
  if (isNaN(n)) n = 0;
  return 'Rp ' + Number(n).toLocaleString('id-ID');
};

const fmtShort = (n) => {
  n = Number(n);
  if (n >= 1e9) return 'Rp ' + (n/1e9).toFixed(1) + 'M';
  if (n >= 1e6) return 'Rp ' + (n/1e6).toFixed(1) + 'jt';
  if (n >= 1e3) return 'Rp ' + (n/1e3).toFixed(0) + 'rb';
  return fmt(n);
};

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2,7);

const today = () => new Date().toISOString().split('T')[0];

const save = () => {
  try {
    localStorage.setItem('fintrack_transactions', JSON.stringify(appState.transactions));
    localStorage.setItem('fintrack_investments', JSON.stringify(appState.investments));
    localStorage.setItem('fintrack_goals', JSON.stringify(appState.goals));
    if (appState.user) localStorage.setItem('fintrack_user', JSON.stringify(appState.user));
  } catch(e) {}
};

const load = () => {
  try {
    appState.transactions = JSON.parse(localStorage.getItem('fintrack_transactions') || '[]');
    appState.investments = JSON.parse(localStorage.getItem('fintrack_investments') || '[]');
    appState.goals = JSON.parse(localStorage.getItem('fintrack_goals') || '[]');
    appState.user = JSON.parse(localStorage.getItem('fintrack_user') || 'null');
  } catch(e) { appState.transactions = []; appState.investments = []; appState.goals = []; }
};

const catColors = {
  'Makanan': '#FF6B6B', 'Transportasi': '#4ECDC4', 'Gaji': '#00C896',
  'Investasi': '#9B59FF', 'Belanja': '#FFA726', 'Hiburan': '#FF4D6D',
  'Tagihan': '#D4A853', 'Kesehatan': '#00E5FF', 'Pendidikan': '#7ED321',
  'Lainnya': '#888', 'Tabungan': '#00E5FF',
};

const catIcon = (cat) => {
  const icons = { 'Makanan':'🍽️','Transportasi':'🚗','Gaji':'💼','Investasi':'📈','Belanja':'🛍️','Hiburan':'🎬','Tagihan':'📋','Kesehatan':'💊','Pendidikan':'📚','Lainnya':'💸','Tabungan':'🏦' };
  return icons[cat] || '💸';
};

/* ============================================================
   AUTH
============================================================ */
function switchAuthTab(tab) {
  document.getElementById('login-form').style.display = tab === 'login' ? 'block' : 'none';
  document.getElementById('register-form').style.display = tab === 'register' ? 'block' : 'none';
  document.querySelectorAll('.auth-tab').forEach((t, i) => {
    t.classList.toggle('active', (tab === 'login' && i === 0) || (tab === 'register' && i === 1));
  });
}

async function handleLogin() {

    const email =
        document.getElementById("login-email").value;

    const password =
        document.getElementById("login-password").value;

    try {

        const response = await fetch(
            "http://localhost:5000/login",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    email,
                    password
                })
            }
        );

        const data = await response.json();

        if (!response.ok) {

            alert(data.message);
            return;

        }

        appState.user = data.user;

        initApp();

        loadTransactions();

        alert("Login berhasil");

    } catch (error) {

        console.log(error);

        alert("Server error");

    }

}

async function handleRegister() {

    const username =
        document.getElementById("reg-name").value;

    const email =
        document.getElementById("reg-email").value;

    const password =
        document.getElementById("reg-password").value;

    try {

        const response = await fetch(
            "http://localhost:5000/register",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    username,
                    email,
                    password
                })
            }
        );

        const data = await response.json();

        alert(data.message);

    } catch (error) {

        console.log(error);

        alert("Server error");

    }

}

function handleLogout() {
  if (!confirm('Yakin ingin keluar?')) return;
  document.getElementById('app').style.display = 'none';
  document.getElementById('auth-screen').classList.remove('hidden');
  toast('Sampai jumpa!', 'info');
}

function initApp() {
  document.getElementById('auth-screen').classList.add('hidden');
  setTimeout(() => {
    document.getElementById('auth-screen').style.display = 'none';
    document.getElementById('app').style.display = 'flex';
    populateUserUI();
    renderAll();
    toast('Selamat datang kembali, ' + appState.user.name + '!', 'success');
  }, 500);
}

function populateUserUI() {
  if (!appState.user) return;
  const initial = appState.user.name.charAt(0).toUpperCase();
  document.getElementById('sidebar-avatar').textContent = initial;
  document.getElementById('sidebar-username').textContent = appState.user.name;
  document.getElementById('sidebar-email').textContent = appState.user.email;
  document.getElementById('welcome-name').textContent = appState.user.name.split(' ')[0];
  document.getElementById('profile-avatar-big').textContent = initial;
  document.getElementById('profile-name').textContent = appState.user.name;
  document.getElementById('profile-email').textContent = appState.user.email;
  document.getElementById('edit-name').value = appState.user.name;
  document.getElementById('edit-email').value = appState.user.email;

  const now = new Date();
  document.getElementById('current-date-str').textContent =
    now.toLocaleDateString('id-ID', { weekday:'long', day:'numeric', month:'long', year:'numeric' });

  // Profile stats
  document.getElementById('p-tx-count').textContent = appState.transactions.length;
  document.getElementById('p-inv-count').textContent = appState.investments.length;
  document.getElementById('p-goal-count').textContent = appState.goals.length;
  const days = Math.floor((Date.now() - new Date(appState.user.joinDate || today())) / 86400000);
  document.getElementById('p-days').textContent = Math.max(1, days);
}

/* ============================================================
   NAVIGATION
============================================================ */
const pageTitles = {
  dashboard: 'Dashboard', transactions: 'Transaksi', investments: 'Investasi',
  goals: 'Target Keuangan', calendar: 'Kalender', 'ai-insights': 'AI Insights',
  reports: 'Laporan', profile: 'Profil', settings: 'Pengaturan',
};

function navigateTo(page) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));

  const pageEl = document.getElementById('page-' + page);
  if (pageEl) pageEl.classList.add('active');

  document.querySelectorAll('.nav-item').forEach(n => {
    if (n.textContent.trim().toLowerCase().includes(pageTitles[page]?.toLowerCase()?.split(' ')[0] || '')) {
      // simpler: match by onclick
    }
  });

  // mark active by onclick attribute match
  document.querySelectorAll('.nav-item').forEach(n => {
    const oc = n.getAttribute('onclick') || '';
    if (oc.includes("'" + page + "'")) n.classList.add('active');
  });

  document.getElementById('topbar-title').textContent = pageTitles[page] || page;
  closeSidebar();

  // lazy render charts on page switch
  if (page === 'reports') renderReportCharts();
  if (page === 'calendar') renderCalendar();
  if (page === 'profile') populateUserUI();
}

function toggleSidebar() {
  document.getElementById('sidebar').classList.toggle('open');
  document.getElementById('sidebar-overlay').classList.toggle('open');
}

function closeSidebar() {
  document.getElementById('sidebar').classList.remove('open');
  document.getElementById('sidebar-overlay').classList.remove('open');
}

/* ============================================================
   THEME
============================================================ */
function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme');
  const next = current === 'dark' ? 'light' : 'dark';
  applyTheme(next);
}

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  const btn = document.getElementById('theme-btn');
  btn.innerHTML = theme === 'dark' ? '<i class="fas fa-sun"></i>' : '<i class="fas fa-moon"></i>';
  const toggle = document.getElementById('dark-toggle');
  if (toggle) toggle.checked = theme === 'dark';
  localStorage.setItem('fintrack_theme', theme);
  setTimeout(() => redrawCharts(), 100);
}

function applyThemeFromToggle() {
  applyTheme(document.getElementById('dark-toggle').checked ? 'dark' : 'light');
}

/* ============================================================
   MODAL
============================================================ */
function openModal(id) {
  document.getElementById(id).classList.add('open');
  if (id === 'tx-modal') {
    document.getElementById('tx-date').value = today();
    document.getElementById('tx-edit-id').value = '';
    document.getElementById('tx-modal-title').textContent = 'Tambah Transaksi';
  }
  if (id === 'invest-modal') {
    document.getElementById('inv-date').value = today();
    document.getElementById('inv-edit-id').value = '';
  }
}

function closeModal(id) {
  document.getElementById(id).classList.remove('open');
}

// close modal on overlay click
document.querySelectorAll('.modal-overlay').forEach(overlay => {
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) closeModal(overlay.id);
  });
});

/* ============================================================
   TRANSACTION FORM
============================================================ */
function selectTxType(type, btn) {
  appState.selectedTxType = type;
  document.querySelectorAll('.type-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
}

function selectCat(btn, cat) {
  appState.selectedCategory = cat;
  document.querySelectorAll('.cat-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
}

function handleImageUpload(e) {
  const file = e.target.files[0];
  if (file) document.getElementById('upload-label').textContent = '✓ ' + file.name;
}

function saveTx() {
  const amount = parseFloat(document.getElementById('tx-amount').value);
  const date = document.getElementById('tx-date').value;
  const desc = document.getElementById('tx-desc').value.trim();
  const editId = document.getElementById('tx-edit-id').value;

  if (!amount || amount <= 0) { toast('Masukkan jumlah yang valid', 'error'); return; }
  if (!date) { toast('Pilih tanggal', 'error'); return; }
  if (!desc) { toast('Isi deskripsi transaksi', 'error'); return; }

  const tx = {
    id: editId || uid(),
    type: appState.selectedTxType,
    category: appState.selectedCategory,
    amount, date, desc,
    createdAt: new Date().toISOString(),
  };

  if (editId) {
    const idx = appState.transactions.findIndex(t => t.id === editId);
    if (idx >= 0) appState.transactions[idx] = tx;
    toast('Transaksi diperbarui', 'success');
  } else {
    appState.transactions.unshift(tx);
    toast('Transaksi ditambahkan', 'success');
  }

  save();
  closeModal('tx-modal');
  resetTxForm();
  renderAll();
}

function resetTxForm() {
  document.getElementById('tx-amount').value = '';
  document.getElementById('tx-desc').value = '';
  document.getElementById('tx-date').value = today();
  document.getElementById('tx-edit-id').value = '';
  document.getElementById('upload-label').textContent = 'Klik untuk upload gambar';
  selectTxType('income', document.querySelector('.type-btn.income'));
  document.querySelectorAll('.cat-btn').forEach((b,i) => b.classList.toggle('active', i===0));
  appState.selectedCategory = 'Gaji';
}

function editTx(id) {
  const tx = appState.transactions.find(t => t.id === id);
  if (!tx) return;
  openModal('tx-modal');
  document.getElementById('tx-modal-title').textContent = 'Edit Transaksi';
  document.getElementById('tx-edit-id').value = tx.id;
  document.getElementById('tx-amount').value = tx.amount;
  document.getElementById('tx-date').value = tx.date;
  document.getElementById('tx-desc').value = tx.desc;
  appState.selectedTxType = tx.type;
  appState.selectedCategory = tx.category;
  document.querySelectorAll('.type-btn').forEach(b => {
    b.classList.toggle('active', b.classList.contains(tx.type));
  });
  document.querySelectorAll('.cat-btn').forEach(b => {
    b.classList.toggle('active', b.textContent.trim().toLowerCase().includes(tx.category.toLowerCase().substring(0,4)));
  });
}

function deleteTx(id) {
  if (!confirm('Hapus transaksi ini?')) return;
  appState.transactions = appState.transactions.filter(t => t.id !== id);
  save(); renderAll();
  toast('Transaksi dihapus', 'info');
}

/* ============================================================
   INVESTMENT FORM
============================================================ */
function saveInvestment() {
  const name = document.getElementById('inv-name').value.trim();
  const type = document.getElementById('inv-type').value;
  const capital = parseFloat(document.getElementById('inv-capital').value);
  const current = parseFloat(document.getElementById('inv-current').value);
  const date = document.getElementById('inv-date').value;
  const note = document.getElementById('inv-note').value.trim();
  const editId = document.getElementById('inv-edit-id').value;

  if (!name || !capital) { toast('Lengkapi data aset', 'error'); return; }

  const inv = { id: editId || uid(), name, type, capital, current: current || capital, date, note };

  if (editId) {
    const idx = appState.investments.findIndex(i => i.id === editId);
    if (idx >= 0) appState.investments[idx] = inv;
    toast('Aset diperbarui', 'success');
  } else {
    appState.investments.unshift(inv);
    toast('Aset ditambahkan', 'success');
  }
  save(); closeModal('invest-modal'); renderInvestments();
}

function deleteInvestment(id) {
  if (!confirm('Hapus aset ini?')) return;
  appState.investments = appState.investments.filter(i => i.id !== id);
  save(); renderInvestments(); toast('Aset dihapus', 'info');
}

/* ============================================================
   GOAL FORM
============================================================ */
function selectGoalIcon(btn, icon) {
  appState.selectedGoalIcon = icon;
  document.querySelectorAll('#goal-icon-picker .cat-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
}

function saveGoal() {
  const name = document.getElementById('goal-name').value.trim();
  const target = parseFloat(document.getElementById('goal-target').value);
  const saved = parseFloat(document.getElementById('goal-saved').value) || 0;
  const deadline = document.getElementById('goal-deadline').value;
  const priority = document.getElementById('goal-priority').value;
  const editId = document.getElementById('goal-edit-id').value;

  if (!name || !target) { toast('Lengkapi data target', 'error'); return; }

  const goal = { id: editId || uid(), name, icon: appState.selectedGoalIcon, target, saved, deadline, priority };

  if (editId) {
    const idx = appState.goals.findIndex(g => g.id === editId);
    if (idx >= 0) appState.goals[idx] = goal;
    toast('Target diperbarui', 'success');
  } else {
    appState.goals.unshift(goal);
    toast('Target ditambahkan', 'success');
  }
  save(); closeModal('goal-modal'); renderGoals();
}

function deleteGoal(id) {
  if (!confirm('Hapus target ini?')) return;
  appState.goals = appState.goals.filter(g => g.id !== id);
  save(); renderGoals(); toast('Target dihapus', 'info');
}

function addToGoal(id) {
  const goal = appState.goals.find(g => g.id === id);
  if (!goal) return;
  const amount = parseFloat(prompt('Tambah tabungan (Rp):'));
  if (!amount || amount <= 0) return;
  goal.saved = (goal.saved || 0) + amount;
  save(); renderGoals(); toast('Tabungan ditambahkan!', 'success');
}

/* ============================================================
   RENDER ALL
============================================================ */
function renderAll() {
 function renderDashboard() {

    let totalIncome = 0;
    let totalExpense = 0;

    appState.transactions.forEach((tx) => {

        if (tx.type === "income") {
            totalIncome += Number(tx.amount);
        }

        if (tx.type === "expense") {
            totalExpense += Number(tx.amount);
        }

    });

    const balance = totalIncome - totalExpense;

    document.getElementById("stat-balance").innerText =
        "Rp " + balance.toLocaleString("id-ID");

    document.getElementById("stat-income").innerText =
        "Rp " + totalIncome.toLocaleString("id-ID");

    document.getElementById("stat-expense").innerText =
        "Rp " + totalExpense.toLocaleString("id-ID");

}
  renderTransactionList();
  renderInvestments();
  renderGoals();
  updateTxBadge();
}

function updateTxBadge() {
  document.getElementById('tx-count-badge').textContent = appState.transactions.length;
}

/* ============================================================
   DASHBOARD RENDER
============================================================ */
function renderDashboard() {
  const now = new Date();
  const curMonth = now.getMonth();
  const curYear = now.getFullYear();

  let balance = 0, income = 0, expense = 0, savings = 0;

  appState.transactions.forEach(tx => {
    const d = new Date(tx.date);
    const isThisMonth = d.getMonth() === curMonth && d.getFullYear() === curYear;
    if (tx.type === 'income') { balance += tx.amount; if (isThisMonth) income += tx.amount; }
    else if (tx.type === 'expense') { balance -= tx.amount; if (isThisMonth) expense += tx.amount; }
    else if (tx.type === 'saving') { savings += tx.amount; }
    else if (tx.type === 'investment') {}
  });

  document.getElementById('stat-balance').textContent = fmt(balance);
  document.getElementById('stat-income').textContent = fmt(income);
  document.getElementById('stat-expense').textContent = fmt(expense);
  document.getElementById('stat-savings').textContent = fmt(savings);

  // Tx total summary for transaction page
  let totalIncome = 0, totalExpense = 0;
  appState.transactions.forEach(tx => {
    if (tx.type === 'income') totalIncome += tx.amount;
    else if (tx.type === 'expense') totalExpense += tx.amount;
  });
  document.getElementById('tx-total-income').textContent = fmt(totalIncome);
  document.getElementById('tx-total-expense').textContent = fmt(totalExpense);
  const net = totalIncome - totalExpense;
  const netEl = document.getElementById('tx-net');
  netEl.textContent = fmt(net);
  netEl.style.color = net >= 0 ? 'var(--green)' : 'var(--red)';

  renderRecentTx();
  renderCashflowChart();
  renderCategoryChart();
  renderAllocationChart();
}

function renderRecentTx() {
  const recent = appState.transactions.slice(0, 5);
  const container = document.getElementById('recent-tx-list');
  if (!recent.length) {
    container.innerHTML = '<div class="empty-state"><i class="fas fa-receipt"></i><p>Belum ada transaksi</p></div>';
    return;
  }
  container.innerHTML = recent.map(tx => txRowHTML(tx)).join('');
}

function txRowHTML(tx) {
  const isIncome = tx.type === 'income';
  const isExpense = tx.type === 'expense';
  const color = isIncome ? 'var(--green)' : isExpense ? 'var(--red)' : tx.type === 'saving' ? 'var(--neon)' : 'var(--purple)';
  const sign = isIncome ? '+' : isExpense ? '−' : '';

  return `
    <div class="transaction-row">
      <div class="tx-icon" style="background:${color}22;color:${color};font-size:18px">${catIcon(tx.category)}</div>
      <div class="tx-info">
        <strong>${tx.desc}</strong>
        <span>${tx.category} · ${new Date(tx.date).toLocaleDateString('id-ID',{day:'numeric',month:'short',year:'numeric'})}</span>
      </div>
      <div>
        <div class="tx-amount ${isIncome ? 'income' : isExpense ? 'expense' : ''}" style="${!isIncome && !isExpense ? 'color:'+color : ''}">${sign}${fmt(tx.amount)}</div>
        <span class="badge" style="font-size:10px;${tx.type==='income'?'background:rgba(0,200,150,0.1);color:var(--green)':tx.type==='expense'?'background:rgba(255,77,109,0.1);color:var(--red)':tx.type==='saving'?'background:var(--neon-dim);color:var(--neon)':'background:rgba(155,89,255,0.1);color:var(--purple)'}">${tx.type==='income'?'Masuk':tx.type==='expense'?'Keluar':tx.type==='saving'?'Tabungan':'Investasi'}</span>
      </div>
      <div class="tx-actions">
        <button class="tx-btn edit" onclick="updateTransaction(${tx.id})"><i class="fas fa-pen"></i></button>
        <button class="tx-btn delete" onclick="deleteTransaction(${tx.id})"><i class="fas fa-trash"></i></button>
      </div>
    </div>
  `;
}

/* ============================================================
   CHARTS
============================================================ */
const chartDefaults = () => ({
  color: getComputedStyle(document.documentElement).getPropertyValue('--text-muted').trim() || '#888',
  gridColor: getComputedStyle(document.documentElement).getPropertyValue('--border').trim() || 'rgba(255,255,255,0.07)',
});

function destroyChart(id) {
  if (charts[id]) { charts[id].destroy(); delete charts[id]; }
}

function renderCashflowChart() {
  destroyChart('cashflow');
  const ctx = document.getElementById('cashflow-chart');
  if (!ctx) return;

  const months = [];
  const incomeData = [];
  const expenseData = [];
  const now = new Date();

  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push(d.toLocaleDateString('id-ID', { month: 'short', year: '2-digit' }));
    let inc = 0, exp = 0;
    appState.transactions.forEach(tx => {
      const td = new Date(tx.date);
      if (td.getMonth() === d.getMonth() && td.getFullYear() === d.getFullYear()) {
        if (tx.type === 'income') inc += tx.amount;
        else if (tx.type === 'expense') exp += tx.amount;
      }
    });
    incomeData.push(inc);
    expenseData.push(exp);
  }

  charts['cashflow'] = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: months,
      datasets: [
        { label: 'Pemasukan', data: incomeData, backgroundColor: 'rgba(0,200,150,0.7)', borderRadius: 6, borderSkipped: false },
        { label: 'Pengeluaran', data: expenseData, backgroundColor: 'rgba(255,77,109,0.7)', borderRadius: 6, borderSkipped: false },
      ],
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { labels: { color: chartDefaults().color, font: { family: 'DM Sans' }, boxRadius: 4 } } },
      scales: {
        x: { grid: { color: chartDefaults().gridColor }, ticks: { color: chartDefaults().color } },
        y: { grid: { color: chartDefaults().gridColor }, ticks: { color: chartDefaults().color, callback: v => fmtShort(v) } },
      },
    },
  });
}

function renderCategoryChart() {
  destroyChart('category');
  const ctx = document.getElementById('category-chart');
  if (!ctx) return;

  const catTotals = {};
  appState.transactions.filter(t => t.type === 'expense').forEach(tx => {
    catTotals[tx.category] = (catTotals[tx.category] || 0) + tx.amount;
  });

  const labels = Object.keys(catTotals);
  const data = Object.values(catTotals);
  const colors = labels.map(l => catColors[l] || '#888');

  if (!labels.length) return;

  charts['category'] = new Chart(ctx, {
    type: 'doughnut',
    data: { labels, datasets: [{ data, backgroundColor: colors, borderWidth: 0, hoverOffset: 8 }] },
    options: {
      responsive: true, maintainAspectRatio: false,
      cutout: '72%',
      plugins: {
        legend: { position: 'right', labels: { color: chartDefaults().color, font: { family: 'DM Sans', size: 11 }, boxRadius: 4, padding: 12 } },
        tooltip: { callbacks: { label: ctx => ' ' + fmt(ctx.parsed) } },
      },
    },
  });
}

function renderAllocationChart() {
  destroyChart('allocation');
  const ctx = document.getElementById('allocation-chart');
  if (!ctx) return;

  let income = 0, expense = 0, saving = 0, investment = 0;
  appState.transactions.forEach(tx => {
    if (tx.type === 'income') income += tx.amount;
    else if (tx.type === 'expense') expense += tx.amount;
    else if (tx.type === 'saving') saving += tx.amount;
    else if (tx.type === 'investment') investment += tx.amount;
  });

  const invTotal = appState.investments.reduce((s, i) => s + (i.capital || 0), 0);

  charts['allocation'] = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: ['Pengeluaran', 'Tabungan', 'Investasi'],
      datasets: [{
        data: [expense, saving, invTotal + investment],
        backgroundColor: ['rgba(255,77,109,0.8)', 'rgba(0,229,255,0.8)', 'rgba(155,89,255,0.8)'],
        borderWidth: 0, hoverOffset: 8,
      }],
    },
    options: {
      responsive: true, maintainAspectRatio: false, cutout: '70%',
      plugins: { legend: { display: false } },
    },
  });

  const legendEl = document.getElementById('allocation-legend');
  const items = [
    { label: 'Pengeluaran', color: 'var(--red)', value: expense },
    { label: 'Tabungan', color: 'var(--neon)', value: saving },
    { label: 'Investasi', color: 'var(--purple)', value: invTotal + investment },
  ];
  legendEl.innerHTML = items.map(i => `
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px">
      <div style="display:flex;align-items:center;gap:8px">
        <div style="width:8px;height:8px;border-radius:50%;background:${i.color}"></div>
        <span style="font-size:12px;color:var(--text-muted)">${i.label}</span>
      </div>
      <span style="font-size:12px;font-weight:600">${fmt(i.value)}</span>
    </div>
  `).join('');
}

function renderReportCharts() {
  destroyChart('report-monthly');
  destroyChart('report-cat');

  const ctx1 = document.getElementById('report-monthly-chart');
  const ctx2 = document.getElementById('report-category-chart');

  // Monthly chart (same data as cashflow)
  const months = [], incData = [], expData = [];
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push(d.toLocaleDateString('id-ID', { month: 'long' }));
    let inc = 0, exp = 0;
    appState.transactions.forEach(tx => {
      const td = new Date(tx.date);
      if (td.getMonth() === d.getMonth() && td.getFullYear() === d.getFullYear()) {
        if (tx.type === 'income') inc += tx.amount;
        else if (tx.type === 'expense') exp += tx.amount;
      }
    });
    incData.push(inc); expData.push(exp);
  }

  if (ctx1) charts['report-monthly'] = new Chart(ctx1, {
    type: 'line',
    data: {
      labels: months,
      datasets: [
        { label: 'Pemasukan', data: incData, borderColor: 'rgba(0,200,150,1)', backgroundColor: 'rgba(0,200,150,0.1)', tension: 0.4, fill: true, pointRadius: 5, pointBackgroundColor: 'rgba(0,200,150,1)' },
        { label: 'Pengeluaran', data: expData, borderColor: 'rgba(255,77,109,1)', backgroundColor: 'rgba(255,77,109,0.1)', tension: 0.4, fill: true, pointRadius: 5, pointBackgroundColor: 'rgba(255,77,109,1)' },
      ],
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { labels: { color: chartDefaults().color, font: { family: 'DM Sans' } } } },
      scales: {
        x: { grid: { color: chartDefaults().gridColor }, ticks: { color: chartDefaults().color } },
        y: { grid: { color: chartDefaults().gridColor }, ticks: { color: chartDefaults().color, callback: v => fmtShort(v) } },
      },
    },
  });

  // Category
  const catTotals = {};
  appState.transactions.forEach(tx => {
    catTotals[tx.category] = (catTotals[tx.category] || 0) + tx.amount;
  });
  const labels = Object.keys(catTotals);
  const data = Object.values(catTotals);

  if (ctx2 && labels.length) charts['report-cat'] = new Chart(ctx2, {
    type: 'polarArea',
    data: { labels, datasets: [{ data, backgroundColor: labels.map(l => (catColors[l] || '#888') + 'BB'), borderWidth: 0 }] },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { labels: { color: chartDefaults().color, font: { family: 'DM Sans', size: 11 }, padding: 10 } } },
    },
  });

  // Monthly stats table
  const tbody = document.getElementById('monthly-stats-table');
  const rows = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    let inc = 0, exp = 0, sav = 0, inv = 0;
    appState.transactions.forEach(tx => {
      const td = new Date(tx.date);
      if (td.getMonth() === d.getMonth() && td.getFullYear() === d.getFullYear()) {
        if (tx.type === 'income') inc += tx.amount;
        else if (tx.type === 'expense') exp += tx.amount;
        else if (tx.type === 'saving') sav += tx.amount;
        else if (tx.type === 'investment') inv += tx.amount;
      }
    });
    const net = inc - exp;
    rows.push(`<tr>
      <td>${d.toLocaleDateString('id-ID',{month:'long',year:'numeric'})}</td>
      <td style="color:var(--green)">${fmt(inc)}</td>
      <td style="color:var(--red)">${fmt(exp)}</td>
      <td style="color:var(--neon)">${fmt(sav)}</td>
      <td style="color:var(--purple)">${fmt(inv)}</td>
      <td style="color:${net>=0?'var(--green)':'var(--red)'}"><strong>${fmt(net)}</strong></td>
    </tr>`);
  }
  tbody.innerHTML = rows.join('') || '<tr><td colspan="6" style="text-align:center;color:var(--text-muted);padding:24px">Belum ada data</td></tr>';
}

function redrawCharts() {
  renderCashflowChart();
  renderCategoryChart();
  renderAllocationChart();
  renderPortfolioChart();
  if (document.getElementById('page-reports').classList.contains('active')) renderReportCharts();
}

/* ============================================================
   TRANSACTION LIST (with filters)
============================================================ */
function renderTransactionList() {
  filterTransactions();
}

function filterTransactions() {
  const search = (document.getElementById('tx-search')?.value || '').toLowerCase();
  const typeF = document.getElementById('filter-type')?.value || '';
  const catF = document.getElementById('filter-category')?.value || '';
  const startF = document.getElementById('filter-start')?.value || '';
  const endF = document.getElementById('filter-end')?.value || '';

  let filtered = appState.transactions.filter(tx => {
    const matchSearch = !search || tx.desc.toLowerCase().includes(search) || tx.category.toLowerCase().includes(search);
    const matchType = !typeF || tx.type === typeF;
    const matchCat = !catF || tx.category === catF;
    const matchStart = !startF || tx.date >= startF;
    const matchEnd = !endF || tx.date <= endF;
    return matchSearch && matchType && matchCat && matchStart && matchEnd;
  });

  const container = document.getElementById('tx-list-container');
  if (!filtered.length) {
    container.innerHTML = '<div class="empty-state"><i class="fas fa-search"></i><p>Tidak ada transaksi ditemukan</p></div>';
    return;
  }

  container.innerHTML = filtered.map(tx => txRowHTML(tx)).join('');
}

function clearFilters() {
  ['tx-search','filter-type','filter-category','filter-start','filter-end'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  filterTransactions();
}

function globalSearch(val) {
  const v = val.toLowerCase();
  if (!v) return;
  navigateTo('transactions');
  setTimeout(() => {
    document.getElementById('tx-search').value = val;
    filterTransactions();
  }, 50);
}

/* ============================================================
   INVESTMENTS
============================================================ */
function renderInvestments() {
  const investments = appState.investments;
  let totalValue = 0, totalCapital = 0;

  const tbody = document.getElementById('invest-table-body');
  if (!investments.length) {
    tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;padding:32px;color:var(--text-muted)">Belum ada aset investasi</td></tr>';
    document.getElementById('inv-total-value').textContent = 'Rp 0';
    document.getElementById('inv-total-gain').textContent = 'Rp 0';
    document.getElementById('inv-avg-return').textContent = '0%';
    document.getElementById('inv-count').textContent = '0';
    return;
  }

  tbody.innerHTML = investments.map(inv => {
    const gain = (inv.current || 0) - (inv.capital || 0);
    const pct = inv.capital ? ((gain / inv.capital) * 100).toFixed(2) : 0;
    totalValue += inv.current || 0;
    totalCapital += inv.capital || 0;
    const gainColor = gain >= 0 ? 'var(--green)' : 'var(--red)';
    return `<tr>
      <td><strong>${inv.name}</strong>${inv.note ? '<br><span style="font-size:11px;color:var(--text-muted)">' + inv.note + '</span>' : ''}</td>
      <td><span class="badge badge-purple">${inv.type}</span></td>
      <td>${fmt(inv.capital)}</td>
      <td>${fmt(inv.current)}</td>
      <td style="color:${gainColor}">${gain >= 0 ? '+' : ''}${fmt(gain)}</td>
      <td style="color:${gainColor}"><strong>${gain >= 0 ? '+' : ''}${pct}%</strong></td>
      <td>
        <div style="display:flex;gap:6px">
          <button class="tx-btn edit" onclick="editInvestment('${inv.id}')"><i class="fas fa-pen"></i></button>
          <button class="tx-btn delete" onclick="deleteInvestment('${inv.id}')"><i class="fas fa-trash"></i></button>
        </div>
      </td>
    </tr>`;
  }).join('');

  document.getElementById('inv-total-value').textContent = fmt(totalValue);
  const totalGain = totalValue - totalCapital;
  document.getElementById('inv-total-gain').textContent = (totalGain >= 0 ? '+' : '') + fmt(totalGain);
  document.getElementById('inv-total-gain').style.color = totalGain >= 0 ? 'var(--green)' : 'var(--red)';
  const avgReturn = totalCapital ? ((totalGain / totalCapital) * 100).toFixed(1) : 0;
  document.getElementById('inv-avg-return').textContent = (avgReturn >= 0 ? '+' : '') + avgReturn + '%';
  document.getElementById('inv-avg-return').style.color = avgReturn >= 0 ? 'var(--green)' : 'var(--red)';
  document.getElementById('inv-count').textContent = investments.length;

  renderPortfolioChart();
}

function editInvestment(id) {
  const inv = appState.investments.find(i => i.id === id);
  if (!inv) return;
  openModal('invest-modal');
  document.getElementById('inv-edit-id').value = inv.id;
  document.getElementById('inv-name').value = inv.name;
  document.getElementById('inv-type').value = inv.type;
  document.getElementById('inv-capital').value = inv.capital;
  document.getElementById('inv-current').value = inv.current;
  document.getElementById('inv-date').value = inv.date;
  document.getElementById('inv-note').value = inv.note || '';
}

function renderPortfolioChart() {
  destroyChart('portfolio');
  const ctx = document.getElementById('portfolio-chart');
  if (!ctx || !appState.investments.length) return;

  const grouped = {};
  appState.investments.forEach(inv => {
    grouped[inv.type] = (grouped[inv.type] || 0) + (inv.current || 0);
  });

  const typeColors = { 'Saham': '#D4A853', 'Crypto': '#00E5FF', 'Reksa Dana': '#9B59FF', 'Obligasi': '#00C896', 'Properti': '#FF6B6B', 'Emas': '#FFA726', 'Lainnya': '#888' };

  const labels = Object.keys(grouped);
  charts['portfolio'] = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels,
      datasets: [{
        data: Object.values(grouped),
        backgroundColor: labels.map(l => typeColors[l] || '#888'),
        borderWidth: 0, hoverOffset: 8,
      }],
    },
    options: {
      responsive: true, maintainAspectRatio: false, cutout: '65%',
      plugins: { legend: { position: 'right', labels: { color: chartDefaults().color, font: { family: 'DM Sans', size: 11 }, boxRadius: 4 } } },
    },
  });
}

function calcCompound() {
  const P = parseFloat(document.getElementById('ci-principal').value) || 0;
  const r = parseFloat(document.getElementById('ci-rate').value) || 0;
  const t = parseFloat(document.getElementById('ci-years').value) || 0;
  const m = parseFloat(document.getElementById('ci-monthly').value) || 0;

  if (!P && !m) return;

  const rate = r / 100;
  // Future value with compound interest + regular deposits
  let fv = P * Math.pow(1 + rate, t);
  if (m > 0) {
    fv += m * 12 * ((Math.pow(1 + rate, t) - 1) / rate);
  }

  const totalInvested = P + (m * 12 * t);
  const interest = fv - totalInvested;

  document.getElementById('ci-result').style.display = 'block';
  document.getElementById('ci-final').textContent = fmt(Math.round(fv));
  document.getElementById('ci-total-invested').textContent = fmt(Math.round(totalInvested));
  document.getElementById('ci-interest').textContent = fmt(Math.round(interest));
}

/* ============================================================
   GOALS
============================================================ */
function renderGoals() {
  const goals = appState.goals;
  const container = document.getElementById('goals-list');

  let totalTarget = 0, totalSaved = 0, completed = 0;

  if (!goals.length) {
    container.innerHTML = '<div class="empty-state card"><i class="fas fa-bullseye"></i><p>Belum ada target keuangan. Buat target pertama Anda!</p></div>';
    document.getElementById('goal-total-target').textContent = 'Rp 0';
    document.getElementById('goal-total-saved').textContent = 'Rp 0';
    document.getElementById('goal-completed').textContent = '0';
    return;
  }

  container.innerHTML = goals.map(goal => {
    const pct = Math.min(100, ((goal.saved || 0) / goal.target) * 100);
    totalTarget += goal.target;
    totalSaved += goal.saved || 0;
    if (pct >= 100) completed++;

    const remaining = goal.target - (goal.saved || 0);
    const priorityColor = goal.priority === 'Tinggi' ? 'var(--red)' : goal.priority === 'Sedang' ? 'var(--gold)' : 'var(--green)';
    const daysLeft = goal.deadline ? Math.ceil((new Date(goal.deadline) - Date.now()) / 86400000) : null;

    return `
      <div class="goal-card">
        <div class="goal-header">
          <div style="display:flex;align-items:center;gap:12px">
            <div style="font-size:28px">${goal.icon || '💰'}</div>
            <div>
              <div class="goal-title">${goal.name}</div>
              <div style="display:flex;gap:8px;margin-top:4px">
                <span class="badge" style="background:${priorityColor}22;color:${priorityColor}">${goal.priority}</span>
                ${daysLeft !== null ? `<span class="badge badge-gold">${daysLeft > 0 ? daysLeft + ' hari lagi' : 'Sudah lewat'}</span>` : ''}
                ${pct >= 100 ? '<span class="badge badge-green"><i class="fas fa-check"></i> Tercapai!</span>' : ''}
              </div>
            </div>
          </div>
          <div style="display:flex;gap:6px">
            <button class="tx-btn edit" onclick="editGoal('${goal.id}')"><i class="fas fa-pen"></i></button>
            <button class="tx-btn" style="background:rgba(0,200,150,0.1);color:var(--green)" onclick="addToGoal('${goal.id}')"><i class="fas fa-plus"></i></button>
            <button class="tx-btn delete" onclick="deleteGoal('${goal.id}')"><i class="fas fa-trash"></i></button>
          </div>
        </div>
        <div class="progress-bar">
          <div class="progress-fill" style="width:${pct}%;${pct>=100?'background:var(--green)':''}"></div>
        </div>
        <div class="goal-amounts">
          <span>${fmt(goal.saved || 0)} terkumpul</span>
          <span style="font-weight:700;color:var(--gold)">${pct.toFixed(1)}%</span>
          <span>Target: ${fmt(goal.target)}</span>
        </div>
      </div>
    `;
  }).join('');

  document.getElementById('goal-total-target').textContent = fmt(totalTarget);
  document.getElementById('goal-total-saved').textContent = fmt(totalSaved);
  document.getElementById('goal-completed').textContent = completed;
}

function editGoal(id) {
  const goal = appState.goals.find(g => g.id === id);
  if (!goal) return;
  openModal('goal-modal');
  document.getElementById('goal-edit-id').value = goal.id;
  document.getElementById('goal-name').value = goal.name;
  document.getElementById('goal-target').value = goal.target;
  document.getElementById('goal-saved').value = goal.saved || 0;
  document.getElementById('goal-deadline').value = goal.deadline || '';
  document.getElementById('goal-priority').value = goal.priority;
  appState.selectedGoalIcon = goal.icon || '💰';
}

/* ============================================================
   CALENDAR
============================================================ */
function renderCalendar() {
  const container = document.getElementById('calendar-container');
  const label = document.getElementById('cal-month-label');
  const year = appState.calYear;
  const month = appState.calMonth;

  label.textContent = new Date(year, month, 1).toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const daysInPrev = new Date(year, month, 0).getDate();
  const today = new Date();

  // Get tx dates
  const txDates = new Set(appState.transactions.filter(tx => {
    const d = new Date(tx.date);
    return d.getMonth() === month && d.getFullYear() === year;
  }).map(tx => new Date(tx.date).getDate()));

  let html = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat']
    .map(d => `<div class="cal-header">${d}</div>`).join('');

  // Previous month days
  for (let i = firstDay - 1; i >= 0; i--) {
    html += `<div class="cal-day other-month">${daysInPrev - i}</div>`;
  }

  // Current month
  for (let d = 1; d <= daysInMonth; d++) {
    const isToday = d === today.getDate() && month === today.getMonth() && year === today.getFullYear();
    const hasTx = txDates.has(d);
    html += `<div class="cal-day${isToday ? ' today' : ''}${hasTx ? ' has-tx' : ''}" onclick="showCalDay(${d})">${d}</div>`;
  }

  // Fill remaining
  const total = firstDay + daysInMonth;
  const remaining = total % 7 === 0 ? 0 : 7 - (total % 7);
  for (let d = 1; d <= remaining; d++) {
    html += `<div class="cal-day other-month">${d}</div>`;
  }

  container.innerHTML = html;
}

function changeCalMonth(delta) {
  appState.calMonth += delta;
  if (appState.calMonth > 11) { appState.calMonth = 0; appState.calYear++; }
  if (appState.calMonth < 0) { appState.calMonth = 11; appState.calYear--; }
  renderCalendar();
}

function showCalDay(day) {
  const dateStr = `${appState.calYear}-${String(appState.calMonth+1).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
  document.getElementById('cal-selected-date').textContent =
    new Date(dateStr).toLocaleDateString('id-ID', { weekday:'long', day:'numeric', month:'long', year:'numeric' });

  const txs = appState.transactions.filter(tx => tx.date === dateStr);
  const container = document.getElementById('cal-tx-list');

  if (!txs.length) {
    container.innerHTML = '<div class="empty-state"><i class="fas fa-calendar-day"></i><p>Tidak ada transaksi pada tanggal ini</p></div>';
    return;
  }
  container.innerHTML = txs.map(tx => txRowHTML(tx)).join('');
}

/* ============================================================
   AI INSIGHTS
============================================================ */
function switchAiTab(tab, btn) {
  document.querySelectorAll('.ai-tab-content').forEach(el => el.style.display = 'none');
  document.querySelectorAll('.tab-pill').forEach(b => b.classList.remove('active'));
  document.getElementById('ai-tab-' + tab).style.display = 'block';
  btn.classList.add('active');
}

async function runAIAnalysis(type) {
  const resultEl = document.getElementById('ai-result-' + type);
  resultEl.innerHTML = `<div style="display:flex;align-items:center;gap:12px;margin-top:16px;padding:16px;background:var(--bg-card2);border-radius:12px"><div class="spinner" style="width:24px;height:24px;border-width:2px"></div><span style="color:var(--text-muted)">AI sedang menganalisis data Anda...</span></div>`;

  // Build context from user data
  const now = new Date();
  const curMonth = now.getMonth();
  const curYear = now.getFullYear();

  let income = 0, expense = 0, saving = 0;
  const catTotals = {};

  appState.transactions.forEach(tx => {
    const d = new Date(tx.date);
    if (d.getMonth() === curMonth && d.getFullYear() === curYear) {
      if (tx.type === 'income') income += tx.amount;
      else if (tx.type === 'expense') { expense += tx.amount; catTotals[tx.category] = (catTotals[tx.category]||0) + tx.amount; }
      else if (tx.type === 'saving') saving += tx.amount;
    }
  });

  const invTotal = appState.investments.reduce((s,i) => s + (i.current||0), 0);
  const invCapital = appState.investments.reduce((s,i) => s + (i.capital||0), 0);
  const invGain = invTotal - invCapital;

  const catSummary = Object.entries(catTotals).sort((a,b)=>b[1]-a[1]).map(([k,v]) => `${k}: Rp ${v.toLocaleString('id-ID')}`).join(', ');

  const prompts = {
    analyze: `Kamu adalah analis keuangan pribadi profesional yang ahli. Berikan analisis komprehensif dalam bahasa Indonesia yang SANGAT DETAIL dan SPESIFIK berdasarkan data keuangan berikut:

📊 DATA KEUANGAN BULAN INI (${now.toLocaleDateString('id-ID', {month:'long', year:'numeric'})}):
- Total Pemasukan: Rp ${income.toLocaleString('id-ID')}
- Total Pengeluaran: Rp ${expense.toLocaleString('id-ID')}  
- Tabungan: Rp ${saving.toLocaleString('id-ID')}
- Saldo Bersih: Rp ${(income-expense).toLocaleString('id-ID')}
- Pengeluaran per Kategori: ${catSummary || 'Belum ada data'}
- Nilai Portfolio Investasi: Rp ${invTotal.toLocaleString('id-ID')} (Untung/Rugi: ${invGain >= 0?'+':''}Rp ${invGain.toLocaleString('id-ID')})
- Total Transaksi: ${appState.transactions.length}

Berikan analisis yang mencakup:
1. 📈 Ringkasan kondisi keuangan saat ini
2. 🔍 Pola pengeluaran dan kategori terbesar
3. ⚠️ Potensi masalah atau risiko keuangan
4. 💡 Tingkat kesehatan keuangan (skala 1-10 dengan penjelasan)
5. 🎯 Area yang perlu perhatian segera

Gunakan angka spesifik dan persentase dalam analisis. Format dengan emoji dan heading yang jelas.`,

    saving: `Kamu adalah konsultan keuangan pribadi berpengalaman. Berikan SARAN PENGHEMATAN yang sangat spesifik dan actionable dalam bahasa Indonesia berdasarkan:

💰 PROFIL KEUANGAN:
- Pemasukan: Rp ${income.toLocaleString('id-ID')}
- Pengeluaran: Rp ${expense.toLocaleString('id-ID')}
- Tabungan saat ini: Rp ${saving.toLocaleString('id-ID')}
- Pengeluaran per Kategori: ${catSummary || 'Belum ada data'}
- Rasio Tabungan: ${income > 0 ? ((saving/income)*100).toFixed(1) : 0}%

Berikan minimal 5 saran penghematan yang SANGAT KONKRIT dengan:
- Estimasi penghematan bulanan per saran (dalam Rupiah)
- Langkah implementasi yang jelas
- Tips praktis yang bisa langsung diterapkan
- Target tabungan yang realistis
- Strategi darurat fund

Format dengan emoji dan angka spesifik.`,

    predict: `Kamu adalah ahli forecasting keuangan. Buat PREDIKSI KEUANGAN bulan depan dalam bahasa Indonesia berdasarkan:

📊 HISTORI KEUANGAN:
- Pemasukan bulan ini: Rp ${income.toLocaleString('id-ID')}
- Pengeluaran bulan ini: Rp ${expense.toLocaleString('id-ID')}
- Distribusi pengeluaran: ${catSummary || 'Belum ada data'}
- Total transaksi: ${appState.transactions.length}

Buat prediksi yang mencakup:
1. 📈 Estimasi pemasukan bulan depan dengan range (optimis/realistis/pesimis)
2. 💸 Prediksi pengeluaran per kategori
3. 🎯 Target tabungan yang direkomendasikan
4. ⚠️ Risiko finansial yang perlu diwaspadai
5. 📅 Saran perencanaan keuangan 3 bulan ke depan

Sertakan angka spesifik dan persentase.`,

    advice: `Kamu adalah wealth manager dan financial advisor senior. Berikan STRATEGI INVESTASI yang komprehensif dalam bahasa Indonesia berdasarkan:

💼 PROFIL KEUANGAN:
- Penghasilan bersih: Rp ${(income-expense).toLocaleString('id-ID')}/bulan
- Portfolio investasi saat ini: Rp ${invTotal.toLocaleString('id-ID')}
- Return investasi: ${invCapital > 0 ? ((invGain/invCapital)*100).toFixed(1) : 0}%
- Tabungan: Rp ${saving.toLocaleString('id-ID')}
- Target keuangan: ${appState.goals.length} target aktif

Berikan strategi yang mencakup:
1. 💰 Alokasi portofolio ideal (persentase per aset)
2. 📊 Instrumen investasi yang direkomendasikan dengan potensi return
3. 🛡️ Strategi diversifikasi risiko
4. 📈 Proyeksi pertumbuhan aset 1, 3, dan 5 tahun
5. ⚡ Quick wins investasi yang bisa dilakukan sekarang
6. 🎯 Milestone keuangan yang perlu dicapai

Sertakan kalkulasi dan estimasi spesifik.`,
  };

  try {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "claude-sonnet-4-20250514",
        max_tokens: 1000,
        messages: [{ role: "user", content: prompts[type] }],
      }),
    });

    const data = await response.json();
    const text = data.content?.[0]?.text || 'Tidak ada respons dari AI.';

    // Format the AI response nicely
    const formatted = text
      .replace(/\n\n/g, '</p><p>')
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.*?)\*/g, '<em>$1</em>')
      .replace(/^# (.*)/gm, '<h3 style="font-family:Syne,sans-serif;font-size:16px;margin:12px 0 6px">$1</h3>')
      .replace(/^## (.*)/gm, '<h4 style="font-size:14px;color:var(--gold);margin:10px 0 4px">$1</h4>')
      .replace(/^### (.*)/gm, '<h4 style="font-size:13px;margin:8px 0 4px">$1</h4>');

    resultEl.innerHTML = `<div class="ai-message"><p>${formatted}</p></div>`;
    toast('Analisis AI selesai!', 'success');
  } catch (err) {
    resultEl.innerHTML = `<div class="ai-message" style="border-color:var(--red)">
      <p style="color:var(--red)">⚠️ Gagal terhubung ke AI. Pastikan koneksi internet Anda stabil.</p>
      <p style="margin-top:8px;font-size:12px;color:var(--text-muted)">Error: ${err.message}</p>
    </div>`;
    toast('Gagal menghubungi AI', 'error');
  }
}

/* ============================================================
   EXPORT
============================================================ */
function exportExcel() {
  if (!appState.transactions.length) { toast('Tidak ada data untuk diekspor', 'error'); return; }

  const data = [
    ['No', 'Tanggal', 'Deskripsi', 'Tipe', 'Kategori', 'Jumlah (Rp)'],
    ...appState.transactions.map((tx, i) => [
      i + 1, tx.date, tx.desc,
      tx.type === 'income' ? 'Pemasukan' : tx.type === 'expense' ? 'Pengeluaran' : tx.type === 'saving' ? 'Tabungan' : 'Investasi',
      tx.category, tx.amount,
    ]),
  ];

  const ws = XLSX.utils.aoa_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Transaksi');

  // Investments sheet
  if (appState.investments.length) {
    const invData = [
      ['No', 'Nama Aset', 'Tipe', 'Modal (Rp)', 'Nilai Sekarang (Rp)', 'Untung/Rugi (Rp)'],
      ...appState.investments.map((inv, i) => [i+1, inv.name, inv.type, inv.capital, inv.current, (inv.current||0)-(inv.capital||0)]),
    ];
    const ws2 = XLSX.utils.aoa_to_sheet(invData);
    XLSX.utils.book_append_sheet(wb, ws2, 'Investasi');
  }

  XLSX.writeFile(wb, 'RafTrack_Pro_' + today() + '.xlsx');
  toast('Data berhasil diekspor ke Excel!', 'success');
}

function exportCSV() {
  if (!appState.transactions.length) { toast('Tidak ada data untuk diekspor', 'error'); return; }
  const rows = [
    ['Tanggal', 'Deskripsi', 'Tipe', 'Kategori', 'Jumlah'],
    ...appState.transactions.map(tx => [tx.date, tx.desc, tx.type, tx.category, tx.amount]),
  ];
  const csv = rows.map(r => r.join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = 'RafTrack_' + today() + '.csv';
  a.click(); URL.revokeObjectURL(url);
  toast('CSV berhasil diekspor!', 'success');
}

function printReport() {
  window.print();
}

/* ============================================================
   PROFILE & SETTINGS
============================================================ */
function saveProfile() {
  const name = document.getElementById('edit-name').value.trim();
  const email = document.getElementById('edit-email').value.trim();
  if (!name || !email) { toast('Isi semua field', 'error'); return; }
  appState.user.name = name;
  appState.user.email = email;
  save(); populateUserUI();
  toast('Profil berhasil disimpan', 'success');
}

function backupData() {
  const backup = {
    transactions: appState.transactions,
    investments: appState.investments,
    goals: appState.goals,
    user: appState.user,
    exportedAt: new Date().toISOString(),
    version: '2.0',
  };
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = 'RafTrack_Backup_' + today() + '.json';
  a.click(); URL.revokeObjectURL(url);
  toast('Backup berhasil diunduh!', 'success');
}

function restoreData(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (ev) => {
    try {
      const data = JSON.parse(ev.target.result);
      if (!confirm('Restore data akan mengganti semua data saat ini. Lanjutkan?')) return;
      appState.transactions = data.transactions || [];
      appState.investments = data.investments || [];
      appState.goals = data.goals || [];
      save(); renderAll();
      toast('Data berhasil direstore!', 'success');
    } catch {
      toast('File backup tidak valid', 'error');
    }
  };
  reader.readAsText(file);
}

function clearAllData() {
  if (!confirm('PERINGATAN: Semua data akan dihapus permanen. Ketik "HAPUS" untuk konfirmasi.')) return;
  const confirm2 = prompt('Ketik HAPUS untuk konfirmasi:');
  if (confirm2 !== 'HAPUS') { toast('Penghapusan dibatalkan', 'info'); return; }
  appState.transactions = [];
  appState.investments = [];
  appState.goals = [];
  localStorage.removeItem('fintrack_transactions');
  localStorage.removeItem('fintrack_investments');
  localStorage.removeItem('fintrack_goals');
  renderAll(); toast('Semua data telah dihapus', 'info');
}

/* ============================================================
   TOAST NOTIFICATIONS
============================================================ */
function toast(message, type = 'success') {
  if (!document.getElementById('toast-toggle')?.checked && document.getElementById('toast-toggle')) {
    // Only skip if explicitly disabled
  }

  const container = document.getElementById('toast-container');
  const icons = { success: 'fa-check-circle', error: 'fa-times-circle', info: 'fa-info-circle' };
  const id = uid();

  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.id = 'toast-' + id;
  el.innerHTML = `
    <i class="fas ${icons[type]} toast-icon"></i>
    <div><strong>${message}</strong></div>
  `;
  container.appendChild(el);

  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translateX(20px)';
    el.style.transition = 'all 0.3s';
    setTimeout(() => el.remove(), 300);
  }, 3200);
}

/* ============================================================
   INIT
============================================================ */
function init() {
  // Load saved theme
  const savedTheme = localStorage.getItem('fintrack_theme') || 'dark';
  applyTheme(savedTheme);

  // Load data tanpa auto login
load();

// Hapus session login lama
appState.user = null;
localStorage.removeItem('fintrack_user');

  // Set today's date on load
  document.getElementById('current-date-str').textContent =
    new Date().toLocaleDateString('id-ID', { weekday:'long', day:'numeric', month:'long', year:'numeric' });

  // Keyboard shortcut: press Enter on auth forms
  document.getElementById('login-password').addEventListener('keydown', e => {
    if (e.key === 'Enter') handleLogin();
  });
}

// Run on DOM ready
document.addEventListener('DOMContentLoaded', init);

async function handleRegister() {
  const username = document.getElementById("reg-name").value;
  const email = document.getElementById("reg-email").value;
  const password = document.getElementById("reg-password").value;

  try {
    const response = await fetch("http://localhost:5000/register", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        username,
        email,
        password
      })
    });

    const data = await response.json();

    alert(data.message);

    console.log(data);

  } catch (error) {
    console.error(error);
    alert("Server error");
  }
}
async function loadTransactions() {

    try {

        const response = await fetch(
            `http://localhost:5000/transactions/${appState.user.id}`
        );

        const data = await response.json();

        appState.transactions = data;

        renderTransactionList();

        renderDashboard();

    } catch (error) {

        console.log(error);

    }

}

async function deleteTransaction(id) {

    const confirmDelete =
        confirm("Hapus transaksi ini?");

    if (!confirmDelete) return;

    try {

        const response = await fetch(
            `http://localhost:5000/transactions/${id}`,
            {
                method: "DELETE"
            }
        );

        const data = await response.json();

        alert(data.message);

        loadTransactions();

    } catch (error) {

        console.log(error);

        alert("Server error");

    }

}

async function updateTransaction(id) {

    const type =
        document.getElementById("tx-type").value;

    const category =
        document.getElementById("tx-category").value;

    const amount =
        document.getElementById("tx-amount").value;

    const note =
        document.getElementById("tx-note").value;

    try {

        const response = await fetch(
            `http://localhost:5000/transactions/${id}`,
            {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    type,
                    category,
                    amount,
                    note
                })
            }
        );

        const data = await response.json();

        alert(data.message);

        loadTransactions();

    } catch (error) {

        console.log(error);

        alert("Server error");

    }

}

function analyzeFinance() {

    let totalIncome = 0;
    let totalExpense = 0;

    appState.transactions.forEach((tx) => {

        if (tx.type === "income") {
            totalIncome += Number(tx.amount);
        }

        if (tx.type === "expense") {
            totalExpense += Number(tx.amount);
        }

    });

    const balance =
        totalIncome - totalExpense;

    let result = "";

    if (totalExpense > totalIncome) {

        result = `
        ⚠️ Pengeluaran Anda lebih besar dari pemasukan.
        Anda perlu mengurangi pengeluaran.
        `;

    } else if (balance > 5000000) {

        result = `
        🔥 Kondisi keuangan sangat sehat.
        Anda cocok mulai investasi jangka panjang.
        `;

    } else {

        result = `
        👍 Keuangan Anda cukup stabil.
        Tetap kontrol pengeluaran bulanan.
        `;

    }

    document.getElementById(
        "ai-result"
    ).innerHTML = `

        <div class="card"
            style="margin-top:15px">

            <h3>Hasil AI</h3>

            <p style="margin-top:10px">
                ${result}
            </p>

        </div>

    `;

}

async function scanReceipt() {

    const file =
        document.getElementById(
            "receipt-image"
        ).files[0];

    if (!file) {

        alert("Pilih gambar struk dulu");

        return;

    }

    alert("AI sedang membaca struk...");

    const result =
        await Tesseract.recognize(
            file,
            "eng"
        );

    const text =
        result.data.text;

    console.log(text);

    // =========================
    // AMBIL NOMINAL
    // =========================

    const numbers =
        text.match(/\d+/g);

    if (!numbers) {

        alert("Nominal tidak ditemukan");

        return;

    }

    const amounts =
        numbers.map(n => Number(n));

    const biggest =
        Math.max(...amounts);

    // =========================
    // DETEKSI TOKO
    // =========================

    let merchant = "Belanja";

    const lower =
        text.toLowerCase();

    if (lower.includes("indomaret")) {
        merchant = "Indomaret";
    }

    else if (lower.includes("alfamart")) {
        merchant = "Alfamart";
    }

    else if (lower.includes("mixue")) {
        merchant = "Mixue";
    }

    else if (lower.includes("kopi")) {
        merchant = "Kopi";
    }

    // =========================
    // DETEKSI KATEGORI
    // =========================

    let category = "Belanja";

    if (
        lower.includes("makan") ||
        lower.includes("kopi") ||
        lower.includes("mixue")
    ) {

        category = "Makanan";

    }

    // =========================
    // AUTO ISI FORM
    // =========================

    document.getElementById(
        "tx-amount"
    ).value = biggest;

    document.getElementById(
        "tx-note"
    ).value =
        merchant + " (OCR Scan)";

    document.getElementById(
        "tx-category"
    ).value = category;

    document.getElementById(
        "tx-type"
    ).value = "expense";

    alert(
        "AI berhasil membaca struk 🚀"
    );

}