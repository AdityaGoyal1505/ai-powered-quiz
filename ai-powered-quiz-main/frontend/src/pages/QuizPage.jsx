import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Clock,
  ArrowLeft,
  ArrowRight,
  Send,
  AlertTriangle,
  Check,
  Flag,
  ListOrdered,
  X,
  Keyboard,
} from 'lucide-react';
import { quizService } from '../services/quizService';
import { useToast } from '../context/ToastContext';
import Button from '../components/common/Button';
import Badge from '../components/common/Badge';
import Modal from '../components/common/Modal';
import ProgressBar from '../components/common/ProgressBar';
import Loader from '../components/common/Loader';
import ErrorMessage from '../components/common/ErrorMessage';
import './QuizPage.css';

export default function QuizPage() {
  const { quizId } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [quiz, setQuiz] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Quiz taking state
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState({}); // { [questionId]: 'A' | 'B' | 'C' | 'D' }
  const [flagged, setFlagged] = useState({}); // { [questionId]: boolean }
  const [timeLeft, setTimeLeft] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [showQuestionDrawer, setShowQuestionDrawer] = useState(false);

  const timerRef = useRef(null);
  const isSubmittingRef = useRef(false);

  // Fetch quiz on mount
  useEffect(() => {
    let isMounted = true;

    async function loadQuiz() {
      setLoading(true);
      setError('');
      try {
        const data = await quizService.getQuiz(quizId);
        if (isMounted) {
          setQuiz(data);
          const totalSecs = data.time_limit_seconds || data.questions.length * 60;
          setTimeLeft(totalSecs);
        }
      } catch (err) {
        if (isMounted) {
          setError(err.friendlyMessage || 'Failed to load quiz questions.');
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadQuiz();

    return () => {
      isMounted = false;
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [quizId]);

  // Handle countdown timer
  useEffect(() => {
    if (!quiz || loading || error || submitting) return;

    timerRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timerRef.current);
          handleAutoSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [quiz, loading, error, submitting]);

  // Keyboard navigation & shortcuts
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (loading || submitting || showConfirmModal) return;

      const currentQ = quiz?.questions[currentIndex];
      if (!currentQ) return;

      const key = e.key.toUpperCase();
      if (['A', 'B', 'C', 'D'].includes(key)) {
        handleSelectOption(currentQ.id, key);
      } else if (['1', '2', '3', '4'].includes(e.key)) {
        const keyMap = { '1': 'A', '2': 'B', '3': 'C', '4': 'D' };
        handleSelectOption(currentQ.id, keyMap[e.key]);
      } else if (key === 'F') {
        toggleFlag(currentQ.id);
      } else if (e.key === 'ArrowRight' && currentIndex < quiz.questions.length - 1) {
        setCurrentIndex((i) => i + 1);
      } else if (e.key === 'ArrowLeft' && currentIndex > 0) {
        setCurrentIndex((i) => i - 1);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [quiz, currentIndex, loading, submitting, showConfirmModal]);

  const handleSelectOption = (questionId, optionKey) => {
    setAnswers((prev) => ({
      ...prev,
      [questionId]: optionKey,
    }));
  };

  const toggleFlag = (questionId) => {
    setFlagged((prev) => ({
      ...prev,
      [questionId]: !prev[questionId],
    }));
  };

  const handleAutoSubmit = () => {
    if (isSubmittingRef.current) return;
    toast.error('Time limit reached! Submitting your answers automatically.');
    submitAnswers();
  };

  const submitAnswers = async () => {
    if (isSubmittingRef.current) return;
    isSubmittingRef.current = true;
    setSubmitting(true);
    if (timerRef.current) clearInterval(timerRef.current);

    try {
      const result = await quizService.submitQuiz(quizId, answers);
      toast.success('Quiz submitted successfully!');
      navigate(`/quiz/${quizId}/result`, {
        state: { result, quiz },
        replace: true,
      });
    } catch (err) {
      isSubmittingRef.current = false;
      setSubmitting(false);
      toast.error(err.friendlyMessage || 'Failed to submit quiz. Please try again.');
    }
  };

  if (loading) {
    return <Loader fullScreen text="Loading quiz challenge..." />;
  }

  if (error || !quiz) {
    return (
      <div className="quiz-error-screen">
        <ErrorMessage
          title="Could not start quiz"
          message={error || 'Quiz not found.'}
          onRetry={() => navigate('/dashboard')}
        />
        <Button variant="secondary" onClick={() => navigate('/dashboard')} className="mt-4">
          Back to Dashboard
        </Button>
      </div>
    );
  }

  const questions = quiz.questions || [];
  const totalQuestions = questions.length;
  const currentQuestion = questions[currentIndex];
  const answeredCount = Object.keys(answers).length;
  const unansweredCount = totalQuestions - answeredCount;
  const flaggedCount = Object.values(flagged).filter(Boolean).length;
  const isCurrentFlagged = !!flagged[currentQuestion.id];

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  const formattedTime = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  const isTimeCritical = timeLeft > 0 && timeLeft <= 60;

  return (
    <div className="quiz-page-container">
      {/* Top Bar */}
      <header className="quiz-topbar">
        <div className="quiz-topbar-left">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate('/dashboard')}
            icon={ArrowLeft}
          >
            Exit
          </Button>
          <div className="quiz-header-meta">
            <h2 className="quiz-topic-title" title={quiz.topic}>
              {quiz.topic}
            </h2>
            <Badge variant={quiz.difficulty} size="sm">
              {quiz.difficulty}
            </Badge>
          </div>
        </div>

        <div className="quiz-topbar-right">
          <button
            type="button"
            className="drawer-toggle-btn"
            onClick={() => setShowQuestionDrawer(true)}
            title="Open Question Navigator"
          >
            <ListOrdered size={16} />
            <span className="drawer-btn-label">Overview ({answeredCount}/{totalQuestions})</span>
          </button>

          <div className={`quiz-timer ${isTimeCritical ? 'critical pulse-glow' : ''}`}>
            <Clock size={16} />
            <span className="timer-digits">{formattedTime}</span>
          </div>

          <Button
            variant="primary"
            size="sm"
            onClick={() => setShowConfirmModal(true)}
            disabled={submitting}
            icon={Send}
          >
            Submit
          </Button>
        </div>
      </header>

      {/* Progress Track */}
      <div className="quiz-progress-section">
        <ProgressBar
          value={currentIndex + 1}
          max={totalQuestions}
          height="4px"
        />
      </div>

      {/* Question Drawer / Sidebar for Quick Jumping */}
      {showQuestionDrawer && (
        <>
          <div className="drawer-backdrop" onClick={() => setShowQuestionDrawer(false)} />
          <aside className="question-drawer animate-fade-in">
            <div className="drawer-header">
              <h3 className="drawer-title">Question Navigator</h3>
              <button
                type="button"
                className="drawer-close"
                onClick={() => setShowQuestionDrawer(false)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="drawer-stats">
              <span className="stat-pill answered-pill">{answeredCount} Answered</span>
              <span className="stat-pill flagged-pill">{flaggedCount} Flagged</span>
              <span className="stat-pill unanswered-pill">{unansweredCount} Left</span>
            </div>

            <div className="drawer-grid">
              {questions.map((q, idx) => {
                const isAns = !!answers[q.id];
                const isFlag = !!flagged[q.id];
                const isCurr = idx === currentIndex;

                return (
                  <button
                    key={q.id}
                    type="button"
                    className={`drawer-q-btn ${isCurr ? 'current' : ''} ${isAns ? 'answered' : ''} ${isFlag ? 'flagged' : ''}`}
                    onClick={() => {
                      setCurrentIndex(idx);
                      setShowQuestionDrawer(false);
                    }}
                  >
                    <span>{idx + 1}</span>
                    {isFlag && <Flag size={10} className="q-flag-icon" />}
                  </button>
                );
              })}
            </div>
          </aside>
        </>
      )}

      {/* Main Quiz Area */}
      <main className="quiz-content">
        <div className="quiz-question-card glow-card animate-slide-up" key={currentQuestion.id}>
          {/* Question Index & Status & Flag Action */}
          <div className="question-card-meta">
            <div className="meta-left">
              <span className="question-index-label">
                Question {currentIndex + 1} of {totalQuestions}
              </span>
              {answers[currentQuestion.id] && (
                <span className="answered-indicator">
                  <Check size={14} /> Answered
                </span>
              )}
            </div>

            <button
              type="button"
              className={`flag-question-btn ${isCurrentFlagged ? 'flagged' : ''}`}
              onClick={() => toggleFlag(currentQuestion.id)}
              title={isCurrentFlagged ? 'Unmark question' : 'Bookmark to review later [F]'}
            >
              <Flag size={15} />
              <span>{isCurrentFlagged ? 'Flagged' : 'Flag Question'}</span>
            </button>
          </div>

          {/* Question Text */}
          <h3 className="question-prompt">
            {currentQuestion.question_text}
          </h3>

          {/* Options List */}
          <div className="question-options-list" role="radiogroup" aria-label="Question options">
            {['A', 'B', 'C', 'D'].map((key) => {
              const optionText = currentQuestion.options[key];
              if (!optionText) return null;
              const isSelected = answers[currentQuestion.id] === key;

              return (
                <button
                  key={key}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  className={`quiz-option-btn ${isSelected ? 'selected' : ''}`}
                  onClick={() => handleSelectOption(currentQuestion.id, key)}
                  disabled={submitting}
                >
                  <span className="option-badge">{key}</span>
                  <span className="option-text">{optionText}</span>
                  {isSelected && <Check size={16} className="text-accent option-check-icon" />}
                </button>
              );
            })}
          </div>

          {/* Keyboard Shortcuts Hint */}
          <div className="keyboard-shortcuts-pill">
            <Keyboard size={13} />
            <span>Shortcuts: [A-D] or [1-4] to answer • [← / →] to navigate • [F] to flag</span>
          </div>

          {/* Bottom Navigation */}
          <div className="quiz-navigation-bar">
            <Button
              variant="secondary"
              onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
              disabled={currentIndex === 0 || submitting}
              icon={ArrowLeft}
            >
              Previous
            </Button>

            <div className="nav-indicators">
              {questions.map((q, idx) => {
                const isAns = !!answers[q.id];
                const isFlag = !!flagged[q.id];
                const isCurr = idx === currentIndex;
                return (
                  <button
                    key={q.id}
                    type="button"
                    className={`nav-dot ${isCurr ? 'current' : ''} ${isAns ? 'answered' : ''} ${isFlag ? 'flagged-dot' : ''}`}
                    onClick={() => setCurrentIndex(idx)}
                    title={`Question ${idx + 1} (${isAns ? 'Answered' : 'Unanswered'}${isFlag ? ', Flagged' : ''})`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>

            {currentIndex < totalQuestions - 1 ? (
              <Button
                variant="primary"
                onClick={() => setCurrentIndex((i) => Math.min(totalQuestions - 1, i + 1))}
                disabled={submitting}
              >
                Next <ArrowRight size={16} />
              </Button>
            ) : (
              <Button
                variant="primary"
                onClick={() => setShowConfirmModal(true)}
                disabled={submitting}
                icon={Send}
              >
                Finish Quiz
              </Button>
            )}
          </div>
        </div>
      </main>

      {/* Confirmation Modal */}
      <Modal
        isOpen={showConfirmModal}
        onClose={() => setShowConfirmModal(false)}
        title="Ready to submit your quiz?"
        confirmText="Confirm & Submit"
        cancelText="Review Questions"
        onConfirm={submitAnswers}
        confirmLoading={submitting}
      >
        <div className="confirm-modal-content">
          <p className="confirm-modal-text">
            You have answered <strong>{answeredCount}</strong> of <strong>{totalQuestions}</strong> questions.
          </p>

          <div className="modal-counts-row">
            <div className="count-chip answered">
              <span>{answeredCount} Answered</span>
            </div>
            {flaggedCount > 0 && (
              <div className="count-chip flagged">
                <Flag size={12} />
                <span>{flaggedCount} Flagged</span>
              </div>
            )}
            {unansweredCount > 0 && (
              <div className="count-chip unanswered">
                <span>{unansweredCount} Unanswered</span>
              </div>
            )}
          </div>

          {unansweredCount > 0 ? (
            <div className="unanswered-warning">
              <AlertTriangle size={18} />
              <span>
                You still have <strong>{unansweredCount}</strong> unanswered questions.
                Unanswered questions receive zero points.
              </span>
            </div>
          ) : (
            <div className="all-answered-note">
              <Check size={18} />
              <span>All questions answered! Ready for evaluation.</span>
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}
