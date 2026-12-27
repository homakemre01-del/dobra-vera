import { NextResponse } from "next/server";

export async function POST(req) {
  try {
    const formData = await req.formData();
    const file = formData.get("image");
    const lang = formData.get("lang") === "en" ? "en" : "tr";

    if (!file || typeof file.arrayBuffer !== "function") {
      return NextResponse.json({ error: "Görsel bulunamadı." }, { status: 400 });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "GEMINI_API_KEY tanımlı değil." },
        { status: 500 }
      );
    }

    const bytes = await file.arrayBuffer();
    const base64 = Buffer.from(bytes).toString("base64");
    const mimeType = file.type || "image/png";

    const prompt =
      lang === "en"
        ? "Extract this WhatsApp screenshot into clean lines in chronological order. Left bubbles -> 'Other: ', right bubbles -> 'Me: '. Remove timestamps, checkmarks, 'Today'/'Yesterday' headers, and wallpaper noise. Return plain text only."
        : "Bu WhatsApp ekran görüntüsündeki mesajları kronolojik sırayla çıkar. Sol balonları 'Karşı taraf: ', sağ balonları 'Ben: ' olarak etiketle. Saatleri, tikleri, 'Dün/Bugün' başlıklarını ve arka plan desenini çıkar. Her mesaj ayrı satırda olacak şekilde sadece temiz düz metin döndür.";

    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: prompt },
                { inline_data: { mime_type: mimeType, data: base64 } },
              ],
            },
          ],
        }),
      }
    );

    if (!response.ok) {
      const detail = await response.text();
      return NextResponse.json(
        { error: "Vision servisi yanıt vermedi.", detail },
        { status: 502 }
      );
    }

    const data = await response.json();
    const text =
      data?.candidates?.[0]?.content?.parts
        ?.map((p) => p.text || "")
        .join("\n")
        .trim() || "";

    if (!text) {
      return NextResponse.json(
        { error: "Görselde okunabilir mesaj bulunamadı." },
        { status: 422 }
      );
    }

    return NextResponse.json({ text });
  } catch {
    return NextResponse.json(
      { error: "OCR işlemi sırasında hata oluştu." },
      { status: 500 }
    );
  }
}