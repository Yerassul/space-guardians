# Ойын сервері

Сервер не істейді: алмаздар, күнделікті сыйлық, рейтинг, бейтаныс адамдармен онлайн жарыс, сатып алуларды тексеру, прогресті сақтау. Ол қосылмаған кезде ойын толық жұмыс істейді, бірақ онлайн рейтинг пен сатып алу «Жақында» болып тұрады.

Орны: Cloudflare Workers (код), D1 (дерекқор), Durable Objects (жарыс бөлмелері). Тегін тарифі алғашқы ойыншыларға жетеді.

## Қосу (бір рет, 10 минуттай)

1. https://dash.cloudflare.com сайтында тегін аккаунт ашыңыз.
2. **Compute (Workers)** ішінде **Create**, сосын **Import a repository** басып, GitHub-тағы `space-guardians` репозиторийін таңдаңыз.
3. Параметрлер:
   - Project name: `space-guardians` (дәл осылай)
   - Root directory: `server`
   - Build command: бос қалсын
   - Deploy command: `npx wrangler deploy`
4. **Deploy** басыңыз. Дерекқор өзі жасалады. Егер D1 туралы қате шықса: **Storage & databases → D1** ішінде `space-guardians` деген дерекқор жасап, оның ID-ін `wrangler.jsonc` ішіндегі `d1_databases` жолына `"database_id": "..."` деп қосыңыз (ол құпия емес).
5. Шыққан мекенжайды тексеріңіз: `https://space-guardians.<атыңыз>.workers.dev/v1/status` ашқанда `"ok":1` көрінуі керек. Ойынның өзі де сол мекенжайдан ашылады.
6. Сол мекенжайды `js/server.js` ішіндегі `API` тұрақтысына жазып (соңында `/` болмасын), `npm run build` жасап, GitHub-қа жүктеу керек. Мұны Claude істейді, оған мекенжайды жіберсеңіз болды.

GitHub-қа әр жүктеуден кейін сервер өзі жаңарады.

## Google Play сатып алуы

1. Play Console ішінде жеті тауар жасаңыз (бағасын сол жерде өзіңіз қоясыз): `gems_100`, `gems_550`, `gems_1200`, `gems_2500`, `gems_6500`, `starter_1`, `card_30`. Бәрі «consumable» болып есептеледі.
2. Google Cloud ішінде service account ашып, оған Play Console-да «View financial data» және «Manage orders and subscriptions» рұқсатын беріңіз.
3. Cloudflare-де Worker → **Settings → Variables and Secrets**:
   - `PLAY_PACKAGE` (Text): қолданбаның пакет аты
   - `GOOGLE_SA` (**Secret**): service account-тың JSON файлының мазмұны

**Кілтті ешқашан GitHub-қа, чатқа не кодқа жазбаңыз.** Репозиторий ашық, оны кез келген адам оқи алады.

Microsoft Store-да әр сатып алуды сервер тексере алмайды, сондықтан ол жақта алмаз сату әдейі өшірулі.

## Өзгерту және тексеру

    npm install
    npm run dev -- --port 8799          # компьютердегі сервер, сынақ дүкенімен
    API=http://localhost:8799 npm test  # 70-ке жуық тексеру

`npm test` артына `money`, `gifts`, `races`, `cheats` немесе `friends` жазса, сол бөлігі ғана тексеріледі. `races` пен `cheats` бір кезекті пайдаланады, қатар қоспаңыз. `TEST_STORE` айнымалысын нағыз серверге ешқашан қоспаңыз: ол тегін «сатып алуды» ашады.

- Бағалар, сыйлықтар, лигалар: `../js/catalog.js` (ойын мен сервер бір файлды оқиды)
- Аккаунтты жою беті: `<мекенжай>/delete`
- Құпиялылық саясаты: `../tools/web/privacy.html`; `{{...}}` орындары толғанша құрастыру оны жарияламайды. Толған соң `js/server.js` ішіндегі `PRIVACY` мәнін `'privacy.html'` деп қойыңыз.
