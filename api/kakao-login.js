/**
 * 카카오 로그인 시작(1회용 설정 도우미)
 *   브라우저로 https://<project>.vercel.app/api/kakao-login 접속
 *   → 사장님 카카오 계정으로 로그인 → "카카오톡 메시지 전송" 동의
 *   → /api/kakao-callback 으로 이동하며 리프레시 토큰이 화면에 표시됩니다.
 *
 *   필요 환경변수: KAKAO_REST_API_KEY
 *   (카카오 개발자 콘솔에 Redirect URI 로 https://<project>.vercel.app/api/kakao-callback 등록 필요)
 */
'use strict';

module.exports = function handler(req, res) {
  const key = process.env.KAKAO_REST_API_KEY;
  if (!key) {
    res.statusCode = 500;
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    return res.end('<h2>설정 오류</h2><p>KAKAO_REST_API_KEY 환경변수가 없습니다.</p>');
  }
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  const redirectUri = 'https://' + host + '/api/kakao-callback';
  const url =
    'https://kauth.kakao.com/oauth/authorize' +
    '?response_type=code' +
    '&client_id=' + encodeURIComponent(key) +
    '&redirect_uri=' + encodeURIComponent(redirectUri) +
    '&scope=talk_message';
  res.statusCode = 302;
  res.setHeader('Location', url);
  res.end();
};
