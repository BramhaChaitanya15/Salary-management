const $ = id => document.getElementById(id), money = n => '₹' + Number(n).toLocaleString('en-IN', { maximumFractionDigits: 2 });

async function api(url, options) {
    const r = await fetch(url, options);
    if (r.status === 401) {
        location.href = 'login.html';
        throw new Error('Redirecting to login...');
    }
    if (!r.ok) {
        const errData = await r.json().catch(() => null);
        throw new Error(errData?.message || 'Request failed: ' + r.status);
    }
    return r.status === 204 ? null : r.json();
}

function message(text) { $('message').textContent = text; }

function updateLabels(b1, b2, b3) {
    $('bank1RowLabel').textContent = b1;
    $('bank2RowLabel').textContent = b2;
    $('bank3RowLabel').textContent = b3;
    $('bank1InputLabel').textContent = b1;
    $('bank2InputLabel').textContent = b2;
    $('bank3InputLabel').textContent = b3;

    for (const sel of [$('fromAccount'), $('toAccount')]) {
        for (const opt of sel.options) {
            if (opt.value === 'BOB') opt.textContent = b1;
            if (opt.value === 'SBI') opt.textContent = b2;
            if (opt.value === 'AIRTEL_UPI') opt.textContent = b3;
        }
    }
}

function draw(data) {
    const b1 = data.bank1Name || 'Bank 1 (BOB)';
    const b2 = data.bank2Name || 'Bank 2 (SBI)';
    const b3 = data.bank3Name || 'Bank 3 (Airtel UPI)';
    updateLabels(b1, b2, b3);

    $('bank1Name').value = b1;
    $('bank2Name').value = b2;
    $('bank3Name').value = b3;

    const cash = Number(data.cash) || 0;
    const bob = Number(data.bob) || 0;
    const sbi = Number(data.sbi) || 0;
    const airtelUpi = Number(data.airtelUpi) || 0;
    const total = cash + bob + sbi + airtelUpi;

    $('cashRow').textContent = money(cash);
    $('bobRow').textContent = money(bob);
    $('sbiRow').textContent = money(sbi);
    $('airtelRow').textContent = money(airtelUpi);
    $('totalRow').textContent = money(total);

    $('cash').value = cash;
    $('bob').value = bob;
    $('sbi').value = sbi;
    $('airtelUpi').value = airtelUpi;
}

async function load() {
    try {
        const data = await api('/api/accounts');
        draw(data);
        message('');
    } catch (e) {
        message(e.message);
    }
}

$('transferForm').addEventListener('submit', async ev => {
    ev.preventDefault();
    try {
        const from = $('fromAccount').value;
        const to = $('toAccount').value;
        const amount = Number($('transferAmount').value);

        if (from === to) throw new Error('Source and destination accounts must be different');
        if (!Number.isFinite(amount) || amount <= 0) throw new Error('Enter a valid transfer amount');

        const updated = await api('/api/accounts/transfer', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ from, to, amount })
        });

        draw(updated);
        $('transferAmount').value = '';
        message('Transfer completed!');
    } catch (e) {
        message(e.message);
    }
});

$('saveAccounts').addEventListener('click', async () => {
    try {
        const payload = {
            bank1Name: $('bank1Name').value.trim() || 'Bank 1 (BOB)',
            bank2Name: $('bank2Name').value.trim() || 'Bank 2 (SBI)',
            bank3Name: $('bank3Name').value.trim() || 'Bank 3 (Airtel UPI)'
        };
        for (const k of ['cash', 'bob', 'sbi', 'airtelUpi']) {
            payload[k] = Number($(k).value);
            if (!Number.isFinite(payload[k]) || payload[k] < 0)
                throw new Error('Enter valid nonnegative amounts');
        }
        const updated = await api('/api/accounts', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        draw(updated);
        message('Account settings updated!');
    } catch (e) {
        message(e.message);
    }
});

load();
