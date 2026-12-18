export default function NotFound() {
  return (
    <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", background: "#0f3b2a", color: "#f6f1e3", fontFamily: "serif", textAlign: "center", padding: 24 }}>
      <div>
        <p style={{ fontSize: 56, margin: 0 }}>404</p>
        <p style={{ opacity: 0.75 }}>This page isn&apos;t on the menu.</p>
        <a href="/" style={{ color: "#d9b46c" }}>Back to afternotes</a>
      </div>
    </main>
  );
}
