import { useEffect, useState } from "react";
import { verifyV2Certificate } from "../api";

function V2VerifyCertificate() {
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
      <div className="page-container">
        <div className="card verification-card">
          <h2>Verifying Certificate…</h2>
          <p>Please wait while Arivu checks the certificate record.</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page-container">
        <div className="card verification-card">
          <h2 className="verification-invalid">Certificate Not Verified</h2>
          <div className="error-banner">{error}</div>
          <p>Please contact the Quality &amp; Systems Prakalpa for assistance.</p>
        </div>
      </div>
    );
  }

  const statusClass = `verification-status verification-${String(
    certificate.status
  ).toLowerCase()}`;

  return (
    <div className="page-container">
      <div className="card verification-card">
        <img
          src="/rashtrotthana-logo.png"
          alt="Rashtrotthana Logo"
          className="verification-logo"
        />
        <h2>Certificate Verification</h2>
        <div className={statusClass}>{certificate.status}</div>

        <dl className="verification-list">
          <div>
            <dt>Certificate ID</dt>
            <dd>{certificate.certificateId}</dd>
          </div>
          <div>
            <dt>Participant</dt>
            <dd>{certificate.participantName}</dd>
          </div>
          <div>
            <dt>Assessment</dt>
            <dd>{certificate.testName}</dd>
          </div>
          <div>
            <dt>Test ID</dt>
            <dd>{certificate.testId}</dd>
          </div>
          <div>
            <dt>Issued On</dt>
            <dd>{certificate.issuedAt}</dd>
          </div>
          <div>
            <dt>Valid Until</dt>
            <dd>{certificate.validUntil}</dd>
          </div>
        </dl>

        <p className="verification-note">
          This record was verified directly against the Arivu certificate register.
        </p>
      </div>
    </div>
  );
}

export default V2VerifyCertificate;
