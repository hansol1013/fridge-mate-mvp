/** 받침이 있으면 "이", 없으면 "가" ("한솔이", "엄마가") */
export function subject(name: string) {
  const code = name.charCodeAt(name.length - 1) - 0xac00;
  if (code < 0 || code > 11171) return `${name}이(가)`;
  return code % 28 === 0 ? `${name}가` : `${name}이`;
}

/** 받침이 있으면 "을", 없으면 "를" ("버섯을", "양파를") */
export function object(name: string) {
  const code = name.charCodeAt(name.length - 1) - 0xac00;
  if (code < 0 || code > 11171) return `${name}을(를)`;
  return code % 28 === 0 ? `${name}를` : `${name}을`;
}
