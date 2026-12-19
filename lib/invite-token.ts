// 붙여 넣은 글에서 초대 토큰 꺼내기 (slices.md S21 /invite)
//  - "https://…/invite/토큰" 같은 링크 전체 (앞뒤에 다른 글이 붙어 있어도 된다)
//  - 토큰만
// 토큰은 영문·숫자·-·_ 로만 되어 있다 (S8: 32바이트 base64url)
export function inviteTokenFrom(text: string): string | null {
  const fromLink = text.match(/\/invite\/([A-Za-z0-9_-]{16,})/);
  if (fromLink) return fromLink[1];
  const bare = text.trim();
  return /^[A-Za-z0-9_-]{16,}$/.test(bare) ? bare : null;
}
