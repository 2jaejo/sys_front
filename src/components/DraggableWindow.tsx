import React, { useRef, useState, useEffect } from 'react';
import './DraggableWindow.css';

export interface WindowPosition {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface DraggableWindowProps {
  title: string;
  icon?: string;
  children: React.ReactNode;
  onClose?: () => void;
  onMinimize?: () => void;
  isMinimized?: boolean;
  initialPosition?: WindowPosition;
  minWidth?: number;
  minHeight?: number;
  zIndex: number;
  onZIndexChange?: (zIndex: number) => void;
  startMaximized?: boolean;
  /** Optional key to persist window position/size across sessions */
  persistKey?: string;
  /** Left boundary offset so windows don't overlap sidebar */
  sidebarOffset?: number;
}

const DraggableWindow: React.FC<DraggableWindowProps> = ({
  title,
  icon,
  children,
  onClose,
  onMinimize,
  isMinimized = false,
  initialPosition = { x: 250, y: 100, width: 600, height: 400 }, // y: 100 > NAVBAR(48) + TABBAR(38)
  minWidth = 300,
  minHeight = 200,
  zIndex,
  onZIndexChange,
  startMaximized = false,
  persistKey,
  sidebarOffset = 200,
}) => {
  const windowRef = useRef<HTMLDivElement>(null);
  const [maxSize, setMaxSize] = useState<{width: number, height: number}>({width: Infinity, height: Infinity});
  // 항상 탭바 아래에서 시작하도록 y 보정
  const NAVBAR_HEIGHT = 48;
  const TABBAR_HEIGHT = 38;
  const TOP_OFFSET = NAVBAR_HEIGHT + TABBAR_HEIGHT;
  const [position, setPosition] = useState<WindowPosition>({
    ...initialPosition,
    x: Math.max(initialPosition.x, sidebarOffset),
    y: Math.max(initialPosition.y, TOP_OFFSET),
  });
  const [isDragging, setIsDragging] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [resizeStart, setResizeStart] = useState({ x: 0, y: 0, width: 0, height: 0 });
  const [isMaximized, setIsMaximized] = useState(startMaximized);
  const hasLoadedPersisted = useRef(false);

  const handleMouseDown = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('.window-controls')) {
      return;
    }
    
