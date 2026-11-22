const poses = ["fase1", "equipo", "inscripcion", "checkin"];
const hues = [0, 42, 100, 165, 220, 275];

export function PlayerPortrait({
  nick,
  src,
  size = 44,
}: {
  nick: string;
  src?: string | null;
  size?: number;
}) {
  let seed = 2166136261;
  for (const char of nick)
    seed = Math.imul(seed ^ char.charCodeAt(0), 16777619) >>> 0;
  const personal = src && /^\/avatares\/[\w-]+\.webp$/.test(src);
  const pose = poses[seed % poses.length];
  const hue = hues[Math.floor(seed / poses.length) % hues.length];
  return (
    <img
      className="player-portrait"
      alt=""
      width={size}
      height={size}
      src={personal ? src : "/avatares/keko-" + pose + ".webp"}
      style={{
        width: size,
        height: size,
        objectFit: "cover",
        borderRadius: "24%",
        ...(!personal && {
          filter: `hue-rotate(${hue}deg)`,
          backgroundColor: "#393049",
        }),
      }}
    />
  );
}
