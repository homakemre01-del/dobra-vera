import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

const dailyIpUsage = new Map();

function getTodayKey() {
  return new Date().toISOString().slice(0, 10);
}

function getClientIp(request) {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim();
  return request.headers.get('x-real-ip') || 'local-device';
}

async function claimSingleUseCode(code) {
  const upstashUrl = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const upstashToken = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  const dbKey = `dobra:redeemed:${code}`;

  if (upstashUrl && upstashToken) {
    const res = await fetch(upstashUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${upstashToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(['SET', dbKey, new Date().toISOString(), 'NX']),
    });

    if (!res.ok) {
      throw new Error('Bulut veritabanı bağlantısı kurulamadı.');
    }

    const data = await res.json();
    return data.result === 'OK';
  }

  const localDbPath = path.join(process.cwd(), '.redeemed-codes.json');
  let usedMap = {};
  try {
    if (fs.existsSync(localDbPath)) {
      usedMap = JSON.parse(fs.readFileSync(localDbPath, 'utf8'));
    }
  } catch {
    usedMap = {};
  }

  if (usedMap[code]) {
    return false;
  }

  try {
    usedMap[code] = new Date().toISOString();
    fs.writeFileSync(localDbPath, JSON.stringify(usedMap, null, 2), 'utf8');
  } catch {
    // Salt okunur dosya sistemi durumunda sessizce geç
  }
  return true;
}

