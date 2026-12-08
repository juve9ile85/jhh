
/* =========================================================
   JMH TOUR
   KAKAO CUSTOM MESSAGE SHARE + KAKAO NAVI

   Template ID : 139720
   Template Type : Chatroom Feed
========================================================= */

// =========================================================
// 1. 카카오 설정
// =========================================================

const KAKAO_JS_KEY = "fcd100899d06ae17fabdc99cc92a62a5";
const KAKAO_TEMPLATE_ID = 139720;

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

function getKakaoText(value, fallback = "정보 없음") {
  if (
    value === null ||
    value === undefined ||
    String(value).trim() === ""
  ) {
    return fallback;
  }

  return String(value).trim();
}

function getKakaoReviewCount(value) {
  if (
    value === null ||
    value === undefined ||
    String(value).trim() === ""
  ) {
    return "정보 없음";
  }

  const count = Number(value);

  if (!Number.isFinite(count)) {
    return String(value);
  }

  return `${count.toLocaleString("ko-KR")}개`;
}

// =========================================================
// 4. 카카오톡 공유 모듈
// =========================================================

window.KakaoShare = {

  // --------------------------------------------------------
  // SDK 준비 상태 확인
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

    if (!data || typeof data !== "object") {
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
    // 시설 기본 정보
    // ------------------------------------------------------

    const title = getKakaoText(
      data.title,
      "여행지 안내"
    );

    const type = getKakaoText(
      data.type,
      "시설 정보"
    );

    const address = getKakaoText(
      data.address
    );

    const hours = getKakaoText(
      data.hours
    );

    const blogReview = getKakaoReviewCount(
      data.blogReview
    );

    const imageUrl = getKakaoText(
      data.imageUrl,
      ""
    );

    // ------------------------------------------------------
    // 이미지 확인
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
    // 공유 URL 생성
    // ------------------------------------------------------

    const previewUrl =
      window.TravelShareUtils.makePreviewUrl(data);

    const tmapUrl =
      window.TravelShareUtils.makePreviewUrl(
        data,
        "tmap"
      );

    if (!previewUrl) {
      throw new Error(
        "시설 상세정보 주소를 생성하지 못했습니다."
      );
    }

    // ------------------------------------------------------
    // 템플릿 사용자 인자
    //
    // 카카오 디벨로퍼스 템플릿의 사용자 인자 키와
    // 아래 키 이름이 정확히 일치해야 합니다.
    // ------------------------------------------------------

    const templateArgs = {
      TITLE: title,
      TYPE: type,
      ADDRESS: address,
      HOURS: hours,
      BLOG_REVIEW: blogReview,
      IMAGE_URL: imageUrl,
      PREVIEW_URL: previewUrl,
      TMAP_URL: tmapUrl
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

    const latitude = Number(data.latitude);
    const longitude = Number(data.longitude);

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
// 5. 초기화 로그
// =========================================================

console.log(
  "[KAKAO SHARE] Module loaded:",
  !!window.KakaoShare
);

console.log(
  "[KAKAO SHARE] Ready:",
  window.KakaoShare.isReady()
);
