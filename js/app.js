/* =========================================================
   SPA & SAUNA INFORMATION MANAGER
   Original JSON + LocalStorage Changes
   Kakao Talk Share Integration
========================================================= */

const DATA_URL = "./data_enriched.json";
const STORAGE_KEY = "JMH_SPA_MANAGER_CHANGES_V1";

let originalData = {};
let editingId = null;
let allItems = [];

const $ = id => document.getElementById(id);
const form = $("spaForm");
// =========================================================
// 공유 완료 시설 관리
// =========================================================

const sharedFacilityKeys = new Set();

function getFacilityShareKey(item) {
  return [
    item["시설명"] || "",
    item["원본 주소"] || item["상세주소"] || ""
  ].join("|");
}

function setFacilityShared(card, button) {
  if (card) {
    card.classList.add("is-shared");
  }

  if (button) {
    button.disabled = true;
    button.classList.add("is-shared");
    button.innerHTML = "✓ 공유 완료";
  }
}


/* =========================================================
   유틸리티
========================================================= */

function makeId() {
  return "new_" + Date.now() + "_" +
    Math.random().toString(36).slice(2, 8);
}

function toNumber(value, fallback = null) {
  if (value === "" || value === null || value === undefined) {
    return fallback;
  }

  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function normalizeText(value) {
  return String(value ?? "")
    .normalize("NFC")
    .replace(/\s+/g, "")
    .replace(/[.,·\-()（）]/g, "")
    .toLowerCase();
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function getStorage() {
  try {
    const saved = JSON.parse(
      localStorage.getItem(STORAGE_KEY) || "{}"
    );

    return {
      overrides: saved.overrides || {},
      additions: Array.isArray(saved.additions)
        ? saved.additions
        : [],
      deletedIds: Array.isArray(saved.deletedIds)
        ? saved.deletedIds
        : []
    };

  } catch (error) {
    console.error("LocalStorage 읽기 오류:", error);

    return {
      overrides: {},
      additions: [],
      deletedIds: []
    };
  }
}

function setStorage(data) {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(data)
  );
}

function getItemKey(item) {
  return String(item["시설 ID"]);
}

/* =========================================================
   공유 URL 생성
   kakao.js에서 TravelShareUtils.makePreviewUrl() 사용
========================================================= */

function encodeShareData(data) {
  const json = JSON.stringify(data);
  const bytes = new TextEncoder().encode(json);

  let binary = "";

  bytes.forEach(byte => {
    binary += String.fromCharCode(byte);
  });

  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function makePreviewUrl(data, mode = "") {
  /*
    티맵 길안내 버튼:
    좌표가 있으면 티맵 앱으로 직접 연결
  */

  if (mode === "tmap") {
    const latitude = Number(data.latitude);
    const longitude = Number(data.longitude);

    if (
      Number.isFinite(latitude) &&
      Number.isFinite(longitude) &&
      latitude >= -90 &&
      latitude <= 90 &&
      longitude >= -180 &&
      longitude <= 180 &&
      !(latitude === 0 && longitude === 0)
    ) {
      const params = new URLSearchParams({
        goalname: data.title || "목적지",
        goalx: String(longitude),
        goaly: String(latitude)
      });

      return "tmap://route?" + params.toString();
    }
  }

  /*
    상세 정보 버튼:
    preview.html에 공유 데이터를 전달
  */

  const encoded = encodeShareData(data);

  const basePath = window.location.pathname
    .replace(/index\.html$/i, "")
    .replace(/\/?$/, "/");

  return (
    window.location.origin +
    basePath +
    "preview.html#data=" +
    encoded
  );
}

/*
  kakao.js가 사용하는 전역 유틸리티
*/

window.TravelShareUtils = {
  makePreviewUrl,
  encodeShareData
};

/* =========================================================
   주소 정규화
========================================================= */

function extractRoadAddress(value) {
  const address = String(value ?? "")
    .normalize("NFC")
    .replace(/\s+/g, " ")
    .trim();

  if (!address) return null;

  const match = address.match(
    /([가-힣0-9]+(?:대로|로|길))\s*(\d+(?:-\d+)?)/
  );

  if (!match) return null;

  return {
    road: normalizeText(match[1]),
    number: match[2]
  };
}

function isSameRoadAddress(address1, address2) {
  const a = extractRoadAddress(address1);
  const b = extractRoadAddress(address2);

  if (!a || !b) return false;

  return (
    a.road === b.road &&
    a.number === b.number
  );
}

/* =========================================================
   이름 유사도 (완전일치 요구하지 않기 위함)
========================================================= */

function isNameSimilar(a, b, threshold = 0.7) {
  if (!a || !b) return false;

  // 한쪽이 다른 쪽을 포함하면 통과
  if (a.includes(b) || b.includes(a)) return true;

  const len = Math.max(a.length, b.length);
  const min = Math.min(a.length, b.length);

  if (!len) return false;

  let same = 0;
  for (let i = 0; i < min; i++) {
    if (a[i] === b[i]) same++;
  }

  return same / len >= threshold;
}

/* =========================================================
   원본 JSON 로딩
========================================================= */

async function loadOriginalData() {
  $("dataStatus").textContent = "데이터 로딩 중";

  try {
    const response = await fetch(DATA_URL, {
      cache: "no-store"
    });

    if (!response.ok) {
      throw new Error(
        `JSON 파일을 읽지 못했습니다. HTTP ${response.status}`
      );
    }

    const data = await response.json();

    if (
      !data ||
      typeof data !== "object" ||
      Array.isArray(data)
    ) {
      throw new Error(
        "JSON 최상위 구조가 지역별 객체 형식이 아닙니다."
      );
    }

    originalData = data;

    buildAllItems();

    $("dataStatus").textContent = "원본 데이터 연결 완료";

    renderAll();

  } catch (error) {
    console.error("원본 JSON 로딩 실패:", error);

    $("dataStatus").textContent = "데이터 로딩 실패";

    $("savedList").innerHTML = `
      <div class="empty-state error-state">
        <strong>data_enriched.json을 불러오지 못했습니다.</strong>
        <p>${escapeHtml(error.message)}</p>
        <p>index.html과 같은 폴더에 JSON 파일이 있는지 확인하세요.</p>
        <p>파일을 직접 열지 말고 GitHub Pages 또는 로컬 웹서버에서 실행하세요.</p>
      </div>
    `;

    showMessage(
      "원본 JSON 파일을 불러오지 못했습니다.",
      "error"
    );
  }
}

/* =========================================================
   원본 데이터 + 변경사항 병합
========================================================= */

function buildAllItems() {
  const storage = getStorage();

  const deleted = new Set(
    storage.deletedIds.map(String)
  );

  const overrides = storage.overrides;
  const result = [];

  Object.entries(originalData).forEach(
    ([region, facilities]) => {
      if (!Array.isArray(facilities)) return;

      facilities.forEach(original => {
        const id = String(original["시설 ID"]);

        if (deleted.has(id)) return;

        const merged = {
          ...original,
          ...(overrides[id] || {}),
          __region:
            (overrides[id] || {}).__region || region,
          __isNew: false
        };

        result.push(merged);
      });
    }
  );

  storage.additions.forEach(item => {
    if (!deleted.has(String(item["시설 ID"]))) {
      result.push({
        ...item,
        __region: item.__region || "",
        __isNew: true
      });
    }
  });

  allItems = result;
}

/* =========================================================
   Scola 데이터 신뢰성 검사
   - matched=true
   - 이름 유사도 통과 (완전일치 대신)
   - 도로명 주소 일치
========================================================= */

function isScolaVerified(item) {
  const scola = item.scola;

  if (!scola || !scola.matched) {
    return false;
  }

  const facilityName = normalizeText(
    item["시설명"]
  );

  const scolaName = normalizeText(
    scola.name
  );

  if (!facilityName || !scolaName) {
    return false;
  }

  if (
    facilityName !== scolaName &&
    !isNameSimilar(facilityName, scolaName, 0.7)
  ) {
    return false;
  }

  const facilityAddress =
    item["원본 주소"] ||
    item["상세주소"];

  const scolaAddress =
    scola.road_address;

  if (!facilityAddress || !scolaAddress) {
    return false;
  }

  return isSameRoadAddress(
    facilityAddress,
    scolaAddress
  );
}

/* =========================================================
   검증된 Scola 정보
========================================================= */

function getVerifiedScola(item) {
  return isScolaVerified(item)
    ? item.scola
    : null;
}

/* =========================================================
   카카오톡 공유 데이터 생성
========================================================= */

function createShareData(item) {
  const scola = getVerifiedScola(item);

  const title =
    item["시설명"] || "SPA & SAUNA";

  const address =
    item["원본 주소"] ||
    item["상세주소"] ||
    "";

  const businessHours =
    item["영업시간"] ||
    scola?.business_hours ||
    "";

  const description = [
    item["유형"],
    businessHours,
    address
  ].filter(Boolean).join(" · ");

  const placeId =
    scola?.naver_place_id || "";

  const detailUrl = placeId
    ? (
        "https://map.naver.com/p/entry/place/" +
        encodeURIComponent(placeId)
      )
    : window.location.href.split("#")[0];

  return {
    title,
    description,

    type: item["유형"] || "",

    hours: businessHours || "",

    blogReview:
      scola?.blog_review_count ?? null,

    imageUrl: scola?.thumbnail || "",

    address,

    latitude: item["위도"] ?? "",
    longitude: item["경도"] ?? "",

    detailUrl
  };
}

/* =========================================================
   카카오톡 공유 실행
   kakao.js의 기존 모듈 사용
========================================================= */

async function shareFacility(item, button, card) {
  const key = getFacilityShareKey(item);

  // 이미 공유한 시설은 재공유 방지
  if (sharedFacilityKeys.has(key)) {
    return;
  }

  const originalText = button
    ? button.innerHTML
    : "공유";

  try {
    if (button) {
      button.disabled = true;
      button.innerHTML = "공유 중...";
    }

    const data = createShareData(item);

    await window.KakaoShare.share(data);

    // 공유 요청 성공 시 비활성화 상태 유지
    sharedFacilityKeys.add(key);

    setFacilityShared(card, button);

    console.log("[SHARE] 공유 완료:", key);

  } catch (error) {
    // 취소 또는 오류 발생 시 원래 상태 복구
    if (button) {
      button.disabled = false;
      button.innerHTML = originalText;
    }

    if (card) {
      card.classList.remove("is-shared");
    }

    console.error("[SHARE] 공유 실패:", error);
  }
}

/* =========================================================
   지역 / 유형 목록
========================================================= */

function renderFilters() {
  const regionSelect = $("regionFilter");
  const typeSelect = $("typeFilter");

  const selectedRegion = regionSelect.value;
  const selectedType = typeSelect.value;

  const regions = [...new Set(
    allItems
      .map(item => item.__region)
      .filter(Boolean)
  )].sort((a, b) => a.localeCompare(b, "ko"));

  const types = [...new Set(
    allItems
      .map(item => item["유형"])
      .filter(Boolean)
  )].sort((a, b) => a.localeCompare(b, "ko"));

  regionSelect.innerHTML =
    '<option value="">전체 지역</option>' +
    regions.map(region =>
      `<option value="${escapeHtml(region)}">${escapeHtml(region)}</option>`
    ).join("");

  typeSelect.innerHTML =
    '<option value="">전체 유형</option>' +
    types.map(type =>
      `<option value="${escapeHtml(type)}">${escapeHtml(type)}</option>`
    ).join("");

  regionSelect.value =
    regions.includes(selectedRegion)
      ? selectedRegion
      : "";

  typeSelect.value =
    types.includes(selectedType)
      ? selectedType
      : "";
}

/* =========================================================
   목록 필터링
========================================================= */

function getFilteredItems() {
  const keyword = normalizeText(
    $("searchInput").value
  );

  const region = $("regionFilter").value;
  const type = $("typeFilter").value;

  return allItems.filter(item => {
    if (region && item.__region !== region) {
      return false;
    }

    if (type && item["유형"] !== type) {
      return false;
    }

    if (!keyword) return true;

    const searchable = [
      item["시설명"],
      item["시도"],
      item["시군구"],
      item["읍면동"],
      item["상세주소"],
      item["원본 주소"],
      item["연락처"],
      item["유형"],
      item["scola"]?.name,
      item["scola"]?.naver_place_id
    ]
      .map(normalizeText)
      .join(" ");

    return searchable.includes(keyword);
  });
}

/* =========================================================
   목록 출력
========================================================= */

function renderList() {
  const list = $("savedList");
  const items = getFilteredItems();

  $("savedCount").textContent = items.length;
  $("totalCount").textContent = allItems.length;

  if (!items.length) {
    list.innerHTML = `
      <div class="empty-state">
        검색 결과가 없습니다.
      </div>
    `;
    return;
  }

  const fragment =
    document.createDocumentFragment();

  items.forEach(item => {
    const row = document.createElement("article");

    row.className = "saved-item";

    const scola = getVerifiedScola(item);
    const thumbnail = scola?.thumbnail || "";

    /* 이미지 */

    const image = document.createElement("img");

    image.className = "saved-thumb";
    image.alt = item["시설명"] || "시설 이미지";

    if (thumbnail) {
      image.src = thumbnail;
    } else {
      image.classList.add("no-image");
    }

    image.onerror = () => {
      image.removeAttribute("src");
      image.classList.add("no-image");
    };

    /* 정보 */

    const info = document.createElement("div");

    info.className = "saved-info";

    const title = document.createElement("strong");

    title.textContent =
      item["시설명"] || "시설명 없음";

    const location = document.createElement("small");

    location.textContent = [
      item.__region,
      item["시군구"],
      item["유형"]
    ].filter(Boolean).join(" · ");

    const address = document.createElement("small");

    address.textContent =
      item["원본 주소"] ||
      item["상세주소"] ||
      "주소 정보 없음";

    const review = document.createElement("small");

    if (scola) {
      review.textContent =
        `방문자 리뷰 ${scola.visitor_review_count ?? 0} · ` +
        `블로그 리뷰 ${scola.blog_review_count ?? 0}`;
    } else if (item.scola?.matched) {
      review.textContent =
        `기본 리뷰 ${item["리뷰 수"] ?? 0}건 · ` +
        `Scola 매칭됐으나 검증 실패`;
    } else {
      review.textContent =
        `기본 리뷰 ${item["리뷰 수"] ?? 0}건 · ` +
        `Scola 정보 없음`;
    }

    info.append(
      title,
      location,
      address,
      review
    );

    /* 버튼 영역 */

    const controls = document.createElement("div");

    controls.className = "saved-controls";

    /* 수정 */

    const editBtn = document.createElement("button");

    editBtn.type = "button";
    editBtn.className = "edit-btn";
    editBtn.textContent = "수정";

    editBtn.addEventListener("click", () => {
      loadItem(item["시설 ID"]);
    });

    /* 삭제 */

    const deleteBtn = document.createElement("button");

    deleteBtn.type = "button";
    deleteBtn.className = "delete-btn";
    deleteBtn.textContent = "삭제";

    deleteBtn.addEventListener("click", () => {
      deleteItem(item["시설 ID"]);
    });

    /* 카카오톡 공유 */

    const shareBtn = document.createElement("button");

    shareBtn.type = "button";
    shareBtn.className = "share-btn";
    shareBtn.textContent = "공유";

    shareBtn.addEventListener("click", (event) => {
     event.preventDefault();
     event.stopPropagation();
   
     const card = shareBtn.closest(".saved-item");
     const key = getFacilityShareKey(item);
   
     if (sharedFacilityKeys.has(key)) {
       return;
     }
   
     shareFacility(item, shareBtn, card);
   });
   
   // 이미 공유된 시설이면 처음부터 비활성화
   if (sharedFacilityKeys.has(getFacilityShareKey(item))) {
     setFacilityShared(
       shareBtn.closest(".saved-item"),
       shareBtn
     );
   }

    controls.append(
      editBtn,
      deleteBtn,
      shareBtn
    );

    row.append(
      image,
      info,
      controls
    );

    fragment.appendChild(row);
  });

  list.replaceChildren(fragment);
}

/* =========================================================
   전체 렌더링
========================================================= */

function renderAll() {
  renderFilters();
  renderList();

  const storage = getStorage();

  const changedCount =
    Object.keys(storage.overrides).length +
    storage.additions.length +
    storage.deletedIds.length;

  $("modifiedCount").textContent =
    `변경 ${changedCount}건`;
}

/* =========================================================
   폼 데이터 수집
========================================================= */

function getFormData() {
  const current = editingId
    ? allItems.find(
        item =>
          String(item["시설 ID"]) ===
          String(editingId)
      )
    : null;

  const oldScola = current?.scola || {};

  const scola = {
    ...oldScola,

    matched:
      $("scolaMatched").value === "true",

    match_score:
      toNumber($("scolaScore").value),

    address_hit:
      $("scolaAddressHit").value === "true",

    query:
      $("scolaQuery").value.trim(),

    id:
      toNumber($("scolaId").value, null),

    name:
      $("scolaName").value.trim(),

    naver_place_id:
      $("naverPlaceId").value.trim(),

    visitor_review_count:
      toNumber($("visitorReviews").value),

    blog_review_count:
      toNumber($("blogReviews").value),

    thumbnail:
      $("thumbnail").value.trim(),

    road_address:
      $("roadAddress").value.trim(),

    business_hours:
      $("scolaHours").value.trim()
  };

  return {
    ...(current || {}),

    "시설 ID":
      editingId || makeId(),

    "시설명":
      $("facilityName").value.trim(),

    "유형 코드":
      $("typeCode").value.trim(),

    "유형":
      $("facilityType").value.trim(),

    "영업시간":
      $("businessHours").value.trim(),

    "시도":
      $("province").value.trim(),

    "시군구":
      $("district").value.trim(),

    "읍면동":
      $("town").value.trim(),

    "상세주소":
      $("detailAddress").value.trim(),

    "원본 주소":
      $("originalAddress").value.trim(),

    "연락처":
      $("phone").value.trim(),

    "원본 전화번호":
      $("originalPhone").value.trim(),

    "위도":
      toNumber($("latitude").value),

    "경도":
      toNumber($("longitude").value),

    "평균 평점":
      toNumber($("rating").value, 0),

    "리뷰 수":
      toNumber($("reviewCount").value, 0),

    "조회 수":
      toNumber($("viewCount").value, 0),

    "공유 수":
      toNumber($("shareCount").value, 0),

    "사우나실 보유":
      $("saunaRoom").value,

    "면적(㎡)":
      toNumber($("area").value),

    "scola":
      scola,

    __region:
      $("region").value.trim(),

    __isNew:
      current ? current.__isNew : !editingId
  };
}

/* =========================================================
   폼 검증
========================================================= */

function validateItem(item) {
  if (!item["시설명"]) {
    return "시설명을 입력하세요.";
  }

  if (!item.__region) {
    return "지역 키를 입력하세요.";
  }

  if (
    item["위도"] !== null &&
    (
      item["위도"] < -90 ||
      item["위도"] > 90
    )
  ) {
    return "위도 값이 올바르지 않습니다.";
  }

  if (
    item["경도"] !== null &&
    (
      item["경도"] < -180 ||
      item["경도"] > 180
    )
  ) {
    return "경도 값이 올바르지 않습니다.";
  }

  if (item.scola.thumbnail) {
    try {
      const url = new URL(
        item.scola.thumbnail
      );

      if (
        !["http:", "https:"].includes(url.protocol)
      ) {
        return "썸네일 URL을 확인하세요.";
      }

    } catch {
      return "썸네일 URL 형식이 올바르지 않습니다.";
    }
  }

  return null;
}

/* =========================================================
   저장
========================================================= */

function saveItem(event) {
  event.preventDefault();

  const item = getFormData();
  const error = validateItem(item);

  if (error) {
    showMessage(error, "error");
    return;
  }

  const storage = getStorage();
  const id = String(item["시설 ID"]);

  delete item.__isNew;

  if (editingId) {
    const existing = allItems.find(
      row => String(row["시설 ID"]) === id
    );

    if (existing?.__isNew) {
      const index = storage.additions.findIndex(
        row => String(row["시설 ID"]) === id
      );

      if (index >= 0) {
        storage.additions[index] = item;
      }

    } else {
      storage.overrides[id] = { ...item };
    }

  } else {
    storage.additions.unshift(item);
  }

  storage.deletedIds =
    storage.deletedIds.filter(
      deletedId => String(deletedId) !== id
    );

  try {
    setStorage(storage);

    editingId = id;

    buildAllItems();
    renderAll();

    showMessage(
      "시설 정보가 저장되었습니다."
    );

  } catch (error) {
    console.error("저장 오류:", error);

    showMessage(
      "저장 공간이 부족합니다. 브라우저 저장소를 확인하세요.",
      "error"
    );
  }
}

/* =========================================================
   항목 불러오기
========================================================= */

function loadItem(id) {
  const item = allItems.find(
    row =>
      String(row["시설 ID"]) === String(id)
  );

  if (!item) return;

  editingId = String(item["시설 ID"]);

  $("facilityId").value =
    item["시설 ID"] ?? "";

  $("region").value =
    item.__region ?? "";

  $("facilityName").value =
    item["시설명"] ?? "";

  $("typeCode").value =
    item["유형 코드"] ?? "";

  $("facilityType").value =
    item["유형"] ?? "";

  $("businessHours").value =
    item["영업시간"] ?? "";

  $("province").value =
    item["시도"] ?? "";

  $("district").value =
    item["시군구"] ?? "";

  $("town").value =
    item["읍면동"] ?? "";

  $("detailAddress").value =
    item["상세주소"] ?? "";

  $("originalAddress").value =
    item["원본 주소"] ?? "";

  $("phone").value =
    item["연락처"] ?? "";

  $("originalPhone").value =
    item["원본 전화번호"] ?? "";

  $("latitude").value =
    item["위도"] ?? "";

  $("longitude").value =
    item["경도"] ?? "";

  $("rating").value =
    item["평균 평점"] ?? "";

  $("reviewCount").value =
    item["리뷰 수"] ?? "";

  $("viewCount").value =
    item["조회 수"] ?? "";

  $("shareCount").value =
    item["공유 수"] ?? "";

  $("saunaRoom").value =
    item["사우나실 보유"] ?? "";

  $("area").value =
    item["면적(㎡)"] ?? "";

  const s = item.scola || {};

  $("scolaMatched").value =
    String(!!s.matched);

  $("scolaScore").value =
    s.match_score ?? "";

  $("scolaAddressHit").value =
    String(!!s.address_hit);

  $("scolaId").value =
    s.id ?? "";

  $("scolaQuery").value =
    s.query ?? "";

  $("scolaName").value =
    s.name ?? "";

  $("naverPlaceId").value =
    s.naver_place_id ?? "";

  $("visitorReviews").value =
    s.visitor_review_count ?? "";

  $("blogReviews").value =
    s.blog_review_count ?? "";

  $("thumbnail").value =
    s.thumbnail ?? "";

  $("roadAddress").value =
    s.road_address ?? "";

  $("scolaHours").value =
    s.business_hours ?? "";

  showMessage(
    "시설 정보를 불러왔습니다."
  );

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });
}

