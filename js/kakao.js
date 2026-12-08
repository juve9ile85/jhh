
/* =========================================================
   JMH TOUR
   KAKAO CUSTOM MESSAGE SHARE + KAKAO NAVI

   Template ID : 139720
   Template Type : Chatroom Feed

   GitHub Pages:
   https://juve9ile85.github.io/jhh/

   PREVIEW_URL:
   도메인을 제외한 상대 경로로 전달
========================================================= */

// =========================================================
// 1. 카카오 설정
// =========================================================

const KAKAO_JS_KEY = "fcd100899d06ae17fabdc99cc92a62a5";
const KAKAO_TEMPLATE_ID = 139720;

const KAKAO_BASE_URL = "https://juve9ile85.github.io";

// =========================================================
// 2. 카카오 SDK 초기화
// =========================================================

(function initKakao() {
  if (!window.Kakao) {
    console.error("[KAKAO] SDK가 로드되지 않았습니다.");
    return;
  }

  if (!KAKAO_JS_KEY) {
    console.error("[KAKAO] JavaScript 키가 설정되지 않았습니다.");
    return;
  }

  if (!window.Kakao.isInitialized()) {
    window.Kakao.init(KAKAO_JS_KEY);
  }

  console.log(
    "[KAKAO] Initialized:",
    window.Kakao.isInitialized()
  );
})();

// =========================================================
// 3. 공통 유틸리티
// =========================================================

function getKakaoText(value, fallback = "") {
  if (
    value === null ||
    value === undefined ||
    String(value).trim() === ""
  ) {
    return fallback;
  }

  return String(value).trim();
}

// =========================================================
// 4. 숫자 포맷
// =========================================================

function getKakaoReviewCount(value) {
  if (
    value === null ||
    value === undefined ||
    String(value).trim() === ""
  ) {
    return "";
  }

  const count = Number(
    String(value).replace(/,/g, "").replace(/[^\d.-]/g, "")
  );

  if (!Number.isFinite(count)) {
    return String(value).trim();
  }

  return `${count.toLocaleString("ko-KR")}개`;
}

// =========================================================
// 5. 시설 유형 정규화
// =========================================================

function normalizeKakaoType(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/\s+/g, "")
    .trim();
}

// =========================================================
// 6. 시설 유형별 소개 문구
// =========================================================

function getKakaoIntroduction(type, title) {
  const normalized = normalizeKakaoType(type);

  const introductions = [
    {
      keywords: [
        "spa",
        "sauna",
        "스파",
        "사우나",
        "찜질방",
        "온천",
        "목욕탕",
        "워터파크"
      ],
      text:
        "일상의 피로를 내려놓고 특별한 휴식과 여유를 즐겨보세요."
    },
    {
      keywords: [
        "관광",
        "명소",
        "여행지",
        "전망대",
        "공원",
        "섬",
        "박물관",
        "미술관",
        "문화재",
        "유적",
        "랜드마크"
      ],
      text:
        "여행의 특별한 순간을 만들어 줄 매력적인 장소를 소개합니다."
    },
    {
      keywords: [
        "맛집",
        "식당",
        "레스토랑",
        "음식점",
        "카페",
        "베이커리",
        "디저트",
        "한식",
        "중식",
        "일식",
        "양식"
      ],
      text:
        "여행 중 놓치기 아쉬운 맛있는 경험을 만나보세요."
    },
    {
      keywords: [
        "체험",
        "액티비티",
        "레저",
        "스키",
        "보드",
        "서핑",
        "공방",
        "클래스",
        "놀이",
        "테마파크",
        "실내체험"
      ],
      text:
        "일상에서 벗어나 새로운 즐거움과 특별한 경험을 만나보세요."
    },
    {
      keywords: [
        "쇼핑",
        "아울렛",
        "백화점",
        "시장",
        "면세점",
        "쇼핑몰"
      ],
      text:
        "다양한 즐길 거리와 특별한 쇼핑 경험을 만나보세요."
    },
    {
      keywords: [
        "호텔",
        "숙박",
        "리조트",
        "펜션",
        "게스트하우스",
        "모텔"
      ],
      text:
        "여행의 편안한 시작과 마무리를 위한 공간을 소개합니다."
    }
  ];

  for (const item of introductions) {
    if (
      item.keywords.some(keyword =>
        normalized.includes(normalizeKakaoType(keyword))
      )
    ) {
      return item.text;
    }
  }

  return "여행을 더욱 특별하게 만들어 줄 추천 장소를 소개합니다.";
}

