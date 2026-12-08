
/* =========================================================
   TMAP NAVIGATION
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

  function launchTmap(data) {

    const url = makeTmapUrl(data);

    const status = document.getElementById("tmapStatus");

    status.textContent = "티맵 앱 실행을 요청했습니다.";

    window.location.href = url;

    setTimeout(() => {

      status.textContent =
        "티맵이 실행되지 않았다면 앱 설치 여부를 확인하세요.";

    }, 1800);

  }

  /* -----------------------------------------------------
     화면 출력
  ----------------------------------------------------- */

  function render(data) {

    container.innerHTML = "";

    const image = document.createElement("img");

    image.className = "preview-image";

    image.src = data.imageUrl;

    image.alt = data.title;

    image.onerror = () => {
      image.style.display = "none";
    };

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

    const actions = document.createElement("div");

    actions.className = "preview-actions";

    const tmapButton = document.createElement("button");

    tmapButton.type = "button";

    tmapButton.className =
      "preview-action tmap-action";

    tmapButton.textContent = "티맵으로 길안내";

    tmapButton.addEventListener("click", () => {

      launchTmap(data);

    });

    const mapButton = document.createElement("a");

    mapButton.className =
      "preview-action kakao-map-action";

    mapButton.href =
      "https://map.kakao.com/link/search/" +
      encodeURIComponent(data.address);

    mapButton.target = "_blank";

    mapButton.rel = "noopener noreferrer";

    mapButton.textContent = "카카오 지도에서 위치 확인";

    actions.append(tmapButton, mapButton);

    if (data.detailUrl) {

      const detailButton = document.createElement("a");

      detailButton.className =
        "preview-action detail-action";

      detailButton.href = data.detailUrl;

      detailButton.target = "_blank";

      detailButton.rel = "noopener noreferrer";

      detailButton.textContent = "상세 페이지 열기";

      actions.appendChild(detailButton);

    }

    const notice = document.createElement("div");

    notice.className = "preview-notice";

    notice.textContent =
      "티맵 길안내는 티맵 앱이 설치된 모바일 기기에서 사용할 수 있습니다. " +
      "현재 위치를 출발지로 사용하며 목적지는 등록된 좌표를 기준으로 설정합니다.";

    const status = document.createElement("p");

    status.id = "tmapStatus";

    status.className = "preview-notice";

    status.style.display = "none";

    content.append(title, description, address);

    container.append(
      image,
      content,
      actions,
      notice,
      status
    );

    tmapButton.addEventListener("click", () => {

      status.style.display = "block";

    });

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

  console.log("[TMAP] Preview Initialized");

})();
