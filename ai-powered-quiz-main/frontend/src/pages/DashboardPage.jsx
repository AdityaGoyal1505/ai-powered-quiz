import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Sparkles,
  Zap,
  Clock,
  ArrowRight,
  BookOpen,
  Award,
  CheckCircle2,
  Dices,
  Flame,
  Search,
  Check,
  TrendingUp,
  BrainCircuit,
  Trophy,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { quizService } from '../services/quizService';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import Badge from '../components/common/Badge';
import Loader from '../components/common/Loader';
import EmptyState from '../components/common/EmptyState';
import ErrorMessage from '../components/common/ErrorMessage';
import './DashboardPage.css';

const CATEGORIZED_TOPICS = {
  All: [
    'Operating Systems',
    'Machine Learning',
    'Distributed Systems',
    'Quantum Computing',
    'System Design',
    'World History',
  ],
  Tech: [
    'Operating Systems',
    'Distributed Systems',
    'System Design',
    'Compiler Design',
    'Computer Networks',
    'PostgreSQL Internals',
  ],
  AI: [
    'Machine Learning',
    'Deep Neural Networks',
    'Transformer Architecture',
    'Computer Vision',
    'Reinforcement Learning',
  ],
  Science: [
    'Quantum Computing',
    'Astrophysics',
    'Organic Chemistry',
    'Cellular Biology',
    'Neuroscience',
  ],
  Humanities: [
    'World History',
    'Philosophy & Ethics',
    'Microeconomics',
    'Game Theory',
    'Cognitive Psychology',
  ],
};

const SURPRISE_TOPICS = [
  'Byzantine Fault Tolerance & Consensus',
  'Quantum Cryptography & Key Distribution',
  'Compiler Optimization & Abstract Syntax Trees',
  'CRDTs in Real-time Collaboration',
  'Astrophysics & General Relativity',
  'Game Theory & Nash Equilibria',
  'Epigenetics & Gene Expression',
  'Microservice Failure Modes & Circuit Breakers',
  'Renaissance Political Philosophy',
  'Memory Management & Garbage Collection Algorithms',
];

