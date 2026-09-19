import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import QRCode from "react-qr-code";

function readCertificate() {
  try {
    const stored = sessionStorage.getItem("arivuV2Certificate");
    return stored ? JSON.parse(stored) : null;
  } catch {
    return null;
  }
}

function V2Certificate() {
  const navigate = useNavigate();
  const [record] = useState(readCertificate);

  const verificationUrl = useMemo(() => {
    const token = record?.certificate?.verificationToken;
    if (!token) return "";
    return `${window.location.origin}/verify-v2?token=${encodeURIComponent(token)}`;
  }, [record]);

  if (!record?.certificate || !record?.session) {
    return (
      <div className="certificate-page">
        <div className="certificate-wrapper">
          <div className="error-banner">
            No certificate is available in this browser session.
          </div>
        </div>
      </div>
    );
  }

  const { certificate, session } = record;

  function handleExit() {
    sessionStorage.removeItem("arivuV2Session");
    sessionStorage.removeItem("arivuV2Result");
    sessionStorage.removeItem("arivuV2Certificate");
    sessionStorage.removeItem("arivuV2Answers");
    navigate("/assessment", { replace: true });
  }

  return (
    <div className="certificate-page">
      <div className="certificate-wrapper fade-in-up">
        <div className="certificate-toolbar">
          <button
            type="button"
            className="btn-orange certificate-print-button"
            onClick={() => window.print()}
          >
            Print / Download PDF
          </button>
          <button
            type="button"
            className="btn-secondary certificate-exit-button"
            onClick={handleExit}
          >
            Finish / Exit
          </button>
        </div>

        <div className="certificate-frame">
          <div className="certificate-inner">
            <div className="certificate-header">
              <img
                src="/rashtrotthana-logo.png"
                alt="Rashtrotthana Logo"
                className="certificate-logo"
              />
              <div className="certificate-heading-text">
                <div className="certificate-org-name">
                  Rashtrotthana Parishat
                </div>
                <div className="certificate-app-name">
                  Arivu – Process Awareness &amp; Certification
                </div>
              </div>
            </div>

            <h1 className="certificate-title">Certificate of Completion</h1>
            <p className="certificate-line">This is to certify that</p>
            <div className="certificate-name">{certificate.participantName}</div>
            <div className="certificate-name-underline" />

            <p className="certificate-details">
              Participant ID: <span>{session.participantId}</span>
              <br />
              Prakalpa: <span>{session.prakalpaName}</span>
              <br />
              Unit / Location: <span>{session.locationName}</span>
              <br />
              Role: <span>{session.roleName}</span>
            </p>

            <p className="certificate-body">
              has successfully completed the <strong>{certificate.testName}</strong>{" "}
              assessment and demonstrated the required level of process awareness.
            </p>

            <div className="certificate-highlight-row">
              <div className="certificate-highlight-box">
                <div className="certificate-footer-label">Status</div>
                <div className="certificate-pass-text">{certificate.status}</div>
              </div>
              <div className="certificate-highlight-box">
                <div className="certificate-footer-label">Certificate ID</div>
                <div className="certificate-footer-value">
                  {certificate.certificateId}
                </div>
              </div>
            </div>

            <div className="certificate-footer-row">
              <div className="certificate-footer-block">
                <div className="certificate-footer-label">Issued On</div>
                <div className="certificate-footer-value">
                  {certificate.issuedAt}
                </div>
                <div className="certificate-footer-label certificate-validity-label">
                  Valid Until
                </div>
                <div className="certificate-footer-value">
                  {certificate.validUntil}
                </div>
              </div>

              <div className="certificate-footer-block certificate-issued-by">
                <div className="certificate-footer-label">Issued by</div>
                <div className="certificate-footer-value">
                  Quality &amp; Systems Prakalpa
                </div>
                <div className="certificate-footer-role">
                  Rashtrotthana Parishat
                </div>
              </div>

              <div className="certificate-footer-block">
                <div className="certificate-footer-label">Verification</div>
                {verificationUrl && (
                  <div className="certificate-qr-section">
                    <QRCode value={verificationUrl} size={72} />
                    <div className="certificate-qr-text">Scan to Verify</div>
                  </div>
                )}
              </div>
            </div>

            <p className="certificate-disclaimer">
              This certificate is issued for internal process awareness and
              capacity-building within Rashtrotthana Parishat. It does not
              represent an external academic qualification.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default V2Certificate;
