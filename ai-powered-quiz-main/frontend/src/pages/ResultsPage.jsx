import React, { useState, useEffect } from 'react';
import { useParams, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Award,
  CheckCircle2,
  XCircle,
  HelpCircle,
  ArrowRight,
  RotateCcw,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Share2,
  Check,
  Filter,
  Lightbulb,
  Download,
} from 'lucide-react';
import { quizService } from '../services/quizService';
import { useToast } from '../context/ToastContext';
import Button from '../components/common/Button';
import Badge from '../components/common/Badge';
import Loader from '../components/common/Loader';
import ErrorMessage from '../components/common/ErrorMessage';
import ExportModal from '../components/common/ExportModal';
import './ResultsPage.css';

export default function ResultsPage() {
  const { quizId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const toast = useToast();
  const attemptId = searchParams.get('attempt_id');

  // Check if result was passed via route state
  const stateResult = location.state?.result;

  const [result, setResult] = useState(stateResult || null);
  const [loading, setLoading] = useState(!stateResult);
  const [error, setError] = useState('');
  const [expandedExplanations, setExpandedExplanations] = useState({});
  const [filterMode, setFilterMode] = useState('all'); // 'all' | 'incorrect' | 'correct'
  const [animatedPct, setAnimatedPct] = useState(0);
  const [exportModalOpen, setExportModalOpen] = useState(false);

  // Smooth count-up animation for percentage gauge
  useEffect(() => {
    if (!result?.percentage) return;
    const target = result.percentage;
    let start = 0;
    const duration = 1000;
    const startTime = performance.now();

    const animate = (currentTime) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // Ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      setAnimatedPct(Math.round(eased * target * 10) / 10);

      if (progress < 1) {
        requestAnimationFrame(animate);
      }
    };

    requestAnimationFrame(animate);
  }, [result?.percentage]);

  useEffect(() => {
    if (result && !attemptId) return;

    let isMounted = true;
    async function loadResult() {
      setLoading(true);
      setError('');
      try {
        const data = await quizService.getQuizResult(quizId, attemptId);
        if (isMounted) {
          setResult(data);
        }
      } catch (err) {
        if (isMounted) {
          setError(err.friendlyMessage || 'Failed to load quiz results.');
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadResult();
    return () => {
      isMounted = false;
    };
  }, [quizId, attemptId]);

  const toggleExplanation = (questionId) => {
    setExpandedExplanations((prev) => ({
      ...prev,
      [questionId]: !prev[questionId],
    }));
  };

  const expandAll = () => {
    if (!result?.results) return;
    const all = {};
    result.results.forEach((r) => {
      all[r.question_id] = true;
    });
    setExpandedExplanations(all);
  };

  const collapseAll = () => {
    setExpandedExplanations({});
  };

  const handleCopySummary = async () => {
    if (!result) return;
    const text = `🎯 I scored ${result.score}/${result.total_questions} (${result.percentage}%) on "${result.topic}" (${result.difficulty}) on AI-Powered Quiz!`;
    try {
      await navigator.clipboard.writeText(text);
      toast.success('Evaluation summary copied to clipboard!');
    } catch {
      toast.info(text);
    }
  };

  if (loading) {
    return <Loader fullScreen text="Compiling your quiz evaluation..." />;
  }

  if (error || !result) {
    return (
      <div className="results-error-screen">
        <ErrorMessage
          title="Result Unavailable"
          message={error || 'Could not load attempt results.'}
          onRetry={() => navigate('/dashboard')}
        />
        <Button variant="secondary" onClick={() => navigate('/dashboard')}>
          Back to Dashboard
        </Button>
      </div>
    );
  }

  const {
    topic,
    difficulty,
    score,
    total_questions,
    percentage,
    results = [],
    completed_at,
  } = result;

  const correctCount = results.filter((r) => r.is_correct).length;
  const incorrectCount = results.filter((r) => !r.is_correct && r.selected).length;
  const skippedCount = results.filter((r) => !r.selected).length;

  const filteredResults = results.filter((r) => {
    if (filterMode === 'incorrect') return !r.is_correct;
    if (filterMode === 'correct') return r.is_correct;
    return true;
  });

  const getPerformanceSummary = (pct) => {
    if (pct >= 90) return { title: 'Mastery Level', desc: 'Outstanding precision and subject mastery. Ready for the next difficulty.' };
    if (pct >= 70) return { title: 'Solid Performance', desc: 'Strong conceptual grasp with a few nuanced edge cases to review.' };
    if (pct >= 50) return { title: 'Developing Understanding', desc: 'Good baseline. Check the explanations below to solidify core rules.' };
    return { title: 'Needs Reinforcement', desc: 'Study the detailed AI explanations below and retake the challenge to solidify.' };
  };

  const summary = getPerformanceSummary(percentage);

  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    try {
      return new Date(dateStr).toLocaleString(undefined, {
        dateStyle: 'medium',
        timeStyle: 'short',
      });
    } catch {
      return dateStr;
    }
  };

  // SVG Gauge calculations
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (animatedPct / 100) * circumference;

  const isCelebration = percentage >= 70;

  return (
    <div className="results-page animate-fade-in">
      {/* Celebratory Confetti Burst for high scores */}
      {isCelebration && (
        <div className="confetti-container" aria-hidden="true">
          {[...Array(24)].map((_, i) => (
            <div
              key={i}
              className="confetti-particle"
              style={{
                left: `${(i * 4.2) % 100}%`,
                top: `${(i * 3) % 40}%`,
                backgroundColor: ['#D9A45B', '#4E9F6E', '#E6B86F', '#FFFFFF', '#65C28A'][i % 5],
                animationDelay: `${(i * 0.08) % 1.5}s`,
                animationDuration: `${1.8 + (i % 5) * 0.3}s`,
              }}
            />
          ))}
        </div>
      )}

      {/* Score Hero Summary Card */}
      <section className="results-score-hero">
        <div className="results-hero-card glow-card">
          <div className="results-header-row">
            <div>
              <span className="results-topic-label">Challenge Evaluation</span>
              <h1 className="results-topic-title">{topic}</h1>
            </div>
            <div className="results-header-meta">
              <Badge variant={difficulty}>{difficulty}</Badge>
              {completed_at && (
                <span className="results-date">{formatDate(completed_at)}</span>
              )}
            </div>
          </div>

          <div className="score-visual-container">
            {/* Circular Gauge */}
            <div className="radial-gauge-container">
              <svg className="radial-gauge-svg" width="140" height="140" viewBox="0 0 140 140">
                <circle
                  className="gauge-track"
                  cx="70"
                  cy="70"
                  r={radius}
                  strokeWidth="10"
                />
                <circle
                  className="gauge-progress"
                  cx="70"
                  cy="70"
                  r={radius}
                  strokeWidth="10"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  stroke={percentage >= 70 ? 'var(--success)' : 'var(--accent)'}
                />
              </svg>
              <div className="gauge-text-overlay animate-pop">
                <span className="gauge-percent">{animatedPct}%</span>
                <span className="gauge-ratio">{score}/{total_questions}</span>
              </div>
            </div>

            <div className="score-feedback-text">
              <div className="summary-badge">
                <Award size={18} className="text-accent" />
                <span>{summary.title}</span>
              </div>
              <p className="summary-desc">{summary.desc}</p>
            </div>
          </div>

          {/* Metric Tiles */}
          <div className="metrics-tiles-grid">
            <div className="metric-tile correct-tile">
              <div className="metric-tile-icon text-success">
                <CheckCircle2 size={18} />
              </div>
              <div className="metric-tile-content">
                <span className="metric-tile-val">{correctCount}</span>
                <span className="metric-tile-label">Correct</span>
              </div>
            </div>

            <div className="metric-tile incorrect-tile">
              <div className="metric-tile-icon text-error">
                <XCircle size={18} />
              </div>
              <div className="metric-tile-content">
                <span className="metric-tile-val">{incorrectCount}</span>
                <span className="metric-tile-label">Incorrect</span>
              </div>
            </div>

            {skippedCount > 0 && (
              <div className="metric-tile skipped-tile">
                <div className="metric-tile-icon text-muted">
                  <HelpCircle size={18} />
                </div>
                <div className="metric-tile-content">
                  <span className="metric-tile-val">{skippedCount}</span>
                  <span className="metric-tile-label">Unanswered</span>
                </div>
              </div>
            )}
          </div>

          <div className="results-actions-row">
            <Button
              variant="primary"
              size="md"
              onClick={() => navigate(`/quiz/${quizId}`)}
              icon={RotateCcw}
            >
              Retake This Quiz
            </Button>
            <Button
              variant="secondary"
              size="md"
              onClick={() => navigate('/dashboard#create')}
              icon={Sparkles}
            >
              New Quiz Topic
            </Button>
            <Button
              variant="outline"
              size="md"
              onClick={handleCopySummary}
              icon={Share2}
            >
              Share Score
            </Button>
            <Button
              variant="outline"
              size="md"
              onClick={() => setExportModalOpen(true)}
              icon={Download}
            >
              Export & Print
            </Button>
            <Button
              variant="ghost"
              size="md"
              onClick={() => navigate('/history')}
            >
              View History
            </Button>
          </div>
        </div>
      </section>

      <ExportModal
        isOpen={exportModalOpen}
        onClose={() => setExportModalOpen(false)}
        quizData={result}
      />

      {/* Answer Review Section */}
      <section className="results-review-section">
        <div className="review-header">
          <div>
            <h2 className="review-title">Detailed Question Review</h2>
            <p className="review-subtitle">
              Inspect your chosen answers and study the verified AI breakdown.
            </p>
          </div>

          <div className="review-header-controls">
            {/* Filter Buttons */}
            <div className="review-filter-group">
              <button
                type="button"
                className={`filter-btn ${filterMode === 'all' ? 'active' : ''}`}
                onClick={() => setFilterMode('all')}
              >
                All ({results.length})
              </button>
              <button
                type="button"
                className={`filter-btn ${filterMode === 'incorrect' ? 'active' : ''}`}
                onClick={() => setFilterMode('incorrect')}
              >
                Missed ({incorrectCount + skippedCount})
              </button>
              <button
                type="button"
                className={`filter-btn ${filterMode === 'correct' ? 'active' : ''}`}
                onClick={() => setFilterMode('correct')}
              >
                Correct ({correctCount})
              </button>
            </div>

            <div className="review-toggle-actions">
              <Button variant="ghost" size="sm" onClick={expandAll}>
                Expand All
              </Button>
              <Button variant="ghost" size="sm" onClick={collapseAll}>
                Collapse All
              </Button>
            </div>
          </div>
        </div>

        <div className="review-questions-list">
          {filteredResults.map((item, idx) => {
            const isCorrect = item.is_correct;
            const isUnanswered = !item.selected;
            const isExpanded = !!expandedExplanations[item.question_id];

            return (
              <div
                key={item.question_id}
                className={`review-question-card ${isCorrect ? 'correct' : isUnanswered ? 'unanswered' : 'incorrect'}`}
              >
                <div className="card-top-row">
                  <div className="question-status-badge">
                    {isCorrect ? (
                      <>
                        <CheckCircle2 size={16} className="text-success" />
                        <span className="text-success font-semibold">Correct Solution</span>
                      </>
                    ) : isUnanswered ? (
                      <>
                        <HelpCircle size={16} className="text-muted" />
                        <span className="text-muted font-semibold">Unanswered</span>
                      </>
                    ) : (
                      <>
                        <XCircle size={16} className="text-error" />
                        <span className="text-error font-semibold">Incorrect Choice</span>
                      </>
                    )}
                  </div>
                  <span className="question-order">Question {idx + 1}</span>
                </div>

                <h3 className="review-question-text">{item.question_text}</h3>

                {/* Options Review */}
                <div className="review-options-grid">
                  {['A', 'B', 'C', 'D'].map((key) => {
                    const text = item.options[key];
                    if (!text) return null;
                    const isSelected = item.selected === key;
                    const isTheCorrectAnswer = item.correct_answer === key;

                    let optClass = 'opt-default';
                    if (isTheCorrectAnswer) {
                      optClass = 'opt-correct';
                    } else if (isSelected && !isTheCorrectAnswer) {
                      optClass = 'opt-incorrect';
                    }

                    return (
                      <div key={key} className={`review-option-item ${optClass}`}>
                        <div className="opt-key-col">
                          <span className="review-opt-key">{key}</span>
                        </div>
                        <div className="opt-text-col">
                          <span>{text}</span>
                        </div>
                        <div className="opt-tag-col">
                          {isSelected && isTheCorrectAnswer && (
                            <span className="opt-tag tag-correct">Your Choice (Correct)</span>
                          )}
                          {isSelected && !isTheCorrectAnswer && (
                            <span className="opt-tag tag-incorrect">Your Choice</span>
                          )}
                          {!isSelected && isTheCorrectAnswer && (
                            <span className="opt-tag tag-answer">Correct Answer</span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Explanation Section */}
                {item.explanation && (
                  <div className="explanation-accordion">
                    <button
                      type="button"
                      className="explanation-toggle-btn"
                      onClick={() => toggleExplanation(item.question_id)}
                      aria-expanded={isExpanded}
                    >
                      <div className="explanation-toggle-left">
                        <Lightbulb size={15} className="text-accent" />
                        <span>AI Diagnostic & Theory Breakdown</span>
                      </div>
                      {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                    </button>

                    {isExpanded && (
                      <div className="explanation-content animate-fade-in">
                        <p>{item.explanation}</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
