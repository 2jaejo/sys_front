import './Navbar.css';
import firsonLogo from '../assets/firson_logo.png';
import { Box } from '@mui/material';

import { useAppTheme } from '../context/ThemeContext';
import { useRef, useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  Button,
} from '@mui/material';
import { useAlert } from '../context/AlertContext';
import type { AlertItem } from '../context/AlertContext';
// import LogoutIcon from '@mui/icons-material/Logout';

interface NavbarProps {
  logo?: React.ReactNode;
  onLogout?: () => void;
  onMenuButtonClick?: () => void;
  showMenuButton?: boolean;
}

export default function Navbar({ onLogout, onMenuButtonClick, showMenuButton = false }: NavbarProps) {
  const { theme, toggleTheme } = useAppTheme();
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false);
  const [userNm] = useState(localStorage.getItem('userNm'));
  const [alertOpen, setAlertOpen] = useState(false);
  const alertPanelRef = useRef<HTMLDivElement>(null);
  const { alerts, badgeCount, markAllRead, clearAlerts } = useAlert();

  const handleAlertClick = () => {
    if (!alertOpen) markAllRead();
    setAlertOpen((prev) => !prev);
  };

  const handleAlertOutsideClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) setAlertOpen(false);
  };

  const handleLogoutClick = () => {
    setLogoutDialogOpen(true);
  };

  const handleLogoutConfirm = () => {
    setLogoutDialogOpen(false);
    if (onLogout) {
      onLogout();
    }
  };

  const handleLogoutCancel = () => {
    setLogoutDialogOpen(false);
  };

  // const items = [
  //   { label: 'The Shawshank Redemption', year: 1994 },
  //   { label: 'The Godfather', year: 1972 },
  //   { label: 'The Godfather: Part II', year: 1974 },
  //   { label: 'The Dark Knight', year: 2008 },
  //   { label: '12 Angry Men', year: 1957 },
  //   { label: "Schindler's List", year: 1993 },
  //   { label: 'Pulp Fiction', year: 1994 },
  //   { label: 'City of God', year: 2002 },
  //   { label: 'Se7en', year: 1995 },
  //   { label: 'The Silence of the Lambs', year: 1991 },
  //   { label: "It's a Wonderful Life", year: 1946 },
  //   { label: 'Life Is Beautiful', year: 1997 },
  //   { label: 'The Usual Suspects', year: 1995 },
  //   { label: 'Léon: The Professional', year: 1994 },
  //   { label: 'Spirited Away', year: 2001 },
  //   { label: 'Saving Private Ryan', year: 1998 },
  //   { label: 'Once Upon a Time in the West', year: 1968 },
  //   { label: 'American History X', year: 1998 },
  //   { label: 'Interstellar', year: 2014 },
  //   { label: 'Casablanca', year: 1942 },
  //   { label: 'City Lights', year: 1931 },
  //   { label: 'Psycho', year: 1960 },
  //   { label: 'The Green Mile', year: 1999 },
  //   { label: 'The Intouchables', year: 2011 },
  //   { label: 'Modern Times', year: 1936 },
  //   { label: 'Raiders of the Lost Ark', year: 1981 },
  //   { label: 'Rear Window', year: 1954 },
  //   { label: 'The Pianist', year: 2002 },
  //   { label: 'The Departed', year: 2006 },
  //   { label: 'Terminator 2: Judgment Day', year: 1991 },
  //   { label: 'Back to the Future', year: 1985 },
  //   { label: 'Whiplash', year: 2014 },
  //   { label: 'Gladiator', year: 2000 },
  //   { label: 'Memento', year: 2000 },
  //   { label: 'The Prestige', year: 2006 },
  //   { label: 'The Lion King', year: 1994 },
  //   { label: 'Apocalypse Now', year: 1979 },
  //   { label: 'Alien', year: 1979 },
  //   { label: 'Sunset Boulevard', year: 1950 },

  // ];

  return (
    <>
      <nav className="navbar">
        <div className="navbar-logo">
          {/* {logo} */}
          {showMenuButton && (
            <button
              type="button"
              className="icon-button navbar-menu-button"
              title="메뉴 열기"
              aria-label="메뉴 열기"
              onClick={onMenuButtonClick}
            >
              ☰
            </button>
          )}
          <Box
            component="img"
            src={firsonLogo}
            alt="Firson 로고"
            sx={{
              display: 'block',
              width: '100%',
              maxWidth: { xs: 180, sm: 200 },
              height: 'auto',
              mx: 'auto',
            }}
          />
        </div>

        <div className="navbar-content">
          {/* 검색어 자동완성 */}
          {/* <div className="navbar-search-wrapper">
            <Autocomplete
              disablePortal
              options={items.sort((a, b) => -b.year.toString().localeCompare(a.year.toString()))}
              groupBy={(option) => option.year.toString()}
              getOptionLabel={(option) => option.label}
              sx={{ 
                width: 420,
                maxWidth: '60vw',
                '& .MuiOutlinedInput-root': {
                  height: '32px',
                  borderRadius: '6px',
                  backgroundColor: 'var(--input-bg)',
                  color: 'var(--text-primary)',
                  fontSize: '14px',
                  padding: '0 !important',
                  '& fieldset': {
                    borderColor: 'var(--border-color)',
                    borderWidth: '1px',
                  },
                  '&:hover fieldset': {
                    borderColor: 'var(--border-color)',
                  },
                  '&.Mui-focused fieldset': {
                    borderColor: 'var(--border-color)',
                    borderWidth: '1px',
                  },
                  '& .MuiAutocomplete-input': {
                    padding: '0 10px !important',
                  },
                },
                '& .MuiInputLabel-root': {
                  top: '-8px',
                  fontSize: '14px',
                  color: 'var(--text-secondary)',
                  '&.Mui-focused': {
                    color: 'var(--text-secondary)',
                  },
                },
                '& .MuiInputLabel-shrink': {
                  top: '0',
                },
              }}
              renderInput={(params) => <TextField {...params} label="검색.." />}
            />
            <input
              className="navbar-search"
              type="search"
              placeholder="검색 ..."
              aria-label="검색"
              style={{ display: 'none' }}
            />
          </div> */}

          <div className="navbar-actions">
            {/* 알람 */}
            <button className="icon-button alert-bell-button" title="알림" onClick={handleAlertClick}>
              🔔
              {badgeCount > 0 && (
                <span className="alert-badge">{badgeCount > 99 ? '99+' : badgeCount}</span>
              )}
            </button>

            {/* 사용자 이름 */}
            <span className="user-greeting">
              {userNm}님 반갑습니다.
            </span>
            <span className="user-name-mobile" >
              {userNm}
            </span>

            {/* 테마 전환 */}
            <button className="icon-button theme-button" title="테마 전환" onClick={toggleTheme} aria-pressed={theme === 'dark'}>
              {theme === 'light' ? '☀️' : '🌙'}
            </button>

            {/*  */}
            {onLogout && (
              <button className="icon-button profile-button" title="로그아웃" onClick={handleLogoutClick}>
                <span className="avatar">🔒</span>
              </button>
            )}
          </div>
        </div>
      </nav>

      {alertOpen && (
        <div className="alert-overlay" onClick={handleAlertOutsideClick}>
          <div className="alert-panel" ref={alertPanelRef}>
            <div className="alert-panel-header">
              <span className="alert-panel-title">알림</span>
              <button className="alert-clear-btn" onClick={clearAlerts} disabled={alerts.length === 0}>
                전체 삭제
              </button>
            </div>
            <div className="alert-panel-body">
              {alerts.length === 0 ? (
                <div className="alert-empty">알림이 없습니다.</div>
              ) : (
                alerts.map((a: AlertItem,) => (
                  <div key={`${a.sensor_id}-${a.level}-${a.ts}`} className={`alert-item alert-level-${a.level}${a.read ? '' : ' unread'}`}>
                    <div className="alert-item-header">
                      <span className={`alert-level-dot level-${a.level}`} />
                      <span className="alert-item-title">{a.title}</span>
                      <span className="alert-item-ts">
                        {new Date(a.ts).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                      </span>
                    </div>
                    <div className="alert-item-message">{a.message}</div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      <Dialog
        open={logoutDialogOpen}
        onClose={handleLogoutCancel}
        slotProps={{
          paper: {
            sx: {
              p: 1,
            },
          },
        }}
      >
        <DialogTitle sx={{ pb: 1 }}>로그아웃</DialogTitle>
        <DialogContent sx={{ pb: 2 }}>
          <DialogContentText>
            정말 로그아웃 하시겠습니까?
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={handleLogoutCancel} color="primary">
            취소
          </Button>
          <Button onClick={handleLogoutConfirm} color="primary" variant="contained" autoFocus>
            로그아웃
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