// =========================================================
// 7. 시설 정보 기반 설명 생성
// =========================================================

function createKakaoDescription(data) {
  const title = getKakaoText(
    data.title,
    "추천 여행지"
  );

  const type = getKakaoText(
    data.type,
    "여행지"
  );

  const address = getKakaoText(
    data.address,
    ""
  );

  const hours = getKakaoText(
    data.hours,
    ""
  );

  const reviewCount = getKakaoReviewCount(
    data.blogReview
  );

  // 시설 유형별 소개
  const introduction = getKakaoIntroduction(
    type,
    title
  );

  // 상세 정보 구성
  const details = [];

  if (type) {
    details.push(type);
  }

  if (address) {
    details.push(address);
  }

  if (hours) {
    details.push(`영업시간 ${hours}`);
  }

  if (reviewCount) {
    details.push(`블로그 리뷰 ${reviewCount}`);
  }

  // 카카오 메시지 설명
  const description = [
    introduction,
    "",
    ...details
  ].join("\n");

  return description;
}

// =========================================================
// 8. 카카오 버튼용 상대 경로 변환
// =========================================================

function makeKakaoRelativePath(fullUrl) {
  if (!fullUrl) {
    throw new Error(
      "상세보기 URL이 비어 있습니다."
    );
  }

  let parsedUrl;

  try {
    parsedUrl = new URL(
      fullUrl,
      KAKAO_BASE_URL
    );
  } catch (error) {
    console.error(
      "[KAKAO] URL 변환 실패:",
      error
    );

    throw new Error(
      "상세보기 URL 형식이 올바르지 않습니다."
    );
  }

  if (
    parsedUrl.origin !== KAKAO_BASE_URL
  ) {
    throw new Error(
      "상세보기 URL의 도메인이 등록된 GitHub Pages 주소와 다릅니다."
    );
  }

  let relativePath =
    parsedUrl.pathname +
    parsedUrl.search +
    parsedUrl.hash;

  relativePath = relativePath.replace(
    /^\/+/,
    ""
  );

  if (!relativePath) {
    throw new Error(
      "상세보기 상대 경로를 생성하지 못했습니다."
    );
  }

  return relativePath;
}

// =========================================================
// 9. 카카오톡 공유 모듈
// =========================================================

