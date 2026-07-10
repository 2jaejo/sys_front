import { useState, useRef, useEffect } from 'react';
import './Menu.css';

interface MenuItemData {
  label: string;
  onClick?: () => void;
  submenu?: MenuItemData[];
  icon?: string;
  disabled?: boolean;
}

interface MenuProps {
  items: MenuItemData[];
}

interface SubMenuProps {
  items: MenuItemData[];
  parentRef?: React.RefObject<HTMLElement | null>;
  level: number;
}

const SubMenu = ({ items, parentRef, level }: SubMenuProps) => {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const submenuRef = useRef<HTMLUListElement | null>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (submenuRef.current && !submenuRef.current.contains(event.target as Node)) {
        if (parentRef && !parentRef.current?.contains(event.target as Node)) {
          setOpenIndex(null);
        }
      }
    };

    if (openIndex !== null) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [openIndex, parentRef]);

  // submenu 위치 조정
  useEffect(() => {
    if (submenuRef.current && level > 1) {
      // 비동기로 위치 확인
      const timer = setTimeout(() => {
        if (submenuRef.current) {
          const rect = submenuRef.current.getBoundingClientRect();
          const parent = submenuRef.current.parentElement;
          
          if (parent && rect.left < 0) {
            // 좌측으로 나가면 우측 정렬로 변경
            submenuRef.current.style.left = 'auto';
            submenuRef.current.style.right = '100%';
            submenuRef.current.style.marginRight = '4px';
          } else if (rect.right > window.innerWidth) {
            // 우측으로 나가면 좌측 정렬로 변경
            submenuRef.current.style.left = '100%';
            submenuRef.current.style.right = 'auto';
            submenuRef.current.style.marginRight = 'auto';
            submenuRef.current.style.marginLeft = '4px';
          }
        }
      }, 0);
      
      return () => clearTimeout(timer);
    }
  }, [level, openIndex]);

  return (
    <ul className={`submenu submenu-level-${level}`} ref={submenuRef}>
      {items.map((item, index) => (
        <li
          key={index}
          className={`menu-item ${item.submenu ? 'has-submenu' : ''} ${item.disabled ? 'disabled' : ''}`}
          onMouseEnter={() => item.submenu && setOpenIndex(index)}
          onMouseLeave={() => setOpenIndex(null)}
        >
          <div className="menu-item-content">
            {item.icon && <span className="menu-icon">{item.icon}</span>}
            <span className="menu-label">{item.label}</span>
            {item.submenu && <span className="submenu-arrow">▶</span>}
          </div>
          {item.submenu && openIndex === index && (
            <SubMenu items={item.submenu} level={level + 1} parentRef={submenuRef} />
          )}
          {!item.submenu && !item.disabled && (
            <button
              className="menu-button"
              onClick={(e) => {
                e.stopPropagation();
                item.onClick?.();
              }}
            />
          )}
        </li>
      ))}
    </ul>
  );
};

const Menu = ({ items }: MenuProps) => {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLLIElement | null)[]>([]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setOpenIndex(null);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLUListElement>) => {
    if (e.key === 'ArrowRight' && openIndex !== null) {
      const nextIndex = (openIndex + 1) % items.length;
      setOpenIndex(nextIndex);
      e.preventDefault();
    } else if (e.key === 'ArrowLeft' && openIndex !== null) {
      const prevIndex = openIndex === 0 ? items.length - 1 : openIndex - 1;
      setOpenIndex(prevIndex);
      e.preventDefault();
    } else if (e.key === 'Escape') {
      setOpenIndex(null);
      e.preventDefault();
    }
  };

  return (
    <div className="menu-bar" ref={menuRef}>
      <ul className="menu" onKeyDown={handleKeyDown}>
        {items.map((item, index) => (
          <li
            key={index}
            className={`menu-item ${openIndex === index ? 'active' : ''} ${item.submenu ? 'has-submenu' : ''}`}
            ref={(el) => {
              itemRefs.current[index] = el;
            }}
            onMouseEnter={() => item.submenu && setOpenIndex(index)}
            onMouseLeave={() => openIndex === index && setOpenIndex(null)}
            onClick={() => item.submenu && setOpenIndex(openIndex === index ? null : index)}
          >
            <div className="menu-item-content">
              {item.icon && <span className="menu-icon">{item.icon}</span>}
              <span className="menu-label">{item.label}</span>
            </div>
            {item.submenu && openIndex === index && (
              <SubMenu items={item.submenu} parentRef={itemRefs.current[index] ? { current: itemRefs.current[index] } : undefined} level={1} />
            )}
          </li>
        ))}
      </ul>
    </div>
  );
};

export default Menu;
