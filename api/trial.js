/**
 * =============================================================================
 *  로보타그램 무료체험 신청 → 카카오톡 "나에게 보내기"(메모 API) 전송
 *  Vercel Node Serverless Function (Node 18+, CommonJS, 외부 패키지 없음)
 *  엔드포인트: POST https://<project>.vercel.app/api/trial
 * =============================================================================
 *
 *  동작: 신청 폼 제출 → 이 함수가 카카오 "나에게 보내기"로 사장님 카톡의
 *        "나와의 채팅"에 신청 내용을 전송합니다. (무료, 승인 대기 없음)
 *
 *  [필요한 환경변수 — Vercel → Settings → Environment Variables]
 *   KAKAO_REST_API_KEY   : 카카오 개발자 앱의 REST API 키
 *   KAKAO_REFRESH_TOKEN  : /api/kakao-login 으로 한 번 로그인하면 발급되는 토큰
 *
 *  ※ 리프레시 토큰이 만료(장기간 미사용)되어 전송이 안 되면,
 *    브라우저로 /api/kakao-login 에 다시 접속해 토큰을 갱신하면 됩니다.
 * =============================================================================
 */
'use strict';

const KAKAO_TOKEN_URL = 'https://kauth.kakao.com/oauth/token';
const KAKAO_MEMO_URL = 'https://kapi.kakao.com/v2/api/talk/memo/default/send';
const SITE_URL = 'https://develu0825.github.io/robottagram-renewal/';

// ---- CORS (홈페이지 도메인 + 로컬 테스트만 허용) --------------------------
const ALLOWED_ORIGINS = ['https://develu0825.github.io', 'https://robottagram.com', 'https://www.robottagram.com'];
function resolveOrigin(o) {
  if (!o) return null;
  if (ALLOWED_ORIGINS.includes(o)) return o;
  if (/^http:\/\/localhost(:\d+)?$/.test(o)) return o;
  if (/^http:\/\/127\.0\.0\.1(:\d+)?$/.test(o)) return o;
  return null;
}
function applyCors(req, res) {
  const a = resolveOrigin(req.headers.origin);
  if (a) { res.setHeader('Access-Control-Allow-Origin', a); res.setHeader('Vary', 'Origin'); }
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Access-Control-Max-Age', '86400');
}
function sendJson(res, s, o) {
  res.statusCode = s;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(o));
}
function normPhone(r) {
  const d = String(r || '').replace(/[^0-9]/g, '');
  return (d.length < 9 || d.length > 11) ? null : d;
}

// refresh_token 으로 access_token 재발급
async function getAccessToken() {
  const key = process.env.KAKAO_REST_API_KEY;
  const rt = process.env.KAKAO_REFRESH_TOKEN;
  if (!key || !rt) throw new Error('config: KAKAO_REST_API_KEY / KAKAO_REFRESH_TOKEN 미설정');
  const body = new URLSearchParams({ grant_type: 'refresh_token', client_id: key, refresh_token: rt });
  if (process.env.KAKAO_CLIENT_SECRET) body.append('client_secret', process.env.KAKAO_CLIENT_SECRET);
  const r = await fetch(KAKAO_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.access_token) {
    throw new Error('token refresh 실패: ' + (j.error_description || j.error || r.status));
  }
  return j.access_token;
}

// 카카오 "텍스트" 메시지 본문(최대 200자) 구성
function buildText(d) {
  let text =
    '[로보타그램 체험신청]\n' +
    '캠퍼스: ' + d.campus + '\n' +
    '이름: ' + d.name + ' (' + d.age + ')\n' +
    '연락처: ' + d.phone + '\n' +
    '희망: ' + (d.date + ' ' + d.time).trim() + '\n' +
    '과정: ' + (d.course || '-');
  if (d.memo) text += '\n메모: ' + d.memo;
  if (text.length > 200) text = text.slice(0, 199) + '…';
  return text;
}

module.exports = async function handler(req, res) {
  applyCors(req, res);
  if (req.method === 'OPTIONS') { res.statusCode = 204; return res.end(); }
  if (req.method !== 'POST') return sendJson(res, 405, { ok: false, error: 'POST 요청만 허용됩니다.' });

  // 바디 파싱
  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body || '{}'); }
    catch { return sendJson(res, 400, { ok: false, error: '잘못된 JSON 형식입니다.' }); }
  }
  if (!body || typeof body !== 'object') return sendJson(res, 400, { ok: false, error: '요청 본문이 비어 있습니다.' });

  const { campus, name, age, phone, date, time, course = '', memo = '' } = body;

  // 필수값 검증
  const miss = [];
  ['campus', 'name', 'age', 'phone', 'date', 'time'].forEach((k) => { if (!body[k]) miss.push(k); });
  if (miss.length) return sendJson(res, 400, { ok: false, error: '필수 항목 누락: ' + miss.join(', ') });

  const ph = normPhone(phone);
  if (!ph) return sendJson(res, 400, { ok: false, error: '연락처 형식이 올바르지 않습니다.' });

  try {
    const token = await getAccessToken();
    const text = buildText({
      campus: String(campus).trim(),
      name: String(name).trim(),
      age: String(age).trim(),
      phone: ph,
      date: String(date).trim(),
      time: String(time).trim(),
      course: String(course).trim(),
      memo: String(memo).trim(),
    });
    const template = {
      object_type: 'text',
      text,
      link: { web_url: SITE_URL, mobile_web_url: SITE_URL },
    };
    const r = await fetch(KAKAO_MEMO_URL, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + token,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({ template_object: JSON.stringify(template) }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error('memo send 실패: ' + (j.msg || j.error || r.status));
    return sendJson(res, 200, { ok: true });
  } catch (e) {
    console.error('[kakao-memo] 전송 실패:', e && (e.message || e));
    return sendJson(res, 502, { ok: false, error: '카톡 전송에 실패했습니다. 잠시 후 다시 시도해 주세요.' });
  }
};
