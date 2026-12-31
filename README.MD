# Ścieżka uruchomienia projektu TypeScript + Web Crypto API (DEV i PROD)

Poniżej masz kompletną, uporządkowaną ścieżkę uruchomienia projektu w `C:\dev\crypto` — z uwzględnieniem `node_modules`, natywnego ESM w przeglądarce (wymagającego `.js` w importach), source map do debugowania w Chrome oraz podziału na tryb **dev** i **produkcję**.

---

## 1. Docelowa struktura katalogów

```text
C:\dev\crypto\
├── node_modules\          # tworzone po npm install (zależność dev: typescript)
├── src\
│   ├── crypto.ts          # logika Web Crypto API (PBKDF2 + AES-GCM)
│   └── main.ts            # obsługa DOM, GET ?ciphertext=..., import z "./crypto.js"
├── dist\                  # generowane przez tsc (nie edytuj ręcznie)
│   ├── crypto.js
│   ├── crypto.js.map
│   ├── main.js
│   └── main.js.map
├── index.html             # <script type="module" src="./dist/main.js"></script>
├── package.json
├── tsconfig.json
└── .gitignore
```

---

## 2. Inicjalizacja projektu i instalacja TypeScript (`node_modules`)

Jeśli startujesz od zera albo porządkujesz istniejący katalog:

```powershell
cd C:\dev\crypto
npm init -y
npm install -D typescript
```

Co się dzieje po tym kroku:
* Powstaje `package.json` oraz `node_modules/` (z kompilatorem `tsc`).
* Do `node_modules/` nie wrzucasz własnego kodu — w `.gitignore` dajesz `node_modules/` i (zazwyczaj) `dist/`.

---

## 3. Kluczowe pliki konfiguracyjne i importy

### `package.json` (skrypty pod dev i build)

```json
{
  "name": "crypto-local",
  "private": true,
  "scripts": {
    "build:dev": "tsc -p tsconfig.dev.json",
    "watch:dev": "tsc -p tsconfig.dev.json --watch",
    "build:prod": "tsc -p tsconfig.json"
  },
  "devDependencies": {
    "typescript": "^5.7.0"
  }
}
```

### `tsconfig.json` (baza / produkcja — bez source map)

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "lib": ["ES2022", "DOM"],
    "rootDir": "src",
    "outDir": "dist",
    "sourceMap": false,
    "inlineSources": false,
    "strict": true,
    "isolatedModules": true,
    "skipLibCheck": true
  },
  "include": ["src"]
}
```

### `tsconfig.dev.json` (dev — pełne mapowanie do `.ts` w Chrome)

```json
{
  "extends": "./tsconfig.json",
  "compilerOptions": {
    "sourceMap": true,
    "inlineSources": true
  }
}
```

### Import w `src/main.ts`
Natywny ESM w przeglądarce wymaga jawnego rozszerzenia `.js` (bo `tsc` nie przepisuje ścieżek automatycznie):

```ts
import { encryptWithPassword, decryptWithPassword } from "./crypto.js";
```

---

## 4. Ścieżka DEV (mapowanie do `.ts` w Chrome DevTools)

W trybie dev potrzebujesz **dwóch rzeczy**: kompilacji z `sourceMap: true` (żeby powstały `*.js.map` i osadzone źródła) oraz serwera HTTP (żeby nie było błędu CORS dla `file://`).

1. **Terminal 1 — kompilacja w trybie watch (z `npx` lub skryptem):**
   ```powershell
   cd C:\dev\crypto
   npx tsc -p tsconfig.dev.json --watch
   ```
   *(albo `npm run watch:dev`)*

2. **Terminal 2 — lokalny serwer HTTP (z katalogu głównego `C:\dev\crypto`, żeby Chrome widział `dist/` i `src/`):**
   ```powershell
   cd C:\dev\crypto
   npx --yes serve . -l 8080
   ```
   Alternatywy bez `npx serve`:
   * `python -m http.server 8080`
   * `php -S 127.0.0.1:8080`

3. **Chrome DevTools:**
   * Otwórz `http://localhost:8080/` (nigdy `file:///...`).
   * `F12` -> **Sources** -> znajdź `src/crypto.ts` i `src/main.ts`, postaw breakpoint.
   * Po zmianie w `.ts` zapisz plik (`tsc --watch` przebuduje `dist/`), a w Chrome zrób `Ctrl+F5` (lub `Ctrl+Shift+R`, jeśli cache trzyma mapy).

---

## 5. Ścieżka PRODUKCJA (bez mapowania źródeł, bezpieczniejszy kontekst)

Na produkcji nie chcesz wystawiać `*.js.map` ani `inlineSources` (niepotrzebnie ujawniasz oryginalny kod źródłowy i strukturę projektu).

1. **Czysta kompilacja produkcyjna:**
   ```powershell
   cd C:\dev\crypto
   rmdir /s /q dist 2>nul
   npx tsc -p tsconfig.json
   ```
   *(albo `npm run build:prod`)*
   Upewnij się, że w `dist/` nie zostały stare pliki `*.map`.

2. **Serwowanie plików:**
   * `crypto.subtle` działa **wyłącznie w bezpiecznym kontekście** — na produkcji musi być **HTTPS** (nie zwykłe `http://` po LAN-ie/internecie).
   * Wystawiasz statycznie `index.html` oraz `dist/` (folderu `src/` i `node_modules/` nie publikujesz na serwerze WWW).
   * Jeśli przesyłasz szyfrogram w URL, zadbaj o **Base64URL** (lub `encodeURIComponent`), żeby `+`, `/` i `=` nie psuły query stringa — pamiętając, że query string trafia do logów i historii.

---

## 6. Szybka checklista „dlaczego coś nie działa”

| Objawy | Przyczyna | Rozwiązanie |
| :--- | :--- | :--- |
| `TS18003: No inputs were found...` | Brak `.ts` w `src/` | Przenieś pliki do `src/` lub popraw `include`/`rootDir` |
| `CORS ... origin 'null'` | Otwarcie przez `file://` | Odpal serwer HTTP (`http://localhost:8080/`) |
| `404 /dist/crypto` | Brak `.js` w imporcie ESM | Zmień na `./crypto.js` i przebuduj `dist/` |
| Brak `.ts` w Sources | Wyłączone source mapy lub cache | Zbuduj `tsconfig.dev.json`, sprawdź ustawienia DevTools, `Ctrl+Shift+R` |