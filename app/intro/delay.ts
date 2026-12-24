/** 랜딩 움직임(data-reveal)을 늦추는 시간(ms)을 style 로. 서버·클라이언트 양쪽에서 쓴다 */
export const delay = (ms: number) => ({ "--d": `${ms}ms` }) as React.CSSProperties;
