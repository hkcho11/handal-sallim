// 분류 이름 → 이모지. 설정 시트에 없는(새로 추가된) 분류는 기본 이모지를 쓴다.
const CATEGORY_EMOJI: Record<string, string> = {
  // 고정지출 소분류
  대출이자: "🏠",
  관리비: "🏢",
  가스: "🔥",
  전기: "💡",
  수도: "💧",
  통신비: "📱",
  가전구독: "⚡",
  종합보험: "🛡️",
  실비보험: "🩺",
  태아보험: "👶",
  태아실비: "🍼",
  가전할부: "💸",
  자동차할부: "🚗",
  세금: "🧾",
  // 변동지출 대분류
  정기구독: "🔁",
  식비: "🍚",
  교통: "🚌",
  생활: "🧴",
  "패션/미용": "👗",
  "의료/건강": "💊",
  "취미/자기계발": "📚",
  관계비: "🎁",
  // 공통
  수입: "💰",
  기타: "📦",
};

export const DEFAULT_CATEGORY_EMOJI = "🏷️";

export function categoryEmoji(name: string): string {
  return CATEGORY_EMOJI[name] ?? DEFAULT_CATEGORY_EMOJI;
}
