# Thanni Kural

Tamil voice-first prototype for drafting a missed water supply complaint in Komarapalayam.

Run `docker compose up --build` and open http://localhost:3000. No application keys or environment file are needed. Or run `python3 -m http.server 3000` from this folder for local development.

Use the microphone in a browser with Tamil speech recognition, or dictate into the text field with Wispr Flow. Say a street, then the expected day and time. Review the captured details, confirm and copy or share the complaint. For example, say “மேட்டுத் தெரு”, then “இன்று காலை ஒன்பது மணி”, then “சரி” on the review step. Review and correction are also available with buttons and text input.

Browser speech recognition may require internet access and may send speech to the browser vendor's service. Readback requires an installed Tamil voice. This app does not store audio, collect names or contact the ward office. The prototype prepares a complaint for a resident to send through a channel they choose.

Run `node --test flow.test.mjs` for the complaint flow tests.
