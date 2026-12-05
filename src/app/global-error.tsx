"use client";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "Georgia, serif", background: "#f4efe4", color: "#1c1915", margin: 0 }}>
        <main id="main" style={{ maxWidth: 640, margin: "10vh auto", padding: 24 }}>
          <p style={{ letterSpacing: "0.14em", textTransform: "uppercase", color: "#243f73" }}>Knowledge Docs</p>
          <h1 style={{ fontSize: 40 }}>The library hit a serious error.</h1>
          <p>Refresh the page. If it keeps failing, the database or session secret may be missing.</p>
          {error.digest ? <p>Reference {error.digest}</p> : null}
          <button
            type="button"
            onClick={reset}
            style={{ padding: "10px 16px", borderRadius: 999, background: "#243f73", color: "#f5f8ff", border: 0 }}
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
