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

function formatCertificateDate(value) {
  if (!value) return "";

  const text = String(value).trim();

  // Existing format: dd-mm-yyyy or dd-mm-yyyy HH:mm:ss
  const match = text.match(
    /^(\d{2})[-/](\d{2})[-/](\d{4})/
  );

  if (match) {
    return `${match[1]}-${match[2]}-${match[3]}`;
  }

  // ISO date format: yyyy-mm-dd
  const isoMatch = text.match(
    /^(\d{4})-(\d{2})-(\d{2})/
  );

  if (isoMatch) {
    return `${isoMatch[3]}-${isoMatch[2]}-${isoMatch[1]}`;
  }

  return text;
}

const PRAKALPA_KANNADA = {
  "Prashikshana Bharati": "ಪ್ರಶಿಕ್ಷಣ ಭಾರತಿ",
  "Head Office Departments": "ಪ್ರಧಾನ ಕಚೇರಿ",
  "Rashtrotthana PU Colleges": "ರಾಷ್ಟ್ರೋತ್ಥಾನ ಪದವಿ ಪೂರ್ವ ಕಾಲೇಜುಗಳು",
  "Rashtrotthana Mudranalaya": "ರಾಷ್ಟ್ರೋತ್ಥಾನ ಮುದ್ರಣಾಲಯ",
  "Sahitya": "ಸಾಹಿತ್ಯ",
  "Samvit": "ಸಂವಿತ್",
};

function bilingualPrakalpa(name) {
  if (!name) return "";

  // If already bilingual, avoid adding Kannada again.
  if (/[\u0C80-\u0CFF]/.test(name)) {
    return name;
  }

  const kannada = PRAKALPA_KANNADA[name];
  return kannada ? `${name} / ${kannada}` : name;
}

