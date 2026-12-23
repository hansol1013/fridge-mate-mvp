"use client";

import { useEffect, useRef, useState } from "react";
import { type Receipt, type ReceiptRead, joinReceipts } from "@/lib/receipt";
import { Mascot } from "../../components";
import { button } from "../../ui";

// S24-2 읽는 중 (Figma 316:3717) · 못 읽음 (316:3744), slices.md S24.
// 사진을 한 장씩 줄인 다음 서버(/api/receipt)로 함께 보내고, 읽은 재료를 한 목록으로 합친다. 한 장이라도 읽으면 다음으로 간다. 사진은 어디에도 저장하지 않는다.

/** 긴 쪽 길이. 더 크게 보내도 AI 가 줄여서 읽는다 */
const PHOTO_EDGE = 2400;
// 서버는 60초 안에 끝난다
const WAIT_MS = 65_000;

/** open: 사진 파일을 열 수 없음 · photo: 글자를 못 읽음 · lost: 인터넷 끊김, 시간 초과 · failed: 우리 쪽 문제 */
type Problem = "open" | "photo" | "lost" | "failed";

const PROBLEM: Record<Problem, { title: string; description: string }> = {
  open: { title: "이 사진은 열 수 없어요", description: "카메라로 찍거나 다른 사진을 골라 주세요" },
  photo: { title: "글자를 읽지 못했어요", description: "밝은 곳에서 평평하게 펴고 찍어 주세요" },
  lost: { title: "연결이 끊겨 읽지 못했어요", description: "인터넷 연결을 확인하고 다시 해 주세요" },
  failed: { title: "지금은 영수증을 읽지 못했어요", description: "잠시 뒤 다시 해 주세요" },
};

/** 사진 한 장의 결과. blocked: 로그인·횟수처럼 창에서 알려야 하는 일 */
type Outcome = Receipt | Problem | "day" | "blocked";
const isRead = (o: Outcome | undefined): o is Receipt => typeof o === "object";

async function send(photo: Blob, signal: AbortSignal): Promise<Outcome> {
  try {
    const response = await fetch("/api/receipt", {
      method: "POST",
      body: photo,
      headers: { "Content-Type": "image/jpeg" },
      signal,
    });
    const answer: { receipt?: Receipt; error?: string } = await response.json().catch(() => ({}));
    if (signal.aborted) return "lost";
    if (response.ok && answer.receipt) return answer.receipt;
    if (answer.error === "photo" || answer.error === "unreadable") return "photo";
    if (answer.error === "day") return "day";
    return answer.error && answer.error !== "failed" ? "blocked" : "failed";
  } catch {
    return "lost";
  }
}

