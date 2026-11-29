export const questions = {
  street: 'எந்தத் தெருவில் தண்ணீர் வரவில்லை?',
  expected: 'எந்த நாள், எத்தனை மணிக்குத் தண்ணீர் வர வேண்டியது?',
  review: 'விவரங்கள் சரியா? சரி என்று சொல்லுங்கள். மாற்ற, தெருவை மாற்று அல்லது நேரத்தை மாற்று என்று சொல்லுங்கள்.',
};

export const labels = {
  street: 'தெரு',
  expected: 'எதிர்பார்த்த நாள், நேரம்',
};

export function newReport() {
  return { street: '', expected: '', step: 'street' };
}

export function applyAnswer(report, input) {
  const value = input.trim().replace(/\s+/gu, ' ').slice(0, 180);
  if (!value) return report;

  if (report.step === 'review') {
    const command = value.replace(/[.!?।,]/gu, '').toLowerCase();
    if (/^(சரி|உறுதி|confirm|yes)$/u.test(command)) {
      return { ...report, step: 'done' };
    }
    if (/^(தெருவை மாற்று|தெரு மாற்று|change street)$/u.test(command)) {
      return { ...report, step: 'street' };
    }
    if (/^(நேரத்தை மாற்று|நேரம் மாற்று|change time)$/u.test(command)) {
      return { ...report, step: 'expected' };
    }
    return report;
  }

  if (report.step === 'done') return report;

  const updated = { ...report, [report.step]: value };
  updated.step = updated.street && updated.expected ? 'review' : 'expected';
  return updated;
}

export function complaint(report) {
  if (report.step !== 'done') return '';
  return [
    'பெறுநர்: வார்டு அலுவலகம், குமாரபாளையம்',
    'பொருள்: திட்டமிட்ட குடிநீர் விநியோகம் நடைபெறவில்லை',
    '',
    'வணக்கம்,',
    `தெரு: ${report.street}`,
    `எதிர்பார்த்த நாள், நேரம்: ${report.expected}`,
    'மேற்கண்ட நேரத்தில் எங்கள் தெருவுக்குக் குடிநீர் வரவில்லை. அடுத்த விநியோக நேரத்தைத் தெரிவித்தால் உதவியாக இருக்கும்.',
    '',
    'நன்றி.',
  ].join('\n');
}
