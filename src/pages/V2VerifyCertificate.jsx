import { Bi, testKannada, errorKannada } from "../i18n/bilingual";
import { useEffect, useState } from "react";
import { verifyV2Certificate } from "../api";

function V2VerifyCertificate() {
  const bilingual = true;
  const token = new URLSearchParams(window.location.search).get("token");
  const [loading, setLoading] = useState(true);
  const [certificate, setCertificate] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function verify() {
      if (!token) {
        setError("The certificate verification token is missing.");
        setLoading(false);
        return;
      }

      try {
        const response = await verifyV2Certificate(token);
        if (cancelled) return;

        if (response.status !== "ok" || !response.certificate) {
          setError(response.message || "Certificate not found.");
          return;
        }
        setCertificate(response.certificate);
      } catch (verifyError) {
        if (cancelled) return;
        console.error("Verify V2 certificate error:", verifyError);
        setError("Unable to verify the certificate. Please try again later.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    verify();
    return () => {
      cancelled = true;
    };
  }, [token]);

  if (loading) {
    return (
      <div className="page-container bilingual-ui">
        <div className="card verification-card">
          <h2><Bi en="Verifying Certificate…" enabled={bilingual} /></h2>
          <p><Bi en="Please wait while Arivu checks the certificate record." enabled={bilingual} /></p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page-container bilingual-ui">
        <div className="card verification-card">
          <h2 className="verification-invalid"><Bi en="Certificate Not Verified" enabled={bilingual} /></h2>
          <div className="error-banner" role="alert"><Bi en={error} kn={errorKannada(error)} enabled={bilingual} /></div>
          <p><Bi en="Please contact the Quality & Systems Prakalpa for assistance." enabled={bilingual} /></p>
        </div>
      </div>
    );
  }

  const statusClass = `verification-status verification-${String(
    certificate.status
  ).toLowerCase()}`;

  return (
    <div className="page-container bilingual-ui">
      <div className="card verification-card">
        <img
          src="/rashtrotthana-logo.png"
          alt="Rashtrotthana Logo"
          className="verification-logo"
        />
        <h2><Bi en="Certificate Verification" enabled={bilingual} /></h2>
        <div className={statusClass}><Bi en={certificate.status} /></div>

        <dl className="verification-list">
          <div>
            <dt><Bi en="Certificate ID" enabled={bilingual} /></dt>
            <dd>{certificate.certificateId}</dd>
          </div>
          <div>
            <dt><Bi en="Participant" enabled={bilingual} /></dt>
            <dd>{certificate.participantName}</dd>
          </div>
          <div>
            <dt><Bi en="Assessment" enabled={bilingual} /></dt>
            <dd><Bi en={certificate.testName} kn={testKannada(certificate, certificate.testName)} /></dd>
          </div>
          <div>
            <dt><Bi en="Test ID" enabled={bilingual} /></dt>
            <dd>{certificate.testId}</dd>
          </div>
          <div>
            <dt><Bi en="Issued On" enabled={bilingual} /></dt>
            <dd>{certificate.issuedAt}</dd>
          </div>
          <div>
            <dt><Bi en="Valid Until" enabled={bilingual} /></dt>
            <dd>{certificate.validUntil}</dd>
          </div>
        </dl>

        <p className="verification-note"><Bi en="This record was verified directly against the Arivu certificate register." enabled={bilingual} /></p>
      </div>
    </div>
  );
}

export default V2VerifyCertificate;
