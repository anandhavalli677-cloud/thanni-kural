# Thanni Kural

Tamil voice-first prototype for preparing a missed water supply complaint in Komarapalayam and directing the resident to the official reporting channel.

Run `docker compose up` from a fresh clone and open http://localhost:3000. The first startup may need internet access to pull the Nginx image. For local development without Docker, run `python3 -m http.server 3000` from this folder.

**Environment variables and API keys:** None. The app does not require a `.env` file or a Wispr API key.

1. Say a street name, such as “கலைவாணி தெரு”. Select a suggestion or open the mic again and say its position. You can also choose from the street list, dictate into the field with Wispr Flow, or enter another street manually.
2. Say the expected day and time. Review the transcript and tap Continue or reopen the mic and say “சரி”. Check or correct either detail before generating the draft.
3. Copy or share the draft. The result links to the official PUNAL complaint form and 1916. The resident submits through PUNAL and can track the report using the grievance ID issued there. [PUNAL FAQ](https://www.punal.tn.gov.in/faq.html)

**Third-party dependencies and risks**

- The Web Speech API requires a compatible browser and microphone permission. Test Tamil in Chrome on the device and connection used for recording. Recognition may use the browser vendor's online service. The app does not store audio. Retry, the street picker and editable text remain available. [Web Speech API compatibility](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition)
- Wispr Flow is an optional device-level dictation fallback. Readback requires an installed Tamil voice.
- PUNAL is an external government service. Its portal uses mobile OTP. Residents can also call 1916. [PUNAL FAQ](https://www.punal.tn.gov.in/faq.html)

The picker contains a sample of local streets from public government directories. Tamil labels and alternate pronunciations support speech matching. [Namakkal district polling-area list](https://cdn.s3waas.gov.in/s3b9228e0962a78b84f3d5d92f4faa000b/uploads/2021/01/2021012197.pdf) · [Election Commission area list](https://voters.eci.gov.in/eroll/2026/s22/sir-draftroll/97/2026-EROLLGEN-S22-97-SIR-DraftRoll-Revision1-TAM-16-WI.pdf#page=1) · [Municipal directory](https://namakkal.nic.in/public-utility-category/municipality/)

Run `node --test` for the complaint flow and simulated street-matching tests. See [DEMO.md](DEMO.md) for the live microphone check.
