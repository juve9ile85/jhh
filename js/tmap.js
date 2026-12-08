
/* =========================================================
   TMAP + KAKAO NAVIGATION
   Travel Preview Page
========================================================= */

(function () {

  "use strict";

  const container = document.getElementById("previewContent");

  if (!container) return;

  /* -----------------------------------------------------
     공유 데이터 디코딩
  ----------------------------------------------------- */

  function decodeData() {

    try {

      const hash = window.location.hash.substring(1);

      const params = new URLSearchParams(hash);

      const encoded = params.get("data");

      if (!encoded) return null;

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

      console.error("Travel Data Decode Error:", error);

      return null;

    }

  }

  /* -----------------------------------------------------
     좌표 검증
  ----------------------------------------------------- */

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

    return true;

  }

  /* -----------------------------------------------------
     TMAP URL 생성
  ----------------------------------------------------- */

  function makeTmapUrl(data) {

    const params = new URLSearchParams({

      goalname: data.title,

      goalx: String(data.longitude),

      goaly: String(data.latitude)

    });

    return "tmap://route?" + params.toString();

  }

  /* -----------------------------------------------------
     티맵 실행
  ----------------------------------------------------- */

  function launchTmap(data, status) {

    if (!validateCoordinates(data)) {

      status.textContent = "목적지 좌표가 올바르지 않습니다.";

      status.style.display = "block";

      return;

    }

    const url = makeTmapUrl(data);

    status.textContent = "티맵 앱 실행을 요청했습니다.";

    status.style.display = "block";

    window.location.href = url;

    setTimeout(() => {

      status.textContent =
        "티맵이 실행되지 않았다면 앱 설치 여부를 확인하세요.";

    }, 1800);

  }

  /* -----------------------------------------------------
     KAKAO NAVIGATION 실행
  ----------------------------------------------------- */

  function launchKakaoNavi(data, status) {

    if (!validateCoordinates(data)) {

      status.textContent = "목적지 좌표가 올바르지 않습니다.";

      status.style.display = "block";

      return;

    }

    if (
      !window.KakaoShare ||
      !KakaoShare.isReady()
    ) {

      status.textContent =
        "카카오 SDK가 준비되지 않았습니다. 페이지를 새로고침해 주세요.";

      status.style.display = "block";

      return;

    }

    try {

      status.textContent =
        "카카오내비 실행을 요청했습니다.";

      status.style.display = "block";

      KakaoShare.startNavi(data);

    } catch (error) {

      console.error("Kakao Navi Error:", error);

      status.textContent =
        "카카오내비 실행에 실패했습니다. 앱 설치 여부와 설정을 확인하세요.";

      status.style.display = "block";

    }

  }

  /* -----------------------------------------------------
     화면 출력
  ----------------------------------------------------- */

  function render(data) {

    container.innerHTML = "";

    /* 이미지 */

    const image = document.createElement("img");

    image.className = "preview-image";

    image.src = data.imageUrl;

    image.alt = data.title;

    image.onerror = () => {

      image.style.display = "none";

    };

    /* 콘텐츠 */

    const content = document.createElement("div");

    content.className = "preview-content";

    const title = document.createElement("h2");

    title.textContent = data.title;

    const description = document.createElement("p");

    description.className = "preview-description";

    description.textContent = data.description;

    const address = document.createElement("div");

    address.className = "preview-address";

    address.textContent = "여행지 주소: " + data.address;

    /* 버튼 영역 */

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

    mapButton.href =
      "https://map.kakao.com/link/search/" +
      encodeURIComponent(data.address);

    mapButton.target = "_blank";

    mapButton.rel = "noopener noreferrer";

    mapButton.textContent = "카카오 지도에서 위치 확인";

    /* 상세 페이지 버튼 */

    let detailButton = null;

    if (data.detailUrl) {

      detailButton = document.createElement("a");

      detailButton.className =
        "preview-action detail-action";

      detailButton.href = data.detailUrl;

      detailButton.target = "_blank";

      detailButton.rel = "noopener noreferrer";

      detailButton.textContent = "상세 페이지 열기";

    }

    /* 상태 메시지 */

    const status = document.createElement("p");

    status.id = "tmapStatus";

    status.className = "preview-notice";

    status.style.display = "none";

    /* 버튼 이벤트 */

    tmapButton.addEventListener("click", () => {

      launchTmap(data, status);

    });

    kakaoNaviButton.addEventListener("click", () => {

      launchKakaoNavi(data, status);

    });

    /* 버튼 배치 */

    actions.append(
      tmapButton,
      kakaoNaviButton,
      mapButton
    );

    if (detailButton) {

      actions.appendChild(detailButton);

    }

    /* 안내문 */

    const notice = document.createElement("div");

    notice.className = "preview-notice";

    notice.textContent =
      "내비게이션 기능은 모바일 기기에서 사용할 수 있습니다. " +
      "현재 위치를 출발지로 사용하며 목적지는 등록된 좌표를 기준으로 설정합니다.";

    /* 최종 출력 */

    content.append(
      title,
      description,
      address
    );

    container.append(
      image,
      content,
      actions,
      notice,
      status
    );

  }

  /* -----------------------------------------------------
     초기 실행
  ----------------------------------------------------- */

  const data = decodeData();

  if (!data) {

    container.innerHTML = `
      <div class="loading-state">
        여행 정보를 불러올 수 없습니다.<br><br>
        공유 링크가 올바른지 확인하세요.
      </div>
    `;

    return;

  }

  render(data);

  console.log("[TRAVEL NAVIGATION] Preview Initialized");

})();
