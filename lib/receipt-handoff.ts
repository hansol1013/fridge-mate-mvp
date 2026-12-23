// 영수증 창([+], 모든 탭 화면)과 읽는 화면(/items/new?photo=…) 사이에서 넘겨주는 것 (slices.md S24).
// 사진은 주소나 저장소에 두지 않고 화면을 옮기는 동안만 메모리에 둔다. 새로 고치면 사라진다.

export type AddStep = "way" | "receipt";

/** 로그인이나 첫 설정을 마치면 냉장고에서 영수증 창(S24-1)이 열리는 주소 */
export const ADD_RECEIPT_PATH = "/?add=receipt";

/** 한 번에 넣을 수 있는 사진 수. 하루에 읽을 수 있는 장수와 같다 (supabase receipt_block) */
export const PHOTO_COUNT_MAX = 5;

let held: { id: string; files: File[] } | null = null;
let nextOpen: AddStep | null = null;

/** 고른 사진을 맡기고 읽는 화면의 주소를 받는다 */
export function holdPhotos(files: File[]): string {
  held = { id: Date.now().toString(36), files };
  return `/items/new?photo=${held.id}`;
}

export function heldPhotos(id: string): File[] | null {
  return held?.id === id ? held.files : null;
}

export function dropPhotos() {
  held = null;
}

/** 보던 화면으로 돌아가면 창을 이 단계로 다시 연다 */
export function openNext(step: AddStep) {
  nextOpen = step;
}

export function takeOpenNext(): AddStep | null {
  const step = nextOpen;
  nextOpen = null;
  return step;
}
