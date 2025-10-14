# hhbot

TypeScript Telegram bot using Telegraf with OOP/SOLID structure.

## Quickstart

1. Create a `.env` file with your token:

```
BOT_TOKEN=your_telegram_bot_token
NODE_ENV=development
```

2. Install and run in dev:

```
npm install
npm run dev
```

3. Build and run:

```
npm run build
npm start
```

## Structure

- `src/app/Application.ts`: Composition root
- `src/bot/TelegramBot.ts`: Telegraf wrapper
- `src/commands/*`: Commands and registry
- `src/config/ConfigService.ts`: Env config
- `src/logger/LoggerService.ts`: Logger
- `src/main.ts`: Bootstrap
- `src/types/env.d.ts`: Env typings

## Notes
- Ensure `BOT_TOKEN` is set before running.
- Graceful shutdown on SIGINT/SIGTERM.
