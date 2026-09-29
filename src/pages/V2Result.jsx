import { Bi, label, isTransport, testKannada, errorKannada } from "../i18n/bilingual";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { issueV2Certificate } from "../api";

function readResult() {
  try {
    const stored = sessionStorage.getItem("arivuV2Result");
    return stored ? JSON.parse(stored) : null;
  } catch {
    return null;
  }
}

function V2Result() {
  const navigate = useNavigate();
  const [result] = useState(readResult);
  const [issuingCertificate, setIssuingCertificate] = useState(false);
  const [certificateError, setCertificateError] = useState("");
  const bilingual = !result?.session || isTransport(result.session);

  if (!result?.session || !result?.submission) {
    return (
      <div className={`page-container${bilingual ? " bilingual-ui" : ""}`}>
        <div className="card result-card">
          <h2><Bi en="Assessment Result" enabled={bilingual} /></h2>
          <p><Bi en="No submitted assessment result is available." enabled={bilingual} /></p>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => navigate("/assessment", { replace: true })}
          ><Bi en="Return to Assessment Setup" enabled={bilingual} /></button>
        </div>
      </div>
    );
  }

  const { session, submission } = result;
  const feedbackItems = submission.feedback?.items || [];

  function startAnotherAssessment() {
    sessionStorage.removeItem("arivuV2Session");
    sessionStorage.removeItem("arivuV2Result");
    sessionStorage.removeItem("arivuV2Answers");
    navigate("/assessment", { replace: true });
  }

  async function handleCertificate() {
    setIssuingCertificate(true);
    setCertificateError("");

    try {
      const response = await issueV2Certificate(submission.attemptId);
      if (response.status !== "ok" || !response.certificate) {
        setCertificateError(
          response.message || "Unable to issue the certificate."
        );
        return;
      }

      sessionStorage.setItem(
        "arivuV2Certificate",
        JSON.stringify({ session, certificate: response.certificate })
      );
      navigate("/assessment/certificate");
    } catch (issueError) {
      console.error("Issue V2 certificate error:", issueError);
      setCertificateError("Unable to issue the certificate. Please try again.");
    } finally {
      setIssuingCertificate(false);
    }
  }

  return (
    <div className={`page-container${bilingual ? " bilingual-ui" : ""}`}>
      <div className="card result-card v2-result-card">
        <h2><Bi en="Assessment Result" enabled={bilingual} /></h2>

        <p>
          <strong><Bi en="Name:" enabled={bilingual} inline /></strong> {session.participantName} ({session.participantId})
        </p>
        <p>
          <strong><Bi en="Assessment:" enabled={bilingual} inline /></strong> <Bi en={session.test.displayName} kn={testKannada(session, session.test.displayName)} enabled={bilingual} />
          <br />
          <strong><Bi en="Prakalpa:" enabled={bilingual} inline /></strong> {label(session.prakalpaName, bilingual)}
          <br />
          <strong><Bi en="Location:" enabled={bilingual} inline /></strong> {label(session.locationName, bilingual)}
          <br />
          <strong><Bi en="Role:" enabled={bilingual} inline /></strong> {label(session.roleName, bilingual)}
        </p>

        <div className="result-summary">
          <div>
            <span className="result-label"><Bi en="Score" enabled={bilingual} /></span>
            <span className="result-value">
              {submission.score} / {submission.totalMarks}
            </span>
          </div>
          <div>
            <span className="result-label"><Bi en="Percentage" enabled={bilingual} /></span>
            <span className="result-value">{submission.percentage}%</span>
          </div>
          <div>
            <span className="result-label"><Bi en="Result" enabled={bilingual} /></span>
            <span
              className={`result-tag ${
                submission.passed ? "result-pass" : "result-fail"
              }`}
            >
              <Bi en={submission.passed ? "Passed" : "Failed"} enabled={bilingual} />
            </span>
          </div>
        </div>

        <p className="result-message"><Bi en={`Answered: ${submission.answeredQuestions} · Unanswered: ${submission.unansweredQuestions}`} kn={`ಉತ್ತರಿಸಿದವು: ${submission.answeredQuestions} · ಉತ್ತರಿಸದವು: ${submission.unansweredQuestions}`} enabled={bilingual} /></p>

        {feedbackItems.length > 0 && (
          <details className="feedback-details">
            <summary><Bi en={`Review ${feedbackItems.length} incorrect or unanswered question(s)`} kn={`ತಪ್ಪಾದ ಅಥವಾ ಉತ್ತರಿಸದ ${feedbackItems.length} ಪ್ರಶ್ನೆಗಳನ್ನು ಪರಿಶೀಲಿಸಿ`} enabled={bilingual} /></summary>
            <div className="wrong-answers v2-feedback-list">
            <ul>
              {feedbackItems.map((item) => (
                <li key={item.questionId}>
                  <strong>Q{item.sequence}:</strong> {item.questionText}
                  <br />
                  <span><Bi en="Correct answer:" enabled={bilingual} inline /> {item.correctAnswerText}</span>
                </li>
              ))}
            </ul>
            </div>
          </details>
        )}

        {submission.certificateEligible && (
          <div className="success-banner"><Bi en="You passed this assessment and are eligible for a certificate." enabled={bilingual} /></div>
        )}

        {certificateError && (
          <div className="error-banner" role="alert"><Bi en={certificateError} kn={errorKannada(certificateError)} enabled={bilingual} /></div>
        )}

        <div className="button-row">
          {submission.certificateEligible && (
            <button
              type="button"
              className="btn btn-primary"
              disabled={issuingCertificate}
              onClick={handleCertificate}
            >
              <Bi en={issuingCertificate ? "Preparing Certificate…" : "View / Download Certificate"} enabled={bilingual} />
            </button>
          )}
          <button
            type="button"
            className="btn btn-secondary"
            onClick={startAnotherAssessment}
          ><Bi en="Return to Assessment Setup" enabled={bilingual} /></button>
        </div>
      </div>
    </div>
  );
}

export default V2Result;
