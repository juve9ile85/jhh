
/* =========================================================
   KAKAO TALK SHARE + KAKAO NAVI
   Kakao JavaScript SDK 2.x
========================================================= */

const KAKAO_JS_KEY = "fcd100899d06ae17fabdc99cc92a62a5";

/* =========================================================
   KAKAO SDK INITIALIZE
========================================================= */

if (
  KAKAO_JS_KEY &&
  !KAKAO_JS_KEY.includes("여기에") &&
  window.Kakao &&
  !Kakao.isInitialized()
) {
  Kakao.init(KAKAO_JS_KEY);
}

/* =========================================================
   KAKAO SHARE MODULE
========================================================= */

window.KakaoShare = {

  /* SDK 초기화 확인 */
  isReady() {

    return !!(
      window.Kakao &&
      Kakao.isInitialized()
    );

  },

  /* =====================================================
     KAKAO TALK SHARE
  ===================================================== */

  async share(data) {

    if (!this.isReady()) {
      throw new Error(
        "카카오 SDK가 초기화되지 않았습니다. JavaScript 키를 확인하세요."
      );
    }

    if (!window.TravelShareUtils) {
      throw new Error(
        "여행지 데이터 처리 모듈이 준비되지 않았습니다."
      );
    }

    const previewUrl =
      TravelShareUtils.makePreviewUrl(data);

    const tmapUrl =
      TravelShareUtils.makePreviewUrl(data, "tmap");

    const shareTemplate = {

      objectType: "location",

      address: data.address,

      addressTitle: data.title,

      content: {

        title: data.title,

        description: data.description,

        imageUrl: data.imageUrl,

        imageWidth: 1200,

        imageHeight: 675,

        link: {
          webUrl: previewUrl,
          mobileWebUrl: previewUrl
        }

      },

      buttons: [

        {
          title: "티맵 길안내",

          link: {
            webUrl: tmapUrl,
            mobileWebUrl: tmapUrl
          }
        },

        {
          title: "상세 정보",

          link: {
            webUrl: previewUrl,
            mobileWebUrl: previewUrl
          }
        }

      ]

    };

    return Kakao.Share.sendDefault(shareTemplate);

  },

  /* =====================================================
     KAKAO NAVIGATION
     카카오내비 앱 실행
  ===================================================== */

  startNavi(data) {

    if (!this.isReady()) {
      alert(
        "카카오 SDK가 초기화되지 않았습니다."
      );
      return;
    }

    if (
      !window.Kakao.Navi ||
      typeof Kakao.Navi.start !== "function"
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

    Kakao.Navi.start({

      name: data.title,

      x: longitude,

      y: latitude,

      coordType: "wgs84"

    });

  }

};

/* =========================================================
   DEBUG
========================================================= */

console.log(
  "[KAKAO SHARE] Initialized:",
  window.KakaoShare.isReady()
);
