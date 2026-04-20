const video=document.getElementById('webcam');
const canvas=document.getElementById('frameCapture');
const captureBtn=document.getElementById('captureBtn');
const stopBtn=document.getElementById('stopBtn');
const statusEl=document.getElementById('status');
const welcomeOverlay=document.getElementById('welcome-overlay');
const welcomeUid=document.getElementById('welcome-uid');
const webcamPlaceholder=document.getElementById('webcam-placeholder');
const recIndicator=document.getElementById('rec-indicator');
let stream=null;
let isProcessing=false;

const theme=localStorage.getItem('theme')||'dark';
document.documentElement.setAttribute('data-theme',theme);

async function initializeWebcam(){
    try{
        stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user'}});
        video.srcObject=stream;
        video.style.display='block';
        webcamPlaceholder.style.display='none';
        recIndicator.style.display='block';
        showStatus('Webcam ready. Click "Capture & Login" to proceed.','info');
        captureBtn.disabled=false;
        stopBtn.disabled=false;
    }catch(error){
        showStatus('Camera access denied. Please enable camera permissions and refresh.','error');
        captureBtn.disabled=true;
        stopBtn.disabled=true;
    }
}

window.addEventListener('load',initializeWebcam);

function captureFrame(){
    canvas.width=video.videoWidth;
    canvas.height=video.videoHeight;
    const ctx=canvas.getContext('2d');
    ctx.drawImage(video,0,0);
    return canvas;
}

function getBase64Image(canvasElement){
    return canvasElement.toDataURL('image/jpeg',0.85).split(',')[1];
}

async function sendToBackend(base64Image){
    try{
        isProcessing=true;
        captureBtn.disabled=true;
        showStatus('Authenticating...','info');
        const payload={image:base64Image,timestamp:new Date().toISOString()};
        const response=await fetch('http://127.0.0.1:8000/login',{
            method:'POST',
            headers:{'Content-Type':'application/json'},
            body:JSON.stringify(payload)
        });
        const data=await response.json();
        if(response.ok&&data.status==='success'){
            showStatus('Authentication successful!','success');
            // Store uid and name in localStorage
            localStorage.setItem('uid', data.uid);
            localStorage.setItem('name', data.name);
            // Show welcome with name
            welcomeUid.textContent=data.name;
            welcomeOverlay.classList.add('active');
            setTimeout(()=>{
                window.location.href='lobby.html';
            },2000);
        }else{
            showStatus('Authentication failed. Please try again.','error');
        }
    }catch(error){
        showStatus(`Error: ${error.message}. Make sure backend is running.`,'error');
    }finally{
        isProcessing=false;
        captureBtn.disabled=false;
    }
}

captureBtn.addEventListener('click',async()=>{
    if(isProcessing) return;
    captureFrame();
    const base64Image=getBase64Image(canvas);
    await sendToBackend(base64Image);
});

stopBtn.addEventListener('click',()=>{
    if(stream){
        stream.getTracks().forEach(track=>track.stop());
        stream=null;
        video.srcObject=null;
        video.style.display='none';
        webcamPlaceholder.style.display='flex';
        recIndicator.style.display='none';
        showStatus('Webcam stopped.','warning');
        captureBtn.disabled=true;
        stopBtn.disabled=true;
    }
});

function showStatus(message,type='info'){
    statusEl.textContent=message;
    statusEl.className=`status ${type}`;
    statusEl.style.display='block';
}

window.addEventListener('beforeunload',()=>{
    if(stream) stream.getTracks().forEach(track=>track.stop());
});