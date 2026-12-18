// Legacy certificate: original result storage, exit behaviour and QR verification route.
import { useLocation, useNavigate } from "react-router-dom";
import { useMemo } from "react";
import CertificateLayout from "../components/CertificateLayout";
import { formatCertificateDate, legacyAssessmentTitle } from "../components/certificateHelpers";

function Certificate() {
  const locationHook = useLocation();
  const navigate = useNavigate();

  const result = useMemo(() => {
    let res = locationHook.state || null;
    if (!res) {
      try {
        const stored = sessionStorage.getItem("arivuLastResult");
        if (stored) res = JSON.parse(stored);
      } catch (e) {
        console.warn("Unable to read result from sessionStorage", e);
      }
    }
    return res || null;
  }, [locationHook.state]);

  function handleExit() {
    sessionStorage.removeItem("arivuSession");
    sessionStorage.removeItem("arivuQuestions");
    sessionStorage.removeItem("arivuLastResult");
    navigate("/", { replace: true });
  }

  if (!result) {
    return (
      <div className="certificate-page">
        <div className="certificate-wrapper fade-in-up">
          <p style={{ fontSize: "14px", color: "#4b5563" }}>
            No certificate data available. Please complete the quiz and view
            your result before downloading the certificate.
          </p>
        </div>
      </div>
    );
  }

  const certificateId = String(result.certificateNumber ?? "").trim();
  const verificationUrl = certificateId
    ? `${window.location.origin}/verify?id=${encodeURIComponent(certificateId)}`
    : "";

  return (
    <CertificateLayout
      bilingual={false}
      participantName={result.employeeName || "Employee Name"}
      participantId={result.employeeId}
      participantIdLabel="Employee ID"
      prakalpaName={result.prakalpaName}
      locationName={result.location}
      assessmentTitle={legacyAssessmentTitle(result.prakalpaCode, result.prakalpaName)}
      issuedDate={formatCertificateDate(result.timestamp)}
      certificateId={certificateId}
      verificationUrl={verificationUrl}
      onExit={handleExit}
    />
  );
}

export default Certificate;
