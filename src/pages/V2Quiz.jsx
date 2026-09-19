import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { submitV2Assessment } from "../api";

function readStoredJson(key) {
  try {
    const value = sessionStorage.getItem(key);
    return value ? JSON.parse(value) : null;
  } catch {
    return null;
  }
}

function formatTime(seconds) {
  const safeSeconds = Math.max(0, Number(seconds) || 0);
  const minutes = Math.floor(safeSeconds / 60);
  const remainder = safeSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(remainder).padStart(2, "0")}`;
}

function V2Quiz() {
  const navigate = useNavigate();
  const [session] = useState(() => readStoredJson("arivuV2Session"));
  const [answers, setAnswers] = useState(
    () => readStoredJson("arivuV2Answers") || {}
  );
  const [currentIndex, setCurrentIndex] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [timeLeft, setTimeLeft] = useState(() => {
    const stored = readStoredJson("arivuV2Session");
    if (!stored?.deadlineMs) return 0;
    return Math.max(0, Math.ceil((stored.deadlineMs - Date.now()) / 1000));
  });
  const submitRef = useRef(null);

  const questions = session?.questions || [];

  useEffect(() => {
    if (!session?.attempt?.attemptId || questions.length === 0) {
      navigate("/assessment", { replace: true });
    }
  }, [navigate, questions.length, session]);

  useEffect(() => {
    sessionStorage.setItem("arivuV2Answers", JSON.stringify(answers));
  }, [answers]);

  useEffect(() => {
    if (timeLeft <= 0 || submitting) return undefined;

    const timerId = window.setInterval(() => {
      setTimeLeft((previous) => {
        if (previous <= 1) {
          window.clearInterval(timerId);
          window.setTimeout(() => submitRef.current?.(true), 0);
          return 0;
        }
        return previous - 1;
      });
    }, 1000);

    return () => window.clearInterval(timerId);
  }, [submitting, timeLeft]);

  if (!session?.attempt?.attemptId || questions.length === 0) return null;

  const currentQuestion = questions[currentIndex];
  const answeredCount = Object.keys(answers).length;

  async function handleSubmit(autoSubmit = false) {
    if (submitting) return;

    const unansweredCount = questions.length - answeredCount;
    if (
      !autoSubmit &&
      unansweredCount > 0 &&
      !window.confirm(
        `${unansweredCount} question(s) are unanswered. Submit the assessment now?`
      )
    ) {
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      const submittedAnswers = questions
        .filter((question) => answers[question.questionId])
        .map((question) => ({
          questionId: question.questionId,
          selectedOption: answers[question.questionId],
        }));

      const response = await submitV2Assessment(
        session.attempt.attemptId,
        submittedAnswers
      );

      if (response.status !== "ok") {
        setError(response.message || "Unable to submit the assessment.");
        return;
      }

      sessionStorage.setItem(
        "arivuV2Result",
        JSON.stringify({ session, submission: response })
      );
      sessionStorage.removeItem("arivuV2Answers");

      if (autoSubmit) {
        window.alert("Time is over. Your assessment has been submitted.");
      }

      navigate("/assessment/result", { replace: true });
    } catch (submitError) {
      console.error("Submit V2 assessment error:", submitError);
      setError("Unable to submit the assessment. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  submitRef.current = handleSubmit;

  function selectOption(optionCode) {
    setAnswers((previous) => ({
      ...previous,
      [currentQuestion.questionId]: optionCode,
    }));
  }

  return (
    <div className="page-container">
      <div className="card v2-quiz-card">
        <div className="quiz-header">
          <div>
            <h2>{session.test.displayName}</h2>
            <p>
              Question {currentIndex + 1} of {questions.length} · Answered {answeredCount}
            </p>
          </div>
          <div className="timer-pill">{formatTime(timeLeft)}</div>
        </div>

        {error && <div className="error-banner">{error}</div>}

        <div className="quiz-question">
          <h3>{currentQuestion.questionText}</h3>
        </div>

        <div className="quiz-options">
          {currentQuestion.options.map((option) => {
            const selected =
              answers[currentQuestion.questionId] === option.code;

            return (
              <label
                key={option.code}
                className={`quiz-option${selected ? " quiz-option-selected" : ""}`}
              >
                <input
                  type="radio"
                  name={`question-${currentQuestion.questionId}`}
                  checked={selected}
                  onChange={() => selectOption(option.code)}
                />
                <span className="option-code">{option.code}</span>
                <span className="option-label">{option.text}</span>
              </label>
            );
          })}
        </div>

        <div className="quiz-actions">
          <button
            type="button"
            className="btn btn-secondary"
            disabled={currentIndex === 0 || submitting}
            onClick={() => setCurrentIndex((index) => index - 1)}
          >
            Previous
          </button>

          {currentIndex < questions.length - 1 ? (
            <button
              type="button"
              className="btn btn-primary"
              disabled={submitting}
              onClick={() => setCurrentIndex((index) => index + 1)}
            >
              Next
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-primary"
              disabled={submitting}
              onClick={() => handleSubmit(false)}
            >
              {submitting ? "Submitting…" : "Submit Assessment"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default V2Quiz;
