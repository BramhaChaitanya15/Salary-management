const $ = id => document.getElementById(id);
const params = new URLSearchParams(location.search);
const editId = params.get('id');
const today = new Date();
const defaultMonth = params.get('month') || `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
$('date').value = defaultMonth + '-01';

const backLink = document.querySelector('main > p > a');
if (backLink) backLink.href = `index.html?month=${defaultMonth}`;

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

async function init() {
    try {
        const acc = await api('/api/accounts');
        for (const opt of $('paymentMode').options) {
            if (opt.value === 'BOB') opt.textContent = acc.bank1Name || 'Bank 1 (BOB)';
            if (opt.value === 'SBI') opt.textContent = acc.bank2Name || 'Bank 2 (SBI)';
            if (opt.value === 'AIRTEL_UPI') opt.textContent = acc.bank3Name || 'Bank 3 (Airtel UPI)';
        }

        if (!editId) return;
        document.querySelector('h1').textContent = '✏️ Edit Daily Expense';
        document.querySelector('#expenseForm button').textContent = 'Update Expense';

        const [year, month] = defaultMonth.split('-').map(Number);
        const list = await api(`/api/expenses?year=${year}&month=${month}`);
        const item = list.find(x => String(x.id) === String(editId));
        if (!item) throw new Error('Expense not found');
        $('date').value = item.date;
        $('category').value = item.category;
        $('paymentMode').value = item.paymentMode || 'CASH';
        $('description').value = item.description;
        $('amount').value = item.amount;
    } catch (err) {
        message(err.message);
    }
}

$('expenseForm').addEventListener('submit', async ev => {
    ev.preventDefault();
    try {
        const e = {
            date: $('date').value,
            category: $('category').value,
            paymentMode: $('paymentMode').value,
            description: $('description').value.trim(),
            amount: Number($('amount').value)
        };
        if (!e.description || !Number.isFinite(e.amount) || e.amount <= 0)
            throw new Error('Enter a valid expense amount and description');

        const url = editId ? `/api/expenses/${editId}` : '/api/expenses';
        const method = editId ? 'PUT' : 'POST';

        await api(url, {
            method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(e)
        });

        const savedMonth = e.date.slice(0, 7);
        location.href = `index.html?month=${savedMonth}`;
    } catch (err) {
        message(err.message);
    }
});

init();