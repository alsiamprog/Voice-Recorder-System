// DOM Elements
const startBtn = document.getElementById('startBtn');
const stopBtn = document.getElementById('stopBtn');
const audioPlayer = document.getElementById('audioPlayer');
const transcript = document.getElementById('transcript');
const LinkBox = document.getElementById('Linkbox');
const status = document.getElementById('status');

// Recorder Variables
let mediaRecorder = null;
let audioChunks = [];
let mediaStream = null;
let audioURL = null;

let isRecording = false;
let recognitionShouldRun = false;
let recognitionStarting = false;
let recognitionRunning = false;
let recognitionRetryTimer = null;

let finalTranscript = '';

// Speech Recognition Support
const SpeechRecognition =
    window.SpeechRecognition ||
    window.webkitSpeechRecognition;

let recognition = null;

// Initialize Speech Recognition
if (SpeechRecognition) {

    recognition = new SpeechRecognition();

    recognition.lang = 'en-US';
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    // Recognition Started
    recognition.onstart = () => {

        recognitionStarting = false;
        recognitionRunning = true;

        console.log('Speech Recognition Started');

        if (isRecording) {
            status.textContent = 'Recording & Listening...';
        }
    };

    // Speech Result
    recognition.onresult = (event) => {

        let interimTranscript = '';

        for (let i = event.resultIndex; i < event.results.length; i++) {

            const result = event.results[i];

            const text = result[0].transcript;

            if (result.isFinal) {

                finalTranscript += text + ' ';

            } else {

                interimTranscript += text;
            }
        }

        transcript.value = finalTranscript + interimTranscript;

        console.log('Recognized Text:', transcript.value);
    };

    // Recognition Error
    recognition.onerror = (event) => {

        console.error('Speech Recognition Error:', event.error);

        recognitionStarting = false;

        const errors = {
            'not-allowed': 'Microphone permission denied for speech recognition.',
            'service-not-allowed': 'Speech recognition service is unavailable.',
            'network': 'Speech recognition network error. Check your internet connection.',
            'no-speech': 'No speech detected. Please speak again.',
            'audio-capture': 'Microphone is not available.',
            'language-not-supported': 'Selected language is not supported.'
        };

        const message =
            errors[event.error] || `Speech Error: ${event.error}`;

        status.textContent = message;

        // Fatal errors should not trigger automatic restart.
        if (
            event.error === 'not-allowed' ||
            event.error === 'service-not-allowed' ||
            event.error === 'language-not-supported' ||
            event.error === 'audio-capture'
        ) {
            recognitionShouldRun = false;
        }
    };

    // Recognition Ended
    recognition.onend = () => {

        recognitionRunning = false;
        recognitionStarting = false;

        console.log('Speech Recognition Ended');

        // Restart recognition if recording is still active.
        if (recognitionShouldRun && isRecording) {

            clearTimeout(recognitionRetryTimer);

            recognitionRetryTimer = setTimeout(() => {

                startSpeechRecognition();

            }, 500);
        }
    };

} else {

    console.warn('Speech Recognition is not supported.');

    status.textContent = 'Speech Recognition is not supported in this browser.';
}


// Start Speech Recognition
function startSpeechRecognition() {

    if (!recognition || !recognitionShouldRun || !isRecording) {
        return;
    }

    if (recognitionRunning || recognitionStarting) {
        return;
    }

    try {

        recognitionStarting = true;

        recognition.start();

        console.log('Starting Speech Recognition...');

    } catch (error) {

        recognitionStarting = false;

        console.error('Recognition Start Error:', error);

        status.textContent = `Speech Recognition Error: ${error.message}`;
    }
}


// Start Recording
startBtn.addEventListener('click', async () => {

    if (isRecording) return;

    try {

        // Check browser support
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            throw new Error('Microphone API is not supported. Use HTTPS.');
        }

        // Request microphone permission
        mediaStream = await navigator.mediaDevices.getUserMedia({
            audio: true
        });

        // Reset previous data
        audioChunks = [];
        finalTranscript = '';
        transcript.value = '';

        LinkBox.innerHTML = '';

        if (audioURL) {
            URL.revokeObjectURL(audioURL);
            audioURL = null;
        }

        audioPlayer.removeAttribute('src');
        audioPlayer.load();

        // Create MediaRecorder
        const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
            ? 'audio/webm;codecs=opus'
            : MediaRecorder.isTypeSupported('audio/webm')
                ? 'audio/webm'
                : '';

        mediaRecorder = mimeType
            ? new MediaRecorder(mediaStream, { mimeType })
            : new MediaRecorder(mediaStream);

        // Recording Data
        mediaRecorder.ondataavailable = (event) => {

            if (event.data && event.data.size > 0) {
                audioChunks.push(event.data);
            }
        };

        // Recording Stopped
        mediaRecorder.onstop = () => {

            if (audioChunks.length > 0) {

                const audioBlob = new Blob(audioChunks, {
                    type: mediaRecorder.mimeType
                });

                audioURL = URL.createObjectURL(audioBlob);

                audioPlayer.src = audioURL;

                const link = document.createElement('a');

                link.href = audioURL;
                link.download = 'recording.webm';
                link.textContent = 'Download Recording';

                LinkBox.appendChild(link);
            }

            // Release microphone
            if (mediaStream) {

                mediaStream.getTracks().forEach(track => {
                    track.stop();
                });

                mediaStream = null;
            }
        };

        // Start Recording
        mediaRecorder.start(1000);

        isRecording = true;

        startBtn.disabled = true;
        stopBtn.disabled = false;

        status.classList.add('recording');

        // Start Speech Recognition
        if (recognition) {

            recognitionShouldRun = true;

            status.textContent = 'Recording & Listening...';

            startSpeechRecognition();

        } else {

            status.textContent = 'Recording... Speech Recognition Unsupported.';
        }

        console.log('Audio Recording Started');

    } catch (error) {

        console.error('Recording Error:', error);

        status.textContent = error.message;

        alert(error.message);

        isRecording = false;

        startBtn.disabled = false;
        stopBtn.disabled = true;

        if (mediaStream) {

            mediaStream.getTracks().forEach(track => {
                track.stop();
            });

            mediaStream = null;
        }
    }
});


// Stop Recording
stopBtn.addEventListener('click', () => {

    if (!isRecording) return;

    isRecording = false;

    // Stop Speech Recognition
    recognitionShouldRun = false;

    clearTimeout(recognitionRetryTimer);

    if (recognition && (recognitionRunning || recognitionStarting)) {

        try {
            recognition.stop();
        } catch (error) {
            console.error('Recognition Stop Error:', error);
        }
    }

    // Stop MediaRecorder
    if (mediaRecorder && mediaRecorder.state !== 'inactive') {
        mediaRecorder.stop();
    }

    // Update UI
    startBtn.disabled = false;
    stopBtn.disabled = true;

    status.textContent = 'Recording Finished.';

    status.classList.remove('recording');

    console.log('Recording Finished');
});