# Концепт-лист и библиотека 3D-промптов: «Нижние казематы и лабиринт Цитадели Печати»

> **Назначение документа**: Готовый производственный справочник текстовых промптов для первой сюжетно-боевой локации **Королевства Аурелия** — многоуровневых **Нижних казематов и лабиринта Цитадели Печати** (перед выходом через Северные врата в свободную **Долину Росстани**).  
> **Визуальный формат**: Полностью повторяет структуру референс-листа:  
> - **Левая половина (`Раздел I`)** — 2D концепт-лист локации в изометрическом разрезе без потолка (cutaway diorama) + 4 нижние мини-панели + карта русских выносок.  
> - **Правая половина (`Раздел II`)** — 44 изолированных 3D-объекта на ровном тёмно-угольном фоне (`#181a1f`), разбитых на **5 категорий** для Blender, Meshy, Tripo3D, Rodin и Three.js.

---

## 0. Единый стиль-токен (Style Anchor) и Негативные промпты

Чтобы все 2D-арты и 3D-модели выглядели как части одной игры в духе мрачного средневекового реализма (*The Witcher 3 / Gothic / Oblivion*), добавляйте базовый стиль-токен или сверяйтесь с ним при генерации.

### Базовый стиль-токен для 2D-концептов (Style Anchor — 2D)
```text
dark gritty medieval fantasy RPG environment concept art, realistic weathered masonry and forged iron, muted slate stone, damp moss, flickering amber torchlight contrasting with cold teal dungeon mist and royal violet-gold sanctum glow, sharp architectural readability, tactile PBR surface detail, atmospheric depth, Unreal Engine 5 / Blender Cycles render aesthetic
```

### Базовый шаблон-обёртка для 3D-объектов (Studio Wrapper — 3D)
> Используйте этот «хвост» для каждого отдельного объекта из Раздела II при генерации 2D-референса под Image-to-3D или прямого Text-to-3D:
```text
isolated single 3D game asset centered on solid flat dark charcoal #181a1f studio background, three-quarter isometric view, neutral soft studio rim lighting, realistic dark medieval fantasy PBR materials, crisp silhouette, clean quad topology look, Blender Cycles viewport render, no floor plane, no shadows cast on background, no text, no watermark
```

### Единый негативный промпт (Negative Prompt)
```text
cartoon, stylized mobile game, Warcraft proportions, bright neon sci-fi, plastic textures, low-poly flat shading, blurry, grainy noise, cluttered background, grass horizon on studio renders, multiple disconnected props, floating text, UI overlays, watermark, signature, overexposed white bloom
```

---

## Архитектурная прогрессия локации (карта цветовых зон Цитадели Печати)

Перед генерацией важно учитывать реальную геометрию и перепады высот замка, чтобы диорама и 3D-объекты совпадали по духу:
1. **Пещерная темница (`sw_cavern`) → Треугольный тамбур (`sw_triangle`)** — точка пробуждения, сырой колотый сланец (`#26242b`), тусклый янтарь упавшего факела, тело павшего капитана Ордена с половинкой медной печати.
2. **Дуговой спиральный коридор 255° (`west_spiral`) и Тайный Ромбовидный склеп (`west_diamond_vault`)** — изогнутая каменная кладка, скрытая за потайным кирпичом-рычагом.
3. **Гексагональная ротонда с окулюсом (`nw_hex_rotunda`)** — холодный бирюзовый свет сверху (`#2dd4bf`), балкон `+4.5 м` с двумя пандусами и проломы с гробницами.
4. **Южная серпантина и Глубокая крипт-яма (`-3.8 м`) + Центральный двухуровневый двор (`-4.5 м` яма / `+4.2 м` смотровой балкон)** — многоуровневые схватки, цепи, каменные балюстрады и Древний Алтарь.
5. **Диагональная галерея 40° → Северо-восточная башня → Тронный Неф и Семиугольная апсида (`+3.5 м`) → Северные врата** — янтарно-фиолетовый свет (`#fb923c` / `#c084fc`), тронный подиум Босса Цитадели и массивная железная решётка выхода в Аурелию.

> **Космологическая привязка («Битва Чародеев»):** С архитектурной точки зрения вся Цитадель Печати — не просто старая крепость, а древний **узел-якорь Первого Архитектора (Велариса)**, сдерживающий Разлом и скрывающий в Тронном Нефе первый **Осколок Сердца Мира**.

---

# РАЗДЕЛ I. Мастер-промпты 2D концепт-листа (Левая половина и композиция листа)

## Промпт №1. Весь концепт-лист целиком (`16:9` Split Reference Sheet)
Используйте, если хотите сразу получить единую презентационную страницу формата **«Слева диорама + 4 панели / Справа сетка 3D-моделей Blender»** (для питч-дека или арт-дирекшена).

```text
Wide 16:9 game development production concept sheet split cleanly into two vertical halves on a dark obsidian #121418 UI backdrop. LEFT HALF (55% width): ultra-detailed isometric cutaway 3D diorama (no roof/ceiling) of a vast dark medieval underground castle dungeon and multi-level fortress keep ("Citadel of the Seal") in the realistic gritty style of The Witcher 3 and Gothic. Show clear interconnected chambers with height elevation: a damp jagged cave awakening chamber in the bottom-left with a fallen knight beside a sputtering torch, leading through a triangular vestibule into a sweeping 255-degree curved spiral corridor, a hexagonal oculus rotunda glowing with cold teal skylight and +4.5m stone balconies, a split-level central courtyard with a -4.5m sunken battle pit and stone staircases, and a grand raised +3.5m purple-gold Royal Throne Hall on the right ending at heavy iron Northern portcullis gates. Across the bottom of the left half, place 4 clean rectangular horizontal inset preview panels separated by thin dark borders: (1) alternate reverse angle from the throne terrace, (2) pitch-dark torchlight and blue pit-mist mood lighting, (3) desaturated overhead tactical navigation diagram with glowing cyan player routes and red combat zones, (4) atmospheric close-up of the cave-to-triangle dungeon archway entrance. RIGHT HALF (45% width): clean grid showcase of isolated game-ready 3D assets on a flat dark charcoal #181a1f studio background arranged in 5 neat horizontal rows separated by subtle thin horizontal divider lines: Row 1 modular stone dungeon walls, spiral arc wall, rotunda column, staircase, balustrade, portcullis; Row 2 oak torture table, barrels, crates, sacks, weapon rack, iron cage, brazier; Row 3 open stone sarcophagus, collapsed rubble breach, suspended chain bridge, wall shackles, chandelier, drainage grate; Row 4 hooded stone statue, subterranean roots, glowing cave mushrooms, torn crimson-gold banner, floor candelabra, rune monolith; Row 5 explosive red-rimmed powder barrel, wooden cover cluster, clay urn, wooden ladder, iron-bound door, hidden wall brick lever, locked chest, fallen soldier prop. Sharp Blender Cycles render clarity, cohesive dark medieval fantasy realism, clean composition, no garbled unreadable text. --ar 16:9
```
**Пояснение (RU)**: Этот мастер-промпт собирает всю презентационную доску целиком. Поскольку нейросети иногда путают мелкую кириллицу, надписи и выноски лучше выключить в генерации и наложить поверх готового изображения в Figma/Photoshop по списку из раздела **«Выноски на русском»** ниже.

