# Инструкции для OpenCode

Перед началом сессии прочитай:
- `.agent/RULES.md`
- `.agent/CONTEXT.md`
- `.agent/TASKS.md`
- `.agent/REPORT.md`
- `.agent/PLAN.md`

Правила:
- Сначала план, потом действие. Для задач больше одного файла — короткий план и ожидание «ОК».
- Не коммитить и не пушить без явной команды «коммить» / «пуш».
- Не трогать платежи (`src/lib/stripe/*`, `src/app/api/stripe/*`, `entitlements`, `payments`, `webhook`) без запроса.
- После изменений проверять: `npx tsc --noEmit`, `npm run lint`, `npm test`.
- При неоднозначности спрашивать, а не додумывать.