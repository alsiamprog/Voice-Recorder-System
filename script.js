let mediaRecorder;

let audioChunks = [];

const startBtn = document.getElementById('startBtn');

const stopBtn = document.getElementById('stopBtn');

const audioPlayer = document.getElementById('audioPlayer');

const transcript = document.getElementById('transcript');

const LinkBox = document.getElementById('Linkbox');

const status = document.getElementById('status');

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

let recognition;

if (SpeechRecognition) {
    recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.continuous = true;
    recognition.interimResults = true;

    recognition.onresult = (event) => {
        let text = '';

        for (let i = 0; i < event.results.length; i++) {
            text += event.results[i][0].transcript + ' ';
        }

        transcript.value = text;
    };
};

startBtn.addEventListener('click', async () => {

    try {
        const stream = await navigator.mediaDevices.getUserMedia({
            audio: true,
        })

        mediaRecorder = new MediaRecorder(stream);

        audioChunks = [];

        mediaRecorder.ondataavailable = (event) => {
            audioChunks.push(event.data);
        }

        mediaRecorder.onstop = (event) => {
            const audioBlob = new Blob(audioChunks, { type: 'audio/webm' });
            const audioURL = URL.createObjectURL(audioBlob);
            audioPlayer.src = audioURL;
            const link = document.createElement('a');
            link.href = audioURL;
            link.download = 'recording.webm';
            link.innerText = 'Download Recording';
            LinkBox.appendChild(link);
        };

        mediaRecorder.start();

        if (recognition) {
            recognition.start();
        }

        startBtn.disabled = true;
        stopBtn.disabled = false;
        status.textContent = 'Recording...';

        status.classList.add('recording');
    } catch (error) {
        alert('Microphone access denied or not available.');

        // console.error('Error accessing microphone:', error);
    }
})

stopBtn.addEventListener('click', () => {
    
    if (mediaRecorder && mediaRecorder.state !== 'inactive') {
        mediaRecorder.stop();
    }

    if (recognition) {
        recognition.stop();
    }

    startBtn.disabled = false;
    stopBtn.disabled = true;
    status.textContent = 'Recording Finished.';
    status.classList.remove('recording');

})
