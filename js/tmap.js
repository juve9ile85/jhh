
/* =========================================================
   TMAP + KAKAO NAVIGATION + KAKAO MAP
   JHH SERVICE
   SPA & SAUNA INFORMATION
========================================================= */

(function () {

  "use strict";

  const container = document.getElementById("previewContent");
  const pageTitle = document.getElementById("previewPageTitle");

  if (!container) {
    console.error("[SPA PREVIEW] previewContent not found");
    return;
  }


  /* =====================================================
     공통 텍스트 처리
  ===================================================== */

  function getText(value, fallback = "") {

    if (
      value === null ||
      value === undefined ||
      String(value).trim() === ""
    ) {
      return fallback;
    }

    return String(value).trim();

  }


  /* =====================================================
     공유 데이터 디코딩
  ===================================================== */

  function decodeData() {

    try {

      const hash = window.location.hash.substring(1);
      const params = new URLSearchParams(hash);
      const encoded = params.get("data");

      if (!encoded) {
        return null;
      }

      const base64 = encoded
        .replace(/-/g, "+")
        .replace(/_/g, "/");

      const binary = atob(base64);

      const bytes = Uint8Array.from(
        binary,
        char => char.charCodeAt(0)
      );

      return JSON.parse(
        new TextDecoder().decode(bytes)
      );

    } catch (error) {

      console.error("[SPA DATA] Decode Error:", error);
      return null;

    }

  }


  /* =====================================================
     좌표 검증
  ===================================================== */

  function validateCoordinates(data) {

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
      return false;
    }

    if (latitude === 0 && longitude === 0) {
      return false;
    }

    return true;

  }


  /* =====================================================
     상태 메시지
  ===================================================== */

  function showStatus(status, message) {

    status.textContent = message;
    status.style.display = "block";

  }


  /* =====================================================
     리뷰 수 표시
  ===================================================== */

  function formatReviewCount(value) {

    if (
      value === null ||
      value === undefined ||
      String(value).trim() === ""
    ) {
      return "";
    }

    if (typeof value === "number") {
      return value.toLocaleString("ko-KR") + "개";
    }

    const text = String(value).trim();

    if (/^\d+$/.test(text.replace(/,/g, ""))) {

      const number = Number(text.replace(/,/g, ""));

      return number.toLocaleString("ko-KR") + "개";

    }

    return text;

  }


  /* =====================================================
     티맵 URL 생성
  ===================================================== */

  function makeTmapUrl(data) {

    const params = new URLSearchParams({

      goalname: getText(data.title, "목적지"),
      goalx: String(data.longitude),
      goaly: String(data.latitude)

    });

    return "tmap://route?" + params.toString();

  }


  /* =====================================================
     티맵 실행
  ===================================================== */

  function launchTmap(data, status) {

    if (!validateCoordinates(data)) {

      showStatus(status, "목적지 좌표가 올바르지 않습니다.");
      return;

    }

    showStatus(status, "티맵 앱 실행을 요청했습니다.");

    window.location.href = makeTmapUrl(data);

    setTimeout(function () {

      status.textContent =
        "티맵이 실행되지 않았다면 앱 설치 여부를 확인하세요.";

    }, 1800);

  }


  /* =====================================================
     카카오내비 실행
  ===================================================== */

  function launchKakaoNavi(data, status) {

    if (!validateCoordinates(data)) {

      showStatus(status, "목적지 좌표가 올바르지 않습니다.");
      return;

    }

    if (
      !window.KakaoShare ||
      typeof window.KakaoShare.isReady !== "function" ||
      !window.KakaoShare.isReady()
    ) {

      showStatus(
        status,
        "카카오 SDK가 준비되지 않았습니다. 페이지를 새로고침해 주세요."
      );

      return;

    }

    if (
      !window.Kakao ||
      !window.Kakao.Navi ||
      typeof window.Kakao.Navi.start !== "function"
    ) {

      showStatus(
        status,
        "카카오내비 API를 사용할 수 없습니다. SDK를 확인해 주세요."
      );

      console.error("[KAKAO NAVI] Navi API unavailable");

      return;

    }

    try {

      showStatus(status, "카카오내비 앱 실행을 요청했습니다.");

      window.Kakao.Navi.start({

        name: getText(data.title, "목적지"),
        x: Number(data.longitude),
        y: Number(data.latitude),
        coordType: "wgs84"

      });

    } catch (error) {

      console.error("[KAKAO NAVI] Launch Error:", error);

      showStatus(
        status,
        "카카오내비 실행에 실패했습니다. 앱 설치 여부를 확인하세요."
      );

    }

  }


  /* =====================================================
     카카오맵 URL 생성
  ===================================================== */

  function makeKakaoMapUrl(data) {

    if (validateCoordinates(data)) {

      return (
        "https://map.kakao.com/link/map/" +
        encodeURIComponent(getText(data.title, "목적지")) +
        "/" +
        data.latitude +
        "," +
        data.longitude
      );

    }

    return (
      "https://map.kakao.com/link/search/" +
      encodeURIComponent(
        getText(data.address, getText(data.title, ""))
      )
    );

  }


  /* =====================================================
     시설 정보 행 생성
  ===================================================== */

  function createInfoRow(label, value) {

    if (!getText(value)) {
      return null;
    }

    const row = document.createElement("div");
    row.className = "preview-info-row";

    const labelElement = document.createElement("div");
    labelElement.className = "preview-info-label";
    labelElement.textContent = label;

    const valueElement = document.createElement("div");
    valueElement.className = "preview-info-value";
    valueElement.textContent = value;

    row.append(
      labelElement,
      valueElement
    );

    return row;

  }


  /* =====================================================
     화면 출력
  ===================================================== */

  function render(data) {

    container.innerHTML = "";


    /* -------------------------------------------------
       시설명
    ------------------------------------------------- */

    const facilityName = getText(
      data.title,
      "스파 시설"
    );

    document.title = facilityName + " | JHH SERVICE";

    if (pageTitle) {
      pageTitle.textContent = facilityName;
    }


    /* -------------------------------------------------
       대표 이미지
    ------------------------------------------------- */

    const image = document.createElement("img");

    image.className = "preview-image";
    image.alt = facilityName + " 시설 이미지";

    const imageUrl = getText(data.imageUrl);

    if (imageUrl) {

      image.src = imageUrl;

      image.onerror = function () {
        image.hidden = true;
      };

    } else {

      image.hidden = true;

    }


    /* -------------------------------------------------
       콘텐츠 영역
    ------------------------------------------------- */

    const content = document.createElement("div");
    content.className = "preview-content";


    /* 시설명 */

    const title = document.createElement("h2");
    title.textContent = facilityName;


    /* -------------------------------------------------
       시설 설명
       줄바꿈은 CSS white-space: pre-line으로 처리
    ------------------------------------------------- */

    const descriptionText = getText(data.description);

    const description = document.createElement("p");

    description.className = "preview-description";
    description.textContent = descriptionText;

    if (!descriptionText) {
      description.style.display = "none";
    }


    /* -------------------------------------------------
       시설 정보
    ------------------------------------------------- */

    const info = document.createElement("div");
    info.className = "preview-info";

    const rows = [

      createInfoRow(
        "시설 유형",
        getText(data.type)
      ),

      createInfoRow(
        "시설 주소",
        getText(data.address)
      ),

      createInfoRow(
        "영업시간",
        getText(data.hours)
      ),

      createInfoRow(
        "블로그 리뷰",
        formatReviewCount(data.blogReview)
      )

    ];

    rows.forEach(function (row) {

      if (row) {
        info.appendChild(row);
      }

    });

    if (info.children.length === 0) {
      info.style.display = "none";
    }


    content.append(
      title,
      description,
      info
    );


    /* -------------------------------------------------
       내비게이션 버튼 영역
    ------------------------------------------------- */

    const actions = document.createElement("div");

    actions.className = "preview-actions";


    /* 티맵 버튼 */

    const tmapButton = document.createElement("button");

    tmapButton.type = "button";
    tmapButton.className =
      "preview-action tmap-action";

    tmapButton.textContent = "티맵으로 길안내";


    /* 카카오내비 버튼 */

    const kakaoNaviButton = document.createElement("button");

    kakaoNaviButton.type = "button";
    kakaoNaviButton.className =
      "preview-action kakao-navi-action";

    kakaoNaviButton.textContent = "카카오내비로 길안내";


    /* 카카오맵 버튼 */

    const mapButton = document.createElement("a");

    mapButton.className =
      "preview-action kakao-map-action";

    mapButton.href = makeKakaoMapUrl(data);
    mapButton.target = "_blank";
    mapButton.rel = "noopener noreferrer";

    mapButton.textContent = "카카오 지도에서 위치 확인";


    /* 상세 페이지 버튼 */

    let detailButton = null;

    if (getText(data.detailUrl)) {

      detailButton = document.createElement("a");

      detailButton.className =
        "preview-action detail-action";

      detailButton.href = data.detailUrl;
      detailButton.target = "_blank";
      detailButton.rel = "noopener noreferrer";

      detailButton.textContent = "상세 페이지 열기";

    }


    /* -------------------------------------------------
       상태 메시지
    ------------------------------------------------- */

    const status = document.createElement("p");

    status.id = "tmapStatus";
    status.className = "preview-status";
    status.style.display = "none";


    /* -------------------------------------------------
       버튼 이벤트
    ------------------------------------------------- */

    tmapButton.addEventListener("click", function () {

      launchTmap(data, status);

    });

    kakaoNaviButton.addEventListener("click", function () {

      launchKakaoNavi(data, status);

    });


    /* -------------------------------------------------
       버튼 배치
    ------------------------------------------------- */

    actions.append(
      tmapButton,
      kakaoNaviButton,
      mapButton
    );

    if (detailButton) {
      actions.appendChild(detailButton);
    }


    /* -------------------------------------------------
       안내문
    ------------------------------------------------- */

    const notice = document.createElement("div");

    notice.className = "preview-notice";

    notice.textContent =
      "내비게이션은 모바일 기기에서 이용할 수 있습니다.\n" +
      "현재 위치를 출발지로 사용하며 목적지는 등록된 좌표를 기준으로 설정합니다.";


    /* -------------------------------------------------
       최종 출력
    ------------------------------------------------- */

    container.append(
      image,
      content,
      actions,
      notice,
      status
    );


    /* -------------------------------------------------
       디버그 로그
    ------------------------------------------------- */

    console.log("[SPA PREVIEW] Facility:", facilityName);

    console.log("[SPA PREVIEW] Shared Data:", data);

    console.log("[SPA PREVIEW] Buttons Created:", {

      tmap: !!container.querySelector(".tmap-action"),

      kakaoNavi: !!container.querySelector(".kakao-navi-action"),

      kakaoMap: !!container.querySelector(".kakao-map-action")

    });

  }


  /* =====================================================
     초기 실행
  ===================================================== */

  const data = decodeData();

  if (!data) {

    container.innerHTML = `
      <div class="loading-state">
        시설 정보를 불러올 수 없습니다.
        <br><br>
        공유 링크가 올바른지 확인하세요.
      </div>
    `;

    if (pageTitle) {
      pageTitle.textContent = "시설 정보를 불러올 수 없습니다.";
    }

    document.title = "시설 정보 | JHH SERVICE";

    console.error("[SPA PREVIEW] Invalid shared data");

    return;

  }

  render(data);

  console.log("[SPA PREVIEW] Initialized");

})();
