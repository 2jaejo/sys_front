import React, { useEffect, useRef, useState } from 'react';
import './Sidebar.css';

export interface SidebarItem {
  id: string;
  label: string;
  icon?: string;
  depth?: number;
  items?: SidebarItem[];
  onClick?: () => void;
}

export interface SidebarTreeProps {
  items: SidebarItem[];
  depth?: number;
  expandedSet: Set<string>;
  onToggleGroup: (id: string) => void;
  onItemClick: (id: string) => void;
}

const SidebarTree: React.FC<SidebarTreeProps> = ({
  items,
  depth = 1,
  expandedSet,
  onToggleGroup,
  onItemClick,
}) => (
  <div className={`sidebar-tree depth-${depth}`}>
    {items.map((item) => {
      const isGroup = !!item.items && !item.onClick;
      const isExpanded = isGroup && expandedSet.has(item.id);
      return (
        <div key={item.id} className="sidebar-tree-item">
          <button
            className={`sidebar-item sidebar-depth-${depth} ${isGroup ? 'sidebar-group-item' : 'sidebar-leaf-item'}`}
            onClick={() => {
              if (isGroup) {
                onToggleGroup(item.id);
              } else {
                onItemClick(item.id);
              }
            }}
            title={item.label}
          >
            {item.icon && <span className="sidebar-icon">{item.icon}</span>}
            <span className="sidebar-label">{item.label}</span>
            {isGroup && (
              <span className={`group-toggle ${isExpanded ? 'expanded' : ''}`}>
                ▼
              </span>
            )}
          </button>
          {isGroup && isExpanded && item.items && depth < 3 && (
            <SidebarTree
              items={item.items}
              depth={depth + 1}
              expandedSet={expandedSet}
              onToggleGroup={onToggleGroup}
              onItemClick={onItemClick}
            />
          )}
        </div>
      );
    })}
  </div>
);

interface SidebarProps {
  items: SidebarItem[];
  onItemClick: (id: string) => void;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ items, onItemClick, collapsed = false, onToggleCollapse }) => {
  const [expandedSet, setExpandedSet] = useState<Set<string>>(new Set());
  const sidebarRef = useRef<HTMLDivElement>(null);
  const [flyout, setFlyout] = useState<{
    id: string;
    label: string;
    items: SidebarItem[];
    top: number;
  } | null>(null);

  const handleToggleGroup = (id: string) => {
    setExpandedSet((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleItemClick = (id: string) => {
    onItemClick(id);
    setFlyout(null);
  };

  const allExpanded = expandedSet.size > 0;

  const toggleAll = () => {
    if (allExpanded) {
      // 전체 접기
      setExpandedSet(new Set());
      return;
    }

    // 전체 펼치기: 그룹 노드만 수집
    const allIds = new Set<string>();

    const collectGroupIds = (nodes: SidebarItem[]) => {
      nodes.forEach((node) => {
        const isGroup = !!node.items && !node.onClick;
        if (isGroup) {
          allIds.add(node.id);
          collectGroupIds(node.items || []);
        }
      });
    };

    collectGroupIds(items);
    setExpandedSet(allIds);
  };

  const handleCollapsedItemClick = (
    item: SidebarItem,
    event: React.MouseEvent<HTMLButtonElement>,
  ) => {
    if (item.onClick || !item.items || item.items.length === 0) {
      handleItemClick(item.id);
      return;
    }

    if (flyout?.id === item.id) {
      setFlyout(null);
      return;
    }

    if (sidebarRef.current) {
      const sidebarRect = sidebarRef.current.getBoundingClientRect();
      const buttonRect = event.currentTarget.getBoundingClientRect();
      const top = buttonRect.top - sidebarRect.top;
      setFlyout({
        id: item.id,
        label: item.label,
        items: item.items,
        top,
      });
    }

    setExpandedSet((prev) => {
      if (prev.has(item.id)) {
        return prev;
      }
      const next = new Set(prev);
      next.add(item.id);
      return next;
    });
  };

  const closeFlyout = () => setFlyout(null);

  useEffect(() => {
    if (!collapsed) {
      setFlyout(null);
    }
  }, [collapsed]);

  return (
    <div
      className={`sidebar ${collapsed ? 'collapsed' : ''}`}
      ref={sidebarRef}
    >
      <div className="sidebar-inner-offset">
        <div className="sidebar-header">
          {!collapsed && <span>메뉴</span>}
          <div className="sidebar-header-controls">
            {!collapsed && 
              <button
                type="button"
                className="sidebar-header-button"
                onClick={toggleAll}
                disabled={collapsed}
              >
                {allExpanded ? '▼' : '▲'}
              </button>
            }
            {onToggleCollapse && (
              <button
                type="button"
                className="sidebar-header-button sidebar-collapse-button"
                onClick={onToggleCollapse}
                aria-label={collapsed ? '사이드바 펼치기' : '사이드바 접기'}
              >
                {collapsed ? '▶' : '◀'}
              </button>
            )}
          </div>
        </div>
        <div className={`sidebar-items ${collapsed ? 'collapsed' : ''}`}>
          {collapsed ? (
            items.map((item) => {
              const isGroup = !!item.items && !item.onClick;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`sidebar-collapsed-item ${isGroup ? 'group' : 'leaf'}`}
                  onClick={(event) => handleCollapsedItemClick(item, event)}
                  title={item.label}
                >
                  <span className="sidebar-icon">
                    {item.icon ?? '🗂️'}
                  </span>
                </button>
              );
            })
          ) : (
            <SidebarTree
              items={items}
              depth={1}
              expandedSet={expandedSet}
              onToggleGroup={handleToggleGroup}
              onItemClick={handleItemClick}
            />
          )}
        </div>
      </div>
      {collapsed && flyout && (
        <div
          className="sidebar-flyout"
          style={{ top: flyout.top, left: sidebarRef.current?.offsetWidth || 0 }}
          onMouseLeave={closeFlyout}
        >
          <div className="sidebar-flyout-header">{flyout.label}</div>
          <div className="sidebar-flyout-body">
            <SidebarTree
              items={flyout.items}
              depth={1}
              expandedSet={expandedSet}
              onToggleGroup={handleToggleGroup}
              onItemClick={handleItemClick}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default Sidebar;
