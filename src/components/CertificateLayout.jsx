import QRCode from "react-qr-code";
import { maskParticipantId, splitBilingualValue, buildCertificateOutcomeRows } from "./certificateHelpers";
import "../styles/certificate-design.css";

function BilingualText({ en, kn, bilingual = false }) {
  return (
    <>
      {en && <span lang="en">{en}</span>}
      {bilingual && kn && <span lang="kn">{kn}</span>}
    </>
  );
}

function DynamicValue({ value, bilingual }) {
  const { en, kn } = splitBilingualValue(value);
  if (!en && !kn) return <span>—</span>;
  if (!bilingual) return <span lang={kn && !en ? "kn" : undefined}>{String(value ?? "")}</span>;
  return <BilingualText en={en} kn={kn} bilingual />;
}

function MetaField({ en, kn, value, bilingual }) {
  return (
    <div className="arc-meta-item">
      <div className="arc-field-label">
        <BilingualText en={en} kn={kn} bilingual={bilingual} />
      </div>
      <div className="arc-meta-value">
        <DynamicValue value={value} bilingual={bilingual} />
      </div>
    </div>
  );
}

function PrintDate({ en, kn, value, bilingual }) {
  if (!value) return null;
  return (
    <div className="arc-date-block">
      <div className="arc-panel-label">
        <BilingualText en={en} kn={kn} bilingual={bilingual} />
      </div>
      <div className="arc-date">{value}</div>
    </div>
  );
}