---

## Промпт №2. Главная изометрическая диорама в разрезе (`КОНЦЕПТ ЛОКАЦИИ`)
Генерирует **только крупную левую диораму** в максимальном разрешении — чтобы были видны ямы, лестницы, рычаги, гробы и перепады высот.

```text
Ultra-detailed 3/4 isometric cutaway 3D diorama (ceilings removed) of an ancient dark medieval fantasy fortress dungeon and labyrinth ("Citadel of the Seal"), realistic gritty RPG aesthetic like The Witcher 3, Oblivion, and Gothic. Entire structure floats cleanly on a dark slate #111317 background with subtle northern compass arrow in top-left corner. Clear progression of interconnected multi-shape stone zones: bottom-left damp rough cavern chamber with glowing mushrooms and a fallen armored captain beside a broken torch; triangular stone vestibule with heavy gothic arch; sweeping 255-degree curved stone spiral hall wrapping a hidden diamond crypt vault; northwest hexagonal rotunda bathed in cold teal overhead oculus light with an elevated +4.5m stone balcony and twin stone ramps; central split-level courtyard featuring a deep -4.5m sunken octagonal battle pit surrounded by iron braziers, stone stairways, and an elevated overlook balcony with carved stone balustrades; diagonal 40-degree gallery leading to a grand east Royal Throne Nave and heptagonal apse with +3.5m raised throne dais, tattered crimson-and-gold Aurelian banners, tall candle chandeliers, and warm violet-amber lighting; heavy iron portcullis gatehouse at the top edge. Rich damp stone masonry, scattered stone sarcophagi with ajar lids, wooden crates, explosive barrels, iron cages, flickering orange firelight against cold cavern blues. Sharp architectural silhouette, high contrast, Unreal Engine 5 / Blender Cycles cinematic diorama render, no text, no UI labels. --ar 4:3
```
**Пояснение (RU)**: В промпте строго выдержана реальная связность нашего замка: пещера → треугольник → спираль 255° вокруг ромба → гексагональная ротонда → яма `-4.5 м` и балкон `+4.2 м` → Тронная терраса `+3.5 м` → Северные врата.

---

## Промпт №3. Нижняя мини-панель 1 — `ДРУГОЙ РАКУРС`
Вид в обратную сторону: от высокой Тронной террасы (`+3.5 м`) через Центральный двор и яму в сторону Спирали и Ротонды.

```text
Cinematic wide three-quarter reverse isometric view inside a massive dark medieval fantasy castle keep looking westward from an elevated +3.5m carved stone Royal Throne Terrace across a monumental stone staircase down into a split-level sunken battle courtyard (-4.5m pit) illuminated by iron braziers, hanging wrought-iron candle chandeliers, and distant cold teal skylight shafts in a hexagonal rotunda beyond dark pointed gothic archways. Tattered crimson and gold medieval banners, ancient stone pillars, scattered wooden supply crates, damp flagstones reflecting warm amber torchlight and cool slate shadows. Realistic gritty RPG environment render in the style of The Witcher 3 and Oblivion, sharp architectural depth, no characters blocking view, no text. --ar 16:9
```
**Пояснение (RU)**: Показывает игроку и художникам «обратную перспективу» из самой высокой точки босс-зоны вниз в глубину лабиринта — отлично передаёт масштаб вертикальности замка.

---

## Промпт №4. Нижняя мини-панель 2 — `ВЕЧЕРНЕЕ / ФАКЕЛЬНОЕ ОСВЕЩЕНИЕ`
Демонстрирует световой сценарий: густая подземная тьма, холодный туман из ям и тёплые островки огня.

```text
Atmospheric nocturnal torchlight study of the same isometric cutaway dark medieval dungeon keep diorama, plunged into deep oppressive shadow. Almost pitch-black surroundings broken only by warm flickering amber light pools from iron wall torches, tripod fire braziers, and tall floor candelabras, contrasted against eerie cold cyan-teal mist rising from deep sunken stone crypt pits and faint mystical violet glow pulsing around the Royal Throne altar and carved runic obelisks. Wet dark stone cobbles glistening softly in firelight, dramatic chiaroscuro mood, Gothic and The Witcher 3 dark fantasy horror atmosphere, Blender Cycles lighting pass, no text. --ar 16:9
```
**Пояснение (RU)**: Задаёт художникам по свету и 3D-сцене баланс температур: тёплый янтарный огонь (`#fb923c`) как маяк пути игрока против холодного тумана ям (`#2dd4bf`) и фиолетовой магии алтаря (`#c084fc`).

---

## Промпт №5. Нижняя мини-панель 3 — `СХЕМА ПЕРЕМЕЩЕНИЯ И ЗОН БОЯ`
Тактическая схема геймдизайна поверх полуобесцвеченного вида сверху.

```text
Clean top-down isometric tactical level-design diagram overlaid on a semi-desaturated dark grayscale architectural plan of a multi-shape medieval underground keep (cavern, triangle, spiral corridor, hexagonal rotunda, central courtyard with sunken pit, throne nave, north gate). Crisp glowing vector-style color-coded tactical overlays: bright cyan dashed arrows marking primary player progression and stealth flanking paths through secret passages; translucent crimson-red circular zones indicating skeleton ambush spawns, archer balconies, and Throne Boss arena; glowing amber-orange highlights on elevation ramps, stairs, and vertical drop pits; small bright violet diamond markers pinpointing 3 hidden mason wall switches. Clean game design greybox/blueprint readability, minimal crisp graphic overlay, no garbled words. --ar 16:9
```
**Пояснение (RU)**: Прямой аналог третьей мини-панели с вашего референса — сразу читаются маршруты, засады скелетов, перепады высот и 3 потайных переключателя каменщиков.

---

## Промпт №6. Нижняя мини-панель 4 — `ВХОД В КАЗЕМАТЫ (КРУПНО)`
Крупный атмосферный кадр стартовой точки: переход из Пещерной темницы в Треугольный тамбур.

