import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Trophy,
  Flame,
  Target,
  Award,
  TrendingUp,
  BrainCircuit,
  ArrowRight,
  Medal,
  Users,
  CheckCircle2,
  Calendar,
  Sparkles,
  BarChart3,
  Layers,
} from 'lucide-react';
import { analyticsService } from '../services/analyticsService';
import Button from '../components/common/Button';
import Badge from '../components/common/Badge';
import Loader from '../components/common/Loader';
import ErrorMessage from '../components/common/ErrorMessage';
import './SummaryPage.css';

export default function SummaryPage() {
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchSummary = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await analyticsService.getOverallSummary();
      setData(res);
    } catch (err) {
      setError(err.friendlyMessage || 'Failed to load summary and leaderboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSummary();
  }, []);

  if (loading) {
    return (
      <div className="summary-loading-container">
        <Loader size="lg" text="Aggregating performance metrics & leaderboard rankings..." />
      </div>
    );
  }

  if (error) {
    return (
      <div className="summary-error-container">
        <ErrorMessage
          title="Summary Unavailable"
          message={error}
          actionLabel="Try Again"
          onAction={fetchSummary}
        />
      </div>
    );
  }

  const stats = data?.lifetime_stats || {};
  const leaderboard = data?.leaderboard || [];
  const currentUserEntry = data?.current_user_entry;
  const topicBreakdown = data?.topic_breakdown || [];

  const getRankBadge = (rank) => {
    if (rank === 1) return <span className="rank-medal gold">🥇 1st</span>;
    if (rank === 2) return <span className="rank-medal silver">🥈 2nd</span>;
    if (rank === 3) return <span className="rank-medal bronze">🥉 3rd</span>;
    return <span className="rank-number">#{rank}</span>;
  };

  const getPercentileDisplay = () => {
    if (!stats.total_players || stats.total_quizzes === 0) {
      return 'Unranked';
    }
    if (stats.user_rank === 1) {
      return '#1 Ranked';
    }
    const topPct = Math.max(1, 100 - Math.floor(stats.percentile || 0));
    return `Top ${topPct}%`;
  };

  const getPercentileSub = () => {
    if (!stats.total_players || stats.total_quizzes === 0) {
      return 'Complete a quiz to earn a rank';
    }
    if (stats.user_rank === 1 && stats.total_players <= 1) {
      return 'Rank #1 on platform (Top Scholar)';
    }
    return `Rank #${stats.user_rank} of ${stats.total_players} players (${stats.percentile}% percentile)`;
  };

  return (
    <div className="summary-page animate-fade-in">
      {/* Header Banner */}
      <section className="summary-header glow-card">
        <div className="summary-header-main">
          <div className="summary-pill">
            <BarChart3 size={16} />
            <span>Topic-Agnostic Lifetime Analytics</span>
          </div>
          <h1 className="summary-title">Performance Summary & Global Leaderboard</h1>
          <p className="summary-subtitle">
            Holistic analysis of your learning trajectory, cross-disciplinary accuracy, and competitive ranking
            against fellow scholars.
          </p>
        </div>

        {/* Percentile Highlight Card */}
        <div className="percentile-card">
          <div className="percentile-icon-box">
            <Trophy size={26} />
          </div>
          <div className="percentile-content">
            <div className="percentile-number">{getPercentileDisplay()}</div>
            <div className="percentile-label">{getPercentileSub()}</div>
          </div>
        </div>
      </section>

      {/* Prominent Deep Link to Weakness Analysis */}
      <section className="weakness-callout-card glow-card">
        <div className="callout-left">
          <div className="callout-icon-box">
            <BrainCircuit size={28} />
          </div>
          <div className="callout-text">
            <h3 className="callout-title">AI Weakness Analysis & Spaced Repetition</h3>
            <p className="callout-desc">
              Discover specific topics where misconceptions occurred, study tailored learning paths,
              and manage automated 2-day scheduled tests to solidify mastery.
            </p>
          </div>
        </div>

        <Button
          variant="primary"
          size="md"
          icon={ArrowRight}
          onClick={() => navigate('/weaknesses')}
          className="callout-btn"
        >
          View Weakness Analysis
        </Button>
      </section>

      {/* Lifetime Key Metrics Grid */}
      <section className="summary-metrics-grid">
        <div className="metric-card">
          <div className="metric-header">
            <span className="metric-label">Quizzes Completed</span>
            <Layers size={18} className="metric-icon" />
          </div>
          <div className="metric-value">{stats.total_quizzes}</div>
          <div className="metric-sub">{stats.total_questions} total questions evaluated</div>
        </div>

        <div className="metric-card">
          <div className="metric-header">
            <span className="metric-label">Overall Accuracy</span>
            <Target size={18} className="metric-icon accent-icon" />
          </div>
          <div className="metric-value accent-text">{stats.overall_accuracy}%</div>
          <div className="metric-sub">{stats.total_score} correct answers across all topics</div>
        </div>

        <div className="metric-card">
          <div className="metric-header">
            <span className="metric-label">Daily Streak</span>
            <Flame size={18} className="metric-icon streak-icon" />
          </div>
          <div className="metric-value streak-text">
            {stats.streak_days} {stats.streak_days === 1 ? 'Day' : 'Days'}
          </div>
          <div className="metric-sub">
            {stats.streak_days > 0 ? 'Consistent practice streak' : 'Take a quiz today to start a streak'}
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-header">
            <span className="metric-label">Dominant Domain</span>
            <Award size={18} className="metric-icon success-icon" />
          </div>
          <div className="metric-value domain-text">{stats.best_topic || 'N/A'}</div>
          <div className="metric-sub">
            {stats.weakest_topic ? `Needs review: ${stats.weakest_topic}` : 'Take quizzes to track domains'}
          </div>
        </div>
      </section>

      {/* Global Leaderboard Section */}
      <section className="leaderboard-section">
        <div className="section-title-row">
          <div className="section-title-group">
            <Trophy size={20} className="section-icon" />
            <h2 className="section-title">Global Scholar Leaderboard</h2>
          </div>
          <span className="section-subtitle-counter">{stats.total_players} Competitors Ranked</span>
        </div>

        <div className="leaderboard-card glow-card">
          <div className="leaderboard-table-wrapper">
            <table className="leaderboard-table">
              <thead>
                <tr>
                  <th style={{ width: '80px', textAlign: 'center' }}>Rank</th>
                  <th>Scholar</th>
                  <th style={{ textAlign: 'right' }}>Score / Points</th>
                  <th style={{ textAlign: 'center' }}>Quizzes</th>
                  <th style={{ textAlign: 'right' }}>Accuracy</th>
                  <th style={{ textAlign: 'center' }}>Tier</th>
                </tr>
              </thead>
              <tbody>
                {leaderboard.map((player) => (
                  <tr
                    key={player.user_id}
                    className={`leaderboard-row ${player.is_current_user ? 'current-user-row' : ''}`}
                  >
                    <td style={{ textAlign: 'center' }}>
                      {getRankBadge(player.rank)}
                    </td>
                    <td>
                      <div className="player-identity">
                        <span className="player-name">{player.username}</span>
                        {player.is_current_user && (
                          <span className="you-pill">You</span>
                        )}
                      </div>
                    </td>
                    <td style={{ textAlign: 'right', fontWeight: 'bold' }}>
                      {player.total_score}
                    </td>
                    <td style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                      {player.total_quizzes}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <span className="table-acc-pill">{player.accuracy}%</span>
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      {player.rank <= 3 ? (
                        <span className="tier-tag master">Grandmaster</span>
                      ) : player.rank <= 10 ? (
                        <span className="tier-tag expert">Expert</span>
                      ) : (
                        <span className="tier-tag scholar">Scholar</span>
                      )}
                    </td>
                  </tr>
                ))}

                {/* If current user outside top 15, show sticky row */}
                {currentUserEntry && (
                  <>
                    <tr className="divider-row">
                      <td colSpan="6" style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '11px' }}>
                        &bull; &bull; &bull;
                      </td>
                    </tr>
                    <tr className="leaderboard-row current-user-row pinned-row">
                      <td style={{ textAlign: 'center' }}>
                        {getRankBadge(currentUserEntry.rank)}
                      </td>
                      <td>
                        <div className="player-identity">
                          <span className="player-name">{currentUserEntry.username}</span>
                          <span className="you-pill">You</span>
                        </div>
                      </td>
                      <td style={{ textAlign: 'right', fontWeight: 'bold' }}>
                        {currentUserEntry.total_score}
                      </td>
                      <td style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                        {currentUserEntry.total_quizzes}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <span className="table-acc-pill">{currentUserEntry.accuracy}%</span>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <span className="tier-tag scholar">Scholar</span>
                      </td>
                    </tr>
                  </>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Topic Mastery Breakdown */}
      {topicBreakdown.length > 0 && (
        <section className="topics-breakdown-section">
          <div className="section-title-row">
            <div className="section-title-group">
              <TrendingUp size={20} className="section-icon" />
              <h2 className="section-title">Topic Performance Matrix</h2>
            </div>
            <Button
              variant="ghost"
              size="sm"
              icon={BrainCircuit}
              onClick={() => navigate('/weaknesses')}
            >
              Analyze Misconceptions
            </Button>
          </div>

          <div className="breakdown-card glow-card">
            <table className="breakdown-table">
              <thead>
                <tr>
                  <th>Topic</th>
                  <th style={{ textAlign: 'center' }}>Attempts</th>
                  <th style={{ textAlign: 'center' }}>Questions</th>
                  <th style={{ textAlign: 'right' }}>Score</th>
                  <th style={{ textAlign: 'right' }}>Accuracy</th>
                  <th style={{ textAlign: 'center' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {topicBreakdown.map((t) => (
                  <tr key={t.topic} className="breakdown-row">
                    <td className="topic-name-cell">
                      <strong>{t.topic}</strong>
                    </td>
                    <td style={{ textAlign: 'center' }}>{t.attempts}</td>
                    <td style={{ textAlign: 'center' }}>{t.total_questions}</td>
                    <td style={{ textAlign: 'right' }}>{t.score}</td>
                    <td style={{ textAlign: 'right' }}>
                      <span
                        className={`acc-badge ${
                          t.accuracy >= 75 ? 'acc-high' : t.accuracy >= 50 ? 'acc-med' : 'acc-low'
                        }`}
                      >
                        {t.accuracy}%
                      </span>
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      {t.accuracy >= 75 ? (
                        <span className="status-tag mastered">Mastered</span>
                      ) : (
                        <Link to="/weaknesses" className="status-tag needs-work">
                          Needs Review &rarr;
                        </Link>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
