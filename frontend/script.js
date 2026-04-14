const video = document.getElementById('webcam');
const canvas = document.getElementById('frameCapture');
const captureBtn = document.getElementById('captureBtn');
const stopBtn = document.getElementById('stopBtn');
const statusEl = document.getElementById('status');
const loadingEl = document.getElementById('loading');
const responseDetailsEl = document.getElementById('responseDetails');
let stream = null;
let isProcessing = false;
// Initialize webcam
async function initializeWebcam() {
    try {
        stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: 'user' }
        });
        video.srcObject = stream;
        showStatus('Webcam ready. Click "Capture & Login" to proceed.', 'info');
        captureBtn.disabled = false;
        stopBtn.disabled = false;
    } catch (error) {
        showStatus('Camera access denied. Please enable camera permissions and refresh the page.', 'error');
        captureBtn.disabled = true;
        stopBtn.disabled = true;
    }
}

window.addEventListener('load', initializeWebcam);

// Capture frame from video
function captureFrame() {
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0);
    return canvas;
}

// Convert to Base64 JPEG
function getBase64Image(canvasElement) {
    return canvasElement.toDataURL('image/jpeg', 0.85);
}

// Send to backend
async function sendToBackend(base64Image) {
    try {
        isProcessing = true;
        loadingEl.style.display = 'flex';
        captureBtn.disabled = true;
        responseDetailsEl.innerHTML = '';
        const payload = {
            image: base64Image,
            timestamp: new Date().toISOString()
        };
        const response = await fetch('http://127.0.0.1:8000/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        const data = await response.json();
        if (response.ok) {
            showStatus('Authentication successful!', 'success');
            showResponseDetails(data);
        } else {
            showStatus('Authentication failed. Please try again.', 'error');
            showResponseDetails(data);
        }
    } catch (error) {
        showStatus(`Error: ${error.message}. Make sure backend is running on /login endpoint.`, 'error');
        showResponseDetails({ error: error.message });
    } finally {
        isProcessing = false;
        loadingEl.style.display = 'none';
        captureBtn.disabled = false;
    }
}
// Capture button click
captureBtn.addEventListener('click', async () => {
    if (isProcessing) return;
    captureFrame();
    const base64Image = getBase64Image(canvas);
    showStatus('Sending authentication request...', 'info');
    await sendToBackend(base64Image);
});
// Stop button click
stopBtn.addEventListener('click', () => {
    if (stream) {
        stream.getTracks().forEach(track => track.stop());
        stream = null;
        video.srcObject = null;
        showStatus('Webcam stopped.', 'warning');
        captureBtn.disabled = true;
        stopBtn.disabled = true;
    }
});
function showStatus(message, type = 'info') {
    statusEl.textContent = message;
    statusEl.className = `status ${type}`;
    statusEl.style.display = 'block';
}
function showResponseDetails(data) {
    responseDetailsEl.innerHTML = `<div class="response-details"><strong>Server Response:</strong>\n${JSON.stringify(data, null, 2)}</div>`;
}
window.addEventListener('beforeunload', () => {
    if (stream) {
        stream.getTracks().forEach(track => track.stop());
    }
});
