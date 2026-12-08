
/* =========================================================
   KAKAO TALK SHARE
   Kakao JavaScript SDK 2.x
========================================================= */

const KAKAO_JS_KEY = "여기에_카카오_JavaScript_키_입력";

if (
  KAKAO_JS_KEY &&
  !KAKAO_JS_KEY.includes("여기에") &&
  window.Kakao &&
  !Kakao.isInitialized()
) {
  Kakao.init(KAKAO_JS_KEY);
}

window.KakaoShare = {

  isReady() {
    return !!(
      window.Kakao &&
      Kakao.isInitialized()
    );
  },

  async share(data) {

    if (!this.isReady()) {
      throw new Error(
        "카카오 SDK가 초기화되지 않았습니다. JavaScript 키를 확인하세요."
      );
    }

    if (!window.TravelShareUtils) {
      throw new Error("여행지 데이터 처리 모듈이 준비되지 않았습니다.");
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
  }

};