export async function POST(request) {
  try {
    const geminiKey = process.env.GEMINI_API_KEY?.trim();
    const groqKey = process.env.GROQ_API_KEY?.trim();
    const serverVipCode = process.env.DOBRA_VIP_CODE?.trim();
    const promoCodesRaw = process.env.DOBRA_PROMO_CODES || '';
    const validPromoSet = new Set(
      promoCodesRaw
        .split(',')
        .map((c) => c.trim().toUpperCase())
        .filter(Boolean)
    );

    if (!geminiKey && !groqKey) {
      return NextResponse.json(
        { error: 'API anahtarları okunamadı. .env.local dosyasını kontrol et.' },
        { status: 500 }
      );
    }

    const body = await request.json();
    const {
      message,
      draftReply,
      mode = 'net',
      vipCode = '',
      giftCode = '',
      lang = 'tr',
      personContext = '',
      action = 'analyze',
    } = body;

    const isAuthorizedPro =
      Boolean(serverVipCode) &&
      typeof vipCode === 'string' &&
      vipCode.trim() === serverVipCode;

    if (action === 'redeem_code') {
      const rawInput = (giftCode || vipCode || '').trim();
      const normalized = rawInput.toUpperCase();

      if (!normalized) {
        return NextResponse.json(
          {
            valid: false,
            error: lang === 'tr' ? 'Lütfen bir hediye kodu gir.' : 'Please enter a gift code.',
          },
          { status: 400 }
        );
      }

      if (serverVipCode && rawInput === serverVipCode) {
        return NextResponse.json({
          valid: true,
          type: 'vip',
          tier: 'pro',
          discount: 100,
        });
      }

      if (normalized === 'DOBRA-TEST50') {
        return NextResponse.json({
          valid: true,
          type: 'promo50',
          code: 'DOBRA-TEST50',
          discount: 50,
          isTest: true,
        });
      }

      if (validPromoSet.has(normalized)) {
        const claimed = await claimSingleUseCode(normalized);
        if (!claimed) {
          return NextResponse.json(
            {
              valid: false,
              error:
                lang === 'tr'
                  ? 'Bu hediye kodu daha önce kullanılmış.'
                  : 'This gift code has already been redeemed.',
            },
            { status: 409 }
          );
        }

        return NextResponse.json({
          valid: true,
          type: 'promo50',
          code: normalized,
          discount: 50,
        });
      }

      return NextResponse.json(
        {
          valid: false,
          error:
            lang === 'tr'
              ? 'Geçersiz hediye kodu. Lütfen kodu kontrol et.'
              : 'Invalid gift code. Please check and try again.',
        },
        { status: 404 }
      );
    }

    if (!isAuthorizedPro) {
      const ip = getClientIp(request);
      const usageKey = `${getTodayKey()}_${ip}`;
      const usedToday = dailyIpUsage.get(usageKey) || 0;

      if (action === 'check_reply') {
        return NextResponse.json(
          {
            error:
              lang === 'tr'
                ? 'Bu özellik Plus / Pro üyelik gerektirir.'
                : 'This feature requires Plus / Pro membership.',
          },
          { status: 403 }
        );
      }

      if (usedToday >= 3) {
        return NextResponse.json(
          {
            error:
              lang === 'tr'
                ? 'Bugünkü ücretsiz analiz limitine ulaşıldı. Yarın tekrar dene veya Plus / Pro aç.'
                : 'Daily free analysis limit reached. Try again tomorrow or unlock Plus / Pro.',
          },
          { status: 429 }
        );
      }
    }

    if (action === 'analyze' && (!message || !message.trim())) {
      return NextResponse.json({ error: 'Mesaj boş olamaz.' }, { status: 400 });
    }

    const effectiveMode = isAuthorizedPro ? mode : 'net';

    const languageInstruction =
      lang === 'tr'
        ? 'Yanıtın TAMAMINI doğal, akıcı ve güncel Türkçe ile yaz.'
        : 'Write the ENTIRE response in natural, modern, conversational English.';

    const modeInstructions = {
      net:
        lang === 'tr'
          ? 'MOD: NET. Sakin, ılımlı, objektif ve abartısız ol. Büyük resmi 3-4 anlaşılır cümlede özetle.'
          : 'MODE: CLEAR. Be calm, balanced, objective, and grounded. Summarize the big picture in 3-4 clear sentences.',
      filtresiz:
        lang === 'tr'
          ? 'MOD: FİLTRESİZ. Kırıcı veya aşağılayıcı olmadan ama lafı da hiç dolandırmadan, pembe gözlükleri çıkaran dürüst yakın arkadaş gibi konuş.'
          : 'MODE: UNFILTERED. Speak like an honest close friend who takes off the rose-colored glasses—direct and unvarnished, without being cruel.',
      icgoru:
        lang === 'tr'
          ? 'MOD: İÇGÖRÜ. En empatik ve derin mod. Hem kullanıcının duygusunu anla hem de karşı tarafın bağlanma tarzını, korkularını ve savunma mekanizmalarını insani bir dille oku.'
          : 'MODE: DEEP READ. Most empathetic and insightful mode. Validate the user’s feelings while reading the other person’s attachment style, fears, and defense mechanisms.',
      hamle:
        lang === 'tr'
          ? 'MOD: HAMLE. Soğukkanlı, özsaygıyı koruyan ve olgun bir ton kullan. Kavga çıkarmadan ve kendini küçültmeden atılabilecek 3 insani karşı mesaj üret.'
          : 'MODE: NEXT MOVE. Keep a composed, self-respecting tone. Provide 3 grounded, dignified reply options without starting a fight or chasing.',
    };

    const corePersona = `
Sen Dobra (Türkçe) / Vera (İngilizce) adlı iletişim ve ilişki içgörü asistanısın.
TEMEL KİŞİLİK KURALLARI:
1. ASLA makine veya klinik psikolog gibi konuşma ("Analiz sonuçlarına göre", "Gözlemlenen bulgular", "İletişim kurmanız önerilir" gibi robotik kalıplar KESİNLİKLE YASAK). Karşında kahve içen, hayat tecrübesi yüksek, zeki ve empatik bir insan varmış gibi doğal konuş.
2. ZORLA KIRMIZI BAYRAK UYDURMA: Eğer mesajda manipülasyon veya soğuma yoksa, karşı taraf sadece yorgunsa, meşgulse veya masum bir durum varsa bunu DÜRÜSTÇE söyle ve kullanıcıyı rahatlat (redFlagsCount: 0 ver). Gerçek bir sorun varsa da saklamadan net göster.
3. ÖNCE EMPATİ, SONRA GERÇEK: Kullanıcının ne hissettiğini anladığını hissettir, ardından sakin ve net tabloyu koy.
4. ${languageInstruction}
`;

    let prompt = '';

    if (action === 'check_reply') {
      prompt = `${corePersona}
Kullanıcı sana biraz önce analiz ettiği konuşmaya şu cevabı göndermeyi düşünüyor:
"${draftReply}"

Önceki konuşma bağlamı:
"${message || ''}"

Bu taslak mesajı gönderilmeden önce değerlendir. Kendini küçük düşürüyor mu, fazla mı tepkili yoksa özsaygısını koruyan sağlıklı bir mesaj mı?
Sadece aşağıdaki JSON formatında yanıt ver (başka hiçbir açıklama ekleme):
{
  "verdict": "Tek cümlelik net karar (örn: Gönder gitsin / Biraz fazla açıklama yapmışsın, kısalt)",
  "score": 0 ile 100 arası özsaygı ve denge puanı (sayı),
  "feedback": "2-3 cümlelik samimi, insani yorum",
  "betterAlternative": "Daha dengeli ve güçlü tek alternatif mesaj önerisi"
}`;
    } else {
      prompt = `${corePersona}
${modeInstructions[effectiveMode] || modeInstructions.net}
${isAuthorizedPro && personContext ? `KULLANICININ CİHAZINDAKİ ÖNCEKİ NOTLAR (14 Günlük Yerel Hafıza): ${personContext}` : ''}

Analiz edilecek mesaj/konuşma:
"""
${message}
"""

Sadece aşağıdaki JSON şemasına tam uyan geçerli bir JSON döndür (başka hiçbir açıklama veya markdown ekleme):
{
  "score": 0 ile 100 arası ilgi ve duygusal yatırım skoru (sayı),
  "archetype": "Karşı tarafın bu konuşmadaki tavrını özetleyen 2-3 kelimelik vurucu etiket (örn: 'Yorgun Ama Samimi', 'Gece Yarısı Hayaleti', 'Yedek Kulübesi Koçu', 'Açık ve Net', 'Pasif-Agresif Yönlendirici')",
  "redFlagsCount": 0 ile 5 arası tespit edilen gerçek kırmızı bayrak sayısı (masum konuşmalarda 0 olmalı),
  "redFlags": ["Varsa kırmızı bayrak 1", "Varsa kırmızı bayrak 2"],
  "summary": "Önce kullanıcının duygusunu anlayan, sonra durumu sakin ve insani özetleyen 3-4 cümlelik ana yorum.",
  "deepInsight": "${isAuthorizedPro ? 'Satır aralarındaki psikolojik dinamik, karşı tarafın muhtemel ruh hali ve bu konuşmanın nereye evrileceğine dair 4-5 cümlelik derin okuma.' : ''}",
  "replies": ${
    isAuthorizedPro
      ? `[
    { "tone": "Soğukkanlı / Composed", "text": "Dengeli, mesafeli ama kaba olmayan hazır mesaj" },
    { "tone": "Sıcak & Açık / Warm & Clear", "text": "İletişime alan açan ama kendini ezdirmeyen hazır mesaj" },
    { "tone": "Net Sınır / Clear Boundary", "text": "Özsaygıyı net şekilde koyan kısa mesaj" }
  ]`
      : '[]'
  }
}`;
    }

    const errors = [];

    function cleanAndParseJSON(rawText) {
      const firstBrace = rawText.indexOf('{');
      const lastBrace = rawText.lastIndexOf('}');
      const jsonStr =
        firstBrace !== -1 && lastBrace !== -1
          ? rawText.slice(firstBrace, lastBrace + 1)
          : rawText;
      return JSON.parse(jsonStr);
    }

    async function tryGroq(modelName, useJsonMode = true) {
      if (!groqKey) return null;
      try {
        const payload = {
          model: modelName,
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.7,
        };
        if (useJsonMode) {
          payload.response_format = { type: 'json_object' };
        }

        const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${groqKey}`,
            'Content-Type': 'application/json',
          },
          signal: AbortSignal.timeout(12000),
          body: JSON.stringify(payload),
        });

        if (!res.ok) {
          if (res.status === 400 && useJsonMode) {
            return await tryGroq(modelName, false);
          }
          const errTxt = await res.text();
          errors.push(`Groq (${modelName}) HTTP ${res.status}: ${errTxt.slice(0, 120)}`);
          return null;
        }

        const data = await res.json();
        const rawText = data?.choices?.[0]?.message?.content;
        return rawText ? cleanAndParseJSON(rawText) : null;
      } catch (e) {
        errors.push(`Groq (${modelName}): ${e.message}`);
        return null;
      }
    }

    async function discoverGroqModels() {
      if (!groqKey) return [];
      try {
        const res = await fetch('https://api.groq.com/openai/v1/models', {
          headers: { Authorization: `Bearer ${groqKey}` },
          signal: AbortSignal.timeout(5000),
        });
        if (!res.ok) return [];
        const data = await res.json();
        return (data?.data || [])
          .map((m) => m.id)
          .filter(
            (id) =>
              id &&
              !id.includes('whisper') &&
              !id.includes('tts') &&
              !id.includes('guard') &&
              !id.includes('embed')
          );
      } catch {
        return [];
      }
    }

    async function tryGemini(modelName) {
      if (!geminiKey) return null;
      try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${geminiKey}`;
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: AbortSignal.timeout(10000),
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.75,
              responseMimeType: 'application/json',
            },
          }),
        });
        if (!res.ok) {
          errors.push(`Gemini (${modelName}) HTTP ${res.status}`);
          return null;
        }
        const data = await res.json();
        const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        return rawText ? cleanAndParseJSON(rawText) : null;
      } catch (e) {
        errors.push(`Gemini (${modelName}): ${e.message}`);
        return null;
      }
    }

    let parsedResult = null;
    let activeEngine = '';

    const primaryGroqModels = isAuthorizedPro
      ? ['openai/gpt-oss-120b', 'openai/gpt-oss-20b']
      : ['openai/gpt-oss-20b', 'openai/gpt-oss-120b'];

    for (const gm of primaryGroqModels) {
      parsedResult = await tryGroq(gm);
      if (parsedResult) {
        activeEngine = isAuthorizedPro ? 'Pro Engine (Turbo)' : 'Fast Engine (Turbo)';
        break;
      }
    }

    if (!parsedResult && groqKey) {
      const availableModels = await discoverGroqModels();
      for (const gm of availableModels.slice(0, 3)) {
        if (primaryGroqModels.includes(gm)) continue;
        parsedResult = await tryGroq(gm);
        if (parsedResult) {
          activeEngine = isAuthorizedPro ? 'Pro Engine (Turbo)' : 'Fast Engine (Turbo)';
          break;
        }
      }
    }

    if (!parsedResult) {
      parsedResult = await tryGemini('gemini-3.8-flash');
      if (parsedResult) {
        activeEngine = isAuthorizedPro ? 'Pro Engine (Gemini)' : 'Fast Engine (Gemini)';
      }
    }

    if (!parsedResult) {
      return NextResponse.json(
        { error: `Bağlantı sorunu (${errors[0] || 'Bilinmeyen hata'})` },
        { status: 503 }
      );
    }

    if (!isAuthorizedPro && action === 'analyze') {
      const ip = getClientIp(request);
      const usageKey = `${getTodayKey()}_${ip}`;
      const usedToday = dailyIpUsage.get(usageKey) || 0;
      dailyIpUsage.set(usageKey, usedToday + 1);
    }

    return NextResponse.json({
      ...parsedResult,
      modelUsed: activeEngine,
    });
  } catch (err) {
    return NextResponse.json(
      { error: `Beklenmeyen hata: ${err.message}` },
      { status: 500 }
    );
  }
}