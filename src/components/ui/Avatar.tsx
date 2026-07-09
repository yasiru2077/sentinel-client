export function Avatar({ username = "?", size = 22 }: { username?: string; size?: number }) {
  const initial = username.charAt(0).toUpperCase();
  // Generate a consistent color based on char code
  const colors = ["var(--mint)", "var(--blue)", "var(--violet)", "var(--amber)", "var(--red)"];
  const color = colors[username.charCodeAt(0) % colors.length] || "var(--mint)";

  return (
    <div
      title={username}
      style={{
        width: size, height: size, borderRadius: 5,
        background: color + "22", border: `1px solid ${color}55`,
        color: color, fontSize: size * 0.42, fontWeight: 700,
      }}
      className="flex items-center justify-center shrink-0"
    >
      {initial}
    </div>
  );
}
