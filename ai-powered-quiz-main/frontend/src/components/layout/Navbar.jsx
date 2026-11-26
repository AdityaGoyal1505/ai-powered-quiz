import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Sparkles, ArrowRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import Button from '../common/Button';
import './Navbar.css';

export default function Navbar() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  return (
    <header className="landing-navbar">
      <div className="container landing-navbar-inner">
        <Link to="/" className="brand-logo">
          <div className="brand-icon">
            <Sparkles size={18} />
          </div>
          <span className="brand-name">AI-Powered Quiz</span>
        </Link>

        <nav className="landing-nav-links">
          {isAuthenticated ? (
            <Button
              variant="primary"
              size="sm"
              onClick={() => navigate('/dashboard')}
              icon={ArrowRight}
            >
              Dashboard
            </Button>
          ) : (
            <div className="landing-nav-auth">
              <Link to="/login" className="nav-login-link">
                Sign In
              </Link>
              <Button
                variant="primary"
                size="sm"
                onClick={() => navigate('/register')}
              >
                Get Started
              </Button>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}
