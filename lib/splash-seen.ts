// 앱 첫 화면(S5-1 환영)을 이번에(이 탭을 연 뒤) 이미 봤는지. app/welcome-splash.tsx 와 랜딩의 [시작하기]가 같이 쓴다.
// 랜딩에서 시작한 사람은 이미 소개를 읽었으므로, 재료를 남긴 뒤 냉장고 위에 첫 화면이 다시 덮이지 않게 한다 (2026-12-24)

const SEEN_KEY = "fridge-mate:splash-seen";

export function readSplashSeen() {
  if (document.documentElement.dataset.splashSeen === "1") return true;
  try {
    return sessionStorage.getItem(SEEN_KEY) === "1";
  } catch {
    return false;
  }
}

export function markSplashSeen() {
  try {
    sessionStorage.setItem(SEEN_KEY, "1");
  } catch {
    // 저장소를 못 써도 화면은 닫는다
  }
  document.documentElement.dataset.splashSeen = "1";
}
