export default function App() {
  function connect() {
    window.location.href = "http://localhost:3001/auth/google";
  }

  async function sync() {
    await fetch("http://localhost:3001/gbp/sync", {
      method: "POST",
    });
    alert("Sync complete");
  }

  return (
    <div style={{ padding: 40, fontFamily: "system-ui" }}>
      <h1>GMB Connector</h1>

      <button
        onClick={connect}
        style={{ padding: "12px 16px", fontSize: 16 }}
      >
        Connect GMB
      </button>

      <br />
      <br />

      <button
        onClick={sync}
        style={{ padding: "10px 14px", fontSize: 14 }}
      >
        Sync to MySQL
      </button>
    </div>
  );
}
