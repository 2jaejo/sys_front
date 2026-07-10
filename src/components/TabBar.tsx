import React, { useEffect, useRef } from 'react';
import './TabBar.css';

export interface Tab {
  id: string;
  title: string;
  icon?: string;
  isMinimized?: boolean;
}

interface TabBarProps {
  tabs: Tab[];
  activeTabId: string;
  onTabClick: (id: string) => void;
  onTabClose: (id: string) => void;
  onTabMinimize: (id: string) => void;
  onCloseAll: () => void;
}

const TabBar: React.FC<TabBarProps> = ({ tabs, activeTabId, onTabClick, onTabClose, onTabMinimize, onCloseAll }) => {
  const tabRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const activeEl = tabRefs.current[activeTabId];
    if (activeEl && scrollRef.current) {
      activeEl.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
    }
  }, [activeTabId]);

  return (
    <div className="tabbar">
      <div className="tabbar-fixed">
        <div
          className={`tab close-all-tab ${tabs.length === 0 ? 'disabled' : ''}`}
          onClick={() => {
            if (tabs.length === 0) return;
            onCloseAll();
          }}
          role="button"
          tabIndex={tabs.length === 0 ? -1 : 0}
          aria-disabled={tabs.length === 0}
          aria-label="모든 창 닫기"
          onKeyDown={(e) => {
            if ((e.key === 'Enter' || e.key === ' ') && tabs.length > 0) {
              e.preventDefault();
              onCloseAll();
            }
          }}
          title="모든 창 닫기"
        >
          <div className="tab-content">
            <span className="tab-icon" aria-hidden="true">🔄</span>
          </div>
        </div>
      </div>
      <div className="tabbar-scroll" ref={scrollRef}>
        <div className="tabs-container">
          {tabs.map((tab) => (
            <div
              key={tab.id}
              ref={(el) => { tabRefs.current[tab.id] = el; }}
              className={`tab ${activeTabId === tab.id && !tab.isMinimized ? 'active' : ''} ${tab.isMinimized ? 'minimized' : ''}`}
              onClick={() => {
                if (tab.isMinimized) {
                  onTabMinimize(tab.id);
                } else {
                  onTabClick(tab.id);
                }
              }}
            >
              <div className="tab-content">
                {tab.icon && <span className="tab-icon">{tab.icon}</span>}
                <span className="tab-title">{tab.title}</span>
              </div>
              <div className="tab-controls">
                {/* <button
                  className="tab-minimize"
                  onClick={(e) => {
                    e.stopPropagation();
                    onTabMinimize(tab.id);
                  }}
                  title={tab.isMinimized ? '복원' : '최소화'}
                >
                  {tab.isMinimized ? '▲' : '▬'}
                </button> */}
                <button
                  className="tab-close"
                  onClick={(e) => {
                    e.stopPropagation();
                    onTabClose(tab.id);
                  }}
                  title="닫기"
                >
                  ✕
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default TabBar;