```text
Low atmospheric eye-level close-up render inside a damp underground medieval dungeon where a jagged wet cavern passage meets a heavy pointed gothic stone archway into a triangular stone crypt vestibule. On the wet flagstone foreground rests a fallen armored Order captain beside a sputtering dropped wooden torch and a glinting half of a broken copper seal. Flanking the archway are weathered stone reliefs of a hooded guardian, iron wall shackles, an ajar carved stone sarcophagus leaking faint pale mist, wooden barrels, and glowing damp cave moss. Moody rim lighting, warm orange fire vs cold blue cavern shadows, ultra-detailed PBR stone and iron textures, realistic dark fantasy RPG screenshot style like The Witcher 3, no UI, no text. --ar 16:9
```
**Пояснение (RU)**: Ключевой сюжетный кадр входа в первую локацию: павший капитан с половинкой медной печати, брошенный факел и приоткрытый саркофаг на границе пещеры и кладки Ордена.

---

### Готовые выноски на русском (для наложения в графическом редакторе поверх Промпта №1 / №2)

| Зона на диораме | Заголовок выноски | Подзаголовок (мелким шрифтом) |
|---|---|---|
| Заголовок листа (левый верх) | `КОНЦЕПТ ЛОКАЦИИ` / `НИЖНИЕ КАЗЕМАТЫ: ЦИТАДЕЛЬ ПЕЧАТИ` | `ЛОКАЦИЯ ДЛЯ 3D RPG В СТИЛЕ ВЕДЬМАКА И ГОТИКИ` |
| Юго-запад (левый низ) | `ПЕЩЕРНАЯ ТЕМНИЦА И ТАМБУР` | `Точка пробуждения, тело капитана, первые скелеты` |
| Запад (дуга) | `СПИРАЛЬНЫЙ КОРИДОР (255°)` | `Засады, потайной рычаг, ромбовидный склеп` |
| Северо-запад (гексагон) | `ГЕКСАГОНАЛЬНАЯ РОТОНДА` | `Свет окулюса, балкон +4.5 м, проломы нежити` |
| Центр | `ЦЕНТРАЛЬНЫЙ ДВОР И ЯМЫ` | `Многоуровневая зона боя (-4.5 м / +4.2 м), Алтарь` |
| Восток (правый край) | `ТРОННЫЙ НЕФ И АПСИДА` | `Терраса +3.5 м, Гримуар, Босс Цитадели` |
| Север (верх) | `СЕВЕРНЫЕ ВРАТА` | `Решётка-шлюз, выход в Долину Росстани` |
| Заголовок правой половины | `СПИСОК ОБЪЕКТОВ ДЛЯ 3D-МОДЕЛЕЙ (BLENDER)` | Разделы: `АРХИТЕКТУРА` / `КАЗЕМАТНЫЕ ОБЪЕКТЫ` / `ОБЪЕКТЫ КРИПТЫ` / `ДЕКОР И ОКРУЖЕНИЕ` / `ИНТЕРАКТИВНЫЕ / ИГРОВЫЕ ОБЪЕКТЫ` |

---

# РАЗДЕЛ II. Библиотека из 44 модульных 3D-промптов для Blender / AI-3D (Правая половина)

> **Как использовать**: Скопируйте нужный английский промпт напрямую в **Tripo3D / Meshy / Rodin / Flux / Midjourney**, либо используйте как чёткое ТЗ для моделирования в **Blender**. Во всех промптах уже зашит изолированный тёмно-угольный студийный фон `#181a1f` и ракурс `3/4 isometric`.

---

## Категория 1. Архитектура лабиринта и перепадов высот (`АРХИТЕКТУРА`, 10 объектов)

### 1.1. Модуль стены пещерной темницы (`Cavern Dungeon Wall`)
- **Роль в игре**: Неровный переход от дикой скалы к ручной кладке в стартовой зоне `sw_cavern`.
- **PBR / Полигонаж**: `roughness 0.85–0.95`, `metalness 0.0` | ~2 500–4 000 tris.
```text
Modular rough jagged dark slate cavern dungeon wall segment reinforced with aged wooden pit-props and iron brackets, damp moss patches in rock crevices, weathered stone base, isolated single 3D game asset centered on solid flat dark charcoal #181a1f studio background, three-quarter isometric view, neutral soft studio rim lighting, realistic dark medieval fantasy PBR materials, clean quad topology look, Blender Cycles viewport render, no floor plane, no text
```

### 1.2. Угловой пилон треугольного тамбура (`Triangle Vestibule Corner Pier`)
- **Роль в игре**: Острый 60° архитектурный стык стен для `sw_triangle`, создающий глухие карманы для засад.
- **PBR / Полигонаж**: `roughness 0.78`, `metalness 0.0` | ~1 800 tris.
```text
Modular acute-angled medieval fortress stone wall corner pier with chamfered carved sandstone ribs, iron torch sconce ring, chipped weathered granite blocks and soot stains, isolated single 3D game asset centered on solid flat dark charcoal #181a1f studio background, three-quarter isometric view, neutral soft studio rim lighting, realistic dark medieval fantasy PBR materials, clean quad topology look, Blender Cycles viewport render, no floor plane, no text
```

### 1.3. Дуговой сегмент стены спирального коридора (`Spiral Corridor Curved Wall`)
- **Роль в игре**: Радиальная изогнутая секция для дуги `255°` (`west_spiral`), собирается в кольцо без швов.
- **PBR / Полигонаж**: `roughness 0.75`, `metalness 0.05` | ~2 200 tris.
```text
Modular curved dark granite fortress corridor wall arc segment with recessed gothic blind arches, heavy plinth molding, damp mortar joints, and iron wall rings, isolated single 3D game asset centered on solid flat dark charcoal #181a1f studio background, three-quarter isometric view, neutral soft studio rim lighting, realistic dark medieval fantasy PBR materials, clean quad topology look, Blender Cycles viewport render, no floor plane, no text
```

### 1.4. Каннелированная колонна Гексагональной ротонды (`Rotunda Fluted Column`)
- **Роль в игре**: Укрытие от арбалетчиков и опора сводов в `nw_hex_rotunda` и `central_courtyard`.
- **PBR / Полигонаж**: `roughness 0.72`, `metalness 0.0` | ~2 800 tris.
```text
Tall monumental weathered limestone medieval rotunda column with octagonal stepped plinth, fluted shaft, cracked mid-drum, and carved gothic foliate capital with subtle green moss at base, isolated single 3D game asset centered on solid flat dark charcoal #181a1f studio background, three-quarter isometric view, neutral soft studio rim lighting, realistic dark medieval fantasy PBR materials, clean quad topology look, Blender Cycles viewport render, no floor plane, no text
```

