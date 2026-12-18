// Display-only transformations. Stored identifiers and verification tokens are never changed.
export function maskParticipantId(value) {
  const id = String(value ?? "").trim();
  const compact = id.replace(/[\s()-]/g, "");
  if (/^(?:\+?91|0)?\d{10}$/.test(compact)) {
    return "xxxxxx" + compact.slice(-4);
  }
  return id;
}

export function formatCertificateDate(value) {
  if (!value) return "";
  const text = String(value).trim();
  const indian = text.match(/^(\d{2})[-/](\d{2})[-/](\d{4})(?:\s|$)/);
  if (indian) return indian[1] + "-" + indian[2] + "-" + indian[3];
  const iso = text.match(/^(\d{4})-(\d{2})-(\d{2})(?:T|\s|$)/);
  if (iso) {
    // Date-only ISO values have no time zone. Preserve the recorded calendar date.
    if (!text.includes("T")) return iso[3] + "-" + iso[2] + "-" + iso[1];
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return text;
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Asia/Kolkata",
  }).format(date).replace(/\//g, "-");
}

export function legacyAssessmentTitle(prakalpaCode, prakalpaName) {
  const code = String(prakalpaCode || "").trim().toUpperCase();
  const name = String(prakalpaName || "").toUpperCase();
  if (code === "RVK" || name.includes("RVK")) return "RVK CBSE Process Awareness Assessment";
  if (code === "STATE" || name.includes("STATE BOARD") || name.includes("STATEBOARD")) return "RV State Board Process Awareness Assessment";
  if (code === "BLOOD" || name.includes("BLOOD")) return "Blood Centre Process Awareness Assessment";
  if (code === "SEVA" || name.includes("SEVA")) return "Seva Process Awareness Assessment";
  if (code === "RYSRI" || name.includes("YOGA") || name.includes("RYSRI")) return "Yoga Process Awareness Assessment";
  if (code === "IQA") return "Internal Quality Auditing Process Awareness Assessment";
  return "Process Awareness Assessment";
}

// Only split already-translated values. Never invent a translated participant name.
export function splitBilingualValue(value) {
  const text = String(value ?? "").trim();
  const parts = text.split(/\s+\/\s+/);
  if (parts.length === 2 && /[\u0C80-\u0CFF]/.test(parts[1]) && !/[\u0C80-\u0CFF]/.test(parts[0])) {
    return { en: parts[0], kn: parts[1] };
  }
  if (/[\u0C80-\u0CFF]/.test(text) && !/[A-Za-z]/.test(text)) return { en: "", kn: text };
  return { en: text, kn: "" };
}


// Certificate-only language policy. The assessment's configured display
// language is authoritative; old response fields are compatibility fallbacks.
// Do not change the shared isTransport() function or the question language.
export function isBilingualCertificate(certificate, session, transportFallback = false) {
  const normalize = (value) => String(value ?? "").trim().toUpperCase();
  const displayLanguage = [certificate?.assessmentDisplayLanguage, session?.test?.assessmentDisplayLanguage]
    .map(normalize)
    .find((code) => ["EN", "KN", "EN_KN"].includes(code));

  if (displayLanguage) return displayLanguage !== "EN";

  const testId = normalize(certificate?.testId || session?.testId || session?.test?.testId);
  const version = String(certificate?.testVersion ?? session?.test?.version ?? "").trim();
  const oldOrV1 = !version || version === "1";
  // DPDP version 1 uses EN as its original routing code, despite its
  // bilingual questions. Preserve the old bilingual presentation.
  if (oldOrV1 && testId === "TST-0009") return true;

  const bankLanguage = [certificate?.languageCode, session?.test?.languageCode]
    .map(normalize)
    .find((code) => ["EN", "KN", "EN_KN"].includes(code));
  if (bankLanguage) return bankLanguage !== "EN";

  // Known Kannada tests for older sessions lacking both language fields.
  if (oldOrV1 && ["TST-0004", "TST-0005", "TST-0007", "TST-0008"].includes(testId)) return true;

  // Role-based fallback is only used when no assessment identifier is available.
  // A driver taking an English-only assessment should receive English.
  return !testId && Boolean(transportFallback);
}

// Preserve positions of the two translations. Never shift a Kannada line to
// a different English outcome when a translation is missing. Limit to three.
function outcomeLines(value) {
  if (Array.isArray(value)) {
    return value.map((line) => typeof line === "string" ? line.trim() : "");
  }
  return typeof value === "string"
    ? value.replace(/\r\n?/g, "\n").split("\n").map((line) => line.trim())
    : [];
}

export function buildCertificateOutcomeRows(english, kannada, bilingual = false) {
  const en = outcomeLines(english);
  const kn = bilingual ? outcomeLines(kannada) : [];
  return Array.from(
    { length: Math.min(3, Math.max(en.length, kn.length)) },
    (_, index) => ({ en: en[index] || "", kn: kn[index] || "" })
  ).filter((item) => item.en || item.kn);
}
