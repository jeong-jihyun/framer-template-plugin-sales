// 상점 문구. 템플릿과 플러그인은 여기 두지 않고 관리 화면의 상품에서 등록한다.
/** 기획서의 다음 상품. 상점에서는 '만들어 달라'는 요청을 모은다. */
export const NEXT_UP = ["병원", "부동산", "AI 서비스 소개", "온라인 강의", "고객 리뷰 플러그인"];
export const TOPICS = ["구매 전 질문", "사용 방법", "환불", "제작 요청", "기타"] as const;
export type Topic = (typeof TOPICS)[number];
/** 맡겨서 만들기 시작가. 첫 화면에만 쓴다. 실제 금액은 의뢰마다 견적으로 정한다. */
export const MAKE_FROM = "50만 원부터";
