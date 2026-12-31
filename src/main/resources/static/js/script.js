const $ = id => document.getElementById(id), money = n => '₹' + Number(n).toLocaleString('en-IN', { maximumFractionDigits: 2 });
let expenses = [], budget = {}, overallStats = { totalIncome: 0, totalExpenditure: 0, overallSavings: 0 }, accounts = {};
const params = new URLSearchParams(location.search);
const today = new Date();
$('month').value = params.get('month') || `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
const selected = () => { let [year, month] = $('month').value.split('-').map(Number); return { year, month } };
let catChartInstance = null, budgetChartInstance = null;

let chartAnimId = null;

function renderCharts(sortedCats, spent, monthlySavings) {
    if (chartAnimId) cancelAnimationFrame(chartAnimId);

    const palette = ['#3b82f6', '#22c55e', '#f59e0b', '#ec4899', '#8b5cf6', '#06b6d4', '#f43f5e', '#84cc16'];
    const duration = 850;
    const startTime = performance.now();

    function frame(now) {
        const rawProgress = Math.min((now - startTime) / duration, 1);
        const ease = 1 - Math.pow(1 - rawProgress, 3); // Smooth cubic ease-out

        // 1. Animated Category-Wise Doughnut Chart
        const catCanvas = $('categoryChart');
        if (catCanvas) {
            const dpr = window.devicePixelRatio || 1;
            const w = catCanvas.parentElement.clientWidth - 32;
            const h = 230;
            catCanvas.width = w * dpr;
            catCanvas.height = h * dpr;
            catCanvas.style.width = w + 'px';
            catCanvas.style.height = h + 'px';

            const ctx = catCanvas.getContext('2d');
            ctx.scale(dpr, dpr);
            ctx.clearRect(0, 0, w, h);

            const cx = w * 0.34, cy = h * 0.5, r = Math.min(cx - 12, cy - 12), innerR = r * 0.56;

            if (!sortedCats.length || spent <= 0) {
                ctx.beginPath();
                ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ease);
                ctx.arc(cx, cy, innerR, -Math.PI / 2 + Math.PI * 2 * ease, -Math.PI / 2, true);
                ctx.fillStyle = '#2b3544';
                ctx.fill();
                ctx.fillStyle = '#94a3b8';
                ctx.font = '600 13px system-ui';
                ctx.textAlign = 'center';
                ctx.fillText('No Expenses', cx, cy + 4);
            } else {
                let startAngle = -Math.PI / 2;
                const totalSweep = Math.PI * 2 * ease;

                sortedCats.forEach(([cat, val], i) => {
                    const slice = (val / spent) * totalSweep;
                    ctx.beginPath();
                    ctx.arc(cx, cy, r, startAngle, startAngle + slice);
                    ctx.arc(cx, cy, innerR, startAngle + slice, startAngle, true);
                    ctx.closePath();
                    ctx.fillStyle = palette[i % palette.length];
                    ctx.fill();
                    startAngle += slice;
                });

                // Center total (counts up alongside sweep)
                ctx.fillStyle = '#f8fafc';
                ctx.font = '700 13px system-ui';
                ctx.textAlign = 'center';
                ctx.fillText(money(Math.round(spent * ease)), cx, cy + 4);

                // Right-side Legend (fades in smoothly)
                ctx.globalAlpha = ease;
                ctx.textAlign = 'left';
                ctx.font = '12px system-ui';
                sortedCats.slice(0, 6).forEach(([cat, val], i) => {
                    const ly = 36 + i * 28;
                    const lx = w * 0.66;
                    ctx.fillStyle = palette[i % palette.length];
                    ctx.fillRect(lx, ly - 9, 10, 10);
                    ctx.fillStyle = '#cbd5e1';
                    const pct = ((val / spent) * 100).toFixed(0);
                    ctx.fillText(`${cat} (${pct}%)`, lx + 16, ly);
                });
                ctx.globalAlpha = 1;
            }
        }

        // 2. Animated Salary Allocation Bar Chart
        const budgetCanvas = $('budgetChart');
        if (budgetCanvas) {
            const dpr = window.devicePixelRatio || 1;
            const w = budgetCanvas.parentElement.clientWidth - 32;
            const h = 230;
            budgetCanvas.width = w * dpr;
            budgetCanvas.height = h * dpr;
            budgetCanvas.style.width = w + 'px';
            budgetCanvas.style.height = h + 'px';

            const ctx = budgetCanvas.getContext('2d');
            ctx.scale(dpr, dpr);
            ctx.clearRect(0, 0, w, h);

            const items = [
                { label: 'Rent', val: Number(budget.rent) || 0, color: '#64748b' },
                { label: 'Home', val: Number(budget.home) || 0, color: '#475569' },
                { label: 'Spent', val: spent, color: '#ef4444' },
                { label: 'Savings', val: Math.max(0, monthlySavings), color: '#22c55e' }
            ];

            const maxVal = Math.max(...items.map(i => i.val), 1);
            const padBottom = 30, padTop = 28, chartH = h - padBottom - padTop;
            const colW = w / items.length;
            const barW = Math.min(44, colW * 0.52);

            items.forEach((item, i) => {
                // Subtle stagger across the 4 bars
                const barProgress = Math.min(Math.max((rawProgress - i * 0.06) / (1 - i * 0.06), 0), 1);
                const barEase = 1 - Math.pow(1 - barProgress, 3);

                const fullH = (item.val / maxVal) * chartH;
                const barH = fullH * barEase;
                const x = i * colW + (colW - barW) / 2;
                const y = h - padBottom - barH;

                ctx.fillStyle = item.color;
                ctx.beginPath();
                ctx.roundRect(x, y, barW, barH, [6, 6, 0, 0]);
                ctx.fill();

                ctx.fillStyle = '#e2e8f0';
                ctx.font = '600 11px system-ui';
                ctx.textAlign = 'center';
                ctx.fillText(money(Math.round(item.val * barEase)), x + barW / 2, y - 6);

                ctx.fillStyle = '#94a3b8';
                ctx.font = '12px system-ui';
                ctx.fillText(item.label, x + barW / 2, h - 10);
            });
        }

        // 3. Animated All-Time Earnings vs Expenditure vs Savings Doughnut Chart
        const vsCanvas = $('overallVsChart');
        if (vsCanvas) {
            const dpr = window.devicePixelRatio || 1;
            const w = vsCanvas.parentElement.clientWidth - 32;
            const h = 230;
            vsCanvas.width = w * dpr;
            vsCanvas.height = h * dpr;
            vsCanvas.style.width = w + 'px';
            vsCanvas.style.height = h + 'px';

            const ctx = vsCanvas.getContext('2d');
            ctx.scale(dpr, dpr);
            ctx.clearRect(0, 0, w, h);

            const cx = w * 0.34, cy = h * 0.5, r = Math.min(cx - 12, cy - 12), innerR = r * 0.56;
            const vsItems = [
                { label: 'Earnings', val: Math.max(0, overallStats.totalIncome), color: '#3b82f6' },
                { label: 'Spent', val: Math.max(0, overallStats.totalExpenditure), color: '#ef4444' },
                { label: 'Savings', val: Math.max(0, overallStats.overallSavings), color: '#22c55e' }
            ];
            const sumAll = vsItems.reduce((s, item) => s + item.val, 0);

            if (sumAll <= 0) {
                ctx.beginPath();
                ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ease);
                ctx.arc(cx, cy, innerR, -Math.PI / 2 + Math.PI * 2 * ease, -Math.PI / 2, true);
                ctx.fillStyle = '#2b3544';
                ctx.fill();
                ctx.fillStyle = '#94a3b8';
                ctx.font = '600 13px system-ui';
                ctx.textAlign = 'center';
                ctx.fillText('No Data', cx, cy + 4);
            } else {
                let startAngle = -Math.PI / 2;
                const totalSweep = Math.PI * 2 * ease;

                vsItems.forEach(item => {
                    if (item.val <= 0) return;
                    const slice = (item.val / sumAll) * totalSweep;
                    ctx.beginPath();
                    ctx.arc(cx, cy, r, startAngle, startAngle + slice);
                    ctx.arc(cx, cy, innerR, startAngle + slice, startAngle, true);
                    ctx.closePath();
                    ctx.fillStyle = item.color;
                    ctx.fill();
                    startAngle += slice;
                });

                // Center label shows All-Time Savings
                ctx.fillStyle = '#22c55e';
                ctx.font = '700 12px system-ui';
                ctx.textAlign = 'center';
                ctx.fillText(money(Math.round(overallStats.overallSavings * ease)), cx, cy + 4);

                // Right-side Legend with exact rupee amounts
                ctx.globalAlpha = ease;
                ctx.textAlign = 'left';
                ctx.font = '11px system-ui';
                vsItems.forEach((item, i) => {
                    const ly = 65 + i * 34;
                    const lx = w * 0.64;
                    ctx.fillStyle = item.color;
                    ctx.fillRect(lx, ly - 9, 10, 10);
                    ctx.fillStyle = '#cbd5e1';
                    ctx.fillText(`${item.label}:`, lx + 15, ly);
                    ctx.fillStyle = '#f8fafc';
                    ctx.font = '600 11px system-ui';
                    ctx.fillText(money(item.val), lx + 15, ly + 13);
                    ctx.font = '11px system-ui';
                });
                ctx.globalAlpha = 1;
            }
        }

        if (rawProgress < 1) {
            chartAnimId = requestAnimationFrame(frame);
        } else {
            chartAnimId = null;
        }
    }

    chartAnimId = requestAnimationFrame(frame);
}

const activeAnimations = new WeakMap();
function animateMoney(el, targetValue, duration = 750) {
    if (!el) return;
    const end = Number(targetValue) || 0;
    const start = Number(el.dataset.val) || 0;
    el.dataset.val = end;

    if (activeAnimations.has(el)) cancelAnimationFrame(activeAnimations.get(el));
    if (start === end) { el.textContent = money(end); return; }

    const startTime = performance.now();
    const step = now => {
        const progress = Math.min((now - startTime) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 4);
        el.textContent = money(Math.round(start + (end - start) * eased));
        if (progress < 1) activeAnimations.set(el, requestAnimationFrame(step));
        else { el.textContent = money(end); activeAnimations.delete(el); }
    };
    activeAnimations.set(el, requestAnimationFrame(step));
}

async function api(url, options) {
    const r = await fetch(url, options);
    if (r.status === 401) {
        location.href = 'login.html';
        throw new Error('Redirecting to login...');
    }
    if (!r.ok) throw new Error('Request failed: ' + r.status);
    return r.status === 204 ? null : r.json();
}

function message(text) { $('message').textContent = text }

function modeLabels() {
    return {
        CASH: 'Cash',
        BOB: accounts.bank1Name || 'Bank 1 (BOB)',
        SBI: accounts.bank2Name || 'Bank 2 (SBI)',
        AIRTEL_UPI: accounts.bank3Name || 'Bank 3 (Airtel UPI)'
    };
}

async function load() {
    try {
        const me = await api('/api/auth/me');
        if ($('userGreeting')) $('userGreeting').textContent = me.displayName || me.username;
        if ($('navAvatar')) {
            if (me.avatar && me.avatar.startsWith('data:image')) {
                $('navAvatar').innerHTML = `<img src="${me.avatar}" alt="Avatar" style="width:100%; height:100%; object-fit:cover;">`;
            } else {
                const initial = (me.displayName || me.username || 'U').charAt(0).toUpperCase();
                $('navAvatar').textContent = initial;
            }
        }


        let { year, month } = selected();
        if ($('addExpenseLink')) $('addExpenseLink').href = `expense.html?month=${$('month').value}`;
        if ($('editBudgetLink')) $('editBudgetLink').href = `budget.html?month=${$('month').value}`;

        budget = await api(`/api/budget?year=${year}&month=${month}`);
        expenses = await api(`/api/expenses?year=${year}&month=${month}`);
        const overall = await api('/api/overall-savings');
        const allBudgets = await api('/api/budgets');
        const totalIncome = allBudgets.reduce((sum, b) => sum + Number(b.salary || 0), 0);
        const totalSavings = Number(overall.overallSavings) || 0;
        const totalExpenditure = Math.max(0, totalIncome - totalSavings);

        overallStats = {
            totalIncome,
            totalExpenditure,
            overallSavings: totalSavings
        };
        overallSavings = Number(overall.overallSavings);
        accounts = await api('/api/accounts');

        draw();
        message('');
    } catch (e) {
        message(e.message);
    }
}

function draw() {
    const labels = modeLabels();
    if ($('thBank1')) $('thBank1').textContent = labels.BOB;
    if ($('thBank2')) $('thBank2').textContent = labels.SBI;
    if ($('thBank3')) $('thBank3').textContent = labels.AIRTEL_UPI;

    if ($('filterMode')) {
        for (const opt of $('filterMode').options) {
            if (opt.value === 'BOB') opt.textContent = labels.BOB;
            if (opt.value === 'SBI') opt.textContent = labels.SBI;
            if (opt.value === 'AIRTEL_UPI') opt.textContent = labels.AIRTEL_UPI;
        }
    }

    const dailyBudget = Number(budget.salary) - Number(budget.rent) - Number(budget.home) - Number(budget.savings);
    const totalPool = Number(budget.salary) - Number(budget.rent) - Number(budget.home);
    const spent = expenses.reduce((sum, e) => sum + Number(e.amount), 0);
    const availableBalance = Math.max(0, dailyBudget - spent);
    const monthlySavings = totalPool - spent;

    animateMoney($('salaryCard'), budget.salary);
    animateMoney($('budgetCard'), dailyBudget);
    animateMoney($('spentCard'), spent);
    animateMoney($('balanceCard'), availableBalance);
    animateMoney($('monthlySavingsCard'), monthlySavings);
    animateMoney($('overallSavingsCard'), overallSavings);
    animateMoney($('projected'), monthlySavings);

    const cash = Number(accounts.cash) || 0;
    const bob = Number(accounts.bob) || 0;
    const sbi = Number(accounts.sbi) || 0;
    const airtel = Number(accounts.airtelUpi) || 0;
    animateMoney($('dashCash'), cash);
    animateMoney($('dashBob'), bob);
    animateMoney($('dashSbi'), sbi);
    animateMoney($('dashAirtel'), airtel);
    animateMoney($('dashTotalFunds'), cash + bob + sbi + airtel);

    const pct = dailyBudget > 0 ? spent / dailyBudget * 100 : spent > 0 ? 100 : 0;
    $('percent').textContent = pct.toFixed(1) + '%';
    $('progress').value = Math.min(100, Math.max(0, pct));

    const dateFilter = $('filterDate') ? $('filterDate').value : '';
    const catFilter = $('filterCategory') ? $('filterCategory').value : 'ALL';
    const modeFilter = $('filterMode') ? $('filterMode').value : 'ALL';

    $('rows').replaceChildren();
    let running = dailyBudget;
    let shownCount = 0;
    let filteredSum = 0;

    for (const e of expenses) {
        running -= Number(e.amount);
        const mode = e.paymentMode || 'CASH';

        if (dateFilter && e.date !== dateFilter) continue;
        if (catFilter !== 'ALL' && e.category !== catFilter) continue;
        if (modeFilter !== 'ALL' && mode !== modeFilter) continue;

        shownCount++;
        filteredSum += Number(e.amount);
        const tr = document.createElement('tr');
        const modeText = labels[mode] || 'Cash';
        for (const v of [e.date, e.category, modeText, e.description, money(e.amount), money(Math.max(0, running))]) {
            const td = document.createElement('td');
            td.textContent = v;
            tr.append(td);
        }
        const td = document.createElement('td');

        const editBtn = document.createElement('button');
        editBtn.textContent = 'Edit';
        editBtn.style.background = '#2563eb';
        editBtn.style.marginRight = '8px';
        editBtn.addEventListener('click', () => {
            location.href = `expense.html?id=${e.id}&month=${$('month').value}`;
        });

        const delBtn = document.createElement('button');
        delBtn.textContent = 'Delete';
        delBtn.addEventListener('click', async () => {
            if (!confirm('Delete this expense?')) return;
            try {
                await api('/api/expenses/' + e.id, { method: 'DELETE' });
                await load();
            } catch (err) {
                message(err.message);
            }
        });

        td.append(editBtn, delBtn);
        tr.append(td);
        $('rows').append(tr);
    }

    if ($('filteredTotalBadge')) {
        $('filteredTotalBadge').textContent = `Filtered Total: ${money(filteredSum)} (${shownCount})`;
    }

    if (shownCount === 0) {
        const tr = document.createElement('tr');
        const td = document.createElement('td');
        td.colSpan = 7;
        td.textContent = 'No matching expenses found.';
        td.style.color = '#94a3b8';
        tr.append(td);
        $('rows').append(tr);
    }

    if ($('categoryRows')) {
        const catTotals = {};
        for (const e of expenses) {
            catTotals[e.category] = (catTotals[e.category] || 0) + Number(e.amount);
        }
        const sortedCats = Object.entries(catTotals).sort((a, b) => b[1] - a[1]);
        $('categoryRows').replaceChildren();

        if (sortedCats.length === 0) {
            const tr = document.createElement('tr');
            const td = document.createElement('td');
            td.colSpan = 3;
            td.textContent = 'No expenses recorded for this month yet.';
            td.style.color = '#94a3b8';
            tr.append(td);
            $('categoryRows').append(tr);
        } else {
            for (const [cat, total] of sortedCats) {
                const share = spent > 0 ? (total / spent) * 100 : 0;
                const tr = document.createElement('tr');

                const tdCat = document.createElement('td');
                tdCat.textContent = cat;

                const tdAmt = document.createElement('td');
                tdAmt.textContent = money(total);
                tdAmt.style.fontWeight = '600';

                const tdShare = document.createElement('td');
                tdShare.innerHTML = `
                    <div style="display:flex; align-items:center; gap:10px;">
                        <progress max="100" value="${share.toFixed(1)}" style="width:120px; margin:0;"></progress>
                        <span>${share.toFixed(1)}%</span>
                    </div>
                `;
                tr.append(tdCat, tdAmt, tdShare);
                $('categoryRows').append(tr);
            }
        }
        renderCharts(sortedCats, spent, monthlySavings);
    }
}

if ($('logoutBtn')) $('logoutBtn').addEventListener('click', async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    location.href = 'login.html';
});

if ($('deleteAccountBtn')) $('deleteAccountBtn').addEventListener('click', async () => {
    if (!confirm('Are you sure you want to permanently delete your account?')) return;
    if (!confirm('This will erase ALL your budgets, expenses, and bank balances forever. Continue?')) return;

    try {
        await api('/api/auth/delete-account', { method: 'DELETE' });
        location.href = 'login.html';
    } catch (e) {
        message(e.message);
    }
});


$('month').addEventListener('change', () => {
    if ($('filterDate')) $('filterDate').value = '';
    load();
});

if ($('filterDate')) $('filterDate').addEventListener('change', draw);
if ($('filterCategory')) $('filterCategory').addEventListener('change', draw);
if ($('filterMode')) $('filterMode').addEventListener('change', draw);

if ($('resetFilters')) $('resetFilters').addEventListener('click', () => {
    if ($('filterDate')) $('filterDate').value = '';
    if ($('filterCategory')) $('filterCategory').value = 'ALL';
    if ($('filterMode')) $('filterMode').value = 'ALL';
    draw();
});

if ($('exportCsv')) $('exportCsv').addEventListener('click', () => {
    const labels = modeLabels();
    const dateFilter = $('filterDate') ? $('filterDate').value : '';
    const catFilter = $('filterCategory') ? $('filterCategory').value : 'ALL';
    const modeFilter = $('filterMode') ? $('filterMode').value : 'ALL';

    const filtered = expenses.filter(e => {
        const mode = e.paymentMode || 'CASH';
        if (dateFilter && e.date !== dateFilter) return false;
        if (catFilter !== 'ALL' && e.category !== catFilter) return false;
        if (modeFilter !== 'ALL' && mode !== modeFilter) return false;
        return true;
    });

    if (filtered.length === 0) {
        message('No expenses to export for the current filter');
        return;
    }

    const esc = val => '"' + String(val ?? '').replace(/"/g, '""') + '"';
    const rows = [
        ['Date', 'Category', 'Paid From', 'Description', 'Amount'],
        ...filtered.map(e => [
            e.date,
            e.category,
            labels[e.paymentMode || 'CASH'] || 'Cash',
            e.description,
            Number(e.amount).toFixed(2)
        ])
    ];

    const csv = rows.map(r => r.map(esc).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'expenses-' + (dateFilter || $('month').value) + '.csv';
    a.click();
    URL.revokeObjectURL(url);
    message('Exported ' + filtered.length + ' expense(s) to CSV');
});

load();
