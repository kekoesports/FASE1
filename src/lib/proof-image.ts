import sharp from "sharp";
export async function proofImage(file:File){
  if(!file.size||file.size>3*1024*1024)throw Error("Imagen de hasta 3 MB");
    const decoder = sharp(Buffer.from(await file.arrayBuffer()), {
      limitInputPixels: 18000000,
      failOn: "warning",
    });
    const meta = await decoder.metadata();
    if (
      !["png", "jpeg", "webp"].includes(meta.format ?? "") ||
      (meta.pages ?? 1) > 1
    )
      throw Error();
    return (
      await decoder
        .rotate()
        .resize({
          width: 1920,
          height: 1920,
          fit: "inside",
          withoutEnlargement: true,
        })
        .webp({ quality: 85 })
        .toBuffer()
    ).toString("base64");
}
