import { Bi, label, isTransport, testKannada } from "../i18n/bilingual";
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
  const bilingual = !record?.session || isTransport(record.session);

  const verificationUrl = useMemo(() => {
    const token = record?.certificate?.verificationToken;
    if (!token) return "";
    return `${window.location.origin}/verify-v2?token=${encodeURIComponent(token)}`;
  }, [record]);

  if (!record?.certificate || !record?.session) {
    return (
      <div className={`certificate-page${bilingual ? " bilingual-ui bilingual-certificate" : ""}`}>
        <div className="certificate-wrapper">
          <div className="error-banner"><Bi en="No certificate is available in this browser session." enabled={bilingual} /></div>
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
    <div className={`certificate-page${bilingual ? " bilingual-ui bilingual-certificate" : ""}`}>
      <div className="certificate-wrapper fade-in-up">
        <div className="certificate-toolbar">
          <button
            type="button"
            className="btn-orange certificate-print-button"
            onClick={async () => { await document.fonts.ready; window.print(); }}
          ><Bi en="Print / Download PDF" enabled={bilingual} /></button>
          <button
            type="button"
            className="btn-secondary certificate-exit-button"
            onClick={handleExit}
          ><Bi en="Finish / Exit" enabled={bilingual} /></button>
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
                <div className="certificate-org-name"><Bi en="Rashtrotthana Parishat" enabled={bilingual} /></div>
                <div className="certificate-app-name"><Bi en="Arivu – Process Awareness & Certification" enabled={bilingual} /></div>
              </div>
            </div>

            <h1 className="certificate-title"><Bi en="Certificate of Completion" enabled={bilingual} /></h1>
            <p className="certificate-line"><Bi en="This is to certify that" enabled={bilingual} /></p>
            <div className="certificate-name">{certificate.participantName}</div>
            <div className="certificate-name-underline" />

            <div className="certificate-details">
              <div><Bi en="Participant ID:" enabled={bilingual} inline /> <span>{session.participantId}</span></div>
              <div><Bi en="Prakalpa:" enabled={bilingual} inline /> <span>{label(session.prakalpaName, bilingual)}</span></div>
              <div><Bi en="Unit / Location:" enabled={bilingual} inline /> <span>{label(session.locationName, bilingual)}</span></div>
              <div><Bi en="Role:" enabled={bilingual} inline /> <span>{label(session.roleName, bilingual)}</span></div>
            </div>

            <div className="certificate-body">
              <p lang="en">has successfully completed the <strong>{certificate.testName}</strong> assessment and demonstrated the required level of process awareness.</p>
              {bilingual && <p lang="kn"><strong>{testKannada(session, certificate.testName)}</strong> ಮೌಲ್ಯಮಾಪನವನ್ನು ಯಶಸ್ವಿಯಾಗಿ ಪೂರ್ಣಗೊಳಿಸಿ, ಅಗತ್ಯ ಮಟ್ಟದ ಕಾರ್ಯವಿಧಾನದ ಅರಿವನ್ನು ಹೊಂದಿದ್ದಾರೆ ಎಂದು ಪ್ರಮಾಣೀಕರಿಸಲಾಗಿದೆ.</p>}
            </div>

            <div className="certificate-highlight-row">
              <div className="certificate-highlight-box">
                <div className="certificate-footer-label"><Bi en="Status" enabled={bilingual} /></div>
                <div className="certificate-pass-text"><Bi en={certificate.status} enabled={bilingual} inline /></div>
              </div>
              <div className="certificate-highlight-box">
                <div className="certificate-footer-label"><Bi en="Certificate ID" enabled={bilingual} /></div>
                <div className="certificate-footer-value">
                  {certificate.certificateId}
                </div>
              </div>
            </div>

            <div className="certificate-footer-row">
              <div className="certificate-footer-block">
                <div className="certificate-footer-label"><Bi en="Issued On" enabled={bilingual} /></div>
                <div className="certificate-footer-value">
                  {certificate.issuedAt}
                </div>
                <div className="certificate-footer-label certificate-validity-label"><Bi en="Valid Until" enabled={bilingual} /></div>
                <div className="certificate-footer-value">
                  {certificate.validUntil}
                </div>
              </div>

              <div className="certificate-footer-block certificate-issued-by">
                <div className="certificate-footer-label"><Bi en="Issued by" enabled={bilingual} /></div>
                <div className="certificate-footer-value"><Bi en="Quality & Systems Prakalpa" enabled={bilingual} /></div>
                <div className="certificate-footer-role"><Bi en="Rashtrotthana Parishat" enabled={bilingual} /></div>
              </div>

              <div className="certificate-footer-block">
                <div className="certificate-footer-label"><Bi en="Verification" enabled={bilingual} /></div>
                {verificationUrl && (
                  <div className="certificate-qr-section">
                    <QRCode value={verificationUrl} size={72} />
                    <div className="certificate-qr-text"><Bi en="Scan to Verify" enabled={bilingual} /></div>
                  </div>
                )}
              </div>
            </div>

            <p className="certificate-disclaimer"><Bi en="This certificate is issued for internal process awareness and capacity-building within Rashtrotthana Parishat. It does not represent an external academic qualification." enabled={bilingual} /></p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default V2Certificate;
