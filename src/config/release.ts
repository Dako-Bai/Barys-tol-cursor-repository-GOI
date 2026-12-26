/**
 * Release & publishing configuration for Barys & Tól.
 * Replace YOUR_USERNAME with your GitHub username after pushing the repository.
 */
export const GITHUB_REPO_URL = 'https://github.com/YOUR_USERNAME/barys-tol-cursor';
export const GITHUB_RELEASES_LATEST_URL = `${GITHUB_REPO_URL}/releases/latest`;
export const GITHUB_ACTIONS_URL = `${GITHUB_REPO_URL}/actions`;
export const WIN_INSTALLER_URL = `${GITHUB_RELEASES_LATEST_URL}`;
export const MAC_INSTALLER_URL = `${GITHUB_RELEASES_LATEST_URL}`;

export const IS_RELEASE_REPO_CONFIGURED = !GITHUB_REPO_URL.includes('YOUR_USERNAME');

export const LIVE_WEB_APP_URL =
  typeof window !== 'undefined'
    ? `${window.location.origin}${window.location.pathname}`
    : 'https://YOUR_USERNAME.github.io/barys-tol-cursor/';

export function buildLaunchGuideMarkdown(): string {
  return `# Barys & Tól Cursor — Іске қосу нұсқаулығы / Launch Guide

Қар барысы мен төрт түлік төлдеріне арналған интерактивті курсор-кейіпкерлер (веб + Windows \`.exe\` + macOS \`.dmg\`).

## 1. GitHub Pages арқылы веб-сайтты қосу (1 минут)
1. Осы жобаны өзіңіздің GitHub репозиторияңызға жүктеңіз (\`main\` тармағы).
2. Репозиторийде **Settings → Pages → Source** бөлімінен **GitHub Actions** таңдаңыз.
3. Бірнеше секундтан кейін сайт \`https://YOUR_USERNAME.github.io/barys-tol-cursor/\` мекенжайында ашылады!

## 2. Windows (\`.exe\`) және macOS (\`.dmg\`) орнатқыштарын жасау
1. GitHub-та **Actions** қойындысын ашыңыз.
2. **Build Desktop Installers** workflow-ын таңдап, **Run workflow** батырмасын басыңыз (телефоннан да болады!).
3. Дайын болған соң **Artifacts** бөлімінен Windows (\`.exe\`) және macOS (\`.dmg\`) файлдарын жүктеп алыңыз.
4. Тұрақты сілтеме алу үшін git tag жасаңыз:
   \`\`\`bash
   git tag v1.0.0
   git push origin v1.0.0
   \`\`\`
   Сол кезде файлдар **Releases** бетіне автоматты түрде тіркеледі.

## 3. Қауіпсіздік ескертуі (Unsigned Community Build)
- **Windows:** SmartScreen шықса → **More info** → **Run anyway**.
- **macOS:** Gatekeeper шықса → **System Settings → Privacy & Security → Open Anyway**.

## 4. Пернелер тіркесімі
- **Windows:** \`Alt + Shift + C\` — курсор қабатын қосу / өшіру.
- **macOS:** \`Cmd + Shift + C\` — курсор қабатын қосу / өшіру.

## 5. Жергілікті іске қосу (Local Dev)
\`\`\`bash
npm install
npm run dev
npm run build
\`\`\`
`;
}
