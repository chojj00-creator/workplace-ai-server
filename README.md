# AI 프록시 (Claude Sonnet)

## .env 설정
```bash
cp .env.example .env
```
`.env` 내용:
```
ANTHROPIC_API_KEY=sk-ant-...
ANTHROPIC_MODEL=claude-sonnet-4-20250514
PORT=8787
DAILY_LIMIT=20
```

모델 ID가 404이면 Anthropic 콘솔의 최신 Sonnet ID로 바꾸세요.

## 실행
```bash
npm install
npm start
```

확인: http://localhost:8787/health
→ hasKey: true 이면 키 인식됨

## 앱
lib/config/ai_config.dart
```
baseUrl = 'http://localhost:8787'
```
