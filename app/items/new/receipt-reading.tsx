"use client";

import { useEffect, useRef, useState } from "react";
import type { Receipt } from "@/lib/receipt";
import { Mascot } from "../../components";
import { button } from "../../ui";

// S24-2 읽는 중 (Figma 316:3717) · 못 읽음 (316:3744), slices.md S24.
// 사진을 줄여서 서버(/api/receipt)로 보내고 읽은 재료를 받는다. 사진은 어디에도 저장하지 않는다.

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
  file,
  onRead,
  onQuit,
  onRetake,
  onType,
}: {
  file: File;
  onRead: (receipt: Receipt) => void;
  /** 그만두기 → S24-0 */
  onQuit: () => void;
  /** 다시 찍기, 또는 로그인·횟수처럼 창에서 알려야 하는 일 → S24-1 */
  onRetake: () => void;
  onType: () => void;
}) {
  const [attempt, setAttempt] = useState(0);
  const [preview, setPreview] = useState<string | null>(null);
  const [problem, setProblem] = useState<Problem | null>(null);
  const title = useRef<HTMLHeadingElement>(null);
  // 이미 보낸 차례. 보낸 사진을 저절로 또 보내면 요금과 오늘 횟수가 한 번 더 든다
  const sent = useRef<number | null>(null);
  const done = useRef({ onRead, onRetake });
  useEffect(() => {
    done.current = { onRead, onRetake };
  });

  useEffect(() => {
    const stop = new AbortController();
    let url: string | null = null;
    async function read() {
      // 읽는 중에 다른 화면에 갔다 왔다. 다시 보낼지는 [다시 하기]로 정하게 한다
      if (sent.current === attempt) return setProblem("lost");
      let photo: Blob;
      try {
        photo = await shrink(file);
      } catch {
        if (!stop.signal.aborted) setProblem("open");
        return;
      }
      if (stop.signal.aborted) return;
      url = URL.createObjectURL(photo);
      setPreview(url);
      sent.current = attempt;
      const timer = window.setTimeout(() => stop.abort("timeout"), WAIT_MS);
      try {
        const response = await fetch("/api/receipt", {
          method: "POST",
          body: photo,
          headers: { "Content-Type": "image/jpeg" },
          signal: stop.signal,
        });
        const answer: { receipt?: Receipt; error?: string } = await response.json().catch(() => ({}));
        if (stop.signal.aborted) throw stop.signal.reason;
        if (response.ok && answer.receipt) done.current.onRead(answer.receipt);
        else if (answer.error === "photo" || answer.error === "unreadable") setProblem("photo");
        else if (answer.error && answer.error !== "failed") done.current.onRetake();
        else setProblem("failed");
      } catch {
        // 화면을 떠나서 멈춘 것이면 아무것도 하지 않는다
        if (!stop.signal.aborted || stop.signal.reason === "timeout") setProblem("lost");
      } finally {
        window.clearTimeout(timer);
      }
    }
    read();
    return () => {
      stop.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [file, attempt]);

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
                setPreview(null); // 앞에서 만든 미리 보기 주소는 이미 지웠다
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
        <div className="flex h-52 w-40 items-center justify-center overflow-hidden rounded-16 bg-background-gray-50 motion-safe:animate-pulse">
          {preview && (
            // 휴대폰 안의 사진이라 next/image 로 줄일 수 없다
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview} alt="고른 영수증 사진" className="h-full w-full object-cover" />
          )}
        </div>
        <div role="status" className="flex flex-col gap-2">
          {heading("영수증을 읽고 있어요")}
          <p className="text-body-2 text-font-gray-700">잠시만 기다려 주세요</p>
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
