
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
    String(value)
      .replace(/,/g, "")
      .replace(/[^\d.-]/g, "")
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
// 6. 시설 정보 기반 설명 생성
//    홍보성 문구 없이 실제 등록된 정보만 표시
// =========================================================

function createKakaoDescription(data) {

  const type = getKakaoText(
    data.type,
    ""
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

  const details = [];

  if (type) {
    details.push(`시설 유형 : ${type}`);
  }

  if (address) {
    details.push(`주소 : ${address}`);
  }

  if (hours) {
    details.push(`영업시간 : ${hours}`);
  }

  if (reviewCount) {
    details.push(`블로그 리뷰 : ${reviewCount}`);
  }

  // 등록된 정보가 없으면 임의 문구를 생성하지 않음
  return details.length > 0
    ? details.join("\n")
    : "";

}


// =========================================================
// 7. 카카오 버튼용 상대 경로 변환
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
// 8. 카카오톡 공유 모듈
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
    // 실제 시설 정보만으로 설명 생성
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
// 9. 초기화 로그
// =========================================================

console.log(
  "[KAKAO SHARE] Module loaded:",
  !!window.KakaoShare
);

console.log(
  "[KAKAO SHARE] Ready:",
  window.KakaoShare.isReady()
);
