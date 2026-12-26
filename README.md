# Barys & Tól Cursor

Қар барысы мен төрт түліктің төлдеріне (`Қар барысы`, `Құлын`, `Бота`, `Бұзау`, `Қозы`, `Лақ`, `Қара мысық`) арналған серіппелі физикамен қозғалатын, дыбысты, интерактивті курсор-кейіпкерлер және стиль студиясы.

An interactive animated desktop/web cursor companion studio featuring the snow leopard (`Қар барысы`), traditional Kazakh livestock babies (`Құлын`, `Бота`, `Бұзау`, `Қозы`, `Лақ`), and a classic black cat (`Қара мысық`), driven by damped spring physics and 26 expressive poses.

---

## Мүмкіндіктері / Features

- **26 анимацияланған поза:** 16 негізгі + 10 қосымша (`Сығалау`, `Атылу`, `Жуыну`, `Иіскеу`, `Есінеу`, `Қуану`, `Сілкіну`, `Қол бұлғау`, `Қисаю`, `Қазу`).
- **Серіппелі физика (Spring Physics):** барлық позалар мен ауысулар екі қадамды damped spring арқылы тегіс интерполяцияланады, 5 түйінді иілгіш құйрық пен тербелетін әшекейлер (`Тақия`, `Тұмар`, `Оюлы шарф`, `Қоңырау`).
- **Стиль студиясы:** түс, өрнек, көз өлшемі, қаңқа көрінісі, жылдамдық сырғытпасы (`0.75×–1.5×`) және `0.5× Баяу` режимі.
- **PWA + PNG стикер экспорты:** телефонға/компьютерге орнату (`manifest.webmanifest`), ақ жиекті **512×512 PNG стикер**, JSON стиль экспорты/импорты.
- **Electron Desktop (`.exe` / `.dmg`):** барлық терезелердің үстінде жүретін click-through қабат (`#overlay`), System Tray мәзірі және `Alt+Shift+C` (`Cmd+Shift+C`) пернелер тіркесімі.

---

## 1. GitHub Pages-ке жариялау (1 минут)

1. Жобаны [`Dako-Bai/Barys-tol-cursor-repository-GOI`](https://github.com/Dako-Bai/Barys-tol-cursor-repository-GOI) репозиториясына жүктеңіз (`main` тармағына).
2. Репозиторийде **Settings → Pages → Build and deployment → Source** бөлімінде **GitHub Actions** таңдаңыз.
3. Сайт автоматты түрде [https://dako-bai.github.io/Barys-tol-cursor-repository-GOI/](https://dako-bai.github.io/Barys-tol-cursor-repository-GOI/) мекенжайында жарияланады.
4. `main` тармағына push жасаған сайын `.github/workflows/pages.yml` сайтты автоматты түрде жаңартады!

---

## 2. Windows (`.exe`) және macOS (`.dmg`) орнатқыштарын жасау

Қолмен компьютерде ауыр құралдар орнатудың қажеті жоқ — бәрі GitHub бұлтында автоматты түрде жиналады:

1. Репозиторийде **Actions** қойындысын ашыңыз.
2. Сол жақтан **Build Desktop Installers** workflow-ын таңдаңыз.
3. **Run workflow** батырмасын басыңыз (телефоннан да болады!).
4. Аяқталған соң **Artifacts** бөлімінен жүктеп алыңыз:
   - `barys-tol-windows` → `.exe` (NSIS орнатқыш + Portable нұсқа)
   - `barys-tol-macos` → `.dmg` (Apple Silicon & Intel Universal)

### GitHub Releases-ке автоматты жариялау

Тұрақты жүктеу сілтемесін алу үшін нұсқа тегін жіберіңіз:

```bash
git tag v1.0.0
git push origin v1.0.0
```

Файлдар **Releases** бетіне автоматты түрде тіркеледі.

---

## 3. Қауіпсіздік ескертуі (Unsigned Community Build)

Еркін қауымдастық жинақтарында ақылы цифрлық сертификат болмағандықтан:

- **Windows (SmartScreen):** «Windows protected your PC» шықса → **More info** → **Run anyway**.
- **macOS (Gatekeeper):** «App cannot be opened» шықса → **System Settings → Privacy & Security → Open Anyway**.

---

## 4. Пернелер тіркесімі / Hotkeys

- **Windows / Linux:** `Alt + Shift + C` — курсор қабатын қосу / өшіру.
- **macOS:** `Cmd + Shift + C` — курсор қабатын қосу / өшіру.

---

## 5. Жергілікті іске қосу / Local Development

### Web app (Vite + React)
```bash
npm install
npm run dev      # http://localhost:3000
npm run lint     # tsc --noEmit
npm run build    # dist/
```

### Desktop wrapper (Electron, optional)
```bash
npm run build
node -e "const fs=require('fs'); fs.rmSync('desktop/web',{recursive:true,force:true}); fs.cpSync('dist','desktop/web',{recursive:true});"
cd desktop
npm install
npm start
```

> **Note:** `electron` and `electron-builder` live exclusively inside `desktop/package.json` so the web build and preview container remain fast and lightweight.
