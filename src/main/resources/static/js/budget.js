const $ = id => document.getElementById(id), money = n => '₹' + Number(n).toLocaleString('en-IN', { maximumFractionDigits: 2 });
const params = new URLSearchParams(location.search);
const today = new Date();
$('month').value = params.get('month') || `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;

const selected = () => {
    const [year, month] = $('month').value.split('-').map(Number);
    return { year, month };
};

async function api(url, options) {
    const r = await fetch(url, options);
    if (r.status === 401) {
        location.href = 'login.html';
        throw new Error('Redirecting to login...');
    }
    if (!r.ok) throw new Error('Request failed: ' + r.status);
    return r.status === 204 ? null : r.json();
}


function message(text) { $('message').textContent = text; }

async function load() {
    try {
        const { year, month } = selected();
        const budget = await api(`/api/budget?year=${year}&month=${month}`);
        for (const k of ['salary', 'rent', 'home', 'savings']) {
            $(k).value = budget[k];
        }
        await loadAllBudgets();
        message('');
    } catch (e) {
        message(e.message);
    }
}

async function loadAllBudgets() {
    const all = await api('/api/budgets');
    $('budgetRows').replaceChildren();
    for (const b of all) {
        const ym = `${b.yearValue}-${String(b.monthValue).padStart(2, '0')}`;
        const tr = document.createElement('tr');
        for (const v of [ym, money(b.salary), money(b.rent), money(b.home), money(b.savings)]) {
            const td = document.createElement('td');
            td.textContent = v;
            tr.append(td);
        }
        const td = document.createElement('td');

        const editBtn = document.createElement('button');
        editBtn.textContent = 'Edit';
        editBtn.style.marginRight = '8px';
        editBtn.addEventListener('click', () => {
            $('month').value = ym;
            load();
        });

        const delBtn = document.createElement('button');
        delBtn.textContent = 'Delete';
        delBtn.addEventListener('click', async () => {
            if (!confirm(`Delete budget for ${ym}?`)) return;
            try {
                await api(`/api/budgets/${b.id}`, { method: 'DELETE' });
                await loadAllBudgets();
                message(`Deleted budget for ${ym}`);
            } catch (err) {
                message(err.message);
            }
        });

        td.append(editBtn, delBtn);
        tr.append(td);
        $('budgetRows').append(tr);
    }
}

$('month').addEventListener('change', load);

$('saveBudget').addEventListener('click', async () => {
    try {
        const b = {};
        for (const k of ['salary', 'rent', 'home', 'savings']) {
            b[k] = Number($(k).value);
            if (!Number.isFinite(b[k]) || b[k] < 0) throw new Error('Enter valid nonnegative amounts');
        }
        const { year, month } = selected();
        await api(`/api/budget?year=${year}&month=${month}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(b)
        });
        await loadAllBudgets();
        message('Monthly budget saved!');
    } catch (e) {
        message(e.message);
    }
});

load();