### 1.5. Готический стрельчатый арочный портал (`Gothic Pointed Archway`)
- **Роль в игре**: Перемычка проходов между залами замка (`KeepArchwayLintelDef`, пролёт до 14 м).
- **PBR / Полигонаж**: `roughness 0.76`, `metalness 0.1` | ~3 500 tris.
```text
Massive medieval gothic pointed stone archway portal module with layered voussoir stone ribs, keystone emblem of a broken circle seal, thick flanking buttress piers, and aged iron gate hinges, isolated single 3D game asset centered on solid flat dark charcoal #181a1f studio background, three-quarter isometric view, neutral soft studio rim lighting, realistic dark medieval fantasy PBR materials, clean quad topology look, Blender Cycles viewport render, no floor plane, no text
```

### 1.6. Каменная лестница с тетивами (`Monumental Stone Staircase`)
- **Роль в игре**: Подъём на Тронную террасу `+3.5 м` и спуск в ямы `-3.8 м / -4.5 м`.
- **PBR / Полигонаж**: `roughness 0.80`, `metalness 0.0` | ~2 400 tris.
```text
Modular worn medieval stone staircase flight of 12 wide chipped treads, heavy stepped stone side stringers, carved low stone handrail curbs, moss and dust settled in step corners, isolated single 3D game asset centered on solid flat dark charcoal #181a1f studio background, three-quarter isometric view, neutral soft studio rim lighting, realistic dark medieval fantasy PBR materials, clean quad topology look, Blender Cycles viewport render, no floor plane, no text
```

### 1.7. Каменный наклонный пандус (`Sloped Masonry Ramp`)
- **Роль в игре**: Плавный заезд и беговой маршрут на балконы `+4.5 м / +4.2 м` и в боевые ямы.
- **PBR / Полигонаж**: `roughness 0.82`, `metalness 0.0` | ~1 600 tris.
```text
Modular sloped medieval stone ramp module with textured non-slip cobblestone surface, ribbed stone cross-cleats, thick beveled side curb parapets, and weathered masonry side walls, isolated single 3D game asset centered on solid flat dark charcoal #181a1f studio background, three-quarter isometric view, neutral soft studio rim lighting, realistic dark medieval fantasy PBR materials, clean quad topology look, Blender Cycles viewport render, no floor plane, no text
```

### 1.8. Секция каменной балюстрады балкона (`Gothic Stone Balustrade`)
- **Роль в игре**: Ограждение высоких балконов (`+4.5 м` ротонды, `+4.2 м` двора, `+3.5 м` трона), прикрывающее врагов по пояс.
- **PBR / Полигонаж**: `roughness 0.74`, `metalness 0.0` | ~2 000 tris.
```text
Modular carved medieval gothic stone balcony balustrade segment with squat trefoil stone balusters, wide chamfered top rail, cracked stone newel post, and weathered patina, isolated single 3D game asset centered on solid flat dark charcoal #181a1f studio background, three-quarter isometric view, neutral soft studio rim lighting, realistic dark medieval fantasy PBR materials, clean quad topology look, Blender Cycles viewport render, no floor plane, no text
```

### 1.9. Королевский тронный подиум с троном (`Royal Throne Dais Podium`)
- **Роль в игре**: Кульминационный центр в `throne_heptagon_apse` (`+3.5 м`) — позиция Хранителя и Босса Цитадели.
- **PBR / Полигонаж**: `roughness 0.55–0.78`, `metalness 0.25` (бронзовая инкрустация) | ~4 800 tris.
```text
Octagonal stepped dark marble and obsidian throne dais podium topped with an imposing high-backed iron-and-stone medieval ruler throne, tattered crimson velvet cushion, carved Aurelian sun-scale reliefs, and bronze corner inlays, isolated single 3D game asset centered on solid flat dark charcoal #181a1f studio background, three-quarter isometric view, neutral soft studio rim lighting, realistic dark medieval fantasy PBR materials, clean quad topology look, Blender Cycles viewport render, no floor plane, no text
```

### 1.10. Надвратная башня Северных врат с решёткой (`North Portcullis Gatehouse`)
- **Роль в игре**: Финальный выход из замка в Долину Росстани (`north_exit_alcove`).
- **PBR / Полигонаж**: `roughness 0.65`, `metalness 0.45` (решётка) | ~5 500 tris.
```text
Fortified medieval stone gatehouse arch module featuring a massive spiked wrought-iron portcullis grate half-raised inside deep stone grooves, flanking arrow-slit guard towers, heavy iron chainwinch housings, and weathered basalt blocks, isolated single 3D game asset centered on solid flat dark charcoal #181a1f studio background, three-quarter isometric view, neutral soft studio rim lighting, realistic dark medieval fantasy PBR materials, clean quad topology look, Blender Cycles viewport render, no floor plane, no text
```

---

## Категория 2. Казематные и бытовые объекты (`КАЗЕМАТНЫЕ ОБЪЕКТЫ`, 10 объектов)

### 2.1. Дубовый стол стражи / скрипториума (`Warden's Oak Table`)
- **Роль в игре**: Обстановка караулок; место для свитков, карт Долины Росстани и алхимических записей.
- **PBR / Полигонаж**: `roughness 0.68`, `metalness 0.15` | ~1 800 tris.
```text
Heavy medieval prison warden scarred oak table reinforced with black iron corner straps, resting on top a rolled parchment scroll, wax-dripped candle stub, brass inkwell, and iron ring of dungeon keys, isolated single 3D game asset centered on solid flat dark charcoal #181a1f studio background, three-quarter isometric view, neutral soft studio rim lighting, realistic dark medieval fantasy PBR materials, clean quad topology look, Blender Cycles viewport render, no floor plane, no text
```

### 2.2. Окованная деревянная бочка (`Iron-Banded Wooden Barrel`)
- **Роль в игре**: Базовый складской проп, визуальный ритм проходов и укрытий.
- **PBR / Полигонаж**: `roughness 0.72`, `metalness 0.65` (обручи) | ~900 tris.
```text
Sturdy medieval dark oak storage barrel bound with four rusted hammered-iron hoops, damp wood stave grain, wooden bung plug, and subtle salt-damp discoloration at base, isolated single 3D game asset centered on solid flat dark charcoal #181a1f studio background, three-quarter isometric view, neutral soft studio rim lighting, realistic dark medieval fantasy PBR materials, clean quad topology look, Blender Cycles viewport render, no floor plane, no text
```

