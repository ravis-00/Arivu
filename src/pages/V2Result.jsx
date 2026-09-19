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

  if (!result?.session || !result?.submission) {
    return (
      <div className="page-container">
        <div className="card result-card">
          <h2>Assessment Result</h2>
          <p>No submitted assessment result is available.</p>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => navigate("/assessment", { replace: true })}
          >
            Return to Assessment Setup
          </button>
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
    <div className="page-container">
      <div className="card result-card v2-result-card">
        <h2>Assessment Result</h2>

        <p>
          <strong>Name:</strong> {session.participantName} ({session.participantId})
        </p>
        <p>
          <strong>Assessment:</strong> {session.test.displayName}
          <br />
          <strong>Prakalpa:</strong> {session.prakalpaName}
          <br />
          <strong>Location:</strong> {session.locationName}
          <br />
          <strong>Role:</strong> {session.roleName}
        </p>

        <div className="result-summary">
          <div>
            <span className="result-label">Score</span>
            <span className="result-value">
              {submission.score} / {submission.totalMarks}
            </span>
          </div>
          <div>
            <span className="result-label">Percentage</span>
            <span className="result-value">{submission.percentage}%</span>
          </div>
          <div>
            <span className="result-label">Result</span>
            <span
              className={`result-tag ${
                submission.passed ? "result-pass" : "result-fail"
              }`}
            >
              {submission.passed ? "Passed" : "Failed"}
            </span>
          </div>
        </div>

        <p className="result-message">
          Answered: {submission.answeredQuestions} · Unanswered: {submission.unansweredQuestions}
        </p>

        {feedbackItems.length > 0 && (
          <details className="feedback-details">
            <summary>
              Review {feedbackItems.length} incorrect or unanswered question(s)
            </summary>
            <div className="wrong-answers v2-feedback-list">
            <ul>
              {feedbackItems.map((item) => (
                <li key={item.questionId}>
                  <strong>Q{item.sequence}:</strong> {item.questionText}
                  <br />
                  <span>Correct answer: {item.correctAnswerText}</span>
                </li>
              ))}
            </ul>
            </div>
          </details>
        )}

        {submission.certificateEligible && (
          <div className="success-banner">
            You passed this assessment and are eligible for a certificate.
          </div>
        )}

        {certificateError && (
          <div className="error-banner">{certificateError}</div>
        )}

        <div className="button-row">
          {submission.certificateEligible && (
            <button
              type="button"
              className="btn btn-primary"
              disabled={issuingCertificate}
              onClick={handleCertificate}
            >
              {issuingCertificate
                ? "Preparing Certificate…"
                : "View / Download Certificate"}
            </button>
          )}
          <button
            type="button"
            className="btn btn-secondary"
            onClick={startAnotherAssessment}
          >
            Return to Assessment Setup
          </button>
        </div>
      </div>
    </div>
  );
}

export default V2Result;
