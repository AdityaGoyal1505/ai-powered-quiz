import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Sparkles,
  ArrowRight,
  Brain,
  Sliders,
  CheckCircle,
  TrendingUp,
  Clock,
  Check,
  ChevronDown,
  ChevronUp,
  Cpu,
  Globe,
  Database,
  ShieldCheck,
  Atom,
  Flame,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Navbar from '../components/layout/Navbar';
import Button from '../components/common/Button';
import Badge from '../components/common/Badge';
import './LandingPage.css';

const SAMPLE_QUESTIONS = [
  {
    topic: 'Distributed Systems',
    difficulty: 'medium',
    question: 'In the Raft consensus algorithm, what is the primary role of the periodic heartbeat messages sent by the Leader?',
    options: {
      A: 'To force followers to compress their local append-only log immediately',
      B: 'To prevent followers from timing out and initiating a new leader election',
      C: 'To dynamically rebalance quorum vote weights among active nodes',
      D: 'To replicate uncommitted client state machine commands asynchronously',
    },
    correctAnswer: 'B',
    explanation:
      'In Raft, leaders periodically dispatch empty AppendEntries RPCs as heartbeats. As long as followers receive these before their randomized election timers elapse, they remain in the follower state and do not initiate new elections.',
  },
];

const FAQS = [
  {
    q: 'How does the AI generate accurate, high-quality quiz questions?',
    a: 'Our adaptive AI engine analyzes the chosen topic, extracts key foundational principles and edge-case scenarios, and crafts calibrated multiple-choice questions with verified single-truth solutions and deep contextual explanations.',
  },
  {
    q: 'Can I choose my question count and difficulty levels?',
    a: 'Yes. You can select between Easy (foundational concepts), Medium (practical application and nuances), and Hard (complex edge cases and design trade-offs), with options for 5, 10, or 15 questions per session.',
  },
  {
    q: 'Are answers and explanations revealed during the quiz?',
    a: 'No. To ensure an authentic testing environment, correct answers and AI explanations remain strictly secured server-side until you submit your complete attempt.',
  },
  {
    q: 'Can I review my past quiz attempts and track progress over time?',
    a: 'All completed quiz attempts, accuracy scores, answers, and detailed explanations are automatically saved to your personal history for revision whenever you wish.',
  },
];

const CURATED_DOMAINS = [
  { name: 'Computer Systems', icon: Cpu, count: '100+ Topics' },
  { name: 'Machine Learning', icon: Brain, count: '85+ Topics' },
  { name: 'Database Architecture', icon: Database, count: '60+ Topics' },
  { name: 'Physics & Quantum', icon: Atom, count: '50+ Topics' },
  { name: 'Global History', icon: Globe, count: '75+ Topics' },
];