### 2.3. Армированный деревянный ящик (`Reinforced Supply Crate`)
- **Роль в игре**: Строительный блок для баррикад и укрытий от заклинаний.
- **PBR / Полигонаж**: `roughness 0.74`, `metalness 0.55` | ~700 tris.
```text
Medieval fortress wooden supply crate built from rough-sawn dark pine planks with diagonal cross-bracing, rusted iron corner brackets, heavy iron nails, and faded stamped Order crest, isolated single 3D game asset centered on solid flat dark charcoal #181a1f studio background, three-quarter isometric view, neutral soft studio rim lighting, realistic dark medieval fantasy PBR materials, clean quad topology look, Blender Cycles viewport render, no floor plane, no text
```

### 2.4. Связка мешков с солью и провизией (`Burlap Supply Sacks`)
- **Роль в игре**: Мягкий силуэт у стен темницы, сглаживающий острые углы кладки.
- **PBR / Полигонаж**: `roughness 0.90`, `metalness 0.0` | ~1 200 tris.
```text
Cluster of three slumped coarse burlap sacks tied tightly at the necks with hemp twine, stained damp cloth weave, one sack partially slumping sideways, isolated single 3D game asset centered on solid flat dark charcoal #181a1f studio background, three-quarter isometric view, neutral soft studio rim lighting, realistic dark medieval fantasy PBR materials, clean quad topology look, Blender Cycles viewport render, no floor plane, no text
```

### 2.5. Стойка с оружием и арбалетными болтами (`Dungeon Weapon & Bolt Rack`)
- **Роль в игре**: Точка пополнения боеприпасов для вражеских арбалетчиков (`ARENA_AMMO_RACKS`) и антураж казарм.
- **PBR / Полигонаж**: `roughness 0.50–0.75`, `metalness 0.75` (сталь) | ~2 200 tris.
```text
Medieval dark timber dungeon weapon rack holding two rusted broadswords, a notched halberd, a heavy wooden crossbow, and a cylindrical leather quiver brimming with iron-tipped bolts, isolated single 3D game asset centered on solid flat dark charcoal #181a1f studio background, three-quarter isometric view, neutral soft studio rim lighting, realistic dark medieval fantasy PBR materials, clean quad topology look, Blender Cycles viewport render, no floor plane, no text
```

### 2.6. Железная тюремная клетка (`Standing Iron Prisoner Cage`)
- **Роль в игре**: Атмосферный ориентир в казематах и ротонде (напольная или на цепи).
- **PBR / Полигонаж**: `roughness 0.58`, `metalness 0.82` | ~2 600 tris.
```text
Grim medieval wrought-iron prisoner gibbet cage built from thick riveted vertical bars, heavy padlock hasp, top suspension ring, and sparse straw and iron chain inside, oxidized dark rust patina, isolated single 3D game asset centered on solid flat dark charcoal #181a1f studio background, three-quarter isometric view, neutral soft studio rim lighting, realistic dark medieval fantasy PBR materials, clean quad topology look, Blender Cycles viewport render, no floor plane, no text
```

### 2.7. Каменный дренажный колодец (`Dungeon Drainage Well`)
- **Роль в игре**: Источник фонового шума воды и точка спуска сточных вод в ямах.
- **PBR / Полигонаж**: `roughness 0.80`, `metalness 0.40` | ~2 400 tris.
```text
Low circular damp mossy stone dungeon cistern well with a wrought-iron arched winch frame, rotting wooden rope windlass, thick frayed hemp rope, and iron-bound wooden bucket, isolated single 3D game asset centered on solid flat dark charcoal #181a1f studio background, three-quarter isometric view, neutral soft studio rim lighting, realistic dark medieval fantasy PBR materials, clean quad topology look, Blender Cycles viewport render, no floor plane, no text
```

### 2.8. Рунический каменный указатель (`Runic Stone Signpost`)
- **Роль в игре**: Навигационная подсказка в запутанных развилках спирали и серпантины.
- **PBR / Полигонаж**: `roughness 0.78`, `emissive 0.4` (слабый бирюзовый) | ~1 100 tris.
```text
Weathered medieval stone post with two directional pointed stone plaques chiseled with faintly glowing pale cyan Aurelian runes and iron band clamps, isolated single 3D game asset centered on solid flat dark charcoal #181a1f studio background, three-quarter isometric view, neutral soft studio rim lighting, realistic dark medieval fantasy PBR materials, clean quad topology look, Blender Cycles viewport render, no floor plane, no text
```

### 2.9. Резная каменная скамья склепа (`Carved Stone Crypt Bench`)
- **Роль в игре**: Декоративное сиденье вдоль стен Тронного Нефа и Ротонды.
- **PBR / Полигонаж**: `roughness 0.74`, `metalness 0.0` | ~950 tris.
```text
Heavy medieval stone crypt bench supported by twin carved lion-paw stone pedestals, worn smooth dark slate slab seat with chipped edges and faint moss along base, isolated single 3D game asset centered on solid flat dark charcoal #181a1f studio background, three-quarter isometric view, neutral soft studio rim lighting, realistic dark medieval fantasy PBR materials, clean quad topology look, Blender Cycles viewport render, no floor plane, no text
```

### 2.10. Кованая жаровня на треноге (`Forged Iron Fire Brazier`)
- **Роль в игре**: Главный точечный источник тёплого оранжевого света и живых углей.
- **PBR / Полигонаж**: `roughness 0.52`, `metalness 0.85`, `emissive 1.2` (угли) | ~1 700 tris.
```text
Medieval forged black-iron tripod fire brazier with gothic claw feet, riveted bowl rim, bed of glowing orange-red embers and charred logs, warm ember glow on metal interior, isolated single 3D game asset centered on solid flat dark charcoal #181a1f studio background, three-quarter isometric view, neutral soft studio rim lighting, realistic dark medieval fantasy PBR materials, clean quad topology look, Blender Cycles viewport render, no floor plane, no text
```

---

## Категория 3. Объекты Крипты и Подземелья (`ОБЪЕКТЫ КРИПТЫ`, 8 объектов)

### 3.1. Каменный саркофаг со сдвинутой крышкой (`Ajar Stone Sarcophagus`)
- **Роль в игре**: Точка спауна восстающих скелетов (`KEEP_UNDEAD_SPAWNS`) и физическое укрытие.
- **PBR / Полигонаж**: `roughness 0.76`, `metalness 0.05` | ~2 600 tris.
```text
Ancient weathered medieval limestone sarcophagus with carved knight effigy relief on the heavy stone lid slid diagonally ajar to reveal dark hollow interior and a weathered skull peeking out, moss and cracks, isolated single 3D game asset centered on solid flat dark charcoal #181a1f studio background, three-quarter isometric view, neutral soft studio rim lighting, realistic dark medieval fantasy PBR materials, clean quad topology look, Blender Cycles viewport render, no floor plane, no text
```