function CertificateOutcomes({ rows }) {
  if (!rows.length) return null;
  const hasEnglish = rows.some((row) => row.en);
  const hasKannada = rows.some((row) => row.kn);
  const paired = hasEnglish && hasKannada;

  return (
    <section className={`arc-outcomes${paired ? " arc-outcomes-paired" : ""}`} aria-label="Demonstrated understanding">
      <div className="arc-outcomes-heading">
        {hasEnglish && <div lang="en">Demonstrated understanding of:</div>}
        {hasKannada && <div lang="kn">ಕೆಳಗಿನ ವಿಷಯಗಳ ಕುರಿತು ತಿಳಿವಳಿಕೆ:</div>}
      </div>
      <ul className="arc-outcomes-list">
        {rows.map((row, index) => (
          <li key={index} className="arc-outcomes-row">
            {hasEnglish && <div className="arc-outcome-en" lang="en">{row.en}</div>}
            {hasKannada && <div className="arc-outcome-kn" lang="kn">{row.kn}</div>}
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function CertificateLayout({
  bilingual = false,
  participantName,
  participantId,
  participantIdLabel = "Participant ID",
  prakalpaName,
  locationName,
  assessmentTitle,
  assessmentSubtitle,
  assessmentKannada,
  certificateOutcomesEn,
  certificateOutcomesKn,
  issuedDate,
  validUntil,
  certificateId,
  verificationUrl,
  onExit,
}) {
  const outcomes = buildCertificateOutcomeRows(certificateOutcomesEn, certificateOutcomesKn, bilingual);

  async function handlePrint() {
    if (document.fonts?.ready) await document.fonts.ready;
    window.print();
  }

  return (
    <div className={`certificate-page arivu-cert-page${bilingual ? " arc-bilingual" : ""}`}>
      <div className="certificate-wrapper arivu-cert-wrapper">
        <div className="certificate-toolbar arc-toolbar">
          <button type="button" className="btn-orange certificate-print-button" onClick={handlePrint}>
            <BilingualText en="Print / Download PDF" kn="ಮುದ್ರಿಸಿ / PDF ಡೌನ್‌ಲೋಡ್ ಮಾಡಿ" bilingual={bilingual} />
          </button>
          <button type="button" className="btn-secondary certificate-exit-button" onClick={onExit}>
            <BilingualText en="Finish / Exit" kn="ಮುಗಿಸಿ / ನಿರ್ಗಮಿಸಿ" bilingual={bilingual} />
          </button>
        </div>

        <article className={`certificate-frame arc-frame${outcomes.length ? " arc-with-outcomes" : ""}`} aria-label="Certificate of completion">
          <div className="arc-content">
            <div className="arc-brand">
              <img src="/rashtrotthana-logo.png" alt="Rashtrotthana Parishat logo" />
              <div className="arc-brand-text">
                <BilingualText en="Rashtrotthana Parishat" kn="ರಾಷ್ಟ್ರೋತ್ಥಾನ ಪರಿಷತ್" bilingual={bilingual} />
              </div>
            </div>

            <h1 className="arc-title">
              <BilingualText en="Certificate of Completion" kn="ಮೌಲ್ಯಮಾಪನ ಪೂರ್ಣಗೊಳಿಸಿರುವುದರ ಪ್ರಮಾಣಪತ್ರ" bilingual={bilingual} />
            </h1>

            <div className="arc-intro">
              <BilingualText en="This is to certify that" kn="ಈ ಮೂಲಕ ಪ್ರಮಾಣೀಕರಿಸುವುದೇನೆಂದರೆ" bilingual={bilingual} />
            </div>

            <div className="arc-name">
              <DynamicValue value={participantName || "Participant Name"} bilingual={bilingual} />
            </div>

            <div className="arc-completion">
              <BilingualText
                en="has successfully completed the following assessment"
                kn="ಇವರು ಈ ಕೆಳಗಿನ ಮೌಲ್ಯಮಾಪನವನ್ನು ಯಶಸ್ವಿಯಾಗಿ ಪೂರ್ಣಗೊಳಿಸಿದ್ದಾರೆ."
                bilingual={bilingual}
              />
            </div>

            <div className="arc-assessment">
              <h2 lang="en">{assessmentTitle || "Process Awareness Assessment"}</h2>
              {assessmentSubtitle && <div className="arc-assessment-subtitle" lang="en">{assessmentSubtitle}</div>}
              {bilingual && assessmentKannada && (
                <div className="arc-assessment-kn" lang="kn">{assessmentKannada}</div>
              )}
            </div>

            <CertificateOutcomes rows={outcomes} />

            <div className="arc-meta">
              <MetaField en={participantIdLabel} kn="ಭಾಗವಹಿಸಿದವರ ಗುರುತು ಸಂಖ್ಯೆ" value={maskParticipantId(participantId)} bilingual={bilingual} />
              <MetaField en="Prakalpa" kn="ಪ್ರಕಲ್ಪ" value={prakalpaName} bilingual={bilingual} />
              <MetaField en="Unit / Location" kn="ಘಟಕ / ಸ್ಥಳ" value={locationName} bilingual={bilingual} />
            </div>

            <div className="arc-issuer-row">
              <div className="arc-issuer">
                <div className="arc-field-label"><BilingualText en="Issued by" kn="ನೀಡಿದವರು" bilingual={bilingual} /></div>
                <div className="arc-issuer-name"><BilingualText en={"Quality & Systems Prakalpa"} kn="ಗುಣಮಟ್ಟ ಮತ್ತು ವ್ಯವಸ್ಥೆಗಳ ಪ್ರಕಲ್ಪ" bilingual={bilingual} /></div>
              </div>
              <div className="arc-disclaimer">
                <BilingualText
                  en="For internal capacity-building only; not an external academic qualification."
                  kn="ಆಂತರಿಕ ಸಾಮರ್ಥ್ಯ ವೃದ್ಧಿಗಾಗಿ ಮಾತ್ರ; ಇದು ಬಾಹ್ಯ ಶೈಕ್ಷಣಿಕ ಅರ್ಹತೆಯಲ್ಲ."
                  bilingual={bilingual}
                />
              </div>
            </div>
          </div>

          <aside className="arc-panel" aria-label="Certificate details">
            <div className="arc-seal" aria-hidden="true"><div className="arc-shield"><div className="arc-check" /></div></div>
            <div className="arc-panel-title"><BilingualText en="Certificate details" kn="ಪ್ರಮಾಣಪತ್ರದ ವಿವರಗಳು" bilingual={bilingual} /></div>
            <div className="arc-dates">
              <PrintDate en="Issued on" kn="ನೀಡಿದ ದಿನಾಂಕ" value={issuedDate} bilingual={bilingual} />
              <PrintDate en="Valid until" kn="ಮಾನ್ಯತೆಯ ಕೊನೆಯ ದಿನಾಂಕ" value={validUntil} bilingual={bilingual} />
            </div>

            <div className="arc-verification">
              <div className="arc-panel-label"><BilingualText en="Certificate ID" kn="ಪ್ರಮಾಣಪತ್ರ ಸಂಖ್ಯೆ" bilingual={bilingual} /></div>
              <div className="arc-certificate-id">{certificateId || "—"}</div>
              {verificationUrl && (
                <>
                  <div className="arc-qr">
                    <QRCode value={verificationUrl} size={160} fgColor="#20334c" bgColor="#ffffff" />
                  </div>
                  <div className="arc-scan"><BilingualText en="Scan to verify" kn="ಪರಿಶೀಲಿಸಲು ಸ್ಕ್ಯಾನ್ ಮಾಡಿ" bilingual={bilingual} /></div>
                </>
              )}
            </div>
          </aside>
        </article>
      </div>
    </div>
  );
}