/* =========================================================
   삭제
========================================================= */

function deleteItem(id) {
  const item = allItems.find(
    row =>
      String(row["시설 ID"]) === String(id)
  );

  if (!item) return;

  if (
    !confirm(
      `"${item["시설명"]}" 시설을 삭제하시겠습니까?`
    )
  ) {
    return;
  }

  const storage = getStorage();
  const key = String(id);

  storage.additions =
    storage.additions.filter(
      row => String(row["시설 ID"]) !== key
    );

  delete storage.overrides[key];

  if (!storage.deletedIds.includes(key)) {
    storage.deletedIds.push(key);
  }

  setStorage(storage);

  if (editingId === key) {
    resetForm();
  }

  buildAllItems();
  renderAll();

  showMessage(
    "시설 정보가 삭제되었습니다."
  );
}

/* =========================================================
   새로 작성
========================================================= */

function resetForm() {
  form.reset();

  editingId = null;

  $("facilityId").value = "";

  showMessage(
    "새 시설 정보를 입력할 수 있습니다."
  );
}

/* =========================================================
   메시지
========================================================= */

function showMessage(
  message,
  type = "success"
) {
  const el = $("message");

  el.textContent = message;
  el.className = "message " + type;
}

/* =========================================================
   전체 JSON 내보내기
========================================================= */

