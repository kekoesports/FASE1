export function NewsCover({
  slug,
  game,
  alt,
}: {
  slug: string;
  game?: string | null;
  alt?: string;
}) {
  const club = ["dimonix", "korvax", "melilla-titans", "oxygen-gaming"].find((key) =>
    slug.includes(key.split("-")[0]),
  );
  const img = club
    ? "/clubes/" + club + ".webp"
    : game
      ? "/games/" + game + ".webp"
      : null;
  const photo = /socio|socialpro|marca/.test(slug)
    ? "/patrocinio/socialpro.webp"
    : /final|arena|copa|campeon/.test(slug)
      ? "/arena.webp"
      : "/equipo-arena.webp";
  return (
    <div
      className="editorial-art"
      aria-hidden={alt ? undefined : true}
      role={alt ? "img" : undefined}
      aria-label={alt || undefined}
      style={{
        backgroundImage:
          "linear-gradient(105deg,rgba(8,16,18,.78),transparent 75%),url(" +
          photo +
          ")",
      }}
    >
      {img && <img src={img} alt="" />}
    </div>
  );
}
