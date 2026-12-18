// V2 certificate: use backend certificate metadata; preserve verification and exit behaviour.
import { Bi, label, isTransport, testKannada } from "../i18n/bilingual";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import CertificateLayout from "../components/CertificateLayout";
import { formatCertificateDate, isBilingualCertificate } from "../components/certificateHelpers";

function readCertificate() {
  try {
    const stored = sessionStorage.getItem("arivuV2Certificate");
    return stored ? JSON.parse(stored) : null;
  } catch {
    return null;
  }
}

// Certificate-only translations for known current assessment titles.
// Keep shared bilingual.jsx unchanged to avoid changing login / quiz / results.
const CERTIFICATE_TITLE_KANNADA = {
  "RVK Process Awareness": "ಆರ್‌ವಿಕೆ ಕಾರ್ಯವಿಧಾನದ ತಿಳಿವಳಿಕೆ",
  "RVK Process Awareness - Teaching Staff - Basic": "ಆರ್‌ವಿಕೆ ಕಾರ್ಯವಿಧಾನದ ತಿಳಿವಳಿಕೆ – ಬೋಧಕ ಸಿಬ್ಬಂದಿ – ಆರಂಭಿಕ ಹಂತ",
  "State Board Process Awareness": "ರಾಜ್ಯ ಪಠ್ಯಕ್ರಮ ಶಾಲೆಗಳ ಕಾರ್ಯವಿಧಾನದ ತಿಳಿವಳಿಕೆ",
  "State Board Process Awareness - Teaching Staff - Basic": "ರಾಜ್ಯ ಪಠ್ಯಕ್ರಮ ಶಾಲೆಗಳ ಕಾರ್ಯವಿಧಾನದ ತಿಳಿವಳಿಕೆ – ಬೋಧಕ ಸಿಬ್ಬಂದಿ – ಆರಂಭಿಕ ಹಂತ",
  "Blood Centre Process Awareness": "ರಕ್ತ ಕೇಂದ್ರದ ಕಾರ್ಯವಿಧಾನದ ತಿಳಿವಳಿಕೆ",
  "Blood Centre Process Awareness - Technical Staff - Basic": "ರಕ್ತ ಕೇಂದ್ರದ ಕಾರ್ಯವಿಧಾನದ ತಿಳಿವಳಿಕೆ – ತಾಂತ್ರಿಕ ಸಿಬ್ಬಂದಿ – ಆರಂಭಿಕ ಹಂತ",
  "Yoga Kendra Process Awareness": "ಯೋಗ ಕೇಂದ್ರದ ಕಾರ್ಯವಿಧಾನದ ತಿಳಿವಳಿಕೆ",
  "Yoga Kendra Process Awareness - General - Basic": "ಯೋಗ ಕೇಂದ್ರದ ಕಾರ್ಯವಿಧಾನದ ತಿಳಿವಳಿಕೆ – ಸಾಮಾನ್ಯ – ಆರಂಭಿಕ ಹಂತ",
  "Seva Vasathi Process Awareness": "ಸೇವಾ ವಸತಿಯ ಕಾರ್ಯವಿಧಾನದ ತಿಳಿವಳಿಕೆ",
  "Seva Vasathi Process Awareness - General - Basic": "ಸೇವಾ ವಸತಿಯ ಕಾರ್ಯವಿಧಾನದ ತಿಳಿವಳಿಕೆ – ಸಾಮಾನ್ಯ – ಆರಂಭಿಕ ಹಂತ",
  "Internal Quality Auditing": "ಆಂತರಿಕ ಗುಣಮಟ್ಟ ಪರಿಶೋಧನೆ",
  "Driver Process Awareness": "ಚಾಲಕರ ಕಾರ್ಯವಿಧಾನದ ತಿಳಿವಳಿಕೆ",
  "School Bus Caretaker Process Awareness": "ಶಾಲಾ ಬಸ್ ಸಹಾಯಕ / ಸಹಾಯಕಿಯ ಕಾರ್ಯವಿಧಾನದ ತಿಳಿವಳಿಕೆ",
};

