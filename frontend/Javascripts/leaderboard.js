// Read uid from localStorage — redirect if not logged in
const uid = localStorage.getItem('uid');
const name = localStorage.getItem('name');
if (!uid) window.location.href = 'index.html';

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

const ws = new WebSocket('ws://localhost:8000/ws/leaderboard');
const list = document.getElementById('leaderboard-list');
const playerCount = document.getElementById('player-count');
const statusEl = document.getElementById('status');

const avatarColors = ['#7c3aed','#0d9488','#b45309','#be185d','#1d4ed8','#059669','#dc2626','#9333ea'];

function getColor(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) hash = str.charCodeAt(i) + ((hash << 5) - hash);
    return avatarColors[Math.abs(hash) % avatarColors.length];
}

ws.onopen = () => {
    statusEl.className = 'status info';
    statusEl.style.display = 'block';
    statusEl.textContent = 'Connecting to leaderboard...';
};

ws.onmessage = (event) => {
    const data = JSON.parse(event.data);
    if (data.type === 'leaderboard') {
        statusEl.style.display = 'none';
        playerCount.textContent = `${data.data.length} Players`;
        list.innerHTML = '';
        data.data.forEach((player, index) => {
            const rank = index + 1;
            let rowClass = 'lb-row';
            let rankClass = 'rank other';
            let badgeClass = 'elo-badge';
            let medalSVG = '';
            if (rank === 1) {
                rowClass += ' gold'; rankClass = 'rank gold'; badgeClass += ' gold';
                medalSVG = `<svg width="42" height="34" viewBox="0 0 24 16" fill="none"><path d="M2 14h20M2 14L5 4l5 5 4-8 4 8 5-5-3 10H2z" stroke="#facc15" stroke-width="1.8" stroke-linejoin="round" fill="rgba(250,204,21,0.2)"/></svg>`;
            } else if (rank === 2) {
                rowClass += ' silver'; rankClass = 'rank silver'; badgeClass += ' silver';
                medalSVG = `<svg width="38" height="38" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="10" stroke="#9ca3af" stroke-width="1.8" fill="rgba(156,163,175,0.2)"/><path d="M9 8l3 3 3-3" stroke="#9ca3af" stroke-width="1.8" stroke-linecap="round"/><circle cx="12" cy="15" r="1.5" fill="#9ca3af"/></svg>`;
            } else if (rank === 3) {
                rowClass += ' bronze'; rankClass = 'rank bronze'; badgeClass += ' bronze';
                medalSVG = `<svg width="38" height="38" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="10" stroke="#b45309" stroke-width="1.8" fill="rgba(180,83,9,0.2)"/><path d="M8 12c0-2.2 1.8-4 4-4s4 1.8 4 4-1.8 4-4 4" stroke="#b45309" stroke-width="1.8" stroke-linecap="round"/><circle cx="12" cy="8" r="1" fill="#b45309"/></svg>`;
            }
            const row = document.createElement('div');
            row.className = rowClass;
            row.innerHTML = `
                <div class="rank-wrap">
                    ${medalSVG}
                    <div class="${rankClass}">${rank}</div>
                </div>
                <div class="avatar" style="background:${getColor(player.uid)};">${player.uid.charAt(0).toUpperCase()}</div>
                <div class="user-info">
                    <div class="player-name">${player.name}</div>
                    <div class="player-uid-sm">${player.uid}</div>
                </div>
                <div class="${badgeClass}">${player.elo_rating}</div>
            `;
            list.appendChild(row);
        });
    }
};

ws.onerror = () => {
    statusEl.className = 'status error';
    statusEl.style.display = 'block';
    statusEl.textContent = 'Failed to connect to leaderboard.';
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

    statusEl.className = 'status success';
    statusEl.style.display = 'block';
    statusEl.textContent = 'Logged out successfully.';

    setTimeout(() => {
        window.location.href = 'index.html';
    }, 1500);
}

document.getElementById('logout-btn').addEventListener('click', logout);

// beforeunload — ONLY set offline in MySQL, never clear localStorage
window.addEventListener('beforeunload', () => {
    navigator.sendBeacon('http://127.0.0.1:8000/logout', JSON.stringify({ uid }));
});