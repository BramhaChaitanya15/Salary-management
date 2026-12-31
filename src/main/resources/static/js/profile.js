const $ = id => document.getElementById(id);
let currentAvatar = '';

async function api(url, options) {
    const r = await fetch(url, options);
    if (r.status === 401) {
        location.href = 'login.html';
        throw new Error('Redirecting to login...');
    }
    if (!r.ok) {
        const err = await r.json().catch(() => null);
        throw new Error(err?.message || 'Request failed: ' + r.status);
    }
    return r.status === 204 ? null : r.json();
}

function message(text) { $('message').textContent = text; }

function renderAvatar(avatarData, fallbackName) {
    const box = $('avatarPreview');
    if (avatarData && avatarData.startsWith('data:image')) {
        box.innerHTML = `<img src="${avatarData}" alt="Profile" style="width:100%; height:100%; object-fit:cover;">`;
    } else {
        box.textContent = (fallbackName || 'U').charAt(0).toUpperCase();
    }
}

async function load() {
    try {
        const me = await api('/api/auth/me');
        $('displayName').value = me.displayName || '';
        $('username').value = me.username || '';
        currentAvatar = me.avatar || '';
        renderAvatar(currentAvatar, me.displayName || me.username);
    } catch (e) {
        message(e.message);
    }
}

// Automatically resize uploaded photo to 200x200 JPEG for fast storage
$('avatarInput').addEventListener('change', ev => {
    const file = ev.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = e => {
        const img = new Image();
        img.onload = () => {
            const canvas = document.createElement('canvas');
            const size = 200;
            canvas.width = size;
            canvas.height = size;
            const ctx = canvas.getContext('2d');

            const minSide = Math.min(img.width, img.height);
            const sx = (img.width - minSide) / 2;
            const sy = (img.height - minSide) / 2;
            ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);

            currentAvatar = canvas.toDataURL('image/jpeg', 0.85);
            renderAvatar(currentAvatar, $('displayName').value);
            message('Photo ready — click "Save Profile Changes" to apply.');
        };
        img.src = e.target.result;
    };
    reader.readAsDataURL(file);
});

$('removeAvatarBtn').addEventListener('click', () => {
    currentAvatar = '';
    $('avatarInput').value = '';
    renderAvatar('', $('displayName').value);
    message('Photo removed — click "Save Profile Changes" to apply.');
});

$('profileForm').addEventListener('submit', async ev => {
    ev.preventDefault();
    try {
        const payload = {
            displayName: $('displayName').value.trim(),
            username: $('username').value.trim(),
            password: $('newPassword').value,
            avatar: currentAvatar
        };
        const updated = await api('/api/auth/profile', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        $('newPassword').value = '';
        renderAvatar(updated.avatar, updated.displayName);
        message('Profile updated successfully!');
    } catch (e) {
        message(e.message);
    }
});

$('deleteAccountBtn').addEventListener('click', async () => {
    if (!confirm('Are you sure you want to permanently delete your account?')) return;
    if (!confirm('This will erase ALL your budgets, expenses, and bank balances forever. Continue?')) return;

    try {
        const r = await fetch('/api/auth/delete-account', { method: 'DELETE' });
        if (!r.ok) throw new Error('Failed to delete account: ' + r.status);
        location.href = 'login.html';
    } catch (e) {
        message(e.message);
    }
});

load();
