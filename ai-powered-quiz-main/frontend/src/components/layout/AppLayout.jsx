import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Menu, Sparkles } from 'lucide-react';
import Sidebar from './Sidebar';
import './AppLayout.css';

export default function AppLayout() {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  return (
    <div className="app-layout">
      <Sidebar
        isOpen={mobileSidebarOpen}
        onClose={() => setMobileSidebarOpen(false)}
      />

      <div className="app-main-content">
        {/* Mobile Header */}
        <header className="mobile-topbar">
          <button
            type="button"
            className="mobile-menu-btn"
            onClick={() => setMobileSidebarOpen(true)}
            aria-label="Open navigation menu"
          >
            <Menu size={20} />
          </button>

          <div className="brand-logo">
            <div className="brand-icon">
              <Sparkles size={16} />
            </div>
            <span className="brand-name">AI-Powered Quiz</span>
          </div>
        </header>

        <main className="app-page-wrapper">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
