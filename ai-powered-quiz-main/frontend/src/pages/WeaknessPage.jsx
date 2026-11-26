import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  AlertTriangle,
  BrainCircuit,
  Calendar,
  Clock,
  ArrowRight,
  CheckCircle2,
  Sparkles,
  Play,
  RotateCcw,
  Trash2,
  ChevronRight,
  TrendingUp,
  Target,
  Trophy,
  BookOpen,
} from 'lucide-react';
import { analyticsService } from '../services/analyticsService';
import { quizService } from '../services/quizService';
import { useToast } from '../context/ToastContext';
import Button from '../components/common/Button';
import Badge from '../components/common/Badge';
import Loader from '../components/common/Loader';
import EmptyState from '../components/common/EmptyState';
import ErrorMessage from '../components/common/ErrorMessage';
import './WeaknessPage.css';

export default function WeaknessPage() {
  const navigate = useNavigate();
  const toast = useToast();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [schedulingTopic, setSchedulingTopic] = useState(null);
  const [launchingTopic, setLaunchingTopic] = useState(null);

  const fetchAnalysis = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await analyticsService.getWeaknessAnalysis();
      setData(res);
    } catch (err) {
      setError(err.friendlyMessage || 'Failed to load weakness analysis.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalysis();
  }, []);

  const handleScheduleTest = async (topic, days = 2) => {
    setSchedulingTopic(topic);
    try {
      const res = await analyticsService.scheduleTest({
        topic,
        difficulty: 'medium',
        count: 10,
        days,
        reason: `2-Day Spaced Repetition test for weak area: ${topic}`,
      });
      toast.success(res.message || `Test for '${topic}' scheduled for 2 days from now!`);
      await fetchAnalysis();
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to schedule test.');
    } finally {
      setSchedulingTopic(null);
    }
  };

  const handleCancelTest = async (testId, topic) => {
    try {
      await analyticsService.cancelScheduledTest(testId);
      toast.success(`Scheduled test for '${topic}' cancelled.`);
      await fetchAnalysis();
    } catch (err) {
      toast.error('Failed to cancel test.');
    }
  };

  const handleLaunchTargetedTest = async (topic, scheduledTestId = null) => {
    setLaunchingTopic(topic);
    try {
      toast.info(`Generating personalized retest for '${topic}'...`);
      const quizRes = await quizService.generateQuiz({
        topic,
        difficulty: 'medium',
        count: 10,
      });

      if (scheduledTestId) {
        await analyticsService.completeScheduledTest(scheduledTestId);
      }

      toast.success('Retest generated! Starting quiz...');
      navigate(`/quiz/${quizRes.quiz_id}`);
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to launch targeted quiz.');
      setLaunchingTopic(null);
    }
  };

  if (loading) {
    return (
      <div className="weakness-loading-container">
        <Loader size="lg" text="Diagnosing weak topics & synthesized learning paths..." />
      </div>
    );
  }

  if (error) {
    return (
      <div className="weakness-error-container">
        <ErrorMessage
          title="Analysis Unavailable"
          message={error}
          actionLabel="Try Again"
          onAction={fetchAnalysis}
        />
      </div>
    );
  }

  const weaknesses = data?.weaknesses || [];
  const proficient = data?.proficient_topics || [];
  const pendingTasks = data?.pending_tasks || [];

  return (
    <div className="weakness-page animate-fade-in">
      {/* Header Banner */}
      <section className="weakness-header-card glow-card">
        <div className="weakness-header-content">
          <div className="weakness-header-pill">
            <BrainCircuit size={16} />
            <span>AI Diagnostic Engine</span>
          </div>
          <h1 className="weakness-title">Weakness Analysis & Personalized Learning Path</h1>
          <p className="weakness-subtitle">
            Pinpoint topics where you frequently encounter misconceptions, study tailored improvement strategies,
            and schedule automated 2-day spaced retests to lock in long-term mastery.
          </p>

          <div className="weakness-stat-badges">
            <div className="stat-pill">
              <span className="stat-pill-num">{data?.total_topics_analyzed || 0}</span>
              <span className="stat-pill-label">Topics Tracked</span>
            </div>
            <div className="stat-pill warning">
              <span className="stat-pill-num">{weaknesses.length}</span>
              <span className="stat-pill-label">Weak Areas Identified</span>
            </div>
            <div className="stat-pill success">
              <span className="stat-pill-num">{proficient.length}</span>
              <span className="stat-pill-label">Mastered Topics</span>
            </div>
            <div className="stat-pill accent">
              <span className="stat-pill-num">{pendingTasks.length}</span>
              <span className="stat-pill-label">Pending Revision Tests</span>
            </div>
          </div>
        </div>

        <div className="weakness-header-actions">
          <Button
            variant="outline"
            size="md"
            icon={Trophy}
            onClick={() => navigate('/summary')}
          >
            Overall Summary & Leaderboard
          </Button>
        </div>
      </section>

      {/* Pending Tasks & Scheduled Tests Queue */}
      <section className="pending-tasks-section">
        <div className="section-title-row">
          <div className="section-title-group">
            <Calendar size={18} className="section-icon" />
            <h2 className="section-title">Pending Tasks & Scheduled Tests</h2>
          </div>
          {pendingTasks.length > 0 && (
            <Badge variant="accent">{pendingTasks.length} Scheduled</Badge>
          )}
        </div>

        {pendingTasks.length === 0 ? (
          <div className="empty-tasks-card">
            <Clock size={28} className="empty-tasks-icon" />
            <div className="empty-tasks-text">
              <h4>No pending review tests</h4>
              <p>Schedule a 2-day revision test below on any weak topic to keep your spaced repetition active.</p>
            </div>
          </div>
        ) : (
          <div className="scheduled-tasks-grid">
            {pendingTasks.map((task) => (
              <div key={task.id} className={`task-card ${task.is_due ? 'task-due' : ''}`}>
                <div className="task-card-header">
                  <div className="task-badge-row">
                    {task.is_due ? (
                      <span className="due-pill due-now animate-pop">Due Now</span>
                    ) : (
                      <span className="due-pill in-future">
                        In {task.days_remaining} {task.days_remaining === 1 ? 'day' : 'days'}
                      </span>
                    )}
                    <Badge variant={task.difficulty}>{task.difficulty}</Badge>
                  </div>
                  <button
                    type="button"
                    className="task-cancel-btn"
                    onClick={() => handleCancelTest(task.id, task.topic)}
                    title="Cancel scheduled test"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>

                <h3 className="task-topic-title">{task.topic}</h3>
                <p className="task-reason">{task.reason}</p>

                <div className="task-card-footer">
                  <div className="task-meta">
                    <Clock size={13} />
                    <span>{task.question_count} Questions (~{task.question_count} min)</span>
                  </div>

                  <Button
                    variant={task.is_due ? 'primary' : 'secondary'}
                    size="sm"
                    icon={Play}
                    loading={launchingTopic === task.topic}
                    onClick={() => handleLaunchTargetedTest(task.topic, task.id)}
                  >
                    {task.is_due ? 'Start Review Test' : 'Take Early'}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Weak Topics Diagnostic Breakdown */}
      <section className="weak-topics-section">
        <div className="section-title-row">
          <div className="section-title-group">
            <AlertTriangle size={18} className="section-icon warning-icon" />
            <h2 className="section-title">Diagnostic Weak Topics (Action Required)</h2>
          </div>
          <span className="section-counter">{weaknesses.length} areas need attention</span>
        </div>

        {weaknesses.length === 0 ? (
          <EmptyState
            title="No Weak Areas Detected!"
            description="Fantastic work! Your accuracy across all attempted topics is 75% or higher. Keep challenging yourself with new advanced topics."
            actionLabel="Generate New Quiz"
            onAction={() => navigate('/dashboard#create')}
          />
        ) : (
          <div className="weakness-cards-list">
            {weaknesses.map((item) => {
              const isScheduled = !!item.scheduled_test;
              return (
                <div key={item.topic} className="weakness-card glow-card">
                  {/* Top Bar */}
                  <div className="weakness-card-top">
                    <div className="weakness-topic-meta">
                      <span className="topic-severity-pill high">
                        {item.accuracy < 50 ? 'Critical Focus' : 'Moderate Gap'}
                      </span>
                      <h3 className="weakness-topic-name">{item.topic}</h3>
                    </div>

                    <div className="accuracy-stat-box">
                      <span className="accuracy-number">{item.accuracy}%</span>
                      <span className="accuracy-label">
                        {item.total_correct} / {item.total_attempted} correct ({item.missed_count} missed)
                      </span>
                    </div>
                  </div>

                  {/* Diagnostic: What's Weak */}
                  <div className="diagnostic-block">
                    <div className="block-label">
                      <Target size={15} />
                      <span>Identified Weak Sub-Concepts & Pitfalls</span>
                    </div>
                    {item.weak_sub_concepts.length > 0 ? (
                      <ul className="sub-concepts-list">
                        {item.weak_sub_concepts.map((concept, idx) => (
                          <li key={idx} className="sub-concept-item">
                            <span className="bullet-dot" />
                            <span>{concept}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="diagnostic-note">
                        Multiple missed questions detected in core problem patterns for {item.topic}.
                      </p>
                    )}
                  </div>

                  {/* Best Learning Way */}
                  <div className="learning-path-block">
                    <div className="block-label">
                      <BookOpen size={15} />
                      <span>Best Learning Path & Recommended Strategy</span>
                    </div>
                    <p className="learning-path-text">{item.learning_path}</p>
                  </div>

                  {/* Actions Bar */}
                  <div className="weakness-actions-bar">
                    <div className="schedule-action-group">
                      {isScheduled ? (
                        <div className="scheduled-status-pill">
                          <CheckCircle2 size={16} />
                          <span>
                            Scheduled in {item.scheduled_test.days_remaining} {item.scheduled_test.days_remaining === 1 ? 'day' : 'days'}
                          </span>
                        </div>
                      ) : (
                        <Button
                          variant="secondary"
                          size="sm"
                          icon={Calendar}
                          loading={schedulingTopic === item.topic}
                          onClick={() => handleScheduleTest(item.topic, 2)}
                        >
                          Schedule 2-Day Review Test
                        </Button>
                      )}
                    </div>

                    <Button
                      variant="primary"
                      size="sm"
                      icon={Sparkles}
                      loading={launchingTopic === item.topic}
                      onClick={() => handleLaunchTargetedTest(item.topic)}
                    >
                      Practice Targeted Quiz Now
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Proficient Topics */}
      {proficient.length > 0 && (
        <section className="proficient-topics-section">
          <div className="section-title-row">
            <div className="section-title-group">
              <CheckCircle2 size={18} className="section-icon success-icon" />
              <h2 className="section-title">Mastered & Proficient Topics</h2>
            </div>
            <span className="section-counter">{proficient.length} topics (&ge;75% accuracy)</span>
          </div>

          <div className="proficient-grid">
            {proficient.map((p) => (
              <div key={p.topic} className="proficient-card">
                <div className="proficient-header">
                  <h4 className="proficient-title">{p.topic}</h4>
                  <span className="proficient-acc">{p.accuracy}%</span>
                </div>
                <div className="proficient-meta">
                  <span>{p.total_correct}/{p.total_attempted} correct</span>
                  <span className="status-badge-proficient">Mastered</span>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleLaunchTargetedTest(p.topic)}
                  className="proficient-retest-btn"
                >
                  Refresh Memory
                </Button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
