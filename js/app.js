
/* =========================================================
   TRAVEL CONTENT MANAGER
   LocalStorage + Preview + Kakao Share
========================================================= */

const STORAGE_KEY = "JMH_TRAVEL_CONTENTS_V1";

let editingId = null;

const $ = (id) => document.getElementById(id);

const form = $("travelForm");

/* =========================================================
   데이터 인코딩 / 공유 URL
========================================================= */

window.TravelShareUtils = {

  encodeData(data) {

    const bytes = new TextEncoder().encode(
      JSON.stringify(data)
    );

    let binary = "";

    bytes.forEach(byte => {
      binary += String.fromCharCode(byte);
    });

    return btoa(binary)
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=/g, "");
  },

  makePreviewUrl(data, action = "") {

    const url = new URL(
      "preview.html",
      window.location.href
    );

    if (action) {
      url.searchParams.set("action", action);
    }

    url.hash = "data=" + this.encodeData(data);

    return url.href;
  }

};

/* =========================================================
   저장 데이터
========================================================= */

function getSavedItems() {

  try {

    const data = JSON.parse(
      localStorage.getItem(STORAGE_KEY) || "[]"
    );

    return Array.isArray(data) ? data : [];

  } catch (error) {

    console.error("저장 데이터 읽기 오류:", error);

    return [];

  }

}

function saveItems(items) {

  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(items)
  );

}

/* =========================================================
   입력 데이터 수집
========================================================= */

function getFormData() {

  return {

    id: editingId || createId(),

    title: $("title").value.trim(),

    description: $("description").value.trim(),

    imageUrl: $("imageUrl").value.trim(),

    address: $("address").value.trim(),

    latitude: Number($("latitude").value),

    longitude: Number($("longitude").value),

    detailUrl: $("detailUrl").value.trim(),

    updatedAt: new Date().toISOString()

  };

}

function createId() {

  if (window.crypto && crypto.randomUUID) {
    return crypto.randomUUID();
  }

  return "travel_" + Date.now() + "_" +
    Math.random().toString(36).slice(2);

}

/* =========================================================
   데이터 검증
========================================================= */

function validateData(data) {

  if (!data.title) {
    return "여행지 제목을 입력하세요.";
  }

  if (!data.description) {
    return "여행지 설명을 입력하세요.";
  }

  if (!data.imageUrl) {
    return "대표 이미지 URL을 입력하세요.";
  }

  try {

    const image = new URL(data.imageUrl);

    if (image.protocol !== "https:") {
      return "이미지 주소는 HTTPS 주소를 사용하세요.";
    }

  } catch (error) {

    return "올바른 이미지 URL을 입력하세요.";

  }

  if (!data.address) {
    return "여행지 주소를 입력하세요.";
  }

  if (
    !Number.isFinite(data.latitude) ||
    data.latitude < -90 ||
    data.latitude > 90
  ) {
    return "위도를 올바르게 입력하세요.";
  }

  if (
    !Number.isFinite(data.longitude) ||
    data.longitude < -180 ||
    data.longitude > 180
  ) {
    return "경도를 올바르게 입력하세요.";
  }

  if (data.detailUrl) {

    try {

      const detail = new URL(data.detailUrl);

      if (!["http:", "https:"].includes(detail.protocol)) {
        return "상세 페이지 주소를 확인하세요.";
      }

    } catch (error) {

      return "상세 페이지 URL이 올바르지 않습니다.";

    }

  }

  return null;

}

/* =========================================================
   메시지 표시
========================================================= */

function showMessage(message, type = "success") {

  const el = $("message");

  el.textContent = message;

  el.className = "message " + type;

}

/* =========================================================
   이미지 미리보기
========================================================= */

function updateImagePreview(url) {

  const img = $("imagePreview");

  const placeholder = $("imagePlaceholder");

  img.style.display = "none";

  placeholder.style.display = "block";

  if (!url) return;

  img.onload = () => {

    img.style.display = "block";

    placeholder.style.display = "none";

  };

  img.onerror = () => {

    img.style.display = "none";

    placeholder.style.display = "block";

    placeholder.textContent = "IMAGE LOAD FAILED";

  };

  img.src = url;

}

/* =========================================================
   저장하기
========================================================= */

function saveTravel() {

  const data = getFormData();

  const error = validateData(data);

  if (error) {

    showMessage(error, "error");

    return;

  }

  const items = getSavedItems();

  const index = items.findIndex(
    item => item.id === data.id
  );

  if (index >= 0) {

    items[index] = data;

  } else {

    items.unshift(data);

  }

  try {

    saveItems(items);

    editingId = data.id;

    renderSavedList();

    showMessage("여행지 정보가 저장되었습니다.");

  } catch (error) {

    console.error("저장 오류:", error);

    showMessage(
      "저장에 실패했습니다. 브라우저 저장 공간을 확인하세요.",
      "error"
    );

  }

}

/* =========================================================
   저장 목록 출력
========================================================= */

