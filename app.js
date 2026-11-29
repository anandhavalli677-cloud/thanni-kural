import { applyAnswer, complaint, labels, newReport, questions } from './flow.mjs';

const byId = (id) => document.getElementById(id);
const mic = byId('mic');
const input = byId('transcript');
const status = byId('status');
const form = byId('answer');
const results = byId('result');
const resultStatus = byId('result-status');

let report = newReport();
let activeRecognition;
let audioAttempt = 0;
const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;

function render() {
  const complete = report.step === 'done';
  const reviewing = report.step === 'review';
  form.closest('.card').hidden = complete;
  byId('details').hidden = !reviewing;
  results.hidden = !complete;
  byId('step').textContent = reviewing ? 'சரிபார்ப்பு' : labels[report.step] || '';
  byId('question').textContent = questions[report.step] || '';
  byId('street').textContent = report.street;
  byId('expected').textContent = report.expected;
  byId('complaint').textContent = complaint(report);
  input.placeholder = reviewing ? 'சரி' :
    report.step === 'street' ? 'எ.கா. மேட்டுத் தெரு' : 'எ.கா. இன்று காலை ஒன்பது மணி';

  if (complete) results.querySelector('h2').focus();
}

function stopListening() {
  if (!activeRecognition) return;
  const recording = activeRecognition;
  activeRecognition = undefined;
  recording.abort();
  mic.disabled = false;
  mic.textContent = '🎙 பேசுங்கள்';
}

function advance(value) {
  const next = applyAnswer(report, value);
  if (next === report) {
    status.textContent = report.step === 'review'
      ? 'சரி என்று சொல்லுங்கள் அல்லது மாற்ற வேண்டிய விவரத்தைத் தேர்ந்தெடுங்கள்.'
      : 'ஒரு விவரத்தைச் சொல்லுங்கள் அல்லது உள்ளிடுங்கள்.';
    return;
  }
  stopListening();
  report = next;
  input.value = '';
  audioAttempt = 0;
  status.textContent = '';
  render();
  if (report.step !== 'done') input.focus();
}

function beginRecording() {
  if (!Recognition) {
    status.textContent = 'இந்த உலாவியில் குரல் சேவை இல்லை. கீழே Wispr Flow மூலம் பேசலாம் அல்லது தட்டச்சு செய்யலாம்.';
    input.focus();
    return;
  }

  window.speechSynthesis?.cancel();
  const recording = new Recognition();
  activeRecognition = recording;
  recording.lang = 'ta-IN';
  recording.interimResults = false;
  recording.maxAlternatives = 1;
  mic.disabled = true;
  mic.textContent = 'கேட்கிறது…';
  status.textContent = 'இப்போது பேசுங்கள்.';

  recording.onresult = ({ results: recognitionResults }) => {
    if (activeRecognition !== recording) return;
    const { transcript, confidence } = recognitionResults[0][0];
    input.value = transcript;
    if (confidence > 0 && confidence < 0.55) {
      audioAttempt += 1;
      status.textContent = audioAttempt > 1
        ? 'கேட்ட விவரத்தை கீழே திருத்தி தொடருங்கள்.'
        : 'தெளிவாகக் கேட்கவில்லை. மீண்டும் சொல்லுங்கள் அல்லது விவரத்தைத் திருத்துங்கள்.';
      input.focus();
      return;
    }
    if (report.step === 'review') {
      advance(transcript);
      return;
    }
    status.textContent = 'கேட்ட விவரத்தைச் சரிபார்த்து தொடருங்கள்.';
    input.focus();
  };

  recording.onerror = ({ error }) => {
    if (activeRecognition !== recording) return;
    status.textContent = error === 'not-allowed'
      ? 'மைக்ரோஃபோன் அனுமதி இல்லை. கீழே விவரத்தை உள்ளிடுங்கள்.'
      : 'குரல் கிடைக்கவில்லை. மீண்டும் முயலுங்கள் அல்லது கீழே விவரத்தை உள்ளிடுங்கள்.';
    input.focus();
  };

  recording.onend = () => {
    if (activeRecognition !== recording) return;
    activeRecognition = undefined;
    mic.disabled = false;
    mic.textContent = '🎙 பேசுங்கள்';
    if (status.textContent === 'இப்போது பேசுங்கள்.') {
      status.textContent = 'எதுவும் கேட்கவில்லை. மீண்டும் முயலுங்கள்.';
    }
  };

  try {
    recording.start();
  } catch {
    stopListening();
    status.textContent = 'மைக்ரோஃபோனைத் தொடங்க முடியவில்லை. கீழே விவரத்தை உள்ளிடுங்கள்.';
    input.focus();
  }
}

function readCurrentStep() {
  const speech = window.speechSynthesis;
  const tamil = speech?.getVoices().find(({ lang }) => /^ta(?:-|$)/i.test(lang));
  if (!tamil) {
    status.textContent = 'தமிழ் குரல் இந்தச் சாதனத்தில் கிடைக்கவில்லை. விவரங்கள் திரையில் உள்ளன.';
    return;
  }
  stopListening();
  speech.cancel();
  const text = report.step === 'review'
    ? `தெரு. ${report.street}. எதிர்பார்த்த நேரம். ${report.expected}. ${questions.review}`
    : questions[report.step];
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.voice = tamil;
  utterance.lang = tamil.lang;
  speech.speak(utterance);
}

async function copyComplaint() {
  try {
    await navigator.clipboard.writeText(complaint(report));
    resultStatus.textContent = 'புகார் நகலெடுக்கப்பட்டது.';
  } catch {
    resultStatus.textContent = 'புகார் உரையைத் தேர்ந்தெடுத்து நகலெடுக்கவும்.';
  }
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  advance(input.value);
});
mic.addEventListener('click', beginRecording);
byId('hear').addEventListener('click', readCurrentStep);
byId('edit-street').addEventListener('click', () => advance('தெருவை மாற்று'));
byId('edit-expected').addEventListener('click', () => advance('நேரத்தை மாற்று'));
byId('confirm').addEventListener('click', () => advance('சரி'));
byId('copy').addEventListener('click', copyComplaint);
byId('share').addEventListener('click', async () => {
  if (!navigator.share) {
    await copyComplaint();
    return;
  }
  try {
    await navigator.share({ title: 'தண்ணீர் குரல்', text: complaint(report) });
  } catch (error) {
    if (error.name !== 'AbortError') await copyComplaint();
  }
});
byId('reset').addEventListener('click', () => {
  report = newReport();
  resultStatus.textContent = '';
  render();
  mic.focus();
});
render();