function exportJson() {
  const output = {};

  allItems.forEach(item => {
    const region =
      item.__region ||
      item["시도"] ||
      "기타";

    if (!output[region]) {
      output[region] = [];
    }

    const cleanItem = { ...item };

    delete cleanItem.__region;
    delete cleanItem.__isNew;

    output[region].push(cleanItem);
  });

  const blob = new Blob(
    [
      JSON.stringify(output, null, 2)
    ],
    {
      type: "application/json;charset=utf-8"
    }
  );

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = "data_enriched_updated.json";

  document.body.appendChild(link);

  link.click();

  link.remove();

  URL.revokeObjectURL(url);

  showMessage(
    "전체 시설 JSON 파일을 내보냈습니다."
  );
}

/* =========================================================
   변경사항 초기화
========================================================= */

function resetChanges() {
  if (
    !confirm(
      "브라우저에 저장된 신규 등록·수정·삭제 기록을 모두 초기화할까요?"
    )
  ) {
    return;
  }

  localStorage.removeItem(STORAGE_KEY);

  editingId = null;
  form.reset();

  buildAllItems();
  renderAll();

  showMessage(
    "변경사항을 초기화했습니다."
  );
}

/* =========================================================
   이벤트 등록
========================================================= */

form.addEventListener(
  "submit",
  saveItem
);

$("newBtn").addEventListener(
  "click",
  resetForm
);

$("searchInput").addEventListener(
  "input",
  renderList
);

$("regionFilter").addEventListener(
  "change",
  renderList
);

$("typeFilter").addEventListener(
  "change",
  renderList
);

$("exportBtn").addEventListener(
  "click",
  exportJson
);

$("resetChangesBtn").addEventListener(
  "click",
  resetChanges
);

/* =========================================================
   시작
========================================================= */

loadOriginalData();

console.log("[SPA MANAGER] Initialized");
console.log(
  "[SPA MANAGER] TravelShareUtils:",
  !!window.TravelShareUtils
);
console.log(
  "[SPA MANAGER] KakaoShare:",
  !!window.KakaoShare
);
