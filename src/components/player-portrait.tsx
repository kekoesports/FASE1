export function PlayerPortrait({
  nick,
  src,
  size = 44,
}: {
  nick: string;
  src?: string | null;
  size?: number;
}) {
  return src && /^\/avatares\/[\w-]+\.webp$/.test(src) ? (
    <img
      className="player-portrait"
      alt=""
      width={size}
      height={size}
      style={{ width: size, height: size }}
      src={src}
    />
  ) : (
    <span
      className="player-monogram"
      aria-label="Avatar genérico"
      role="img"
      style={{ width: size, height: size }}
    >
      {(nick.split("_").pop() || nick).slice(0, 2).toUpperCase()}
    </span>
  );
}
