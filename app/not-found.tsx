export default function NotFound() {
  return (
    <main style={{ background: "#0A0A0A", color: "#F5F0E8", fontFamily: "Georgia, serif", minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: "32px" }}>
      <div style={{ textAlign: "center", maxWidth: "480px" }}>
        <div style={{ color: "#C9A84C", fontSize: "0.8rem", letterSpacing: "0.2em", marginBottom: "12px" }}>ERROR 404</div>
        <h1 style={{ fontSize: "2rem", fontWeight: "normal", marginBottom: "12px" }}>This page doesn&apos;t exist</h1>
        <p style={{ opacity: 0.6, lineHeight: 1.6, marginBottom: "32px" }}>The link may be broken or the article may have moved. Today&apos;s articles are still waiting for you.</p>
        <div style={{ display: "flex", gap: "12px", justifyContent: "center", flexWrap: "wrap" }}>
          <a href="/articles" style={{ background: "#C9A84C", color: "#0A0A0A", padding: "12px 24px", borderRadius: "4px", textDecoration: "none", fontWeight: "bold" }}>Read Today&apos;s Articles</a>
          <a href="/" style={{ border: "1px solid #C9A84C55", color: "#C9A84C", padding: "12px 24px", borderRadius: "4px", textDecoration: "none" }}>Home</a>
        </div>
      </div>
    </main>
  );
}