/** 방향을 바로 세우고 줄여서 JPEG 로 바꾼다. 찍은 곳 같은 사진 속 정보도 함께 지워진다 */
async function shrink(file: File): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const scale = Math.min(1, PHOTO_EDGE / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("canvas");
    // 투명한 그림은 바탕이 검게 바뀌므로 흰색을 먼저 칠한다
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", 0.85));
    if (!blob) throw new Error("jpeg");
    return blob;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function ReceiptReading({
  files,
  onRead,
  onQuit,
  onRetake,
  onType,
}: {
  files: File[];
  onRead: (receipt: ReceiptRead) => void;
  /** 그만두기 → S24-0 */
  onQuit: () => void;
  /** 다시 찍기, 또는 로그인·횟수처럼 창에서 알려야 하는 일 → S24-1 */
  onRetake: () => void;
  onType: () => void;
}) {
  const [attempt, setAttempt] = useState(0);
  const [previews, setPreviews] = useState<string[]>([]);
  const [readCount, setReadCount] = useState(0);
  const [problem, setProblem] = useState<Problem | null>(null);
  const title = useRef<HTMLHeadingElement>(null);
  // 이미 보낸 차례. 보낸 사진을 저절로 또 보내면 요금과 오늘 횟수가 한 번 더 든다
  const sent = useRef<number | null>(null);
  // 사진마다의 결과. [다시 하기]는 연결이 끊겼거나 우리 쪽 문제였던 사진만 다시 보낸다
  const outcomes = useRef<(Outcome | undefined)[]>([]);
  const done = useRef({ onRead, onRetake });
  useEffect(() => {
    done.current = { onRead, onRetake };
  });

  useEffect(() => {
    const stop = new AbortController();
    const urls: string[] = [];
    /** 한 장이라도 읽었으면 합쳐서 다음으로 간다 */
    function finish(): boolean {
      const receipts = outcomes.current.filter(isRead);
      if (receipts.length === 0) return false;
      const unread = files.map((_, i) => outcomes.current[i]).filter((o) => !isRead(o));
      done.current.onRead({
        ...joinReceipts(receipts),
        photos: files.length,
        missed: unread.length,
        overDay: unread.length > 0 && unread.every((o) => o === "day"),
      });
      return true;
    }
    async function read() {
      // 읽는 중에 다른 화면에 갔다 왔다. 다시 보낼지는 [다시 하기]로 정하게 한다
      // 그 전에 읽은 사진이 있으면 버리지 않고 그것으로 이어 간다
      if (sent.current === attempt) return finish() || setProblem("lost");
      const results = outcomes.current;
      const ready: { index: number; photo: Blob }[] = [];
      // 큰 사진을 한꺼번에 열면 휴대폰 메모리가 모자랄 수 있어 한 장씩 줄인다
      for (const [index, file] of files.entries()) {
        const before = results[index];
        if (before && before !== "lost" && before !== "failed") continue;
        try {
          ready.push({ index, photo: await shrink(file) });
        } catch {
          results[index] = "open";
        }
        if (stop.signal.aborted) return;
      }
      urls.push(...ready.map(({ photo }) => URL.createObjectURL(photo)));
      setPreviews([...urls]);
      if (ready.length > 0) {
        sent.current = attempt;
        const timer = window.setTimeout(() => stop.abort("timeout"), WAIT_MS);
        await Promise.all(
          ready.map(async ({ index, photo }) => {
            results[index] = await send(photo, stop.signal);
            if (!stop.signal.aborted) setReadCount(results.filter(isRead).length);
          }),
        );
        window.clearTimeout(timer);
      }
      // 화면을 떠나서 멈춘 것이면 아무것도 하지 않는다
      if (stop.signal.aborted && stop.signal.reason !== "timeout") return;

      if (finish()) return;
      // 모두 횟수나 로그인 때문이면 창에서 알린다. 다른 까닭이 섞였으면 그 까닭을 알린다
      if (results.every((o) => o === "day" || o === "blocked")) return done.current.onRetake();
      // 다시 하면 될 수 있는 문제를 먼저 알린다
      setProblem((["lost", "failed", "photo", "open"] as const).find((p) => results.includes(p)) ?? "failed");
    }
    read();
    return () => {
      stop.abort();
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [files, attempt]);

  useEffect(() => {
    title.current?.focus();
  }, [problem]);

  const heading = (text: string) => (
    <h1 ref={title} tabIndex={-1} className="text-tutie-3 font-semibold break-keep text-font-gray-900 focus:outline-none">
      {text}
    </h1>
  );
  const footer = "flex gap-2 px-4 pt-3 pb-[calc(40px+env(safe-area-inset-bottom))]";

  if (problem) {
    const { title: text, description } = PROBLEM[problem];
    return (
      <div data-testid={`receipt-problem-${problem}`} className="flex flex-1 flex-col">
        <div className="flex flex-1 flex-col items-center justify-center gap-3 px-4 py-8 text-center">
          <Mascot face="soon" />
          <div className="flex flex-col gap-2">
            {heading(text)}
            <p className="text-body-2 break-keep text-font-gray-700">{description}</p>
          </div>
        </div>
        {problem === "photo" || problem === "open" ? (
          <div className={footer}>
            <button type="button" onClick={onRetake} className={button("primary", "md", "flex-1 px-2")}>
              다시 찍기
            </button>
            <button type="button" onClick={onType} className={button("secondary", "md", "flex-1 px-2")}>
              직접 입력하기
            </button>
          </div>
        ) : (
          <div className={`${footer} flex-wrap`}>
            <button
              type="button"
              onClick={() => {
                setProblem(null);
                setPreviews([]); // 앞에서 만든 미리 보기 주소는 이미 지웠다
                setAttempt(attempt + 1);
              }}
              className={button("primary", "md", "flex-1 px-2")}
            >
              다시 하기
            </button>
            <button type="button" onClick={onRetake} className={button("tonal", "md", "flex-1 px-2")}>
              다시 찍기
            </button>
            <button type="button" onClick={onType} className={button("secondary", "md", "w-full")}>
              직접 입력하기
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div data-testid="receipt-reading" className="flex flex-1 flex-col">
      <div className="flex flex-1 flex-col items-center justify-center gap-6 px-4 py-8 text-center">
        <div className="flex flex-wrap justify-center gap-2 motion-safe:animate-pulse">
          {(previews.length > 0 ? previews : [null]).map((preview, i) => (
            <div
              key={preview ?? i}
              className={`overflow-hidden bg-background-gray-50 ${files.length > 1 ? "h-32 w-24 rounded-12" : "h-52 w-40 rounded-16"}`}
            >
              {preview && (
                // 휴대폰 안의 사진이라 next/image 로 줄일 수 없다
                // eslint-disable-next-line @next/next/no-img-element
                <img src={preview} alt="고른 영수증 사진" className="h-full w-full object-cover" />
              )}
            </div>
          ))}
        </div>
        <div role="status" className="flex flex-col gap-2">
          {heading("영수증을 읽고 있어요")}
          <p className="text-body-2 text-font-gray-700">{files.length > 1 ? `${files.length}장 가운데 ${readCount}장을 읽었어요` : "잠시만 기다려 주세요"}</p>
        </div>
      </div>
      <div className={footer}>
        <button type="button" onClick={onQuit} className={button("secondary", "md", "w-full")}>
          그만두기
        </button>
      </div>
    </div>
  );
}