export default function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  // Form State
  const [topic, setTopic] = useState('');
  const [difficulty, setDifficulty] = useState('medium');
  const [count, setCount] = useState('10');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [generating, setGenerating] = useState(false);
  const [generationStep, setGenerationStep] = useState(0);
  const [generationError, setGenerationError] = useState('');

  // Dashboard Data State
  const [dashboardData, setDashboardData] = useState(null);
  const [quizSearch, setQuizSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  const fetchDashboard = async () => {
    setLoading(true);
    setFetchError('');
    try {
      const data = await quizService.getDashboard();
      setDashboardData(data);
    } catch (err) {
      setFetchError(err.friendlyMessage || 'Failed to load dashboard data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  // Step loading text during generation
  useEffect(() => {
    if (!generating) {
      setGenerationStep(0);
      return;
    }
    const interval = setInterval(() => {
      setGenerationStep((prev) => (prev + 1) % 3);
    }, 1800);
    return () => clearInterval(interval);
  }, [generating]);

  const generationStepLabels = [
    'Analyzing topic scope & core concepts...',
    'Synthesizing calibrated multiple-choice questions...',
    'Formulating verification solutions & contextual explanations...',
  ];

  const handleSurpriseMe = () => {
    const randomIndex = Math.floor(Math.random() * SURPRISE_TOPICS.length);
    setTopic(SURPRISE_TOPICS[randomIndex]);
  };

  const handleGenerateQuiz = async (e) => {
    e.preventDefault();
    setGenerationError('');

    const cleanTopic = topic.trim();
    if (!cleanTopic) {
      setGenerationError('Please enter a quiz topic.');
      return;
    }
    if (cleanTopic.length > 200) {
      setGenerationError('Topic must be at most 200 characters.');
      return;
    }

    setGenerating(true);
    try {
      const res = await quizService.generateQuiz({
        topic: cleanTopic,
        difficulty,
        count,
      });

      toast.success(res.message || 'Quiz generated successfully!');
      navigate(`/quiz/${res.quiz_id}`);
    } catch (err) {
      const msg = err.friendlyMessage || 'Quiz generation failed. Please try again.';
      setGenerationError(msg);
      toast.error(msg);
    } finally {
      setGenerating(false);
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
    } catch {
      return dateStr;
    }
  };

  const filteredQuizzes = (dashboardData?.quizzes || []).filter((q) =>
    (q.topic || '').toLowerCase().includes(quizSearch.toLowerCase().trim())
  );

  return (
    <div className="dashboard-page animate-fade-in">
      {/* Welcome Header with Streak Indicator */}
      <section className="dashboard-welcome-banner">
        <div className="welcome-left">
          <h1 className="welcome-heading">
            {getGreeting()}, <span className="text-accent">{user?.username || 'Learner'}</span>
          </h1>
          <p className="welcome-subtext">What domain would you like to master today?</p>
        </div>

        <div className="welcome-stats-badges">
          <div className="streak-badge">
            <Flame size={18} className="text-accent" />
            <div className="streak-text">
              <span className="streak-title">Daily Streak</span>
              <span className="streak-val">Active Recall Ready</span>
            </div>
          </div>
        </div>
      </section>

      {/* Main Grid: Create Quiz Form & Stats */}
      <div className="dashboard-grid">
        {/* Create Quiz Card (Primary Focus) */}
        <section id="create-quiz-section" className="create-quiz-card glow-card">
          <div className="create-card-header">
            <div className="create-header-top">
              <div className="create-card-badge">
                <Sparkles size={14} />
                <span>Adaptive AI Generation Engine</span>
              </div>

              <button
                type="button"
                className="surprise-btn"
                onClick={handleSurpriseMe}
                disabled={generating}
                title="Populate with a fascinating topic"
              >
                <Dices size={15} />
                <span>Surprise Me</span>
              </button>
            </div>

            <h2 className="create-card-title">Craft a Personalized Quiz</h2>
            <p className="create-card-desc">
              Input any topic to generate focused questions with instant explanations.
            </p>
          </div>

          {generationError && (
            <ErrorMessage
              title="Generation Notice"
              message={generationError}
              className="create-error-banner"
            />
          )}

          <form onSubmit={handleGenerateQuiz} className="create-form">
            {/* Topic Input with Char Counter */}
            <div className="form-group">
              <Input
                label="Topic or Concept"
                placeholder="e.g. Distributed Systems, Quantum Cryptography, Game Theory..."
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                maxLength={200}
                showCharCount
                required
                disabled={generating}
              />

              {/* Category Filter for Suggestions */}
              <div className="topic-suggestions-container">
                <div className="category-tabs">
                  {Object.keys(CATEGORIZED_TOPICS).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      className={`cat-tab ${selectedCategory === cat ? 'active' : ''}`}
                      onClick={() => setSelectedCategory(cat)}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                <div className="topic-chips">
                  {CATEGORIZED_TOPICS[selectedCategory].map((suggested) => (
                    <button
                      key={suggested}
                      type="button"
                      className={`topic-chip ${topic === suggested ? 'active' : ''}`}
                      onClick={() => setTopic(suggested)}
                      disabled={generating}
                    >
                      {suggested}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Difficulty Selector */}
            <div className="form-group">
              <label className="input-label">Calibrated Difficulty</label>
              <div className="difficulty-segmented-control">
                {[
                  { id: 'easy', label: 'Easy', desc: 'Core fundamentals' },
                  { id: 'medium', label: 'Medium', desc: 'Application & nuances' },
                  { id: 'hard', label: 'Hard', desc: 'Edge cases & trade-offs' },
                ].map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    className={`difficulty-btn ${difficulty === d.id ? 'active' : ''}`}
                    onClick={() => setDifficulty(d.id)}
                    disabled={generating}
                  >
                    <span className="diff-name">{d.label}</span>
                    <span className="diff-desc">{d.desc}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Question Count Range Selector (5 to 25) */}
            <div className="form-group count-range-group">
              <div className="count-range-header">
                <label className="input-label" htmlFor="question-count-slider">
                  Number of Questions
                </label>
                <div className="count-display-badge">
                  <span className="count-display-num">{count}</span>
                  <span className="count-display-unit">Questions (~{count} min)</span>
                </div>
              </div>

              <div className="range-slider-wrapper">
                <input
                  id="question-count-slider"
                  type="range"
                  min="5"
                  max="25"
                  step="1"
                  value={count}
                  onChange={(e) => setCount(Number(e.target.value))}
                  disabled={generating}
                  className="custom-range-slider"
                  style={{
                    background: `linear-gradient(to right, var(--accent) 0%, var(--accent) ${((count - 5) / (25 - 5)) * 100}%, var(--bg-surface) ${((count - 5) / (25 - 5)) * 100}%, var(--bg-surface) 100%)`
                  }}
                />
                <div className="range-track-labels">
                  <span>5 min</span>
                  <span>10</span>
                  <span>15</span>
                  <span>20</span>
                  <span>25 max</span>
                </div>
              </div>

              {/* Quick Preset Buttons */}
              <div className="count-presets-row">
                <span className="presets-label">Quick select:</span>
                {[5, 10, 15, 20, 25].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    className={`preset-pill ${Number(count) === preset ? 'active' : ''}`}
                    onClick={() => setCount(preset)}
                    disabled={generating}
                  >
                    {preset} Qs
                  </button>
                ))}
              </div>
            </div>

            {/* Submit Button */}
            <Button
              type="submit"
              variant="primary"
              size="lg"
              loading={generating}
              icon={Zap}
              className="generate-submit-btn"
            >
              {generating ? 'Crafting Questions...' : 'Generate Quiz Challenge'}
            </Button>

            {generating && (
              <div className="generating-scanner-container animate-fade-in">
                <div className="radar-scan-line" />
                <div className="generating-status-box shimmer-effect">
                  <div className="generating-header-row">
                    <div className="generating-pulse-indicator">
                      <div className="generating-pulse-dot" />
                      <div className="pulse-ping" />
                    </div>
                    <span className="generating-step-text font-semibold">
                      {generationStepLabels[generationStep]}
                    </span>
                  </div>

                  <div className="generating-progress-track">
                    <div
                      className="generating-progress-bar progress-striped"
                      style={{
                        width: generationStep === 0 ? '35%' : generationStep === 1 ? '70%' : '95%',
                      }}
                    />
                  </div>

                  <span className="generating-sub-note">
                    Constructing conceptual distractors, verification keys, and explanations...
                  </span>
                </div>
              </div>
            )}
          </form>
        </section>

        {/* Quick Stats Column */}
        {dashboardData?.stats && (
          <aside className="dashboard-stats-card glow-card">
            <h3 className="stats-card-title">Performance Overview</h3>
            <div className="stats-items">
              <div className="stat-box">
                <div className="stat-icon">
                  <BookOpen size={18} />
                </div>
                <div className="stat-content">
                  <span className="stat-value">{dashboardData.stats.total_quizzes}</span>
                  <span className="stat-label">Quizzes Created</span>
                </div>
              </div>

              <div className="stat-box">
                <div className="stat-icon">
                  <CheckCircle2 size={18} />
                </div>
                <div className="stat-content">
                  <span className="stat-value">{dashboardData.stats.total_attempts}</span>
                  <span className="stat-label">Total Attempts</span>
                </div>
              </div>

              <div className="stat-box">
                <div className="stat-icon">
                  <Award size={18} />
                </div>
                <div className="stat-content">
                  <span className="stat-value">{dashboardData.stats.avg_accuracy}%</span>
                  <span className="stat-label">Average Accuracy</span>
                </div>
              </div>
            </div>

            <div className="stats-tip">
              <span className="tip-title">Mastery Recommendation</span>
              <p className="tip-text">
                Targeting Hard difficulty with 10 questions builds peak conceptual precision and testing endurance.
              </p>
            </div>

            <div className="dashboard-quick-links">
              <Button
                variant="secondary"
                size="sm"
                icon={BrainCircuit}
                onClick={() => navigate('/weaknesses')}
                className="dashboard-quick-link-btn"
              >
                Weakness Analysis
              </Button>
              <Button
                variant="outline"
                size="sm"
                icon={Trophy}
                onClick={() => navigate('/summary')}
                className="dashboard-quick-link-btn"
              >
                Leaderboard
              </Button>
            </div>
          </aside>
        )}
      </div>

      {/* Recent Quizzes Section */}
      <section className="dashboard-recent-section">
        <div className="section-title-row">
          <div>
            <h2 className="recent-heading">Your Recent Quizzes</h2>
            <p className="recent-subtext">Resume taking a generated quiz or generate another.</p>
          </div>

          {(dashboardData?.quizzes || []).length > 2 && (
            <div className="quiz-search-wrapper">
              <Input
                placeholder="Filter topics..."
                value={quizSearch}
                onChange={(e) => setQuizSearch(e.target.value)}
                icon={Search}
                className="search-input-sm"
              />
            </div>
          )}
        </div>

        {loading ? (
          <Loader text="Loading your quiz catalog..." />
        ) : fetchError ? (
          <ErrorMessage
            title="Could not load quizzes"
            message={fetchError}
            onRetry={fetchDashboard}
          />
        ) : !dashboardData?.quizzes || dashboardData.quizzes.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title="No quizzes generated yet"
            description="Use the generator above to craft your very first custom challenge."
            actionText="Create a Quiz"
            onAction={() => {
              const el = document.getElementById('create-quiz-section');
              if (el) el.scrollIntoView({ behavior: 'smooth' });
            }}
          />
        ) : filteredQuizzes.length === 0 ? (
          <div className="no-filter-quizzes">
            <p>No quizzes match "{quizSearch}".</p>
            <Button variant="ghost" size="sm" onClick={() => setQuizSearch('')}>
              Clear Filter
            </Button>
          </div>
        ) : (
          <div className="recent-quizzes-grid">
            {filteredQuizzes.map((q, idx) => (
              <div key={q.id} className={`quiz-card animate-fade-in stagger-${(idx % 6) + 1}`}>
                <div className="quiz-card-top">
                  <Badge variant={q.difficulty}>{q.difficulty}</Badge>
                  <span className="quiz-card-date">{formatDate(q.created_at)}</span>
                </div>

                <h3 className="quiz-card-topic" title={q.topic}>
                  {q.topic}
                </h3>

                <div className="quiz-card-meta">
                  <span>{q.total_questions} questions</span>
                  <span>•</span>
                  <span>{q.total_questions} mins timer</span>
                </div>

                <Button
                  variant="secondary"
                  size="sm"
                  className="quiz-card-btn"
                  onClick={() => navigate(`/quiz/${q.id}`)}
                  icon={ArrowRight}
                >
                  Start Challenge
                </Button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Recent Attempts if any */}
      {dashboardData?.recent_attempts && dashboardData.recent_attempts.length > 0 && (
        <section className="dashboard-attempts-section">
          <div className="section-title-row">
            <div>
              <h2 className="recent-heading">Latest Quiz Evaluations</h2>
              <p className="recent-subtext">Review your scores and question explanations.</p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate('/history')}
              icon={ArrowRight}
            >
              View Full History
            </Button>
          </div>

          <div className="attempts-list">
            {dashboardData.recent_attempts.map((att) => (
              <div key={att.id} className="attempt-card">
                <div className="attempt-info">
                  <div className="attempt-topic-row">
                    <span className="attempt-topic">{att.topic}</span>
                    <Badge variant={att.difficulty} size="sm">{att.difficulty}</Badge>
                  </div>
                  <span className="attempt-date">{formatDate(att.completed_at)}</span>
                </div>

                <div className="attempt-score-group">
                  <div className="attempt-score-stat">
                    <span className="score-ratio">{att.score} / {att.total_questions}</span>
                    <span className={`score-percent ${att.percentage >= 70 ? 'text-success' : 'text-accent'}`}>
                      {att.percentage}%
                    </span>
                  </div>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => navigate(`/quiz/${att.quiz_id}/result?attempt_id=${att.id}`)}
                  >
                    View Breakdown
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
