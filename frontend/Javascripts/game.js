const params = new URLSearchParams(window.location.search);
const room = params.get('room');
const uid = params.get('uid');
if (!room || !uid) window.location.href = 'lobby.html';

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

const ws = new WebSocket(`ws://localhost:8000/ws/game/${room}?uid=${uid}`);
const boardDiv = document.getElementById('board');
const turnIndicator = document.getElementById('turn-indicator');
const resultOverlay = document.getElementById('result-overlay');
const resultIcon = document.getElementById('result-icon');
const resultTitle = document.getElementById('result-title');
const resultMessage = document.getElementById('result-message');
const rematchBtn = document.getElementById('rematch-btn');
const leaderboardBtn = document.getElementById('leaderboard-btn');

let symbol = '';
let myTurn = false;
let players = [];
let gameEnded = false;
let rematchRequested = false;
let countdownInterval = null;

const winMessages = {
    win: ["Dominant performance!", "You crushed it!", "Flawless victory!"],
    lose: ["Better luck next time.", "Revenge awaits!", "Train harder, come back stronger."],
    draw: ["Evenly matched!", "Nobody wins today.", "Great minds think alike."],
    disconnect: ["Opponent fled the battle. Victory is yours!"]
};

function randomMsg(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
}

for (let i = 0; i < 9; i++) {
    const cell = document.createElement('div');
    cell.className = 'cell';
    cell.dataset.index = i;
    cell.onclick = () => {
        if (!myTurn) return;
        if (cell.classList.contains('taken')) return;
        ws.send(JSON.stringify({ type: 'move', index: i }));
    };
    boardDiv.appendChild(cell);
}

ws.onmessage = (event) => {
    const data = JSON.parse(event.data);

    if (data.type === 'init') {
        symbol = data.symbol;
        players = data.players || [];
        document.getElementById('player-x-uid').textContent = players[0] || 'Player X';
        document.getElementById('player-o-uid').textContent = players[1] || 'Player O';
        renderBoard(data.board, data.turn);
    }

    if (data.type === 'update') {
        renderBoard(data.board, data.turn);
        if (data.result) {
            gameEnded = true;
            showResult(data.result);
        }
    }

    if (data.type === 'game_over') {
        gameEnded = true;
        showDisconnectResult();
    }

    // Opponent clicked Rematch — show them the dialog too
    if (data.type === 'rematch_request') {
        resultOverlay.classList.add('active');
        resultIcon.textContent = '⚡';
        resultTitle.className = 'result-title';
        resultTitle.style.color = 'var(--accent-light)';
        resultTitle.textContent = 'Rematch?';
        resultMessage.textContent = 'Opponent wants a rematch!';
        rematchBtn.textContent = 'Accept';
        rematchBtn.disabled = false;
        rematchBtn.style.display = 'inline-block';
        leaderboardBtn.textContent = 'Decline';
        startCountdown();
    }

    if (data.type === 'rematch_timeout') {
        clearCountdown();
        resultMessage.textContent = 'Rematch offer expired. Heading to leaderboard...';
        rematchBtn.style.display = 'none';
        setTimeout(() => { window.location.href = 'leaderboard.html'; }, 2000);
    }

    if (data.type === 'rematch_declined') {
        clearCountdown();
        resultMessage.textContent = 'Opponent declined the rematch.';
        rematchBtn.style.display = 'none';
        leaderboardBtn.textContent = 'Leaderboard';
    }

    if (data.type === 'opponent_left_rematch') {
        clearCountdown();
        resultMessage.textContent = 'Opponent left. Heading to leaderboard...';
        rematchBtn.style.display = 'none';
        setTimeout(() => { window.location.href = 'leaderboard.html'; }, 2000);
    }

    if (data.type === 'rematch_start') {
        clearCountdown();
        window.location.href = `game.html?room=${data.room_id}&uid=${uid}`;
    }
};

function renderBoard(board, turn) {
    const cells = boardDiv.children;
    myTurn = (turn === uid);

    if (!gameEnded) {
        turnIndicator.textContent = myTurn ? 'Your Turn' : "Opponent's Turn";
    }

    const xBox = document.getElementById('player-x-box');
    const oBox = document.getElementById('player-o-box');
    xBox.classList.remove('your-turn');
    oBox.classList.remove('your-turn');
    if (myTurn && symbol === 'X') xBox.classList.add('your-turn');
    if (myTurn && symbol === 'O') oBox.classList.add('your-turn');

    for (let i = 0; i < 9; i++) {
        cells[i].textContent = board[i];
        cells[i].className = 'cell';
        if (board[i] === 'X') cells[i].classList.add('taken', 'x');
        else if (board[i] === 'O') cells[i].classList.add('taken', 'o');
    }
}

function showResult(result) {
    resultOverlay.classList.add('active');
    rematchBtn.textContent = 'Rematch';
    rematchBtn.disabled = false;
    rematchBtn.style.display = 'inline-block';
    leaderboardBtn.textContent = 'Leaderboard';

    if (result === 'draw') {
        resultIcon.textContent = '🤝';
        resultTitle.className = 'result-title draw';
        resultTitle.textContent = "It's a Draw!";
        resultMessage.textContent = randomMsg(winMessages.draw);
    } else if (result === symbol) {
        resultIcon.textContent = '🏆';
        resultTitle.className = 'result-title win';
        resultTitle.textContent = 'You Win!';
        resultMessage.textContent = randomMsg(winMessages.win);
    } else {
        resultIcon.textContent = '😔';
        resultTitle.className = 'result-title lose';
        resultTitle.textContent = 'You Lose!';
        resultMessage.textContent = randomMsg(winMessages.lose);
    }
}

function showDisconnectResult() {
    resultOverlay.classList.add('active');
    resultIcon.textContent = '🏆';
    resultTitle.className = 'result-title win';
    resultTitle.textContent = 'You Win!';
    resultMessage.textContent = randomMsg(winMessages.disconnect);
    rematchBtn.style.display = 'none';
    leaderboardBtn.textContent = 'Leaderboard';
}

function startCountdown() {
    let seconds = 5;
    const originalMsg = resultMessage.textContent;
    resultMessage.textContent = `${originalMsg} (${seconds}s)`;
    countdownInterval = setInterval(() => {
        seconds--;
        if (seconds <= 0) {
            clearCountdown();
        } else {
            resultMessage.textContent = `${originalMsg} (${seconds}s)`;
        }
    }, 1000);
}

function clearCountdown() {
    if (countdownInterval) {
        clearInterval(countdownInterval);
        countdownInterval = null;
    }
}

rematchBtn.onclick = () => {
    if (!gameEnded) return;
    if (rematchRequested) return;
    rematchRequested = true;
    ws.send(JSON.stringify({ type: 'rematch_request' }));
    rematchBtn.textContent = 'Waiting...';
    rematchBtn.disabled = true;
};

leaderboardBtn.onclick = () => {
    clearCountdown();
    if (gameEnded && !rematchRequested) {
        ws.send(JSON.stringify({ type: 'rematch_decline' }));
    }
    setTimeout(() => { window.location.href = 'leaderboard.html'; }, 300);
};

window.addEventListener('beforeunload', () => {
    clearCountdown();
});