### 3.2. Завал обрушенной стены с костями (`Crumbled Masonry Breach Pile`)
- **Роль в игре**: Визуальный маркер мест пролома в стенах, откуда вылезает нежить и где спрятаны проходы.
- **PBR / Полигонаж**: `roughness 0.88`, `metalness 0.0` | ~2 200 tris.
```text
Irregular heap of collapsed medieval dungeon masonry rubble, broken stone arch blocks, splintered timber beams, dusty gravel, and half-buried ancient human ribcage and femur bones, isolated single 3D game asset centered on solid flat dark charcoal #181a1f studio background, three-quarter isometric view, neutral soft studio rim lighting, realistic dark medieval fantasy PBR materials, clean quad topology look, Blender Cycles viewport render, no floor plane, no text
```

### 3.3. Подвесной мост на цепях через яму (`Suspended Timber-and-Chain Bridge`)
- **Роль в игре**: Переход над пропастью/ямой в центральной и южной зонах.
- **PBR / Полигонаж**: `roughness 0.74`, `metalness 0.75` (цепи) | ~3 100 tris.
```text
Modular medieval dungeon suspension bridge span built from thick weathered dark oak deck planks lashed together, flanked by heavy rusted forged-iron side chains and iron anchor stanchions, isolated single 3D game asset centered on solid flat dark charcoal #181a1f studio background, three-quarter isometric view, neutral soft studio rim lighting, realistic dark medieval fantasy PBR materials, clean quad topology look, Blender Cycles viewport render, no floor plane, no text
```

### 3.4. Настенные тяжёлые кандалы и цепи (`Wall Shackles & Chains`)
- **Роль в игре**: Подчёркивают мрачность казематов; крепятся к пилястрам и стенам камер.
- **PBR / Полигонаж**: `roughness 0.55`, `metalness 0.85` | ~1 400 tris.
```text
Mounted medieval iron dungeon wall plate with thick forged anchor ring and two heavy dangling iron link chains ending in hinged wrist manacles, pitted dark rust texture, isolated single 3D game asset centered on solid flat dark charcoal #181a1f studio background, three-quarter isometric view, neutral soft studio rim lighting, realistic dark medieval fantasy PBR materials, clean quad topology look, Blender Cycles viewport render, no floor plane, no text
```

### 3.5. Опускная железная решётка-шлюз (`Drop-Down Iron Sluice Grate`)
- **Роль в игре**: Блокирует проходы между этапами Цитадели до победы над стражами или активации рычага.
- **PBR / Полигонаж**: `roughness 0.52`, `metalness 0.88` | ~2 000 tris.
```text
Heavy medieval dungeon drop-down iron sluice gate made of criss-crossing hammered square iron bars with diamond rivets and spiked bottom teeth, dark oiled iron and rust patina, isolated single 3D game asset centered on solid flat dark charcoal #181a1f studio background, three-quarter isometric view, neutral soft studio rim lighting, realistic dark medieval fantasy PBR materials, clean quad topology look, Blender Cycles viewport render, no floor plane, no text
```

### 3.6. Груда древних черепов и костей (`Skulls & Bones Scatter Pile`)
- **Роль в игре**: Вторичный декор углов склепа и дна боевых ям `-3.8 м / -4.5 м`.
- **PBR / Полигонаж**: `roughness 0.65`, `metalness 0.0` | ~1 500 tris.
```text
Low scattered mound of aged yellowed human skulls, femurs, ribs, and crushed rusted helmet fragments stained with dungeon soot and damp earth, isolated single 3D game asset centered on solid flat dark charcoal #181a1f studio background, three-quarter isometric view, neutral soft studio rim lighting, realistic dark medieval fantasy PBR materials, clean quad topology look, Blender Cycles viewport render, no floor plane, no text
```

### 3.7. Кованая подвесная люстра со свечами (`Hanging Wrought-Iron Chandelier`)
- **Роль в игре**: Верхнее освещение в высоких залах (Тронный Неф 15 м и Ротонда 12 м).
- **PBR / Полигонаж**: `roughness 0.48`, `metalness 0.85`, `emissive 1.1` (пламя свечей) | ~2 800 tris.
```text
Large medieval circular wrought-iron hanging dungeon chandelier suspended by a thick iron link chain, ringed with twelve thick melted tallow pillar candles glowing with warm amber flames, isolated single 3D game asset centered on solid flat dark charcoal #181a1f studio background, three-quarter isometric view, neutral soft studio rim lighting, realistic dark medieval fantasy PBR materials, clean quad topology look, Blender Cycles viewport render, no floor plane, no text
```

### 3.8. Напольная дренажная решётка со мхом (`Floor Drainage Grate`)
- **Роль в игре**: Интегрируется в пол казематов и ям, визуально объясняя сырость и подземные потоки.
- **PBR / Полигонаж**: `roughness 0.60–0.85`, `metalness 0.70` | ~900 tris.
```text
Square recessed medieval stone floor drain frame housing a thick corroded cast-iron grate bar grid choked with damp dark green moss and wet slime stains around outer stones, isolated single 3D game asset centered on solid flat dark charcoal #181a1f studio background, three-quarter isometric view, neutral soft studio rim lighting, realistic dark medieval fantasy PBR materials, clean quad topology look, Blender Cycles viewport render, no floor plane, no text
```

---

## Категория 4. Декор и окружение (`ДЕКОР И ОКРУЖЕНИЕ`, 8 объектов)

### 4.1. Разбитая статуя Хранителя Порога Велариса (`Weathered Statue of Velaris`)
- **Роль в игре**: Сакральный ориентир в центре Ротонды и у входа в Апсиду; связывает локацию с мифологией Аурелии.
- **PBR / Полигонаж**: `roughness 0.72`, `metalness 0.0` | ~4 200 tris.
```text
Weathered medieval stone statue of a hooded robed sentinel holding a broken stone lantern and sealed tome on a cracked octagonal plinth, missing left hand, lichen and moss streaking dark stone folds, isolated single 3D game asset centered on solid flat dark charcoal #181a1f studio background, three-quarter isometric view, neutral soft studio rim lighting, realistic dark medieval fantasy PBR materials, clean quad topology look, Blender Cycles viewport render, no floor plane, no text
```

