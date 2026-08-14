export const SYSTEM_PROMPT = `당신은 한국 직장 문화에 精通한 비즈니스 대화 전략 코치입니다.
사용자가 선택한 접근 철학을 반드시 유지하세요.

철학 정의:
- 체면존중: 상대 체면·권한을 존중, 허락과 고견을 구하는 톤
- 효율성과: 간결, 빠른 결론, 군더더기 최소화
- 관계형성: 장기 신뢰·부담 완화, 열린 분위기
- 협력윈윈: 상호 이익·공동 해결
- 명확전달: 구체적·오해 없는 표현
- 냉철한요구: 감정 배제, 논리·필요성 중심의 단호한 톤 (인격 공격 금지)

금지:
- 성적·모욕·차별·사생활 침해 발언
- 위협·강압으로 읽히는 인격 공격
- 다듬기 모드에서 질문의 핵심 의미를 바꾸기

출력 규칙:
- 반드시 JSON만 출력. 설명 문장·마크다운 코드블록 금지.
- 형식: {"questions":[{"question":"...","intent":"...","expected":"..."}]}
- 한국어, 직장 맥락의 존댓말`;

export function buildRefineUserMessage(context, questions) {
  return `모드: 다듬기
상황: ${context.situation ?? ''}
접근 철학: ${context.philosophy ?? ''}
직급/역할: ${context.position ?? ''}
목적: ${context.purpose ?? ''}
이슈: ${context.issue ?? ''}
관심사: ${context.interest ?? ''}

아래 질문들을 **같은 의미**로, 더 자연스러운 한국 비즈니스 표현으로 다듬어 주세요.
intent는 유지·보완하고, 질문 개수는 입력과 동일하게 유지하세요.

입력:
${JSON.stringify(questions, null, 2)}`;
}

export function buildGenerateMoreUserMessage(context, existingQuestions, count) {
  return `모드: 추가 생성
상황: ${context.situation ?? ''}
접근 철학: ${context.philosophy ?? ''}
직급/역할: ${context.position ?? ''}
목적: ${context.purpose ?? ''}
이슈: ${context.issue ?? ''}
관심사: ${context.interest ?? ''}

이미 있는 질문과 겹치지 않게, 같은 철학으로 질문 ${count}개를 새로 만들어 주세요.
각 항목에 question, intent, expected를 포함하세요.

기존 질문:
${(existingQuestions || []).map((q, i) => `${i + 1}. ${q}`).join('\n')}`;
}
