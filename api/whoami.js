// 임시 점검용: 현재 KAKAO_REFRESH_TOKEN이 어느 카카오 계정인지 확인. 확인 후 삭제 예정.
'use strict';
module.exports = async function (req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  try {
    const key = process.env.KAKAO_REST_API_KEY;
    const rt = process.env.KAKAO_REFRESH_TOKEN;
    const body = new URLSearchParams({ grant_type: 'refresh_token', client_id: key, refresh_token: rt });
    if (process.env.KAKAO_CLIENT_SECRET) body.append('client_secret', process.env.KAKAO_CLIENT_SECRET);
    const tr = await fetch('https://kauth.kakao.com/oauth/token', {
      method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body,
    });
    const tj = await tr.json();
    if (!tj.access_token) { res.statusCode = 502; return res.end(JSON.stringify({ ok: false, step: 'token', tj })); }
    const ur = await fetch('https://kapi.kakao.com/v2/user/me', { headers: { Authorization: 'Bearer ' + tj.access_token } });
    const uj = await ur.json();
    res.statusCode = 200;
    res.end(JSON.stringify({ ok: true, user: uj }, null, 2));
  } catch (e) {
    res.statusCode = 500; res.end(JSON.stringify({ ok: false, error: String((e && e.message) || e) }));
  }
};
