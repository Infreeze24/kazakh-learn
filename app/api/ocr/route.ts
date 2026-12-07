// Серверный маршрут: получает фото от браузера и просит Gemini прочитать текст.
import { cookies } from "next/headers";
import { SESSION_COOKIE, isSessionValid } from "@/lib/auth";
import { GeminiError, readTextFromImage } from "@/lib/gemini";

const MAX_IMAGE_SIZE = 4 * 1024 * 1024; // 4 МБ — больше не принимает Vercel
const ALLOWED = ["image/jpeg", "image/png", "image/webp"];

export async function POST(request: Request) {
  const cookieStore = await cookies();
  if (!isSessionValid(cookieStore.get(SESSION_COOKIE)?.value)) {
    return Response.json({ error: "Нужно войти на сайт." }, { status: 401 });
  }

  let file: FormDataEntryValue | null;
  try {
    file = (await request.formData()).get("image");
  } catch {
    return Response.json({ error: "Не удалось прочитать запрос." }, { status: 400 });
  }
  if (!(file instanceof File) || !ALLOWED.includes(file.type)) {
    return Response.json({ error: "Нужна фотография (JPEG, PNG или WebP)." }, { status: 400 });
  }
  if (file.size > MAX_IMAGE_SIZE) {
    return Response.json({ error: "Фото больше 4 МБ. Сделай снимок поменьше." }, { status: 413 });
  }

  try {
    const data = Buffer.from(await file.arrayBuffer()).toString("base64");
    const text = await readTextFromImage(file.type, data);
    if (!text) {
      return Response.json({ error: "На фото не нашлось текста. Попробуй снять чётче." }, { status: 422 });
    }
    return Response.json({ text });
  } catch (err) {
    if (err instanceof GeminiError) {
      return Response.json({ error: err.message }, { status: 502 });
    }
    console.error("OCR failed", err);
    return Response.json({ error: "Не получилось прочитать фото." }, { status: 500 });
  }
}