function V2Certificate() {
  const navigate = useNavigate();
  const [record] = useState(readCertificate);

  const isDPDP =
    record?.session?.testId === "TST-0009" ||
    record?.session?.test?.testId === "TST-0009";

  const bilingual =
    !record?.session ||
    isTransport(record.session) ||
    isDPDP;

  const verificationUrl = useMemo(() => {
    const token = record?.certificate?.verificationToken;
    if (!token) return "";
    return `${window.location.origin}/verify-v2?token=${encodeURIComponent(token)}`;
  }, [record]);

  if (!record?.certificate || !record?.session) {
    return (
      <div className={`certificate-page${bilingual ? " bilingual-ui bilingual-certificate" : ""}`}>
        <div className="certificate-wrapper">
          <div className="error-banner">
            <Bi
              en="No certificate is available in this browser session."
              enabled={bilingual}
            />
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
    <div className={`certificate-page${bilingual ? " bilingual-ui bilingual-certificate" : ""}`}>
      <style>{`
        /* Scoped certificate refinements, including print output */
        .certificate-page .certificate-body-emphasis {
          margin-top: 18px;
          margin-bottom: 18px;
        }
        .certificate-page .certificate-body-emphasis p {
          font-size: 16px;
          line-height: 1.65;
          font-weight: 500;
        }
        .certificate-page .certificate-body-emphasis p[lang="kn"] {
          font-size: 16px;
          line-height: 1.75;
        }
        .certificate-page .certificate-body-emphasis strong {
          font-weight: 700;
        }
        .certificate-page .certificate-qr-id {
          font-size: 9px;
          font-weight: 500;
          line-height: 1.35;
          text-align: center;
          overflow-wrap: anywhere;
          max-width: 120px;
          margin-bottom: 5px;
        }
        @media print {
          .certificate-page .certificate-body-emphasis p {
            font-size: 15px;
            line-height: 1.5;
          }
          .certificate-page .certificate-body-emphasis p[lang="kn"] {
            font-size: 15px;
            line-height: 1.6;
          }
          .certificate-page .certificate-qr-id {
            font-size: 8px;
          }
        }
      `}</style>
      <div className="certificate-wrapper fade-in-up">
        <div className="certificate-toolbar">
          <button
            type="button"
            className="btn-orange certificate-print-button"
            onClick={async () => {
              await document.fonts.ready;
              window.print();
            }}
          >
            <Bi en="Print / Download PDF" enabled={bilingual} />
          </button>
          <button
            type="button"
            className="btn-secondary certificate-exit-button"
            onClick={handleExit}
          >
            <Bi en="Finish / Exit" enabled={bilingual} />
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
                  <Bi en="Rashtrotthana Parishat" enabled={bilingual} />
                </div>
              </div>
            </div>

            <h1 className="certificate-title">
              <Bi en="Certificate of Completion" enabled={bilingual} />
            </h1>

            <p className="certificate-line">
              <Bi en="This is to certify that" enabled={bilingual} />
            </p>

            <div className="certificate-name">
              {certificate.participantName}
            </div>
            <div className="certificate-name-underline" />

            <div className="certificate-details">
              <div>
                <Bi en="Participant ID:" enabled={bilingual} inline />{" "}
                <span>{session.participantId}</span>
              </div>
              <div>
                <Bi en="Prakalpa:" enabled={bilingual} inline />{" "}
                <span>
                  {bilingual
                    ? bilingualPrakalpa(session.prakalpaName)
                    : label(session.prakalpaName, false)}
                </span>
              </div>
              <div>
                <Bi en="Unit / Location:" enabled={bilingual} inline />{" "}
                <span>{label(session.locationName, bilingual)}</span>
              </div>
            </div>

            <div className="certificate-body certificate-body-emphasis">
              {isDPDP ? (
                <>
                  <p lang="en">
                    has successfully completed the{" "}
                    <strong>
                      DPDP (Digital Personal Data Protection)
                      General Awareness
                    </strong>{" "}
                    assessment.
                  </p>
                  <p lang="kn">
                    ಇವರು{" "}
                    <strong>
                      ಡಿಪಿಡಿಪಿ (ಡಿಜಿಟಲ್ ವೈಯಕ್ತಿಕ ಮಾಹಿತಿ ಸಂರಕ್ಷಣೆ)
                    </strong>{" "}
                    ಕುರಿತ ಸಾಮಾನ್ಯ ತಿಳಿವಳಿಕೆ ಮೌಲ್ಯಮಾಪನವನ್ನು
                    ಯಶಸ್ವಿಯಾಗಿ ಪೂರ್ಣಗೊಳಿಸಿದ್ದಾರೆ.
                  </p>
                </>
              ) : (
                <>
                  <p lang="en">
                    has successfully completed the{" "}
                    <strong>{certificate.testName}</strong>{" "}
                    assessment and demonstrated the required
                    level of process awareness.
                  </p>
                  {bilingual && (
                    <p lang="kn">
                      <strong>
                        {testKannada(session, certificate.testName)}
                      </strong>{" "}
                      ಮೌಲ್ಯಮಾಪನವನ್ನು ಯಶಸ್ವಿಯಾಗಿ ಪೂರ್ಣಗೊಳಿಸಿ,
                      ಅಗತ್ಯ ಮಟ್ಟದ ಕಾರ್ಯವಿಧಾನದ ಅರಿವನ್ನು
                      ಹೊಂದಿದ್ದಾರೆ ಎಂದು ಪ್ರಮಾಣೀಕರಿಸಲಾಗಿದೆ.
                    </p>
                  )}
                </>
              )}
            </div>

            <div className="certificate-footer-row">
              <div className="certificate-footer-block">
                <div className="certificate-footer-label">
                  <Bi en="Issued On" enabled={bilingual} />
                </div>
                <div className="certificate-footer-value">
                  {formatCertificateDate(certificate.issuedAt)}
                </div>

                <div className="certificate-footer-label certificate-validity-label">
                  <Bi en="Valid Until" enabled={bilingual} />
                </div>
                <div className="certificate-footer-value">
                  {formatCertificateDate(certificate.validUntil)}
                </div>
              </div>

              <div className="certificate-footer-block certificate-issued-by">
                <div className="certificate-footer-label">
                  <Bi en="Issued by" enabled={bilingual} />
                </div>
                <div className="certificate-footer-value">
                  <Bi en="Quality & Systems Prakalpa" enabled={bilingual} />
                </div>
                <div className="certificate-footer-role">
                  <Bi en="Rashtrotthana Parishat" enabled={bilingual} />
                </div>
              </div>

              <div className="certificate-footer-block">
                <div className="certificate-qr-section">
                  <div className="certificate-qr-id">
                    {certificate.certificateId}
                  </div>
                  {verificationUrl && <QRCode value={verificationUrl} size={72} />}
                  {verificationUrl && (
                    <div className="certificate-qr-text">
                      <Bi en="Scan to Verify" enabled={bilingual} />
                    </div>
                  )}
                </div>
              </div>
            </div>

            <p className="certificate-disclaimer">
              <Bi
                en="This certificate is issued for internal process awareness and capacity-building within Rashtrotthana Parishat. It does not represent an external academic qualification."
                enabled={bilingual}
              />
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default V2Certificate;
