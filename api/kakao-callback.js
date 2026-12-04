/**
 * 카카오 로그인 콜백(1회용 설정 도우미)
 *   인가코드(code) → refresh_token 교환 후, 토큰을 화면에 표시합니다.
 *   표시된 토큰을 Vercel 환경변수 KAKAO_REFRESH_TOKEN 에 넣고 재배포하세요.
 *
 *   필요 환경변수: KAKAO_REST_API_KEY
 */
'use strict';

function escapeHtml(s) {
  return String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
}

function resultPage(rt) {
  return '<!doctype html><html lang="ko"><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<body style="font-family:system-ui,sans-serif;max-width:640px;margin:40px auto;padding:0 20px;line-height:1.7;color:#222">' +
    '<h2>✅ 카카오 연결 완료</h2>' +
    '<p>아래 <b>리프레시 토큰</b>을 복사해서 Vercel 환경변수 <code>KAKAO_REFRESH_TOKEN</code> 에 ' +
    '붙여넣고 <b>재배포(Redeploy)</b> 하세요.</p>' +
    '<textarea readonly onclick="this.select()" ' +
    'style="width:100%;height:96px;font-size:13px;padding:10px;border:1px solid #ccc;border-radius:8px">' +
    escapeHtml(rt) + '</textarea>' +
    '<p style="color:#b00"><b>주의:</b> 이 토큰은 비밀값입니다. 외부에 공유하지 마세요.</p>' +
    '</body></html>';
}

module.exports = async function handler(req, res) {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  const key = process.env.KAKAO_REST_API_KEY;
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  const redirectUri = 'https://' + host + '/api/kakao-callback';
  const code = (req.query && req.query.code) ||
    new URL(req.url, 'https://' + host).searchParams.get('code');

  if (!key) { res.statusCode = 500; return res.end('<h2>설정 오류</h2><p>KAKAO_REST_API_KEY 없음</p>'); }
  if (!code) { res.statusCode = 400; return res.end('<h2>인가코드(code)가 없습니다.</h2>'); }

  try {
    const body = new URLSearchParams({
      grant_type: 'authorization_code',
      client_id: key,
      redirect_uri: redirectUri,
      code,
    });
    if (process.env.KAKAO_CLIENT_SECRET) body.append('client_secret', process.env.KAKAO_CLIENT_SECRET);
    const r = await fetch('https://kauth.kakao.com/oauth/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.refresh_token) {
      res.statusCode = 400;
      return res.end('<h2>토큰 발급 실패</h2><pre>' + escapeHtml(JSON.stringify(j, null, 2)) + '</pre>');
    }
    res.statusCode = 200;
    res.end(resultPage(j.refresh_token));
  } catch (e) {
    res.statusCode = 500;
    res.end('<h2>오류</h2><pre>' + escapeHtml(String((e && e.message) || e)) + '</pre>');
  }
};
