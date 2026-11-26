import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  History,
  ArrowRight,
  Sparkles,
  Calendar,
  Search,
  RotateCcw,
  Award,
  CheckCircle2,
  TrendingUp,
  SlidersHorizontal,
} from 'lucide-react';
import { historyService } from '../services/historyService';
import Button from '../components/common/Button';
import Badge from '../components/common/Badge';
import Loader from '../components/common/Loader';
import EmptyState from '../components/common/EmptyState';
import ErrorMessage from '../components/common/ErrorMessage';
import Input from '../components/common/Input';
import './HistoryPage.css';

export default function HistoryPage() {
  const [attempts, setAttempts] = useState([]);
  const [search, setSearch] = useState('');
  const [difficultyFilter, setDifficultyFilter] = useState('All');
  const [sortBy, setSortBy] = useState('recent'); // 'recent' | 'highest' | 'lowest'
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const navigate = useNavigate();

  const fetchHistory = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await historyService.getHistory();
      setAttempts(data.attempts || []);
    } catch (err) {
      setError(err.friendlyMessage || 'Failed to load quiz history.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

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

  // Lifetime Stats
  const totalAttempts = attempts.length;
  const totalQuestionsAnswered = attempts.reduce((acc, curr) => acc + (curr.total_questions || 0), 0);
  const avgScore = totalAttempts > 0
    ? Math.round(attempts.reduce((acc, curr) => acc + (curr.percentage || 0), 0) / totalAttempts)
    : 0;
  const bestScore = totalAttempts > 0
    ? Math.max(...attempts.map((a) => a.percentage || 0))
    : 0;

  // Filter & Sort
  const filteredAttempts = attempts
    .filter((att) => {
      const matchesSearch = (att.topic || '').toLowerCase().includes(search.toLowerCase().trim());
      const matchesDiff = difficultyFilter === 'All' || (att.difficulty || '').toLowerCase() === difficultyFilter.toLowerCase();
      return matchesSearch && matchesDiff;
    })
    .sort((a, b) => {
      if (sortBy === 'highest') return (b.percentage || 0) - (a.percentage || 0);
      if (sortBy === 'lowest') return (a.percentage || 0) - (b.percentage || 0);
      return new Date(b.completed_at) - new Date(a.completed_at);
    });

  return (
    <div className="history-page animate-fade-in">
      <div className="history-header">
        <div>
          <h1 className="history-title">Quiz History & Mastery Records</h1>
          <p className="history-subtitle">
            Review your past challenges, study answers, and track performance progression.
          </p>
        </div>
      </div>

      {/* Lifetime Stats Overview Banner */}
      {attempts.length > 0 && (
        <section className="history-stats-banner glow-card">
          <div className="h-stat-box">
            <div className="h-stat-icon">
              <History size={18} />
            </div>
            <div className="h-stat-content">
              <span className="h-stat-val">{totalAttempts}</span>
              <span className="h-stat-label">Quizzes Completed</span>
            </div>
          </div>

          <div className="h-stat-divider" />

          <div className="h-stat-box">
            <div className="h-stat-icon text-accent">
              <CheckCircle2 size={18} />
            </div>
            <div className="h-stat-content">
              <span className="h-stat-val">{totalQuestionsAnswered}</span>
              <span className="h-stat-label">Questions Evaluated</span>
            </div>
          </div>

          <div className="h-stat-divider" />

          <div className="h-stat-box">
            <div className="h-stat-icon text-success">
              <TrendingUp size={18} />
            </div>
            <div className="h-stat-content">
              <span className="h-stat-val">{avgScore}%</span>
              <span className="h-stat-label">Average Accuracy</span>
            </div>
          </div>

          <div className="h-stat-divider" />

          <div className="h-stat-box">
            <div className="h-stat-icon text-accent">
              <Award size={18} />
            </div>
            <div className="h-stat-content">
              <span className="h-stat-val">{bestScore}%</span>
              <span className="h-stat-label">Personal Best</span>
            </div>
          </div>
        </section>
      )}

      {/* Filter and Search Bar */}
      {attempts.length > 0 && (
        <div className="history-controls-row">
          <div className="history-diff-tabs">
            {['All', 'Easy', 'Medium', 'Hard'].map((d) => (
              <button
                key={d}
                type="button"
                className={`diff-tab ${difficultyFilter === d ? 'active' : ''}`}
                onClick={() => setDifficultyFilter(d)}
              >
                {d}
              </button>
            ))}
          </div>

          <div className="history-search-sort">
            <div className="history-search-wrap">
              <Input
                placeholder="Search by topic..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                icon={Search}
                className="search-input"
              />
            </div>

            <div className="sort-selector-wrap">
              <SlidersHorizontal size={14} className="text-muted" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="sort-dropdown"
                aria-label="Sort attempts by"
              >
                <option value="recent">Most Recent</option>
                <option value="highest">Highest Score</option>
                <option value="lowest">Lowest Score</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {loading ? (
        <Loader text="Loading your attempt records..." />
      ) : error ? (
        <ErrorMessage
          title="Could not load history"
          message={error}
          onRetry={fetchHistory}
        />
      ) : attempts.length === 0 ? (
        <EmptyState
          icon={History}
          title="No quiz history yet"
          description="You haven't completed any quizzes yet. Generate and take your first challenge to see your progress here!"
          actionText="Create a Quiz"
          onAction={() => navigate('/dashboard#create')}
        />
      ) : filteredAttempts.length === 0 ? (
        <div className="no-search-results">
          <p>No quiz attempts match your current filters.</p>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setSearch('');
              setDifficultyFilter('All');
            }}
          >
            Reset Filters
          </Button>
        </div>
      ) : (
        <div className="history-list">
          {filteredAttempts.map((att) => (
            <div key={att.id} className="history-item-card glow-card">
              <div className="item-main-col">
                <div className="item-meta-row">
                  <Badge variant={att.difficulty} size="sm">
                    {att.difficulty}
                  </Badge>
                  <span className="item-date">
                    <Calendar size={13} />
                    {formatDate(att.completed_at)}
                  </span>
                </div>
                <h3 className="item-topic">{att.topic}</h3>
              </div>

              <div className="item-score-col">
                <div className="score-summary">
                  <span className="score-ratio">
                    {att.score} / {att.total_questions}
                  </span>
                  <span
                    className={`score-pct ${
                      att.percentage >= 70 ? 'score-high' : 'score-med'
                    }`}
                  >
                    {att.percentage}%
                  </span>
                </div>

                <div className="item-actions">
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() =>
                      navigate(`/quiz/${att.quiz_id}/result?attempt_id=${att.id}`)
                    }
                    icon={ArrowRight}
                  >
                    Review
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => navigate(`/quiz/${att.quiz_id}`)}
                    title="Retake this exact quiz"
                    icon={RotateCcw}
                  >
                    Retake
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
