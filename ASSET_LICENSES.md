# Лицензии и происхождение ассетов проекта «Битва Чародеев 3D» (`playgamefree-wizard-war-3d`)

Данный документ фиксирует состав, происхождение и лицензии библиотек, шрифтов, процедурных ассетов и статических файлов проекта.

---

## 1. Сторонние NPM-библиотеки (проверено по `node_modules/*/package.json`)

### Runtime-зависимости
- `react` (`19.3.0`) — **MIT** (`https://react.dev/`)
- `react-dom` (`19.3.0`) — **MIT** (`https://react.dev/`)
- `three` (`0.186.1`) — **MIT** (`https://threejs.org/`) — 3D WebGL-рендерер, геометрии, освещение, частицы
- `lucide-react` (`0.546.0`) — **ISC** (`https://lucide.dev`) — векторные UI-иконки
- `motion` (`12.43.0`) — **MIT** — UI-анимации
- `@google/genai` (`2.28.0`) — **Apache-2.0** (присутствует в `package.json` шаблона, в клиентском коде игры не используется)
- `express` (`4.22.3`), `dotenv` (`17.4.2`) — **MIT** / **BSD-2-Clause** (зависимости окружения в `package.json`, игра полностью статическая на клиенте)

### Инструменты сборки и разработки
- `vite` (`8.3.4`) — **MIT** (`https://vite.dev`)
- `@vitejs/plugin-react` (`6.1.2`) — **MIT**
- `tailwindcss` (`4.3.3`), `@tailwindcss/vite` (`4.3.3`), `autoprefixer` (`10.6.1`) — **MIT**
- `typescript` (`7.0.2`) — **Apache-2.0**
- `tsx` (`4.23.15`), `esbuild` (`0.25.12`) — **MIT**
- `@types/react`, `@types/react-dom`, `@types/three`, `@types/node`, `@types/express` — **MIT**

---

## 2. Игровая графика, 3D-модели и звук (процедурные, без сторонних копирайтных ассетов)

- **3D-сцены, архитектуры, персонажи, оружие и частицы (`src/game/threeBattleScene.ts`, `src/game/threeMeshes.ts`)**:
  Полностью процедурная геометрия и материалы Three.js, созданные программно в коде проекта.
- **2D-графика (`src/game/engine.ts`)**:
  Процедурный рендеринг на HTML5 Canvas 2D без внешних спрайт-листов.
- **Звук и музыка (`src/game/sound.ts`)**:
  100% процедурный синтез через Web Audio API (осцилляторы, шумовые фильтры, пространственное 3D-панорамирование через `StereoPannerNode`), без внешних `.mp3`/`.wav`/`.ogg` сэмплов.

---

## 3. Шрифты (Google Fonts + системный fallback)

Подключаются в `index.html` через `https://fonts.googleapis.com` (Google Fonts — открытые веб-шрифты с лицензией SIL Open Font License 1.1), с безопасным системным fallback в `src/index.css` (`Georgia, 'Times New Roman', serif` и `'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei'` для CJK) при недоступности внешней сети или строгом CSP:
- **Cinzel** — SIL Open Font License 1.1
- **Cormorant Garamond** — SIL Open Font License 1.1
- **UnifrakturMaguntia** — SIL Open Font License 1.1
- **Frank Ruhl Libre** — SIL Open Font License 1.1
- **Noto Sans SC** — SIL Open Font License 1.1 (поддержка упрощённого китайского языка ZH)
- **Noto Serif SC** — SIL Open Font License 1.1 (антиквенный/книжный Fallback для упрощённого китайского языка ZH)

---

## 4. Статические изображения в `public/`

В репозитории присутствуют следующие локальные статические файлы:
- `public/cover-wizard-war-3d.jpg` (~940 КБ) — новая 3D-обложка 16:9, сгенерированная специально для каталога и OpenGraph-превью «Битвы Чародеев 3D» (`src/assets/images/cover_wizard_war_3d_1795199656130.jpg`).
- `public/favicon.ico` (348 840 байт) — иконка проекта
- `public/assets/aistudio/image_43268a65.png` (489 750 байт)
- `public/assets/aistudio/image_54bed30f.png` (433 155 байт)
- `public/assets/aistudio/image_5b022484.png` (2 015 653 байт)
- `public/assets/aistudio/image_6471d466.png` (477 138 байт)
- `public/assets/aistudio/image_af6f8f0d.png` (1 773 758 байт)

> **Примечание по статическим PNG-файлам**: файлы в `public/assets/aistudio/` и `public/favicon.ico` уже находились в исходном шаблоне/проекте и в текущем коде (`src/`) не используются напрямую, поэтому их исходный текст лицензии или промпт в репозитории отсутствует. Перед коммерческим релизом на портале рекомендуется либо подтвердить их происхождение в AI Studio, либо удалить неиспользуемые PNG-файлы из `public/assets/aistudio/`.
