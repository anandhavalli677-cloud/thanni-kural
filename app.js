import { applyAnswer, complaint, labels, newReport, questions } from './flow.mjs';
import { matchStreets } from './street-match.mjs';
import { streets } from './streets.mjs';

const byId = (id) => document.getElementById(id);
const mic = byId('mic');
const input = byId('transcript');
const status = byId('status');
const form = byId('answer');
const results = byId('result');
const resultStatus = byId('result-status');
const directory = byId('street-directory');
const streetSelect = byId('street-select');
const useStreet = byId('use-street');
const matchOptions = byId('street-match-options');
const continueButton = form.querySelector('button');
const choiceWords = ['முதல்', 'இரண்டாவது', 'மூன்றாவது'];
const acceptWords = new Set(['சரி', 'உறுதி', 'confirm', 'yes']);

let report = newReport();
let activeRecognition;
let audioAttempt = 0;
const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;

for (const { name } of streets) streetSelect.add(new Option(name, name));

function streetMatches() {
  return report.step === 'street' ? matchStreets(input.value, streets) : [];
}

function spokenCommand(text) {
  return text.trim().toLowerCase().replace(/[.!?।,]/gu, '');
}

function renderStreetChoices() {
  const matches = streetMatches();
  const buttons = matches.map(({ name }, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'secondary';
    button.textContent = `${index + 1}. ${name}`;
    button.addEventListener('click', () => advance(name));
    return button;
  });
  matchOptions.replaceChildren(...buttons);
  byId('street-matches').hidden = matches.length === 0;
  continueButton.textContent = matches.length ? 'உள்ளிட்ட பெயரைப் பயன்படுத்து' : 'தொடரவும்';
  return matches;
}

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
  directory.hidden = report.step !== 'street';
  input.placeholder = reviewing ? 'சரி' :
    report.step === 'street' ? 'எ.கா. கலைவாணி தெரு' : 'எ.கா. இன்று காலை ஒன்பது மணி';
  renderStreetChoices();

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
  streetSelect.value = '';
  useStreet.disabled = true;
  directory.open = false;
  audioAttempt = 0;
  status.textContent = '';
  render();
  if (report.step !== 'done') input.focus();
}

function useSpokenConfirmation(transcript) {
  const command = spokenCommand(transcript);
  if (report.step === 'review') return false;
  const matches = streetMatches();
  const choice = choiceWords.indexOf(command);
  if (report.step === 'street' && choice >= 0) {
    if (matches[choice]) {
      advance(matches[choice].name);
    } else {
      status.textContent = 'திரையில் உள்ள தெருவைத் தேர்ந்தெடுக்கவும்.';
    }
    return true;
  }
  if (!acceptWords.has(command)) return false;
  if (!input.value.trim()) {
    status.textContent = 'முதலில் கேட்கப்பட்ட விவரத்தைச் சொல்லுங்கள்.';
    return true;
  }
  if (report.step === 'street' && matches.length > 1) {
    status.textContent = 'முதல், இரண்டாவது அல்லது மூன்றாவது என்று சொல்லுங்கள் அல்லது தெருவைத் தேர்ந்தெடுக்கவும்.';
    return true;
  }
  advance(matches[0]?.name ?? input.value);
  return true;
}

function showRecognitionFallback() {
  if (report.step === 'street') directory.open = true;
}

function beginRecording() {
  if (!Recognition) {
    status.textContent = 'இந்த உலாவியில் குரல் சேவை இல்லை. கீழே Wispr Flow மூலம் பேசலாம் அல்லது தட்டச்சு செய்யலாம்.';
    showRecognitionFallback();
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
    if (confidence > 0 && confidence < 0.55) {
      audioAttempt += 1;
      const command = spokenCommand(transcript);
      if (!acceptWords.has(command) && !choiceWords.includes(command)) {
        input.value = transcript;
        renderStreetChoices();
      }
      status.textContent = audioAttempt > 1
        ? 'கேட்ட விவரத்தை கீழே திருத்தி தொடருங்கள்.'
        : 'தெளிவாகக் கேட்கவில்லை. மீண்டும் சொல்லுங்கள் அல்லது விவரத்தைத் திருத்துங்கள்.';
      if (audioAttempt > 1) showRecognitionFallback();
      input.focus();
      return;
    }
    if (report.step === 'review') {
      advance(transcript);
      return;
    }
    if (useSpokenConfirmation(transcript)) return;
    input.value = transcript;
    const matches = renderStreetChoices();
    if (report.step === 'street' && matches.length > 1) {
      status.textContent = 'தெருவைத் தேர்ந்தெடுங்கள். அல்லது மீண்டும் மைக்கைத் திறந்து முதல், இரண்டாவது அல்லது மூன்றாவது என்று சொல்லுங்கள்.';
    } else if (report.step === 'street' && !matches.length) {
      showRecognitionFallback();
      status.textContent = 'பட்டியலில் பொருத்தம் கிடைக்கவில்லை. பெயரைத் திருத்தலாம் அல்லது பட்டியலில் தேர்ந்தெடுக்கலாம்.';
    } else {
      status.textContent = 'கேட்ட விவரத்தைச் சரிபார்த்து தொடருங்கள். அல்லது மீண்டும் மைக்கைத் திறந்து சரி என்று சொல்லுங்கள்.';
    }
    input.focus();
  };

  recording.onerror = ({ error }) => {
    if (activeRecognition !== recording) return;
    status.textContent = error === 'not-allowed'
      ? 'மைக்ரோஃபோன் அனுமதி இல்லை. கீழே விவரத்தை உள்ளிடுங்கள்.'
      : 'குரல் கிடைக்கவில்லை. மீண்டும் முயலுங்கள் அல்லது கீழே விவரத்தை உள்ளிடுங்கள்.';
    showRecognitionFallback();
    input.focus();
  };

  recording.onend = () => {
    if (activeRecognition !== recording) return;
    activeRecognition = undefined;
    mic.disabled = false;
    mic.textContent = '🎙 பேசுங்கள்';
    if (status.textContent === 'இப்போது பேசுங்கள்.') {
      status.textContent = 'எதுவும் கேட்கவில்லை. மீண்டும் முயலுங்கள்.';
      showRecognitionFallback();
    }
  };

  try {
    recording.start();
  } catch {
    stopListening();
    status.textContent = 'மைக்ரோஃபோனைத் தொடங்க முடியவில்லை. கீழே விவரத்தை உள்ளிடுங்கள்.';
    showRecognitionFallback();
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
  const matchText = streetMatches().map(({ name }, index) => `${choiceWords[index]}. ${name}.`);
  const utterance = new SpeechSynthesisUtterance([text, ...matchText].join(' '));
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
input.addEventListener('input', renderStreetChoices);
streetSelect.addEventListener('change', () => { useStreet.disabled = !streetSelect.value; });
useStreet.addEventListener('click', () => advance(streetSelect.value));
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
  directory.open = false;
  resultStatus.textContent = '';
  render();
  mic.focus();
});
render();