function renderSavedList() {

  const items = getSavedItems();

  const list = $("savedList");

  $("savedCount").textContent = items.length;

  if (!items.length) {

    list.innerHTML = `
            <div class="empty-state">
                저장된 여행지가 없습니다.
            </div>
        `;

    return;

  }

  list.innerHTML = "";

  items.forEach(item => {

    const row = document.createElement("div");

    row.className = "saved-item";

    const image = document.createElement("img");

    image.src = item.imageUrl;

    image.alt = item.title;

    image.onerror = () => {
      image.style.visibility = "hidden";
    };

    const info = document.createElement("div");

    info.className = "saved-info";

    const title = document.createElement("strong");

    title.textContent = item.title;

    const date = document.createElement("small");

    date.textContent = item.address;

    const controls = document.createElement("div");

    controls.className = "saved-controls";

    const editBtn = document.createElement("button");

    editBtn.type = "button";

    editBtn.textContent = "불러오기";

    editBtn.addEventListener("click", () => {
      loadTravel(item.id);
    });

    const deleteBtn = document.createElement("button");

    deleteBtn.type = "button";

    deleteBtn.className = "delete-btn";

    deleteBtn.textContent = "삭제";

    deleteBtn.addEventListener("click", () => {
      deleteTravel(item.id);
    });

    info.append(title, date);

    controls.append(editBtn, deleteBtn);

    row.append(image, info, controls);

    list.appendChild(row);

  });

}

/* =========================================================
   저장된 여행지 불러오기
========================================================= */

function loadTravel(id) {

  const item = getSavedItems().find(
    data => data.id === id
  );

  if (!item) return;

  editingId = item.id;

  $("title").value = item.title;

  $("description").value = item.description;

  $("imageUrl").value = item.imageUrl;

  $("address").value = item.address;

  $("latitude").value = item.latitude;

  $("longitude").value = item.longitude;

  $("detailUrl").value = item.detailUrl || "";

  updateImagePreview(item.imageUrl);

  updateDescriptionCount();

  showMessage("저장된 여행지를 불러왔습니다.");

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });

}

/* =========================================================
   여행지 삭제
========================================================= */

function deleteTravel(id) {

  if (!confirm("이 여행지 정보를 삭제하시겠습니까?")) {
    return;
  }

  const items = getSavedItems().filter(
    item => item.id !== id
  );

  saveItems(items);

  if (editingId === id) {
    resetForm();
  }

  renderSavedList();

  showMessage("여행지 정보가 삭제되었습니다.");

}

/* =========================================================
   새로 작성
========================================================= */

function resetForm() {

  form.reset();

  editingId = null;

  $("imagePreview").style.display = "none";

  $("imagePreview").removeAttribute("src");

  $("imagePlaceholder").style.display = "block";

  $("imagePlaceholder").textContent = "IMAGE PREVIEW";

  updateDescriptionCount();

  showMessage("새로운 여행지를 작성할 수 있습니다.");

}

/* =========================================================
   미리보기
========================================================= */

function openPreview() {

  const data = getFormData();

  const error = validateData(data);

  if (error) {

    showMessage(error, "error");

    return;

  }

  const url = TravelShareUtils.makePreviewUrl(data);

  window.open(
    url,
    "_blank",
    "noopener"
  );

}

/* =========================================================
   카카오톡 공유
========================================================= */

async function shareTravel() {

  const data = getFormData();

  const error = validateData(data);

  if (error) {

    showMessage(error, "error");

    return;

  }

  try {

    if (!window.KakaoShare) {
      throw new Error("카카오톡 모듈을 불러오지 못했습니다.");
    }

    if (!KakaoShare.isReady()) {

      throw new Error(
        "카카오 JavaScript 키를 확인하세요."
      );

    }

    $("shareBtn").disabled = true;

    $("shareBtn").textContent = "공유창 여는 중...";

    await KakaoShare.share(data);

    showMessage(
      "카카오톡 공유 요청이 완료되었습니다."
    );

  } catch (error) {

    console.error("Kakao Share Error:", error);

    showMessage(
      error.message || "카카오톡 공유에 실패했습니다.",
      "error"
    );

  } finally {

    $("shareBtn").disabled = false;

    $("shareBtn").innerHTML =
      '<span class="kakao-icon">K</span> 카카오톡 공유';

  }

}

/* =========================================================
   글자 수
========================================================= */

function updateDescriptionCount() {

  $("descriptionCount").textContent =
    $("description").value.length;

}

/* =========================================================
   이벤트 등록
========================================================= */

$("imageUrl").addEventListener("input", event => {

  updateImagePreview(event.target.value);

});

$("description").addEventListener("input", updateDescriptionCount);

$("saveBtn").addEventListener("click", saveTravel);

$("newBtn").addEventListener("click", resetForm);

$("previewBtn").addEventListener("click", openPreview);

$("shareBtn").addEventListener("click", shareTravel);

/* =========================================================
   초기화
========================================================= */

renderSavedList();

updateDescriptionCount();

console.log("[TRAVEL MANAGER] Initialized");

