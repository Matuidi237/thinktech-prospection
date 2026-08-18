const AVATAR_COLORS = [
  "#1e8e5a", "#2563eb", "#c0392b", "#9333ea", "#d97706",
  "#0891b2", "#be185d", "#4d7c0f", "#7c3aed", "#0d9488",
];

function colorFor(seed: string) {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = seed.charCodeAt(i) + ((hash << 5) - hash);
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

function initialsFor(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function Avatar({
  name,
  id,
  size = 26,
}: {
  name: string;
  id?: string;
  size?: number;
}) {
  const bg = colorFor(id ?? name);
  return (
    <span
      className="avatar"
      title={name}
      style={{
        width: size,
        height: size,
        fontSize: Math.round(size * 0.4),
        background: bg,
      }}
    >
      {initialsFor(name)}
    </span>
  );
}
