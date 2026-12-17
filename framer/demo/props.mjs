// 상점의 "직접 눌러 보기"에만 쓰는 예시 내용. 부품의 처음 값은 바꾸지 않는다. 실제 사람, 가게, 회사 이름은 넣지 않는다.
const pic = (a, b, art) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="640" height="480" fill="url(#g)"/>${art}</svg>`)}`
const cup = (c, f) => `<ellipse cx="320" cy="390" rx="170" ry="26" fill="#24281C" opacity=".12"/><path d="M210 190h220l-18 160a40 40 0 0 1-40 36H268a40 40 0 0 1-40-36z" fill="#fff"/><path d="M424 226h26a44 44 0 0 1 0 88h-36" fill="none" stroke="#fff" stroke-width="20"/><ellipse cx="320" cy="192" rx="110" ry="26" fill="${c}"/><path d="M280 192c14-16 26-6 40 0s28 12 42-2" fill="none" stroke="${f}" stroke-width="8"/>`
const cookie = `<circle cx="320" cy="240" r="130" fill="#D9A15B"/><g fill="#5B3A1E"><circle cx="270" cy="200" r="16"/><circle cx="350" cy="180" r="14"/><circle cx="380" cy="260" r="18"/><circle cx="300" cy="290" r="15"/><circle cx="250" cy="262" r="11"/></g>`
const flower = (c) => `<path d="M320 250v200" stroke="#3D5A12" stroke-width="16"/><path d="M320 360c60-50 100-30 110-10-40 30-80 30-110 10z" fill="#6E9A2B"/><g fill="${c}">${[0, 60, 120, 180, 240, 300].map((r) => `<ellipse cx="320" cy="120" rx="46" ry="76" transform="rotate(${r} 320 200)"/>`).join("")}</g><circle cx="320" cy="200" r="38" fill="#FFE57A"/>`
const room = (w, f, on) => `<rect y="330" width="640" height="150" fill="${f}"/><rect x="90" y="80" width="170" height="150" rx="8" fill="${on ? "#CFE8F5" : "#8E948A"}"/><path d="M175 80v150M90 155h170" stroke="${w}" stroke-width="8"/><rect x="320" y="240" width="250" height="90" rx="${on ? 24 : 4}" fill="${on ? "#E8710A" : "#9A8F7E"}"/><rect x="340" y="200" width="210" height="70" rx="${on ? 24 : 4}" fill="${on ? "#FF9A45" : "#A79C8B"}"/>${on ? `<circle cx="300" cy="120" r="34" fill="#FFE57A"/><path d="M110 330v-60M110 270c-40-20-30-60 0-70 30 10 40 50 0 70z" fill="#6E9A2B" stroke="#3D5A12" stroke-width="6"/>` : `<path d="M420 60l40 60-30 40 30 50" fill="none" stroke="#6F746A" stroke-width="5"/>`}`
const poster = (t, c) => `<rect x="200" y="60" width="240" height="360" rx="10" fill="#fff"/><circle cx="320" cy="200" r="78" fill="${c}"/><path d="M240 330h160M240 362h110" stroke="#24281C" stroke-width="14"/>${t}`
const logo = (a, shape, w = 150) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="40" viewBox="0 0 ${w} 40">${shape}<text x="46" y="27" font-family="sans-serif" font-weight="800" font-size="18" fill="${a}">예시 회사</text></svg>`)}`
const P = {
  latte: pic("#FFF3BF", "#FFD98A", cup("#B98350", "#FFF3E0")), coffee: pic("#EDEFE4", "#CDD3BE", cup("#4A2E1A", "#7A5230")), ade: pic("#E9F8C4", "#BFE07A", cup("#FFE57A", "#fff")), cookie: pic("#FFE9D6", "#FFC894", cookie),
  f1: pic("#FFF0F0", "#FFD3D8", flower("#F08C9B")), f2: pic("#F3EDFF", "#D9CBF7", flower("#9B7BD8")), f3: pic("#FFF3BF", "#FFE08A", flower("#FF9A45")),
  old: pic("#B9BCB2", "#8F948A", room("#B9BCB2", "#7C7469", false)), neo: pic("#FFFDF4", "#F1EBD8", room("#fff", "#D9B88A", true)),
  w1: pic("#DFF3AE", "#A9CF5B", poster("", "#3D5A12")), w2: pic("#FFE57A", "#FFC83D", `<rect x="90" y="90" width="460" height="300" rx="18" fill="#fff"/><path d="M90 108a18 18 0 0 1 18-18h424a18 18 0 0 1 18 18v32H90z" fill="#24281C"/><rect x="130" y="180" width="170" height="160" rx="12" fill="#FFE9D6"/><path d="M340 200h160M340 240h120M340 280h150" stroke="#24281C" stroke-width="14"/>`), w3: pic("#FFC894", "#E8710A", poster("", "#FFE57A")), w4: pic("#CFE8F5", "#7FB3CC", `<circle cx="460" cy="130" r="46" fill="#FFF3BF"/><path d="M0 400l180-200 130 140 90-90 240 230H0z" fill="#3D5A12"/><path d="M0 480V420l220-90 420 150z" fill="#24281C"/>`),
}
const shirt = (c) => pic("#F7F8F0", "#E3E6DA", `<path d="M230 110l-110 70 40 80 44-24v160h232V236l44 24 40-80-110-70c-20 34-160 34-180 0z" fill="${c}" stroke="#24281C" stroke-opacity=".18" stroke-width="4"/>`)
const ymd = (d) => new Date(Date.now() + 9 * 36e5 + d * 864e5).toISOString().slice(0, 10)
const busy = "1,2,4,5,4,3,2,2,3,4,3,1"
export const props = {
  OpenNow: { mon: "00:00-24:00", tue: "09:00-21:00" }, HoursTable: { breakTime: "15:00-16:30" },
  NoticeBar: { text: "이번 주 토요일은 오후 5시까지만 열어요.", link: "#notice" },
  ClosedPopup: { text: "사흘 동안 쉬고 다시 문을 열어요.\n급한 일은 문자로 남겨 주세요." },
  BusyChart: { mon: busy, tue: busy, wed: "1,2,3,4,3,2,2,2,3,3,2,1", thu: busy, fri: "1,2,4,5,4,3,3,4,5,5,4,3", sat: "2,3,5,5,5,4,4,5,5,4,3,2", sun: "2,4,5,5,4,4,3,3,2,2,1,0", startHour: 10 },
  MenuTabs: { items: [{ category: "커피", name: "아메리카노", price: "4,500원", desc: "고소한 원두로 내려요", image: { src: P.coffee }, soldOut: false }, { category: "커피", name: "카페 라떼", price: "5,000원", desc: "", image: { src: P.latte }, soldOut: true }, { category: "음료", name: "청포도 에이드", price: "5,500원", desc: "", image: { src: P.ade }, soldOut: false }, { category: "디저트", name: "초코칩 쿠키", price: "3,000원", desc: "", image: { src: P.cookie }, soldOut: false }] },
  AllergyFilter: { items: [{ name: "라떼", price: "5,000원", allergens: "우유" }, { name: "계란 샌드위치", price: "7,500원", allergens: "밀, 계란" }, { name: "호두 쿠키", price: "3,000원", allergens: "밀, 호두, 버터" }, { name: "과일컵", price: "6,000원", allergens: "없음" }, { name: "오늘의 수프", price: "6,500원", allergens: "" }] },
  BeforeAfter: { before: P.old, after: P.neo, caption: "가운데 손잡이를 끌어 보세요" },
  PhotoZoom: { photos: [{ image: P.f1, caption: "분홍 꽃" }, { image: P.f2, caption: "보라 꽃" }, { image: P.f3, caption: "주황 꽃" }] },
  CompareTable: { name1: "기본형", name2: "표준형", name3: "고급형" },
  VariantPick: { title: "기본 티셔츠", variants: [{ name: "올리브", swatch: "#6B7A3A", image: shirt("#6B7A3A"), price: 0 }, { name: "크림", swatch: "#F3EBD3", image: shirt("#F3EBD3"), price: 0 }, { name: "먹색", swatch: "#2B2B2B", image: shirt("#2B2B2B"), price: 27000 }] },
  SizeGuide: { sizes: [["S", 48, 42, 66, 60], ["M", 51, 44, 69, 61], ["L", 54, 46, 72, 62]].map(([name, ...v]) => ({ name, ...Object.fromEntries(v.map((x, i) => ["v" + (i + 1), String(x)])), v5: "" })) },
  PriceTag: { endDate: ymd(6) },
  ReviewSlide: { reviews: [{ text: "예시 후기예요. 실제 손님이 남긴 글을 여기에 옮겨 적어요.", author: "김*시", source: "예시 지도 후기", date: "2026-12-01" }, { text: "두 번째 예시 후기예요. 옆으로 넘겨 보세요.", author: "이*시", source: "예시 예약 후기", date: "2026-12-05" }] },
  RatingSummary: { score: 4.5, count: 120, sourceName: "예시 지도", sourceUrl: "https://example.com", checkedDate: "2026-12-17" },
  CountUp: { items: [{ value: 12, unit: "년", label: "예시: 문을 연 지", basis: "사업 시작한 날 기준" }, { value: 340, unit: "곳", label: "예시: 함께한 가게", basis: "2026년 11월 장부 기준" }, { value: 98.5, unit: "%", label: "예시: 다시 찾은 손님", basis: "2026년 주문 기록 기준" }] },
  LogoRow: { logos: [["#3D5A12", '<circle cx="20" cy="20" r="15" fill="#86B233"/>'], ["#A34A00", '<rect x="5" y="5" width="30" height="30" rx="8" fill="#E8710A"/>'], ["#24281C", '<path d="M20 4l17 31H3z" fill="#24281C"/>'], ["#3D5A12", '<path d="M20 4l15 16-15 16L5 20z" fill="#5E8A1E"/>']].map(([c, s], i) => ({ image: { src: logo(c, s) }, name: `예시 회사 ${i + 1}` })) },
  FaqList: { items: [{ question: "주차할 수 있나요?", answer: "건물 지하에 두 시간까지 무료로 댈 수 있어요.", category: "이용 안내" }, { question: "반려동물과 함께 가도 되나요?", answer: "바깥 자리에서 함께 있을 수 있어요.", category: "이용 안내" }, { question: "예약을 바꾸려면요?", answer: "하루 전까지 전화로 말씀해 주세요.", category: "예약" }] },
  AddCalendar: { title: "겨울 꽃꽂이 수업", start: `${ymd(14)} 18:00`, end: `${ymd(14)} 20:00` }, EventCalendar: { events: [{ date: ymd(0), title: "오늘 행사", text: "오후 3시, 1층" }, { date: ymd(3), title: "꽃꽂이 수업", text: "오후 6시" }, { date: ymd(9), title: "작은 음악회", text: "" }] },
  CountDown: { title: "할인 행사 끝까지", endAt: `${ymd(3)} 21:00` }, CouponCopy: { code: "HELLO-2026", benefit: "첫 주문 2,000원 할인", condition: "15,000원 이상 주문할 때", endDate: ymd(20) },
  StampCard: { reward: "열 개를 모으면 음료 한 잔을 드려요. 견본에서는 '예시123'을 적어 보세요.", oncePerDay: false },
  ContactDock: { kakao: "https://pf.kakao.com/_example" }, RecentViews: { record: false },
  QrCode: { source: "url", url: "https://framer-template-plugin-sales.vercel.app/plugins" }, ShareLinks: { url: "https://framer-template-plugin-sales.vercel.app/plugins" },
  WorkFilter: { works: [{ image: P.w1, title: "동네 축제 포스터", field: "브랜딩", year: "2026" }, { image: P.w2, title: "빵집 홈페이지", field: "웹", year: "2026" }, { image: P.w3, title: "전시 포스터", field: "브랜딩", year: "2025" }, { image: P.w4, title: "산 사진", field: "사진", year: "2025" }] },
}
Object.assign(props, {
  BackToTop: { showAfter: 60 },
  Amenities: { items: [{ kind: "parking", label: "주차", state: "yes", note: "지하 1층, 두 시간 무료" }, { kind: "wifi", label: "와이파이", state: "yes", note: "비밀번호는 계산대 앞에 있어요" }, { kind: "pet", label: "반려동물", state: "no", note: "" }, { kind: "baby", label: "유아 의자", state: "yes", note: "두 개 있어요" }] },
  WayGuide: { tabs: [{ label: "지하철", icon: "subway", text: "예시역 1번 출구에서 걸어서 5분이에요." }, { label: "버스", icon: "bus", text: "예시정류장에서 내려 길 건너 2분이에요." }, { label: "자가용", icon: "car", text: "예시시 예시구 예시로 12, 건물 지하에 대 주세요." }] },
  Timeline: { items: [{ year: "2020", title: "작은 작업실에서 시작했어요", text: "두 사람이 함께 문을 열었어요." }, { year: "2023", title: "두 번째 가게를 열었어요", text: "배달도 이때 시작했어요." }, { year: "2026", title: "온라인 가게를 열었어요", text: "이제 어디서나 주문할 수 있어요." }] },
  ReadMore: { text: "골목 끝에 있는 작은 가게예요. 아침마다 커피를 볶고, 낮에는 동네 사람들이 쉬어 가요. 계절마다 재료를 바꾸고, 남은 재료는 그날 저녁에 나눠요. 비가 오는 날에는 따뜻한 수프를 끓여요. 혼자 오셔도 편하게 앉을 수 있는 긴 자리가 있어요." },
  PricingSwitch: { plans: [{ name: "혼자 쓰기", monthly: 10000, yearly: 100000, features: "프로젝트 3개\n메일 문의" }, { name: "함께 쓰기", monthly: 25000, yearly: 240000, features: "프로젝트 제한 없음\n다섯 명까지\n전화 문의" }] },
  FlowerCare: { flowers: [{ name: "튤립", meaning: "사랑 고백", water: "꽃병 물을 하루에 한 번 갈아요", light: "밝고 서늘한 곳", pet: "toxic" }, { name: "장미", meaning: "사랑", water: "줄기 끝을 비스듬히 자르고 물을 갈아요", light: "바로 내리쬐지 않는 밝은 곳", pet: "unknown" }] },
  ClinicGuide: { items: [{ symptom: "이가 시려요", department: "예시 보존과", note: "2층 접수처로 오세요." }, { symptom: "잇몸이 부었어요", department: "예시 치주과", note: "" }] },
  HintTip: { hint: "뜨거운 물을 손으로 천천히 부어 한 잔씩 내리는 커피예요." },
})
/** 부품 혼자서는 보이지 않거나, 글이 있어야 움직이는 것. 예시 글과 함께 보여 준다. */
export const withPage = ["BackToTop", "ContactDock", "NoticeBar", "ClosedPopup", "Seasonal", "ReadProgress", "TextSize", "ThemeSwitch", "TableOfContents", "PrintButton"]
/** 최근에 본 것: 견본으로 미리 넣어 두는 기록 */
export const recent = [["겨울 꽃다발", "#1"], ["작은 화분", "#2"], ["축하 화환", "#3"]]