export default function LandingPage() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  // Interactive Playground State
  const sample = SAMPLE_QUESTIONS[0];
  const [selectedOption, setSelectedOption] = useState(null);
  const [showExplanation, setShowExplanation] = useState(false);
  const [openFaq, setOpenFaq] = useState(null);

  const handlePrimaryAction = () => {
    if (isAuthenticated) {
      navigate('/dashboard');
    } else {
      navigate('/register');
    }
  };

  const handleOptionSelect = (key) => {
    setSelectedOption(key);
    setShowExplanation(true);
  };

  const toggleFaq = (idx) => {
    setOpenFaq((prev) => (prev === idx ? null : idx));
  };

  return (
    <div className="landing-page">
      <Navbar />

      {/* Hero Section */}
      <section className="hero-section">
        {/* Ambient Drifting Glow Orbs */}
        <div className="ambient-orb-container">
          <div className="ambient-orb orb-primary" />
          <div className="ambient-orb orb-secondary" />
        </div>

        <div className="container hero-container">
          <div className="hero-badge shimmer-effect animate-pop">
            <Sparkles size={14} className="animate-spin text-accent" style={{ animationDuration: '6s' }} />
            <span>Intelligent AI Learning Engine</span>
          </div>

          <h1 className="hero-title animate-fade-in">
            Turn any topic into an <span className="text-accent">interactive challenge</span>.
          </h1>

          <p className="hero-description animate-fade-in">
            Generate custom, highly targeted quizzes in seconds. Test real mastery
            with adaptive difficulty, distraction-free timers, and instant deep explanations.
          </p>

          <div className="hero-actions animate-fade-in">
            <Button
              variant="primary"
              size="lg"
              onClick={handlePrimaryAction}
              icon={ArrowRight}
            >
              {isAuthenticated ? 'Go to Dashboard' : 'Create your first quiz'}
            </Button>
            <Button
              variant="secondary"
              size="lg"
              onClick={() => {
                const el = document.getElementById('interactive-demo');
                if (el) el.scrollIntoView({ behavior: 'smooth' });
              }}
            >
              Try Interactive Preview
            </Button>
          </div>

          {/* Stats Bar */}
          <div className="stats-ticker-row animate-fade-in">
            <div className="ticker-item">
              <span className="ticker-val">50,000+</span>
              <span className="ticker-label">Questions Evaluated</span>
            </div>
            <div className="ticker-divider" />
            <div className="ticker-item">
              <span className="ticker-val">99.4%</span>
              <span className="ticker-label">Topic Coverage</span>
            </div>
            <div className="ticker-divider" />
            <div className="ticker-item">
              <span className="ticker-val">&lt; 4s</span>
              <span className="ticker-label">Generation Speed</span>
            </div>
            <div className="ticker-divider" />
            <div className="ticker-item">
              <span className="ticker-val">3x</span>
              <span className="ticker-label">Retention Boost</span>
            </div>
          </div>

          {/* Live Interactive Playground Card in Hero */}
          <div id="interactive-demo" className="hero-preview-wrapper animate-fade-in">
            <div className="preview-card glow-card">
              <div className="preview-header">
                <div className="preview-topic-info">
                  <div className="preview-badge-row">
                    <span className="preview-label">Live Interactive Playground</span>
                    <span className="live-pill">Click to Test</span>
                  </div>
                  <h3 className="preview-topic">{sample.topic}</h3>
                </div>
                <div className="preview-meta">
                  <Badge variant={sample.difficulty}>Medium</Badge>
                  <div className="preview-timer">
                    <Clock size={14} />
                    <span>00:54</span>
                  </div>
                </div>
              </div>

              <div className="preview-question">
                <span className="question-num">Question 1 of 1 • Active Recall</span>
                <p className="question-title">{sample.question}</p>

                <div className="preview-options">
                  {Object.entries(sample.options).map(([key, text]) => {
                    const isSelected = selectedOption === key;
                    const isCorrect = key === sample.correctAnswer;
                    let stateClass = '';
                    if (selectedOption) {
                      if (isCorrect) stateClass = 'correct-state';
                      else if (isSelected && !isCorrect) stateClass = 'incorrect-state';
                    }

                    return (
                      <button
                        key={key}
                        type="button"
                        className={`preview-option ${isSelected ? 'selected' : ''} ${stateClass}`}
                        onClick={() => handleOptionSelect(key)}
                      >
                        <span className="option-key">{key}</span>
                        <span className="option-val">{text}</span>
                        {selectedOption && isCorrect && (
                          <span className="option-result-icon text-success">
                            <Check size={16} />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Instant Explanation Reveal on Selection */}
                {selectedOption && showExplanation && (
                  <div className="preview-explanation-box animate-fade-in">
                    <div className="preview-exp-header">
                      <Sparkles size={15} className="text-accent" />
                      <span className="font-semibold text-primary">
                        {selectedOption === sample.correctAnswer ? 'Spot on!' : 'Not quite right.'} Explanation:
                      </span>
                    </div>
                    <p className="preview-exp-body">{sample.explanation}</p>
                  </div>
                )}
              </div>

              <div className="preview-footer">
                <span className="preview-hint">60s per question • Instant AI Explanations</span>
                <span className="preview-status">
                  {selectedOption ? 'Interactive feedback rendered' : 'Click any option above to preview evaluation'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Curated Domains Section */}
      <section className="domains-section">
        <div className="container">
          <div className="domains-header">
            <span className="domains-kicker">Endless Flexibility</span>
            <h2 className="domains-title">Explore any subject without boundaries</h2>
          </div>

          <div className="domains-grid">
            {CURATED_DOMAINS.map((domain, idx) => {
              const Icon = domain.icon;
              return (
                <div key={idx} className={`domain-card animate-fade-in stagger-${idx + 1}`}>
                  <div className="domain-icon-wrap animate-float">
                    <Icon size={20} />
                  </div>
                  <h4 className="domain-name">{domain.name}</h4>
                  <span className="domain-count">{domain.count}</span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Learning Science Section */}
      <section className="science-section">
        <div className="container">
          <div className="science-card glow-card">
            <div className="science-text">
              <span className="science-tag">Learning Science</span>
              <h2 className="science-heading">
                Why Active Recall beats passive reading
              </h2>
              <p className="science-desc">
                Studies show that retrieving knowledge under timed conditions forms stronger neural pathways
                than re-reading notes or watching lectures. AI-Powered Quiz forces cognitive retrieval,
                diagnoses misconceptions instantly, and provides deep contextual feedback.
              </p>
              <div className="science-points">
                <div className="science-point">
                  <CheckCircle size={18} className="text-accent" />
                  <span>Immediate diagnostic clarity for each mistake</span>
                </div>
                <div className="science-point">
                  <CheckCircle size={18} className="text-accent" />
                  <span>Timed focus trains rapid conceptual recall</span>
                </div>
                <div className="science-point">
                  <CheckCircle size={18} className="text-accent" />
                  <span>AI explanations contextualize the underlying theory</span>
                </div>
              </div>
            </div>

            <div className="science-visual">
              <div className="visual-metric-card">
                <div className="metric-header">
                  <Flame size={20} className="text-accent" />
                  <span>Active Testing</span>
                </div>
                <div className="metric-bar-wrap">
                  <div className="metric-bar active-bar" style={{ width: '85%' }} />
                </div>
                <span className="metric-note">85% Knowledge Retention after 1 Month</span>
              </div>

              <div className="visual-metric-card muted-card">
                <div className="metric-header">
                  <Clock size={20} className="text-muted" />
                  <span>Passive Re-reading</span>
                </div>
                <div className="metric-bar-wrap">
                  <div className="metric-bar passive-bar" style={{ width: '28%' }} />
                </div>
                <span className="metric-note">28% Knowledge Retention after 1 Month</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="features-section">
        <div className="container">
          <div className="section-header">
            <h2 className="section-title">Engineered for serious mastery</h2>
            <p className="section-subtitle">
              Every interface element is calibrated to remove clutter and keep your focus locked on the concepts.
            </p>
          </div>

          <div className="features-grid">
            <div className="feature-card">
              <div className="feature-icon">
                <Brain size={22} />
              </div>
              <h3 className="feature-title">AI-Synthesized Question Sets</h3>
              <p className="feature-desc">
                Input any concept—from Distributed Algorithms and Organic Chemistry to International Law.
                Receive rigorous questions generated on demand.
              </p>
            </div>

            <div className="feature-card">
              <div className="feature-icon">
                <Sliders size={22} />
              </div>
              <h3 className="feature-title">Granular Difficulty Scaling</h3>
              <p className="feature-desc">
                Select Easy for rapid fundamentals check, Medium for scenario reasoning, or Hard for complex edge-cases and critical trade-offs.
              </p>
            </div>

            <div className="feature-card">
              <div className="feature-icon">
                <ShieldCheck size={22} />
              </div>
              <h3 className="feature-title">Server-Verified Solutions</h3>
              <p className="feature-desc">
                Zero answer leakage before submission. Your answers are submitted securely to the backend for accurate score evaluation.
              </p>
            </div>

            <div className="feature-card">
              <div className="feature-icon">
                <TrendingUp size={22} />
              </div>
              <h3 className="feature-title">Progress & Attempt History</h3>
              <p className="feature-desc">
                Review past quizzes, inspect questions you missed, and re-read AI explanations to close knowledge gaps.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Accordion Section */}
      <section className="faq-section">
        <div className="container">
          <div className="section-header">
            <h2 className="section-title">Frequently Asked Questions</h2>
            <p className="section-subtitle">Everything you need to know about AI-Powered Quiz.</p>
          </div>

          <div className="faq-accordion-list">
            {FAQS.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={idx} className={`faq-item ${isOpen ? 'open' : ''}`}>
                  <button
                    type="button"
                    className="faq-question-btn"
                    onClick={() => toggleFaq(idx)}
                    aria-expanded={isOpen}
                  >
                    <span>{faq.q}</span>
                    {isOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                  </button>
                  {isOpen && (
                    <div className="faq-answer-panel animate-fade-in">
                      <p>{faq.a}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="cta-banner glow-card">
            <div className="cta-content">
              <h3>Start sharpening your knowledge today</h3>
              <p>Experience how fast you master concepts with personalized AI quizzes.</p>
            </div>
            <Button
              variant="primary"
              size="lg"
              onClick={handlePrimaryAction}
              icon={ArrowRight}
            >
              {isAuthenticated ? 'Open Dashboard' : 'Get Started Free'}
            </Button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="landing-footer">
        <div className="container footer-inner">
          <div className="brand-logo">
            <div className="brand-icon">
              <Sparkles size={16} />
            </div>
            <span className="brand-name">AI-Powered Quiz</span>
          </div>
          <p className="footer-copyright">
            © {new Date().getFullYear()} AI-Powered Quiz. Powered by Intelligent AI. Built with Django & React.
          </p>
        </div>
      </footer>
    </div>
  );
}
