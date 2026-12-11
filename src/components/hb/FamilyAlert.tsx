const small = { fontSize: "0.82rem", color: "var(--muted)" } as const;

/**
 * Sample welcome message the family receives before a visit.
 * English only for now (Sinhala and Tamil versions to be added once the
 * translations are checked).
 */
export function FamilyAlert() {
  return (
    <div className="phone-card">
      <div className="sms-header">
        <span className="eyebrow">Sample welcome message</span>
      </div>
      <div className="sms-bubble">
        <p style={{ ...small, marginBottom: 6 }}>
          Message sent to <strong>Mrs. Perera (Kandy)</strong> · 9:15 AM
        </p>
        <p style={{ fontSize: "0.95rem", marginBottom: 8 }}>
          Ayubowan! Your son <strong>Kasun</strong> arranged a HandsBeyond visit today at <strong>10:30 AM</strong> for a wellness check &amp; pharmacy run.
        </p>
        <div className="door-code-box">
          <div>
            <div style={{ fontSize: "0.75rem", color: "var(--muted)", fontWeight: 700 }}>ASK AGENT FOR DOOR CODE</div>
            <div style={{ fontSize: "0.84rem" }}>
              Agent: <strong>Nimal Jayawardena</strong>
            </div>
          </div>
          <strong>4829</strong>
        </div>
        <p style={{ ...small, margin: 0 }}>Please ask Nimal to state this code at the gate before letting him in.</p>
      </div>
    </div>
  );
}
