import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  RotateCcw,
  Send,
  XCircle,
} from "lucide-react";
import { apiRequest } from "../../api/client";
import { getDifficultyBadgeClass } from "./hubUtils";

/**
 * Interactive one-question-at-a-time timed test runner and results reviewer.
 * Answers are never fetched or shown until the student submits the test.
 */
function PracticeTestRunner({ testId, onExit, onTestCompleted }) {
  const [test, setTest] = useState(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [initialSeconds, setInitialSeconds] = useState(0);
  const [attempt, setAttempt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    apiRequest(`/api/v1/resources/tests/${testId}`)
      .then((data) => {
        if (cancelled) return;
        const loaded = data.test;
        setTest(loaded);
        setAnswers(new Array(loaded.questions.length).fill(-1));
        const totalSecs = (loaded.timeLimitMinutes || 15) * 60;
        setInitialSeconds(totalSecs);
        setSecondsLeft(totalSecs);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || "Failed to load practice test.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [testId]);

  useEffect(() => {
    if (!test || attempt || secondsLeft <= 0) return undefined;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [test, attempt, secondsLeft]);

  const handleSelectOption = (optIndex) => {
    if (attempt) return;
    setAnswers((prev) => {
      const next = [...prev];
      next[currentIdx] = optIndex;
      return next;
    });
  };

  const handleSubmit = async () => {
    if (!test || submitting) return;
    setSubmitting(true);
    setError("");
    try {
      const timeSpentSeconds = Math.max(0, initialSeconds - secondsLeft);
      const data = await apiRequest(`/api/v1/resources/tests/${test._id}/submit`, {
        method: "POST",
        body: { answers, timeSpentSeconds },
      });
      setAttempt(data.attempt);
      if (onTestCompleted) onTestCompleted();
    } catch (err) {
      setError(err.message || "Could not submit assessment.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRetake = () => {
    if (!test) return;
    setAttempt(null);
    setCurrentIdx(0);
    setAnswers(new Array(test.questions.length).fill(-1));
    setSecondsLeft(initialSeconds);
    setError("");
  };

  const formatTimer = (secs) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  if (loading) {
    return (
      <div className="dash-panel">
        <p className="dash-muted-line">Loading practice assessment...</p>
      </div>
    );
  }

  if (error && !test) {
    return (
      <div className="dash-panel">
        <div className="auth-error">{error}</div>
        <button type="button" className="secondary-btn" onClick={onExit}>
          <ArrowLeft size={15} /> Back to Practice Tests
        </button>
      </div>
    );
  }

  if (!test) return null;

  if (attempt) {
    return (
      <div className="hub-test-results">
        <div className="hub-lesson-topbar">
          <button type="button" className="secondary-btn" onClick={onExit}>
            <ArrowLeft size={15} />
            Back to Assessments
          </button>
          <button type="button" className="primary-btn" onClick={handleRetake}>
            <RotateCcw size={15} />
            Retake Assessment
          </button>
        </div>

        <div className="dash-panel hub-score-banner">
          <div>
            <span className="eyebrow">PERFORMANCE SUMMARY</span>
            <h2>{attempt.testTitle}</h2>
            <p>
              Score: <strong>{attempt.score}</strong> / {attempt.totalQuestions} (
              {attempt.percentage}%) • Time spent:{" "}
              {formatTimer(attempt.timeSpentSeconds)}
            </p>
          </div>
          <div className="hub-score-circle">
            <strong>{attempt.percentage}%</strong>
            <span>
              {attempt.percentage >= 70
                ? "Strong"
                : attempt.percentage >= 40
                  ? "Developing"
                  : "Needs Review"}
            </span>
          </div>
        </div>

        <div className="hub-results-list">
          {attempt.results.map((r, idx) => (
            <div className="dash-panel hub-result-card" key={idx}>
              <div className="dash-panel-head">
                <strong>
                  Q{idx + 1}. {r.prompt}
                </strong>
                <span
                  className={`status-pill ${r.isCorrect ? "eligible" : "warning"}`}
                >
                  {r.isCorrect ? "Correct" : "Incorrect"}
                </span>
              </div>

              <div className="hub-result-options">
                {r.options.map((opt, oIdx) => {
                  const isCorrectOpt = oIdx === r.correctIndex;
                  const isUserChoice = oIdx === r.selectedIndex;
                  let cls = "hub-result-opt";
                  if (isCorrectOpt) cls += " correct";
                  else if (isUserChoice) cls += " wrong";
                  return (
                    <div className={cls} key={oIdx}>
                      {isCorrectOpt ? (
                        <CheckCircle2 size={15} />
                      ) : isUserChoice ? (
                        <XCircle size={15} />
                      ) : (
                        <span className="hub-opt-dot" />
                      )}
                      <span>{opt}</span>
                    </div>
                  );
                })}
              </div>

              {r.explanation && (
                <p className="hub-result-explanation">
                  <strong>Explanation:</strong> {r.explanation}
                </p>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  }

  const question = test.questions[currentIdx];
  const answeredCount = answers.filter((a) => a >= 0).length;

  return (
    <div className="hub-test-runner">
      <div className="hub-lesson-topbar">
        <button type="button" className="secondary-btn" onClick={onExit}>
          <ArrowLeft size={15} />
          Exit Test
        </button>

        <div className="hub-test-meta-bar">
          <span className={getDifficultyBadgeClass(test.difficulty)}>
            {test.difficulty}
          </span>
          <span className="hub-duration-pill">
            <Clock size={14} />
            {formatTimer(secondsLeft)}
          </span>
          <span className="status-pill neutral">
            Answered: {answeredCount}/{test.questions.length}
          </span>
        </div>
      </div>

      {error && <div className="auth-error">{error}</div>}

      <div className="dash-panel hub-question-card">
        <div className="hub-question-header">
          <span className="eyebrow">
            QUESTION {currentIdx + 1} OF {test.questions.length}
          </span>
          <h2>{test.title}</h2>
        </div>

        <p className="hub-question-prompt">{question.prompt}</p>

        <div className="hub-options-stack">
          {question.options.map((opt, oIdx) => {
            const selected = answers[currentIdx] === oIdx;
            return (
              <button
                key={oIdx}
                type="button"
                className={`hub-option-btn ${selected ? "selected" : ""}`}
                onClick={() => handleSelectOption(oIdx)}
              >
                <span className="hub-option-letter">
                  {String.fromCharCode(65 + oIdx)}
                </span>
                <span>{opt}</span>
              </button>
            );
          })}
        </div>

        <div className="hub-question-palette">
          {test.questions.map((_, qIdx) => (
            <button
              key={qIdx}
              type="button"
              className={`hub-palette-dot ${qIdx === currentIdx ? "current" : ""} ${
                answers[qIdx] >= 0 ? "answered" : ""
              }`}
              onClick={() => setCurrentIdx(qIdx)}
            >
              {qIdx + 1}
            </button>
          ))}
        </div>

        <div className="hub-lesson-footer-nav">
          <button
            type="button"
            className="secondary-btn"
            disabled={currentIdx === 0}
            onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
          >
            <ArrowLeft size={15} />
            Previous
          </button>

          <div className="hub-lesson-actions">
            {currentIdx < test.questions.length - 1 ? (
              <button
                type="button"
                className="primary-btn"
                onClick={() =>
                  setCurrentIdx((i) =>
                    Math.min(test.questions.length - 1, i + 1)
                  )
                }
              >
                Next Question
                <ArrowRight size={15} />
              </button>
            ) : (
              <button
                type="button"
                className="workspace-save-btn"
                disabled={submitting}
                onClick={handleSubmit}
              >
                <Send size={15} />
                {submitting ? "Submitting..." : "Submit Test"}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default PracticeTestRunner;
