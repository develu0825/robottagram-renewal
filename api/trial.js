/**
 * =============================================================================
 *  로보타그램 무료체험 신청 → 카카오 알림톡(SOLAPI) 발송 서버리스 함수
 *  Vercel Node Serverless Function  (런타임: Node 18+, CommonJS)
 *  엔드포인트: POST https://<project>.vercel.app/api/trial
 * =============================================================================
 *
 *  [필요한 환경변수 — Vercel 프로젝트 Settings → Environment Variables 에 입력]
 *  ---------------------------------------------------------------------------
 *   SOLAPI_API_KEY        : SOLAPI API Key
 *   SOLAPI_API_SECRET     : SOLAPI API Secret
 *   ALIMTALK_TEMPLATE_ID  : 승인된 알림톡 템플릿 ID
 *   PFID_INCHEON          : 인천 채널(@pf.kakao.com/_XjKTn) 발신프로필 pfId
 *   PFID_GIMPO            : 김포 채널(@pf.kakao.com/_PenDn) 발신프로필 pfId
 *   STAFF_PHONE_INCHEON   : 인천 담당자 수신번호 (쉼표로 여러 명 가능: 01011112222,01033334444)
 *   STAFF_PHONE_GIMPO     : 김포 담당자 수신번호 (쉼표로 여러 명 가능)
 *   SENDER_PHONE          : (선택) SMS 대체발송용 등록된 발신번호. 없으면 알림톡만 발송.
 *  ---------------------------------------------------------------------------
 *
 *  [승인받아야 하는 알림톡 템플릿 — 정보성 / 직원 통보용]
 *  아래 본문과 변수(#{...})를 그대로 SOLAPI(카카오)에 등록·승인받아야
 *  이 코드의 variables 키와 일치합니다. (약 1영업일 심사)
 *
 *    [로보타그램] 무료체험 신청 접수
 *
 *    ■ 캠퍼스: #{캠퍼스}
 *    ■ 학생이름: #{학생이름}
 *    ■ 학년: #{학년}
 *    ■ 연락처: #{연락처}
 *    ■ 희망일시: #{희망일시}
 *    ■ 과정: #{과정}
 *    ■ 메모: #{메모}
 *
 *    신청자에게 확인 전화 부탁드립니다.
 *
 *  ※ 알림톡 변수는 빈 값을 허용하지 않으므로, 선택 항목(과정/메모)이 비어 있으면
 *     코드에서 "-" 로 치환해 발송합니다.
 * =============================================================================
 *
 *  [SOLAPI SDK 확인 사항]
 *   - 패키지: solapi (v6.x, Node >=18, CommonJS/ESM 겸용)
 *   - 생성자: new SolapiMessageService(apiKey, apiSecret)
 *   - 발송:   messageService.send(messageOrArray)
 *   - 알림톡 옵션(kakaoOptions): { pfId, templateId, variables, disableSms }
 *   - 변수 키 포맷: '#{변수명}' (해시-중괄호). 예) { '#{학생이름}': '홍길동' }
 *   - disableSms: true → 알림톡 실패 시 SMS/LMS 대체발송 안 함(기본 false=대체발송).
 *   - from(발신번호): 대체발송(SMS fallback)에만 필요. SENDER_PHONE 미설정 시 생략 + disableSms:true.
 * =============================================================================
 */

'use strict';

const { SolapiMessageService } = require('solapi');

// ---- CORS 허용 오리진 ----------------------------------------------------
// GitHub Pages 운영 도메인 + 로컬 테스트(http://localhost:*, http://127.0.0.1:*)
const ALLOWED_ORIGIN = 'https://develu0825.github.io';
function resolveAllowedOrigin(origin) {
  if (!origin) return null;
  if (origin === ALLOWED_ORIGIN) return origin;
  if (/^http:\/\/localhost(:\d+)?$/.test(origin)) return origin;
  if (/^http:\/\/127\.0\.0\.1(:\d+)?$/.test(origin)) return origin;
  return null;
}

function applyCors(req, res) {
  const allowed = resolveAllowedOrigin(req.headers.origin);
  if (allowed) {
    res.setHeader('Access-Control-Allow-Origin', allowed);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Access-Control-Max-Age', '86400');
}

// ---- 유틸 ----------------------------------------------------------------
function sendJson(res, status, obj) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(obj));
}

// 전화번호 정규화(숫자만) + 기본 유효성(국내 휴대폰/유선 10~11자리)
function normalizePhone(raw) {
  const digits = String(raw || '').replace(/[^0-9]/g, '');
  if (digits.length < 9 || digits.length > 11) return null;
  return digits;
}

// 쉼표/공백 구분 수신번호 목록 파싱
function parseRecipients(envValue) {
  return String(envValue || '')
    .split(/[,\s]+/)
    .map((s) => normalizePhone(s))
    .filter(Boolean);
}

