const $ = id => document.getElementById(id);

function message(text) { $('message').textContent = text; }

$('showLoginBtn').addEventListener('click', () => {
    $('loginSection').style.display = 'block';
    $('registerSection').style.display = 'none';
    $('showLoginBtn').style.background = '#2563eb';
    $('showRegisterBtn').style.background = '#243247';
    message('');
});

$('showRegisterBtn').addEventListener('click', () => {
    $('loginSection').style.display = 'none';
    $('registerSection').style.display = 'block';
    $('showRegisterBtn').style.background = '#2563eb';
    $('showLoginBtn').style.background = '#243247';
    message('');
});

async function submitAuth(url, payload) {
    const r = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
    });
    if (!r.ok) {
        const err = await r.json().catch(() => null);
        throw new Error(err?.message || 'Authentication failed: ' + r.status);
    }
    location.href = 'index.html';
}

$('loginForm').addEventListener('submit', async ev => {
    ev.preventDefault();
    try {
        await submitAuth('/api/auth/login', {
            username: $('loginUser').value.trim(),
            password: $('loginPass').value
        });
    } catch (e) {
        message(e.message);
    }
});

$('registerForm').addEventListener('submit', async ev => {
    ev.preventDefault();
    try {
        await submitAuth('/api/auth/register', {
            displayName: $('regName').value.trim(),
            username: $('regUser').value.trim(),
            password: $('regPass').value
        });
    } catch (e) {
        message(e.message);
    }
});

// Redirect straight to dashboard if already logged in
fetch('/api/auth/me').then(r => { if (r.ok) location.href = 'index.html'; });
