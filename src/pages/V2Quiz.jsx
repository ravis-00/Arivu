import { Bi, label, isTransport, testKannada, errorKannada } from "../i18n/bilingual";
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
  const submitLock = useRef(false);
  const [recovering, setRecovering] = useState(false);

  const questions = session?.questions || [];
  const bilingual = isTransport(session);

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
    if (submitLock.current) return;

    const unansweredCount = questions.length - answeredCount;
    if (
      !autoSubmit &&
      unansweredCount > 0 &&
      !window.confirm(
        label(`${unansweredCount} question(s) are unanswered. Submit the assessment now?`, bilingual, `${unansweredCount} ಪ್ರಶ್ನೆಗಳಿಗೆ ಉತ್ತರಿಸಿಲ್ಲ. ಈಗ ಮೌಲ್ಯಮಾಪನವನ್ನು ಸಲ್ಲಿಸಬೇಕೇ?`)
      )
    ) {
      return;
    }

    submitLock.current = true;
    setRecovering(false);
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
        submittedAnswers,
        () => setRecovering(true)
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
        window.alert(label("Time is over. Your assessment has been submitted.", bilingual));
      }

      navigate("/assessment/result", { replace: true });
    } catch (submitError) {
      console.error("Submit V2 assessment error:", submitError);
      setError("Unable to confirm submission. Your answers are retained. Please click Submit Assessment again to retrieve or save this same attempt.");
    } finally {
      submitLock.current = false;
      setRecovering(false);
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
    <div className={`page-container${bilingual ? " bilingual-ui" : ""}`}>
      <div className="card v2-quiz-card">
        <div className="quiz-header">
          <div>
            <h2><Bi en={session.test.displayName} kn={testKannada(session, session.test.displayName)} enabled={bilingual} /></h2>
            <p><Bi en={`Question ${currentIndex + 1} of ${questions.length} · Answered ${answeredCount}`} kn={`ಪ್ರಶ್ನೆ ${currentIndex + 1} / ${questions.length} · ಉತ್ತರಿಸಿದವು ${answeredCount}`} enabled={bilingual} /></p>
          </div>
          <div className="quiz-time"><div className="timer-caption"><Bi en="Time remaining" enabled={bilingual} /></div><div className="timer-pill">{formatTime(timeLeft)}</div></div>
        </div>

        {recovering && <div role="status"><Bi en="Checking your saved result. Please wait…" kn="ನಿಮ್ಮ ಉಳಿಸಿದ ಫಲಿತಾಂಶವನ್ನು ಪರಿಶೀಲಿಸಲಾಗುತ್ತಿದೆ. ದಯವಿಟ್ಟು ಕಾಯಿರಿ…" enabled={bilingual} /></div>}
        {error && <div className="error-banner" role="alert"><Bi en={error} kn={error.startsWith("Unable to confirm submission") ? "ಸಲ್ಲಿಕೆಯನ್ನು ದೃಢೀಕರಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ನಿಮ್ಮ ಉತ್ತರಗಳನ್ನು ಉಳಿಸಲಾಗಿದೆ. ಇದೇ ಪ್ರಯತ್ನದ ಫಲಿತಾಂಶವನ್ನು ಪಡೆಯಲು ಅಥವಾ ಉಳಿಸಲು ಮೌಲ್ಯಮಾಪನ ಸಲ್ಲಿಸಿ ಬಟನ್ ಅನ್ನು ಮತ್ತೊಮ್ಮೆ ಒತ್ತಿರಿ." : errorKannada(error)} enabled={bilingual} /></div>}

        <div className="quiz-question" lang={bilingual ? "kn" : undefined}>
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
                  disabled={submitting}
                  onChange={() => selectOption(option.code)}
                />
                <span className="option-code">{option.code}</span>
                <span className="option-label" lang={bilingual ? "kn" : undefined}>{option.text}</span>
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
          ><Bi en="Previous" enabled={bilingual} /></button>

          {currentIndex < questions.length - 1 ? (
            <button
              type="button"
              className="btn btn-primary"
              disabled={submitting}
              onClick={() => setCurrentIndex((index) => index + 1)}
            ><Bi en="Next" enabled={bilingual} /></button>
          ) : (
            <button
              type="button"
              className="btn btn-primary"
              disabled={submitting}
              onClick={() => handleSubmit(false)}
            >
              <Bi en={submitting ? "Submitting…" : "Submit Assessment"} enabled={bilingual} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default V2Quiz;