// 캠퍼스 → 설정 매핑
function resolveCampusConfig(campus) {
  const c = String(campus || '').trim();
  if (/인천|incheon/i.test(c)) {
    return {
      label: '인천',
      pfId: process.env.PFID_INCHEON,
      recipients: parseRecipients(process.env.STAFF_PHONE_INCHEON),
    };
  }
  if (/김포|gimpo|kimpo/i.test(c)) {
    return {
      label: '김포',
      pfId: process.env.PFID_GIMPO,
      recipients: parseRecipients(process.env.STAFF_PHONE_GIMPO),
    };
  }
  return null;
}

// ---- 핸들러 --------------------------------------------------------------
module.exports = async function handler(req, res) {
  applyCors(req, res);

  // 1) CORS preflight
  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  // 2) POST 만 허용
  if (req.method !== 'POST') {
    return sendJson(res, 405, { ok: false, error: 'POST 요청만 허용됩니다.' });
  }

  // 3) 바디 파싱 (Vercel 은 보통 req.body 를 자동 파싱하지만, 문자열로 올 때도 방어)
  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body || '{}');
    } catch {
      return sendJson(res, 400, { ok: false, error: '잘못된 JSON 형식입니다.' });
    }
  }
  if (!body || typeof body !== 'object') {
    return sendJson(res, 400, { ok: false, error: '요청 본문이 비어 있습니다.' });
  }

  const {
    campus,
    name,
    age,
    phone,
    date,
    time,
    course = '',
    memo = '',
  } = body;

  // 4) 서버측 필수값 검증
  const missing = [];
  if (!campus) missing.push('campus');
  if (!name) missing.push('name');
  if (!age) missing.push('age');
  if (!phone) missing.push('phone');
  if (!date) missing.push('date');
  if (!time) missing.push('time');
  if (missing.length) {
    return sendJson(res, 400, {
      ok: false,
      error: `필수 항목이 누락되었습니다: ${missing.join(', ')}`,
    });
  }

  // 5) 전화번호 유효성
  const applicantPhone = normalizePhone(phone);
  if (!applicantPhone) {
    return sendJson(res, 400, { ok: false, error: '연락처 형식이 올바르지 않습니다.' });
  }

  // 6) 캠퍼스 → pfId / 수신자 매핑
  const cfg = resolveCampusConfig(campus);
  if (!cfg) {
    return sendJson(res, 400, { ok: false, error: '알 수 없는 캠퍼스입니다. (인천/김포)' });
  }

  // 7) 서버 환경변수 점검 (설정 누락은 500, 비밀값은 노출하지 않음)
  if (!process.env.SOLAPI_API_KEY || !process.env.SOLAPI_API_SECRET) {
    return sendJson(res, 500, { ok: false, error: '서버 설정 오류: SOLAPI 인증 정보 없음' });
  }
  if (!process.env.ALIMTALK_TEMPLATE_ID) {
    return sendJson(res, 500, { ok: false, error: '서버 설정 오류: 알림톡 템플릿 ID 없음' });
  }
  if (!cfg.pfId) {
    return sendJson(res, 500, { ok: false, error: `서버 설정 오류: ${cfg.label} 발신프로필(pfId) 없음` });
  }
  if (!cfg.recipients.length) {
    return sendJson(res, 500, { ok: false, error: `서버 설정 오류: ${cfg.label} 담당자 수신번호 없음` });
  }

  // 8) 알림톡 템플릿 변수 구성 (승인 템플릿의 #{...} 키와 1:1 일치해야 함)
  //    빈 값 방지를 위해 선택 항목은 "-" 로 대체.
  const variables = {
    '#{캠퍼스}': String(campus).trim(),
    '#{학생이름}': String(name).trim(),
    '#{학년}': String(age).trim(),
    '#{연락처}': applicantPhone,
    '#{희망일시}': `${String(date).trim()} ${String(time).trim()}`.trim(),
    '#{과정}': String(course).trim() || '-',
    '#{메모}': String(memo).trim() || '-',
  };

  // 9) SMS 대체발송 설정: SENDER_PHONE 있으면 대체발송 허용, 없으면 알림톡만.
  const senderPhone = normalizePhone(process.env.SENDER_PHONE);
  const disableSms = !senderPhone;

  // 10) 담당자별 메시지 배열 구성
  const messages = cfg.recipients.map((to) => {
    const msg = {
      to,
      kakaoOptions: {
        pfId: cfg.pfId,
        templateId: process.env.ALIMTALK_TEMPLATE_ID,
        variables,
        disableSms,
      },
    };
    if (senderPhone) msg.from = senderPhone; // 대체발송용 등록 발신번호
    return msg;
  });

  // 11) 발송
  try {
    const messageService = new SolapiMessageService(
      process.env.SOLAPI_API_KEY,
      process.env.SOLAPI_API_SECRET,
    );
    await messageService.send(messages);
    return sendJson(res, 200, { ok: true });
  } catch (err) {
    // SDK 오류를 안전하게 래핑 — 비밀값/스택은 로그에만, 응답엔 요약만.
    console.error('[alimtalk] 발송 실패:', err && (err.message || err));
    if (err && err.failedMessageList) {
      console.error('[alimtalk] failedMessageList:', JSON.stringify(err.failedMessageList));
    }
    return sendJson(res, 502, { ok: false, error: '알림톡 발송에 실패했습니다. 잠시 후 다시 시도해 주세요.' });
  }
};
