import Link from "next/link";

export default function TaskNotFound() {
  return (
    <main
      style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        padding: "2rem",
        background: "#0f1419",
        color: "#e8eef5",
        fontFamily: '"Segoe UI", "IBM Plex Sans", sans-serif',
      }}
    >
      <div style={{ textAlign: "center", maxWidth: 420 }}>
        <h1 style={{ margin: "0 0 0.5rem", fontSize: "1.75rem" }}>Gallery not found</h1>
        <p style={{ color: "#8b9aab", marginBottom: "1.25rem" }}>
          This task has no GIFs, was deleted by retention, or the task id is invalid.
        </p>
        <Link href="/" style={{ color: "#3d9bfd" }}>
          Back home
        </Link>
      </div>
    </main>
  );
}
