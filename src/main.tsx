import { createRoot } from 'react-dom/client'
import './index.css'
import './theme.css'
import './css/scrollbar.css'
import App from './App.tsx'
import { AuthProvider } from './context/AuthContext.tsx';
import { AlertProvider } from './context/AlertContext.tsx';
import { WebSocketProvider } from './context/WebSocketContext.tsx';

import '@toast-ui/calendar/dist/toastui-calendar.min.css'; // Calendar 스타일

// 일정 생성 팝업을 사용하기 위해 tui-date-picker와 tui-time-picker의 css 파일을 불러온다.
import 'tui-date-picker/dist/tui-date-picker.css';
import 'tui-time-picker/dist/tui-time-picker.css';

// eslint-disable-next-line react-refresh/only-export-components
const Root = () => {
  return <App />;
};

createRoot(document.getElementById('root')!).render(
  <AuthProvider>
    <AlertProvider>
      <WebSocketProvider>
        <Root />
      </WebSocketProvider>
    </AlertProvider>
  </AuthProvider>

)
