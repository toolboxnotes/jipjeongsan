// 옛 주소(jipsem.toolboxnotes.com, 2026-12 이름 변경 전)로 들어온 요청을 새 주소로 301 이동.
// 경로와 쿼리는 그대로 유지한다. 그 밖의 호스트는 정적 파일을 그대로 보낸다.
const OLD = 'jipsem.toolboxnotes.com';
const NEW = 'jipjeongsan.toolboxnotes.com';
// 새 도메인을 Cloudflare Pages에 연결한 뒤 켬 (2026-12-28). 새 도메인을 떼기 전에는 먼저 false로 바꿀 것
const ENABLED = true;

export async function onRequest({ request, next }) {
  const url = new URL(request.url);
  if (ENABLED && url.hostname === OLD) {
    url.hostname = NEW;
    url.protocol = 'https:';
    return Response.redirect(url.toString(), 301);
  }
  return next();
}
