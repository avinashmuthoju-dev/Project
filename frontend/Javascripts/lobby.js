// Read uid from localStorage — no URL params needed
const uid = localStorage.getItem('uid');
const name = localStorage.getItem('name');
if (!uid) window.location.href = 'index.html';

// Show name in welcome text
document.getElementById('welcome-uid').textContent = name || uid;

const savedTheme = localStorage.getItem('theme') || 'dark';
document.documentElement.setAttribute('data-theme', savedTheme);
const themeToggle = document.getElementById('theme-toggle');
themeToggle.textContent = savedTheme === 'dark' ? '🌙 Dark' : '☀️ Light';
themeToggle.addEventListener('click', () => {
    const current = document.documentElement.getAttribute('data-theme');
    const next = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('theme', next);
    themeToggle.textContent = next === 'dark' ? '🌙 Dark' : '☀️ Light';
});

const ws = new WebSocket(`ws://localhost:8000/ws/lobby?uid=${uid}`);
const usersList = document.getElementById('users-list');
const onlineCount = document.getElementById('online-count');
const statusEl = document.getElementById('status');
const challengeOverlay = document.getElementById('challenge-overlay');
const challengerUid = document.getElementById('challenger-uid');
const acceptBtn = document.getElementById('accept-btn');
const declineBtn = document.getElementById('decline-btn');

const avatarColors = ['#7c3aed','#0d9488','#b45309','#be185d','#1d4ed8','#059669','#dc2626','#9333ea'];
let pendingChallenger = null;

function getColor(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) hash = str.charCodeAt(i) + ((hash << 5) - hash);
    return avatarColors[Math.abs(hash) % avatarColors.length];
}

ws.onmessage = (event) => {
    const data = JSON.parse(event.data);

    if (data.type === 'users') {
        const others = data.users.filter(u => u !== uid);
        onlineCount.textContent = `${others.length} Online`;
        usersList.innerHTML = '';
        if (others.length === 0) {
            usersList.innerHTML = `<div class="empty-lobby">No other players online. Share the link with your friends!</div>`;
            return;
        }
        others.forEach(user => {
            const row = document.createElement('div');
            row.className = 'user-row';
            const avatar = document.createElement('div');
            avatar.className = 'avatar';
            avatar.style.background = getColor(user);
            avatar.textContent = user.charAt(0).toUpperCase();
            const info = document.createElement('div');
            info.className = 'user-info';
            info.innerHTML = `<div class="user-uid">${user}</div><div class="user-status"><div class="online-dot"></div>Online</div>`;
            const btn = document.createElement('button');
            btn.className = 'challenge-btn';
            btn.textContent = 'Challenge';
            btn.onclick = () => {
                ws.send(JSON.stringify({ type: 'challenge', to: user }));
                showStatus(`Challenge sent to ${user}!`, 'info');
            };
            row.appendChild(avatar);
            row.appendChild(info);
            row.appendChild(btn);
            usersList.appendChild(row);
        });
    }

    if (data.type === 'challenge_request') {
        pendingChallenger = data.from;
        challengerUid.textContent = data.from;
        challengeOverlay.classList.add('active');
    }

    if (data.type === 'start_game') {
        // uid comes from localStorage on game page — only pass room_id
        window.location.href = `game.html?room=${data.room_id}`;
    }

    if (data.type === 'challenge_declined') {
        showStatus(`${data.by} declined your challenge.`, 'error');
        setTimeout(() => { statusEl.style.display = 'none'; }, 3000);
    }
};

acceptBtn.onclick = () => {
    if (pendingChallenger) {
        ws.send(JSON.stringify({ type: 'accept', from: pendingChallenger }));
        challengeOverlay.classList.remove('active');
        pendingChallenger = null;
    }
};

declineBtn.onclick = () => {
    if (pendingChallenger) {
        ws.send(JSON.stringify({ type: 'decline', from: pendingChallenger }));
        challengeOverlay.classList.remove('active');
        pendingChallenger = null;
    }
};

// Logout — instant, no confirmation
async function logout() {
    try {
        await fetch('http://127.0.0.1:8000/logout', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ uid })
        });
    } catch (e) {}

    localStorage.removeItem('uid');
    localStorage.removeItem('name');

    showStatus('Logged out successfully.', 'success');

    setTimeout(() => {
        window.location.href = 'index.html';
    }, 1500);
}

document.getElementById('logout-btn').addEventListener('click', logout);

// beforeunload — ONLY set offline in MySQL, never clear localStorage
window.addEventListener('beforeunload', () => {
    navigator.sendBeacon('http://127.0.0.1:8000/logout', JSON.stringify({ uid }));
});

function showStatus(message, type = 'info') {
    statusEl.textContent = message;
    statusEl.className = `status ${type}`;
    statusEl.style.display = 'block';
}