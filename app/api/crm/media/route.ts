import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { currentStaff, sameOrigin } from "@/lib/server/crm/auth";
import { db } from "@/lib/server/db";
export const runtime = "nodejs";
export async function POST(request: Request) {
  if (!sameOrigin(request))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const staff = await currentStaff();
  if (!staff)
    return NextResponse.json({ error: "Требуется вход" }, { status: 401 });
  if (
    !["image/jpeg", "image/png", "image/webp"].includes(
      request.headers.get("content-type") ?? "",
    )
  )
    return NextResponse.json(
      { error: "Разрешены JPG, PNG и WebP" },
      { status: 415 },
    );
  const max = 8 * 1024 * 1024;
  const reader = request.body?.getReader();
  if (!reader)
    return NextResponse.json({ error: "Файл пуст" }, { status: 400 });
  try {
    let size = 0;
    const chunks: Uint8Array[] = [];
    while (true) {
      const part = await reader.read();
      if (part.done) break;
      size += part.value.length;
      if (size > max) {
        await reader.cancel();
        return NextResponse.json(
          { error: "Фото должно быть не больше 8 МБ" },
          { status: 413 },
        );
      }
      chunks.push(part.value);
    }
    const source = Buffer.concat(chunks);
    const image = sharp(source, { limitInputPixels: 24_000_000 });
    const meta = await image.metadata();
    if (
      !["jpeg", "png", "webp"].includes(meta.format ?? "") ||
      !meta.width ||
      !meta.height ||
      meta.width < 100 ||
      meta.height < 100
    )
      throw new Error("invalid");
    const bytes = await image
      .rotate()
      .resize({
        width: 2400,
        height: 2400,
        fit: "inside",
        withoutEnlargement: true,
      })
      .webp({ quality: 88 })
      .toBuffer();
    const id = randomUUID();
    await db().query(
      "INSERT INTO crm_media(id,owner_id,mime,bytes) VALUES($1,$2,'image/webp',$3)",
      [id, staff.id, bytes],
    );
    return NextResponse.json({
      id,
      url: `/api/media/${id}`,
      width: meta.width,
      height: meta.height,
    });
  } catch {
    return NextResponse.json(
      {
        error:
          "Не удалось обработать фото. Используйте JPG, PNG или WebP до 24 Мп.",
      },
      { status: 422 },
    );
  }
}