    onZIndexChange?.(1000);
    setIsDragging(true);
    setDragStart({
      x: e.clientX - position.x,
      y: e.clientY - position.y,
    });
  };

  const handleResizeMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();

    onZIndexChange?.(1000);
    setIsResizing(true);
    setResizeStart({
      x: e.clientX,
      y: e.clientY,
      width: position.width,
      height: position.height,
    });
  };

  // main-area 크기 감지하여 최대 크기 제한
  useEffect(() => {
    const updateMaxSize = () => {
      if (windowRef.current && windowRef.current.parentElement) {
        const parentRect = windowRef.current.parentElement.getBoundingClientRect();
        // main-area의 전체 높이를 창이 쓸 수 있는 최대 높이로 사용
        setMaxSize({ width: parentRect.width, height: parentRect.height });
      }
    };
    updateMaxSize();
    window.addEventListener('resize', updateMaxSize);

    let resizeObserver: ResizeObserver | null = null;
    if (windowRef.current && windowRef.current.parentElement && 'ResizeObserver' in window) {
      resizeObserver = new ResizeObserver(() => updateMaxSize());
      resizeObserver.observe(windowRef.current.parentElement);
    }

    return () => {
      window.removeEventListener('resize', updateMaxSize);
      resizeObserver?.disconnect();
    };
  }, [TOP_OFFSET, sidebarOffset]);

  // startMaximized가 true면 초기에 최대화 상태로 시작
  useEffect(() => {
    if (!persistKey && startMaximized && maxSize.width !== Infinity) {
      setPosition({
        x: sidebarOffset,
        y: TOP_OFFSET,
        width: maxSize.width,
        height: maxSize.height,
      });
    }
  }, [persistKey, startMaximized, maxSize, TOP_OFFSET, sidebarOffset]);

  // load persisted geometry once when available
  useEffect(() => {
    if (!persistKey || hasLoadedPersisted.current === true) return;
    if (maxSize.width === Infinity) return; // wait until container measured
    try {
      const raw = localStorage.getItem(`window:${persistKey}`);
      if (raw) {
        const saved = JSON.parse(raw) as { x: number; y: number; width: number; height: number; isMaximized?: boolean };
        // clamp within bounds
        const clampedWidth = Math.max(minWidth, Math.min(saved.width, maxSize.width));
        const clampedHeight = Math.max(minHeight, Math.min(saved.height, maxSize.height));
        const clampedX = Math.max(sidebarOffset, Math.min(saved.x, sidebarOffset + maxSize.width - clampedWidth));
        const clampedY = Math.max(TOP_OFFSET, Math.min(saved.y, TOP_OFFSET + maxSize.height - clampedHeight));
        setIsMaximized(!!saved.isMaximized);
        if (saved.isMaximized) {
          setPosition({ x: sidebarOffset, y: TOP_OFFSET, width: maxSize.width, height: maxSize.height });
        } else {
          setPosition({ x: clampedX, y: clampedY, width: clampedWidth, height: clampedHeight });
        }
      } else if (startMaximized) {
        // fallback to startMaximized if no saved state exists
        setIsMaximized(true);
        setPosition({ x: sidebarOffset, y: TOP_OFFSET, width: maxSize.width, height: maxSize.height });
      }
    } catch {
      // ignore parse errors
    } finally {
      hasLoadedPersisted.current = true;
    }
  }, [persistKey, maxSize, TOP_OFFSET, minWidth, minHeight, startMaximized, sidebarOffset]);

  // persist on changes (only after initial load to avoid overwriting saved state with defaults)
  useEffect(() => {
    if (!persistKey || !hasLoadedPersisted.current) return;
    const payload = JSON.stringify({ ...position, isMaximized });
    try {
      localStorage.setItem(`window:${persistKey}`, payload);
    } catch {
      // storage might be disabled; ignore
    }
  }, [persistKey, position, isMaximized]);


  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      const SIDEBAR_WIDTH = sidebarOffset; // 좌측 Sidebar 너비

      if (isDragging && !isMaximized) {
        // 경계: 좌측(SIDEBAR), 상단(Navbar+TabBar), 우측/하단(main-area)
        // const NAVBAR_HEIGHT = 48;
        // const TABBAR_HEIGHT = 32;
        // const TOP_OFFSET = NAVBAR_HEIGHT + TABBAR_HEIGHT;
        const parentW = maxSize.width;
        const parentH = maxSize.height;
        const newX = Math.max(SIDEBAR_WIDTH, Math.min(parentW + SIDEBAR_WIDTH - position.width, e.clientX - dragStart.x));
        const newY = Math.max(TOP_OFFSET, Math.min(parentH + TOP_OFFSET - position.height, e.clientY - dragStart.y));
        setPosition({
          ...position,
          x: newX,
          y: newY,
        });
      }

      if (isResizing && !isMaximized) {
        // const NAVBAR_HEIGHT = 48;
        // const TABBAR_HEIGHT = 38;
        // const TOP_OFFSET = NAVBAR_HEIGHT + TABBAR_HEIGHT;
        let newWidth = Math.max(minWidth, resizeStart.width + (e.clientX - resizeStart.x));
        let newHeight = Math.max(minHeight, resizeStart.height + (e.clientY - resizeStart.y));
        // 최대 크기(main-area 기준) 제한 (탭바 아래까지만)
        newWidth = Math.min(newWidth, maxSize.width - (position.x - sidebarOffset));
        newHeight = Math.min(newHeight, maxSize.height - (position.y - TOP_OFFSET));
        // 창이 main-area를 넘지 않도록 위치 보정
        let newX = position.x;
        let newY = position.y;
        if (newX + newWidth > maxSize.width + sidebarOffset) {
          newX = maxSize.width + sidebarOffset - newWidth;
        }
        if (newY + newHeight > maxSize.height + TOP_OFFSET) {
          newY = maxSize.height + TOP_OFFSET - newHeight;
        }
        setPosition({
          ...position,
          x: newX,
          y: newY,
          width: newWidth,
          height: newHeight,
        });
      }
    };

    const handleMouseUp = () => {
      setIsDragging(false);
      setIsResizing(false);
    };

    if (isDragging || isResizing) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      return () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [isDragging, isResizing, position, dragStart, resizeStart, minWidth, minHeight, isMaximized, maxSize, TOP_OFFSET, sidebarOffset]);

  const handleMaximize = () => {
    if (isMaximized) {
      setPosition({ ...position, width: initialPosition.width, height: initialPosition.height, x: initialPosition.x, y: Math.max(initialPosition.y, TOP_OFFSET) });
      setIsMaximized(false);
    } else {
      setPosition({
        x: sidebarOffset, // Sidebar 너비
        y: TOP_OFFSET,
        width: maxSize.width,
        height: maxSize.height,
      });
      setIsMaximized(true);
    }
  };

  const windowStyle: React.CSSProperties = isMaximized
    ? {
        left: sidebarOffset, // Sidebar 너비
        top: TOP_OFFSET,
        width: maxSize.width === Infinity ? '100%' : maxSize.width,
        height: maxSize.height === Infinity ? '100%' : maxSize.height,
        zIndex,
        display: isMinimized ? 'none' : 'flex',
      }
    : {
        left: position.x,
        top: position.y,
        width: position.width,
        height: position.height,
        zIndex,
        display: isMinimized ? 'none' : 'flex',
      };

  useEffect(() => {
    setPosition((prev) => {
      if (maxSize.width === Infinity) {
        return { ...prev, x: Math.max(sidebarOffset, prev.x) };
      }

      if (isMaximized) {
        return { ...prev, x: sidebarOffset, width: maxSize.width };
      }

      const maxX = sidebarOffset + Math.max(0, maxSize.width - prev.width);
      const clampedX = Math.max(sidebarOffset, Math.min(prev.x, maxX));
      return { ...prev, x: clampedX };
    });
  }, [sidebarOffset, maxSize, isMaximized]);

  return (
    <div
      ref={windowRef}
      className={`draggable-window ${isMaximized ? 'maximized' : ''}`}
      style={windowStyle}
    >
      <div className="window-header" onMouseDown={handleMouseDown}>
        
        <div className="window-title">
          {icon && <span className="window-icon">{icon}</span>}
          <span>{title}</span>
        </div>

        <div className="window-controls" style={{ display: 'none' }}>
          <button
            className="window-button minimize"
            title="최소화"
            onClick={() => {
              onMinimize?.();
            }}
          >
            _
          </button>
          <button
            className="window-button maximize"
            title="최대화"
            onClick={handleMaximize}
          >
            {isMaximized ? '❒' : '□'}
          </button>
          <button
            className="window-button close"
            title="닫기"
            onClick={onClose}
          >
            ✕
          </button>
        </div>

      </div>

      <div className="window-content">{children}</div>
      {!isMaximized && (
        <div
          className="window-resize"
          onMouseDown={handleResizeMouseDown}
          title="크기 조절"
          style={{ zIndex: 10 }}
        />
      )}
    </div>
  );
};

export default DraggableWindow;