window.KakaoShare = {

  // --------------------------------------------------------
  // SDK 준비 상태
  // --------------------------------------------------------

  isReady() {
    return !!(
      window.Kakao &&
      window.Kakao.isInitialized() &&
      window.Kakao.Share &&
      typeof window.Kakao.Share.sendCustom === "function"
    );
  },

  // --------------------------------------------------------
  // 카카오톡 사용자 정의 템플릿 공유
  // --------------------------------------------------------

  share(data) {

    if (!this.isReady()) {
      throw new Error(
        "카카오 SDK가 초기화되지 않았습니다. JavaScript 키와 SDK 로딩을 확인하세요."
      );
    }

    if (
      !data ||
      typeof data !== "object"
    ) {
      throw new Error(
        "공유할 시설 정보가 올바르지 않습니다."
      );
    }

    if (!window.TravelShareUtils) {
      throw new Error(
        "여행지 데이터 처리 모듈이 준비되지 않았습니다."
      );
    }

    // ------------------------------------------------------
    // 기본 정보
    // ------------------------------------------------------

    const title = getKakaoText(
      data.title,
      "여행지 안내"
    );

    const type = getKakaoText(
      data.type,
      "추천 장소"
    );

    const address = getKakaoText(
      data.address,
      ""
    );

    const hours = getKakaoText(
      data.hours,
      ""
    );

    const blogReview = getKakaoReviewCount(
      data.blogReview
    );

    const imageUrl = getKakaoText(
      data.imageUrl,
      ""
    );

    // ------------------------------------------------------
    // 소개 설명 생성
    // ------------------------------------------------------

    const description =
      createKakaoDescription(data);

    // ------------------------------------------------------
    // 대표 이미지 확인
    // ------------------------------------------------------

    if (
      !imageUrl ||
      !/^https?:\/\//i.test(imageUrl)
    ) {
      console.warn(
        "[KAKAO] 사용할 수 있는 대표 이미지가 없습니다.",
        imageUrl
      );
    }

    // ------------------------------------------------------
    // 상세보기 URL 생성
    // ------------------------------------------------------

    const fullPreviewUrl =
      window.TravelShareUtils.makePreviewUrl(
        data
      );

    if (!fullPreviewUrl) {
      throw new Error(
        "시설 상세정보 주소를 생성하지 못했습니다."
      );
    }

    // ------------------------------------------------------
    // 전체 URL -> 상대 경로 변환
    // ------------------------------------------------------

    const previewUrl =
      makeKakaoRelativePath(
        fullPreviewUrl
      );

    const finalPreviewUrl =
      `${KAKAO_BASE_URL}/${previewUrl}`;

    // ------------------------------------------------------
    // 디버깅 로그
    // ------------------------------------------------------

    console.log(
      "[KAKAO] Facility:",
      title
    );

    console.log(
      "[KAKAO] Description:",
      description
    );

    console.log(
      "[KAKAO] Original preview URL:",
      fullPreviewUrl
    );

    console.log(
      "[KAKAO] Template PREVIEW_URL:",
      previewUrl
    );

    console.log(
      "[KAKAO] Final button URL:",
      finalPreviewUrl
    );

    // ------------------------------------------------------
    // 템플릿 사용자 인자
    //
    // 카카오 개발자 페이지에 등록한 변수명과
    // 대소문자까지 정확히 일치해야 합니다.
    // ------------------------------------------------------

    const templateArgs = {
      TITLE: title,
      DESCRIPTION: description,

      TYPE: type,
      ADDRESS: address,
      HOURS: hours,
      BLOG_REVIEW: blogReview,

      IMAGE_URL: imageUrl,

      PREVIEW_URL: previewUrl
    };

    console.log(
      "[KAKAO] Custom template ID:",
      KAKAO_TEMPLATE_ID
    );

    console.log(
      "[KAKAO] Template arguments:",
      templateArgs
    );

    // ------------------------------------------------------
    // 카카오톡 공유 실행
    // ------------------------------------------------------

    return window.Kakao.Share.sendCustom({
      templateId: KAKAO_TEMPLATE_ID,
      templateArgs
    });
  },

  // --------------------------------------------------------
  // 카카오내비 실행
  // --------------------------------------------------------

  startNavi(data) {

    if (!this.isReady()) {
      alert(
        "카카오 SDK가 초기화되지 않았습니다."
      );
      return;
    }

    if (
      !window.Kakao.Navi ||
      typeof window.Kakao.Navi.start !== "function"
    ) {
      alert(
        "카카오내비 기능을 사용할 수 없습니다."
      );
      return;
    }

    const latitude = Number(
      data.latitude
    );

    const longitude = Number(
      data.longitude
    );

    if (
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      latitude < -90 ||
      latitude > 90 ||
      longitude < -180 ||
      longitude > 180
    ) {
      alert(
        "목적지 좌표가 올바르지 않습니다."
      );
      return;
    }

    window.Kakao.Navi.start({
      name: getKakaoText(
        data.title,
        "목적지"
      ),
      x: longitude,
      y: latitude,
      coordType: "wgs84"
    });
  }

};

// =========================================================
// 10. 초기화 로그
// =========================================================

console.log(
  "[KAKAO SHARE] Module loaded:",
  !!window.KakaoShare
);

console.log(
  "[KAKAO SHARE] Ready:",
  window.KakaoShare.isReady()
);