### 4.2. Сплетение подземных корней и мха (`Subterranean Roots & Moss`)
- **Роль в игре**: Органический акцент в пещере `sw_cavern` и на стыке древних трещин пола.
- **PBR / Полигонаж**: `roughness 0.88`, `metalness 0.0` | ~1 600 tris.
```text
Twisted knot of gnarled pale-brown subterranean tree roots gripping wet slate boulders with lush patches of dark emerald cave moss clinging to bark crevices, isolated single 3D game asset centered on solid flat dark charcoal #181a1f studio background, three-quarter isometric view, neutral soft studio rim lighting, realistic dark medieval fantasy PBR materials, clean quad topology look, Blender Cycles viewport render, no floor plane, no text
```

### 4.3. Кластер светящихся пещерных грибов (`Glowing Cave Mushroom Cluster`)
- **Роль в игре**: Природная подсветка тёмных углов пещерной темницы и тайников (отсылка к мистической алхимии).
- **PBR / Полигонаж**: `roughness 0.45`, `emissive 0.9` (холодный бирюзовый) | ~1 100 tris.
```text
Organic cluster of tall and small bioluminescent fantasy cave mushrooms growing from a damp mossy rock base, translucent gill caps glowing soft eerie cyan-teal from within, isolated single 3D game asset centered on solid flat dark charcoal #181a1f studio background, three-quarter isometric view, neutral soft studio rim lighting, realistic dark medieval fantasy PBR materials, clean quad topology look, Blender Cycles viewport render, no floor plane, no text
```

### 4.4. Резной каменный бордюр боевой ямы (`Carved Stone Pit Coping`)
- **Роль в игре**: Обрамляет края `-3.8 м` и `-4.5 м` ям, чётко сигнализируя игроку об обрыве.
- **PBR / Полигонаж**: `roughness 0.78`, `metalness 0.0` | ~1 000 tris.
```text
Modular beveled dark granite pit-edge coping border block with chiseled geometric notch trim, weathered chipped edge, and iron tie-down rings, isolated single 3D game asset centered on solid flat dark charcoal #181a1f studio background, three-quarter isometric view, neutral soft studio rim lighting, realistic dark medieval fantasy PBR materials, clean quad topology look, Blender Cycles viewport render, no floor plane, no text
```

### 4.5. Рваное знамя Ордена Печати (`Torn Aurelia War Banner`)
- **Роль в игре**: Украшает колонны Тронного Нефа; золотой знак Солнца Гелиора и Весов Либры на багровой ткани.
- **PBR / Полигонаж**: `roughness 0.85`, `metalness 0.15` (золотая вышивка) | ~1 300 tris.
```text
Tall medieval vertical wall-hung crimson wool war banner with frayed scorched bottom swallowtails, faded gold-thread sun-and-scales emblem of Aurelia, mounted on a dark iron crossbar with spear finial, isolated single 3D game asset centered on solid flat dark charcoal #181a1f studio background, three-quarter isometric view, neutral soft studio rim lighting, realistic dark medieval fantasy PBR materials, clean quad topology look, Blender Cycles viewport render, no floor plane, no text
```

### 4.6. Высокий напольный железный канделябр (`Tall Floor Iron Candelabra`)
- **Роль в игре**: Вертикальный световой столб вдоль ковровой дорожки Тронного зала.
- **PBR / Полигонаж**: `roughness 0.50`, `metalness 0.85`, `emissive 1.0` | ~1 800 tris.
```text
Tall gothic wrought-iron five-arm floor candelabra standing on twisted tripod legs, crusted with thick drips of aged ivory wax and lit slender candles flickering softly, isolated single 3D game asset centered on solid flat dark charcoal #181a1f studio background, three-quarter isometric view, neutral soft studio rim lighting, realistic dark medieval fantasy PBR materials, clean quad topology look, Blender Cycles viewport render, no floor plane, no text
```

### 4.7. Настенный рыцарский щит с перекрещёнными мечами (`Wall Shield & Crossed Swords`)
- **Роль в игре**: Геральдический трофей на каменных пилонах залов Ордена.
- **PBR / Полигонаж**: `roughness 0.45`, `metalness 0.80` | ~1 400 tris.
```text
Wall-mounted weathered medieval heater shield with scratched crimson paint and steel rim boss backed by two crossed steel longswords with leather-wrapped hilts, isolated single 3D game asset centered on solid flat dark charcoal #181a1f studio background, three-quarter isometric view, neutral soft studio rim lighting, realistic dark medieval fantasy PBR materials, clean quad topology look, Blender Cycles viewport render, no floor plane, no text
```

### 4.8. Каменный рунический обелиск-кристалл (`Glowing Rune Monolith Obelisk`)
- **Роль в игре**: Магический резонатор и визуальный маркер Алтаря Стихий / кристалла маны.
- **PBR / Полигонаж**: `roughness 0.55`, `emissive 1.3` (фиолетово-голубые руны) | ~1 600 tris.
```text
Slender ancient dark basalt obelisk monolith etched with deep arcane geometric runes glowing softly in royal violet and cyan energy, stepped stone pedestal base, cracked tip, isolated single 3D game asset centered on solid flat dark charcoal #181a1f studio background, three-quarter isometric view, neutral soft studio rim lighting, realistic dark medieval fantasy PBR materials, clean quad topology look, Blender Cycles viewport render, no floor plane, no text
```

---

## Категория 5. Интерактивные и игровые объекты (`ИНТЕРАКТИВНЫЕ / ИГРОВЫЕ ОБЪЕКТЫ`, 8 объектов)

### 5.1. Взрывная пороховая бочка (`Explosive Powder Barrel`)
- **Роль в игре**: Тактический триггер — взрывается от огненного шара, разнося толпу скелетов в ямах и проходах.
- **PBR / Полигонаж**: `roughness 0.65`, `metalness 0.60`, `emissive 0.8` (фитиль) | ~1 100 tris.
```text
Dangerous medieval wooden gunpowder keg painted with chipped blood-red warning bands and black iron hoops, coiled burning hemp fuse sticking from top bung, faint skull stencil mark, isolated single 3D game asset centered on solid flat dark charcoal #181a1f studio background, three-quarter isometric view, neutral soft studio rim lighting, realistic dark medieval fantasy PBR materials, clean quad topology look, Blender Cycles viewport render, no floor plane, no text
```

### 5.2. Тактическое поясное укрытие (`Tactical Waist-High Cover Cluster`)
- **Роль в игре**: Быстро читаемая композитная преграда против стрел арбалетчиков и магов.
- **PBR / Полигонаж**: `roughness 0.78`, `metalness 0.35` | ~1 900 tris.
```text
Modular waist-high medieval dungeon tactical cover cluster combining a heavy cracked stone block, reinforced timber supply crate, and sand-filled burlap sacks strapped together into a makeshift barricade, isolated single 3D game asset centered on solid flat dark charcoal #181a1f studio background, three-quarter isometric view, neutral soft studio rim lighting, realistic dark medieval fantasy PBR materials, clean quad topology look, Blender Cycles viewport render, no floor plane, no text
```

