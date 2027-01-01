# NordicHealth

Overblik, dosisberegner, kalender, vægt og træning. Alt gemmes lokalt på enheden, og appen virker uden net.

## Læg appen på nettet
1. Settings → General → Danger Zone → Change visibility → **Public** (der ligger ingen personlige data i koden)
2. Settings → Pages → Deploy from a branch → **main** / root → Save
3. Åbn https://muhre93.github.io/NordicHealth/ i Chrome → ⋮ → **Føj til startskærm**

## Slå Google-login til (valgfrit)
Brug et nyt Firebase-projekt, så sundhedsdata holdes adskilt fra de andre apps.
1. https://console.firebase.google.com → Opret projekt
2. Authentication → Sign-in method → slå **Google** til
3. Authentication → Settings → Authorized domains → tilføj `muhre93.github.io`
4. Firestore Database → Create database (region i EU) → fanen **Rules** → indsæt `firestore.rules` → Publish
5. Project settings → Your apps → Web (`</>`) → kopiér `firebaseConfig` ind i `firebase-config.js` som `export default { ... };`

Hver bruger kan kun se sine egne data i appen, men ejeren af Firebase-projektet kan se alles data i konsollen.

## Filer
- `index.html` – selve appen
- `sync.js`, `merge.js` – valgfri synkronisering og fletning mellem enheder
- `animations.js` – de animerede træningsfigurer
- `sw.js` – offline-brug