const CERTIFICATE_NAME_KANNADA = {
  "Bengaluru": "ಬೆಂಗಳೂರು",
  "Bangalore": "ಬೆಂಗಳೂರು",
  "Rashtrotthana PU Colleges": "ರಾಷ್ಟ್ರೋತ್ಥಾನ ಪದವಿ ಪೂರ್ವ ಕಾಲೇಜುಗಳು",
  "Yoga Kendra": "ಯೋಗ ಕೇಂದ್ರ",
  "Seva Vasati": "ಸೇವಾ ವಸತಿ",
  "Seva Vasathi": "ಸೇವಾ ವಸತಿ",
};

const CERTIFICATE_NAME_ENGLISH = {
  "ಯೋಗ": "Yoga",
  "ಯೋಗ ಕೇಂದ್ರ": "Yoga Kendra",
  "ಸೇವಾ ವಸತಿ": "Seva Vasati",
  "ಸೇವಾವಸತಿ": "Seva Vasati",
};

function bilingualCertificateName(value) {
  const name = String(value ?? "").trim();
  if (!name) return "";
  // Already-translated values and unknown names remain unchanged.
  if (/[\u0C80-\u0CFF]/.test(name)) {
    const english = CERTIFICATE_NAME_ENGLISH[name];
    return english ? `${english} / ${name}` : name;
  }
  const kannada = CERTIFICATE_NAME_KANNADA[name];
  return kannada ? `${name} / ${kannada}` : label(name, true);
}

function V2Certificate() {
  const navigate = useNavigate();
  const [record] = useState(readCertificate);

  const testId = record?.certificate?.testId ||
    record?.session?.testId || record?.session?.test?.testId;
  const isDPDP = testId === "TST-0009";
  const bilingual = !record?.session || isBilingualCertificate(
    record?.certificate,
    record?.session,
    isTransport(record.session)
  );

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
            <Bi en="No certificate is available in this browser session." enabled={bilingual} />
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

  const assessmentName = certificate.testName || session.test?.displayName || "Process Awareness Assessment";
  const translatedName = bilingual && !isDPDP
    ? (CERTIFICATE_TITLE_KANNADA[assessmentName] ||
      testKannada({ ...session, testId }, assessmentName))
    : "";

  return (
    <CertificateLayout
      bilingual={bilingual}
      participantName={certificate.participantName}
      participantId={session.participantId}
      prakalpaName={bilingual ? bilingualCertificateName(session.prakalpaName) : label(session.prakalpaName, false)}
      locationName={bilingual ? bilingualCertificateName(session.locationName) : label(session.locationName, false)}
      assessmentTitle={isDPDP ? "DPDP General Awareness Assessment" : assessmentName}
      assessmentSubtitle={isDPDP ? "Digital Personal Data Protection" : ""}
      assessmentKannada={isDPDP
        ? "ಡಿಪಿಡಿಪಿ – ಡಿಜಿಟಲ್ ವೈಯಕ್ತಿಕ ಮಾಹಿತಿ ಸಂರಕ್ಷಣೆ: ಸಾಮಾನ್ಯ ತಿಳಿವಳಿಕೆ ಮೌಲ್ಯಮಾಪನ"
        : (/[\u0C80-\u0CFF]/.test(String(translatedName || "")) ? translatedName : "")}
      certificateOutcomesEn={certificate.certificateOutcomesEn}
      certificateOutcomesKn={certificate.certificateOutcomesKn}
      issuedDate={formatCertificateDate(certificate.issuedAt)}
      validUntil={formatCertificateDate(certificate.validUntil)}
      certificateId={String(certificate.certificateId ?? "").trim()}
      verificationUrl={verificationUrl}
      onExit={handleExit}
    />
  );
}

export default V2Certificate;