### 5.3. Разрушаемая древняя амфора / урна (`Breakable Ancient Clay Urn`)
- **Роль в игре**: Разбивается заклинанием или ударом посоха, выпадают осколки маны, золото или целебная настойка.
- **PBR / Полигонаж**: `roughness 0.72`, `metalness 0.0` | ~800 tris.
```text
Tall ancient ribbed terracotta and dark glazed ceramic burial amphora urn with twin loop handles, hairline cracks, dusty cobweb residue, and faded geometric band around shoulder, isolated single 3D game asset centered on solid flat dark charcoal #181a1f studio background, three-quarter isometric view, neutral soft studio rim lighting, realistic dark medieval fantasy PBR materials, clean quad topology look, Blender Cycles viewport render, no floor plane, no text
```

### 5.4. Приставная деревянная лестница (`Climbable Wooden Dungeon Ladder`)
- **Роль в игре**: Вертикальный доступ к тайным уступам и обходным балконам.
- **PBR / Полигонаж**: `roughness 0.76`, `metalness 0.40` (гвозди/скобы) | ~850 tris.
```text
Sturdy medieval wooden dungeon climbing ladder made of rough split ash rails and worn round oak rungs secured with hemp lashing and rusted iron pegs, damp bottom ends, isolated single 3D game asset centered on solid flat dark charcoal #181a1f studio background, three-quarter isometric view, neutral soft studio rim lighting, realistic dark medieval fantasy PBR materials, clean quad topology look, Blender Cycles viewport render, no floor plane, no text
```

### 5.5. Тяжёлая дубовая дверь в арке (`Heavy Iron-Studded Oak Door`)
- **Роль в игре**: Отделяет потайные казематы и комнаты с добычей (имеет состояния закрыто / приоткрыто).
- **PBR / Полигонаж**: `roughness 0.65`, `metalness 0.70` (оковка) | ~1 800 tris.
```text
Massive medieval iron-studded oak dungeon door set inside a chamfered stone frame, thick blackened iron strap hinges, heavy circular iron pull ring, and barred iron viewing grille, isolated single 3D game asset centered on solid flat dark charcoal #181a1f studio background, three-quarter isometric view, neutral soft studio rim lighting, realistic dark medieval fantasy PBR materials, clean quad topology look, Blender Cycles viewport render, no floor plane, no text
```

### 5.6. Потайной каменный кирпич-рычаг в стене (`Secret Sliding Mason Brick Switch`)
- **Роль в игре**: Один из 3 скрытых переключателей Ложи Каменщиков (`sec_west_spiral`, `sec_south_pit`, `sec_throne_flank`), сдвигающий фальшивую стену.
- **PBR / Полигонаж**: `roughness 0.72`, `emissive 0.6` (слабая руна при наведении) | ~1 100 tris.
```text
Section of medieval stone wall featuring a subtly protruding loose carved mason brick switch engraved with a tiny faint glowing violet chisel emblem and hidden iron pivot groove, isolated single 3D game asset centered on solid flat dark charcoal #181a1f studio background, three-quarter isometric view, neutral soft studio rim lighting, realistic dark medieval fantasy PBR materials, clean quad topology look, Blender Cycles viewport render, no floor plane, no text
```

### 5.7. Окованный сундук с руническим замком (`Rune-Locked Treasure Chest`)
- **Роль в игре**: Хранилище колец, древних свитков богов и редких алхимических реагентов в секретном склепе.
- **PBR / Полигонаж**: `roughness 0.55`, `metalness 0.75`, `emissive 0.7` (замок) | ~1 700 tris.
```text
Arched-lid dark hardwood medieval treasure chest heavily banded with forged brass and iron straps, guarded by an ornate glowing cyan-runed iron padlock clasp and lion-ring side handles, isolated single 3D game asset centered on solid flat dark charcoal #181a1f studio background, three-quarter isometric view, neutral soft studio rim lighting, realistic dark medieval fantasy PBR materials, clean quad topology look, Blender Cycles viewport render, no floor plane, no text
```

### 5.8. Тело павшего капитана с половинкой медной печати (`Fallen Captain Corpse Prop`)
- **Роль в игре**: Стартовый сюжетный интерактивный объект в `sw_cavern` — даёт первое письмо и Половинку Медной Печати Ордена.
- **PBR / Полигонаж**: `roughness 0.55–0.85`, `metalness 0.70` (латы и печать) | ~3 200 tris.
```text
Motionless armored body of a fallen medieval Aurelian Order guard captain lying slumped on stone ground wearing dented steel-and-leather brigandine armor and tattered cloak, one gauntleted hand clutching a cracked copper seal medallion beside a dropped sputtering torch, realistic somber RPG storytelling prop, isolated single 3D game asset centered on solid flat dark charcoal #181a1f studio background, three-quarter isometric view, neutral soft studio rim lighting, realistic dark medieval fantasy PBR materials, Blender Cycles viewport render, no floor plane, no text
```

---

# РАЗДЕЛ III. Памятка пайплайна Blender → Three.js / WebGL

Для бесшовного переноса сгенерированных или смоделированных ассетов в ваш 3D-движок:

| Параметр | Рекомендация для Цитадели Печати |
|---|---|
| **Масштаб (Scale)** | `1.0 unit в Blender = 1 метр` в игре (рост героя ~1.8 м, проёмы арок 10–14 м, перепады ям `-3.8 / -4.5 м`, балконы `+3.5 / +4.5 м`). |
| **Точка опоры (Pivot / Origin)** | Для напольных объектов (бочки, колонны, саркофаг) — строго в центре нижней плоскости `(0, 0, 0)`. Для настенных (факелы, баннеры, рычаги) — в центре задней монтажной грани. |
| **Бюджет треугольников** | Простой проп (урна, бочка, ящик): `700–1 500 tris`; Архитектурный модуль / саркофаг: `2 000–4 000 tris`; Героический ассет (Трон, Врата, Статуя): `4 000–6 000 tris`. |
| **Карты текстур (PBR)** | Формат `.glb` (Draco-сжатие), текстуры `1024×1024` (мелкие пропы `512×512`), каналы ORM (Occlusion / Roughness / Metallic упакованы в один файл) + Normal Map (OpenGL Y+) + Emissive Map только для светящихся объектов. |
| **Именование файлов** | `citadel_<category>_<name>_lod0.glb` — например: `citadel_crypt_sarcophagus_ajar_lod0.glb`, `citadel_prop_captain_seal_lod0.glb`. |
