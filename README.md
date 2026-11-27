# Rodinný plánovač

Rodinná plánovacia aplikácia (PWA) – React + Firebase.
Časť 1: prihlásenie (Google, e-mail, deti menom a PIN kódom) a správa rodiny.

## Prvé zverejnenie

Potrebujete Node.js (LTS) a Firebase CLI (`npm install -g firebase-tools`, potom `firebase login`).

1. Otvorte terminál v tomto priečinku.
2. Nainštalujte knižnice:
   ```
   npm install
   ```
3. Zostavte a zverejnite aplikáciu aj bezpečnostné pravidlá databázy:
   ```
   npm run build
   firebase deploy
   ```
4. Aplikácia beží na adrese https://rodinny-planovac-5eb28.web.app

Prepojenie s Firebase projektom je v súboroch `.env` a `.firebaserc`
(súbory začínajúce bodkou môžu byť v priečinku skryté).

## Ďalšie zverejnenia

```
npm run build
firebase deploy
```

## Na telefóne

Otvorte adresu aplikácie v prehliadači a zvoľte „Pridať na plochu“
(iPhone: Safari → Zdieľať → Pridať na plochu).

## Štruktúra

- `src/screens/` – obrazovky (prihlásenie, založenie rodiny, rodina)
- `src/data.js` – práca s databázou
- `firestore.rules` – bezpečnostné pravidlá (každá rodina vidí iba svoje údaje)
