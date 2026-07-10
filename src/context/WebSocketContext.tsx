import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useAlert } from './AlertContext';
import { useAuth } from './AuthContext';

interface SensorData {
  sensor_id: string;
  [key: string]: unknown;
}

interface WebSocketContextType {
  // 센서별 최신 수신 데이터 맵
  sensorData: Record<string, SensorData[]>;   // sensor_id → 최신 데이터
  // 최근 변경된 센서를 화면에서 강조 표시하기 위한 플래그 맵
  highlighted: Record<string, boolean>;      // 변경된 sensor_id → 하이라이트
}

const WebSocketContext = createContext<WebSocketContextType | null>(null);

// 재연결 대기 시간
const RECONNECT_DELAY = 5000;    // 재연결 대기 (ms)
// 데이터가 일정 시간 이상 오지 않으면 연결 이상으로 판단하는 기준 시간
const DATA_TIMEOUT = 600000;  // 데이터 무수신 재연결 기준 (ms)
// 마지막 수신 이후 이 시간보다 오래된 센서는 상태에서 제거
const SENSOR_STALE_MS = 30000;   // 센서 데이터 만료 기준 (ms) — 이 시간 이상 미수신 시 삭제
// 만료 센서 정리 작업 실행 주기
const STALE_CHECK_MS = 10000;   // 만료 체크 주기 (ms)
// 260601 이승형 260601 이승형 260601 이승형 260601 이승형 260601 이승형 260601 이승형 260601 이승형 260601 이승형
// 센서 최신 데이터를 보관할 길이
const MAX_LENGTH = 20;
// 센서를 보낼 주기 설정(받은 데이터를 다 보내면 받은 센서별로 리렌더링 발생)
const INTERVAL_TIME = 2000;
// 260601 이승형 260601 이승형 260601 이승형 260601 이승형 260601 이승형 260601 이승형 260601 이승형 260601 이승형

export const WebSocketProvider = ({ children }: { children: React.ReactNode }) => {
  // 화면에 노출할 최신 센서 데이터 상태
  const [sensorData, setSensorData] = useState<Record<string, SensorData[]>>({});
  // 변경 직후 센서를 잠시 강조하기 위한 상태
  const [highlighted, setHighlighted] = useState<Record<string, boolean>>({});
  // 직전 수신값과 비교해 변경 여부를 판단하기 위한 캐시
  const prevRef = useRef<Record<string, SensorData>>({});
  const { addAlert } = useAlert();
  const { isAuthenticated } = useAuth();
  // 260601 이승형 260601 이승형 260601 이승형 260601 이승형 260601 이승형 260601 이승형 260601 이승형 260601 이승형
  // 각 센서별 최신 데이터를 저장할 변수(리렌더링 시 값 초기화를 막기 위해 ref 사용)
  const sensorBufferRef = useRef<Record<string, SensorData[]>>({});
  const highlightBufferRef = useRef<Record<string, boolean>>({});
  // 260601 이승형 260601 이승형 260601 이승형 260601 이승형 260601 이승형 260601 이승형 260601 이승형 260601 이승형

  // 현재 활성 웹소켓 인스턴스
  const wsRef = useRef<WebSocket | null>(null);
  // 연결 종료 후 재연결 예약 타이머
  const reconnectTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // 데이터 무수신 감시 타이머
  const dataTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // 오래된 센서 데이터를 주기적으로 제거하는 인터벌
  const staleTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  // 센서별 마지막 수신 시각
  const lastSeenRef = useRef<Record<string, number>>({});  // sensor_id → 마지막 수신 timestamp
  // 언마운트/로그아웃 이후 추가 동작을 막기 위한 플래그
  const destroyed = useRef(false);
  // 최신 connect 함수를 타이머 내부에서도 안전하게 참조하기 위한 ref
  const connectRef = useRef<() => void>(() => { });

  // 예약된 재연결 타이머를 정리한다.
  const clearReconnectTimer = useCallback(() => {
    if (reconnectTimer.current) {
      clearTimeout(reconnectTimer.current);
      reconnectTimer.current = null;
    }
  }, []);

  // 데이터 무수신 감시 타이머를 정리한다.
  const clearDataTimeout = useCallback(() => {
    if (dataTimer.current) {
      clearTimeout(dataTimer.current);
      dataTimer.current = null;
    }
  }, []);

  // 현재 소켓의 이벤트 핸들러를 제거하고 연결을 안전하게 종료한다.
  const closeSocket = useCallback(() => {
    const socket = wsRef.current;
    if (!socket) return;

    socket.onopen = null;
    socket.onmessage = null;
    socket.onerror = null;
    socket.onclose = null;

    if (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING) {
      socket.close();
    }

    wsRef.current = null;
  }, []);

  // 중복 예약 없이 한 번만 재연결을 예약한다.
  const scheduleReconnect = useCallback(() => {
    if (destroyed.current || reconnectTimer.current) return;

    reconnectTimer.current = setTimeout(() => {
      reconnectTimer.current = null;
      connectRef.current();
    }, RECONNECT_DELAY);
  }, []);

  // 센서 강조 표시를 잠시 유지한 뒤 자동으로 제거한다.
  const clearHighlight = useCallback((id: string) => {
    setTimeout(() => {
      setHighlighted((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
    }, 1000);
  }, []);

  // 데이터가 들어올 때마다 무수신 감시 타이머를 갱신한다.
  const resetDataTimer = useCallback(() => {
    clearDataTimeout();
    dataTimer.current = setTimeout(() => {
      // 일정 시간 데이터 미수신 → 재연결
      const socket = wsRef.current;
      if (!socket || socket.readyState === WebSocket.CLOSED) {
        scheduleReconnect();
        return;
      }

      socket.close();
    }, DATA_TIMEOUT);
  }, [clearDataTimeout, scheduleReconnect]);

  // 웹소켓을 생성하고 이벤트 핸들러를 연결한다.
  const connect = useCallback(() => {
    if (destroyed.current) return;

    const currentSocket = wsRef.current;
    if (currentSocket && (currentSocket.readyState === WebSocket.OPEN || currentSocket.readyState === WebSocket.CONNECTING)) {
      return;
    }

    clearReconnectTimer();

    const ws = new WebSocket(`ws://${location.hostname}:8101`);
    wsRef.current = ws;

    // 연결이 열리면 클라이언트를 등록하고 무수신 감시를 시작한다.
    ws.onopen = () => {
      if (wsRef.current !== ws) return;

      clearReconnectTimer();
      resetDataTimer();

      // const cp_cd = localStorage.getItem('cp_cd') ?? '';
      // if (cp_cd) {
      //   ws.send(JSON.stringify({ type: 'register', clientId: `firson-${cp_cd}` }));
      // }

    };

    // 메시지를 수신하면 알림과 센서 데이터를 분기 처리한다.
    ws.onmessage = (event) => {
      if (wsRef.current !== ws) return;

      resetDataTimer();
      try {
        const data = JSON.parse(event.data as string); // 센서별 데이터가 객체 형식으로 들어옴
        // 알림 메시지
        if (data.type === 'alert') {
          addAlert({
            sensor_id: data.sensor_id ?? 'unknown',
            level: data.level ?? 'info',
            title: data.title ?? '알림',
            message: data.message ?? '',
            ts: data.ts,
          });
          return;
        }

        // 센서 데이터
        const id = data.eq_id as string;
        if (!id) return;

        // const changed = JSON.stringify(prevRef.current[id]) !== JSON.stringify(data);
        prevRef.current[id] = data as SensorData;
        lastSeenRef.current[id] = Date.now();
        // 260601 이승형 260601 이승형 260601 이승형 260601 이승형 260601 이승형 260601 이승형 260601 이승형 260601 이승형
        const buffer = sensorBufferRef.current;
        if (!buffer[id]) buffer[id] = [];

        // 260604 이승형 260604 이승형 260604 이승형 260604 이승형 260604 이승형 260604 이승형 260604 이승형 260604 이승형
        // 4초 이내 timestamp 중복 수신 방지 (server_mqtt.js 이중 전송 및 지연 중복 제거)
        // const incomingTs = new Date(String((data as SensorData).timestamp)).getTime();
        // const isDuplicate = buffer[id].some((d) => Math.abs(new Date(String(d.timestamp)).getTime() - incomingTs) <= 5000);
        // if (!isDuplicate) {
        // buffer[id].push(data as SensorData);
        // if (buffer[id].length > MAX_LENGTH) buffer[id].shift();
        // highlightBufferRef.current[id] = true;
        // }
        buffer[id].push(data as SensorData);
        if (buffer[id].length > MAX_LENGTH) buffer[id].shift();
        highlightBufferRef.current[id] = true;
        // 260604 이승형 260604 이승형 260604 이승형 260604 이승형 260604 이승형 260604 이승형 260604 이승형 260604 이승형
        // if (changed) {
        //   highlightBufferRef.current[id] = true;
        // }
        // setSensorData((prev) => ({ ...prev, [id]: data as SensorData }));
        // 데이터 변경 시 하이라이트
        // if (changed) {
        //   setHighlighted((prev) => ({ ...prev, [id]: true }));
        //   clearHighlight(id);
        // } else {
        //   setHighlighted((prev) => ({ ...prev, [id]: true }));
        //   clearHighlight(id);
        // }
        // 260601 이승형 260601 이승형 260601 이승형 260601 이승형 260601 이승형 260601 이승형 260601 이승형 260601 이승형
      } catch {
        // ignore parse errors
      }
    };

    // 개별 에러는 onclose에서 재연결 흐름으로 처리한다.
    ws.onerror = () => { };

    // 연결이 닫히면 감시 타이머를 정리하고 재연결을 예약한다.
    ws.onclose = () => {
      if (wsRef.current === ws) {
        wsRef.current = null;
      }

      clearDataTimeout();

      if (!destroyed.current) {
        scheduleReconnect();
      }
    };
  }, [addAlert, clearDataTimeout, clearHighlight, clearReconnectTimer, resetDataTimer, scheduleReconnect]);

  // 최신 connect 함수를 ref에 저장해 타이머 콜백에서 stale closure를 피한다.
  useEffect(() => {
    connectRef.current = connect;
  }, [connect]);

  // 인증 상태에 따라 웹소켓 연결과 만료 정리 인터벌을 시작/종료한다.
  useEffect(() => {
    if (!isAuthenticated) {
      // 로그아웃 시 재연결 타이머·소켓·만료 체크 모두 정리
      destroyed.current = true;
      clearReconnectTimer();
      clearDataTimeout();
      if (staleTimer.current) clearInterval(staleTimer.current);
      closeSocket();
      setSensorData({});
      setHighlighted({});
      prevRef.current = {};
      lastSeenRef.current = {};
      return;
    }

    destroyed.current = false;
    connect();

    // 260601 이승형 260601 이승형 260601 이승형 260601 이승형 260601 이승형 260601 이승형 260601 이승형 260601 이승형
    // onmessage마다 setSensorData를 호출하면 센서 수만큼 리렌더링이 발생하고
    // 차트에 동일 시점 데이터가 중복으로 쌓일 수 있으므로
    // 버퍼에 쌓아두었다가 2초마다 한 번에 전달해 데이터 중복을 방지한다.
    const intervalTimer = setInterval(() => {
      if (Object.keys(sensorBufferRef.current).length === 0) return;
      // 각 센서 배열도 새 배열로 복사(배열까지 새로 참조해야 chart 객체가 update를 반영할 수 있음)
      const snapshot = Object.fromEntries(
        Object.entries(sensorBufferRef.current).map(([k, v]) => [k, [...v]])
      );
      setSensorData(snapshot);
      if (Object.keys(highlightBufferRef.current).length > 0) {
        setHighlighted({ ...highlightBufferRef.current });
        highlightBufferRef.current = {};
      }
      setTimeout(() => {
        setHighlighted({});
      }, 1000);
    }, INTERVAL_TIME);
    // 260601 이승형 260601 이승형 260601 이승형 260601 이승형 260601 이승형 260601 이승형 260601 이승형 260601 이승형

    // 만료된 센서 데이터 주기적 삭제
    staleTimer.current = setInterval(() => {
      const now = Date.now();
      const staleIds = Object.entries(lastSeenRef.current)
        .filter(([, ts]) => now - ts > SENSOR_STALE_MS)
        .map(([id]) => id);

      if (staleIds.length === 0) return;

      staleIds.forEach((id) => {
        delete prevRef.current[id];
        delete lastSeenRef.current[id];
        delete sensorBufferRef.current[id];
      });

      setSensorData((prev) => {
        const next = { ...prev };
        staleIds.forEach((id) => delete next[id]);
        return next;
      });

      setHighlighted((prev) => {
        const next = { ...prev };
        staleIds.forEach((id) => delete next[id]);
        return next;
      });
    }, STALE_CHECK_MS);

    return () => {
      destroyed.current = true;
      clearReconnectTimer();
      clearDataTimeout();
      if (staleTimer.current) clearInterval(staleTimer.current);
      closeSocket();
      // 260601 이승형 260601 이승형 260601 이승형 260601 이승형 260601 이승형 260601 이승형 260601 이승형 260601 이승형
      clearInterval(intervalTimer);
      // 260601 이승형 260601 이승형 260601 이승형 260601 이승형 260601 이승형 260601 이승형 260601 이승형 260601 이승형
    };
  }, [clearDataTimeout, clearReconnectTimer, closeSocket, connect, isAuthenticated]);

  return (
    <WebSocketContext.Provider value={{ sensorData, highlighted }}>
      {children}
    </WebSocketContext.Provider>
  );
};

// 웹소켓 컨텍스트를 안전하게 꺼내 쓰기 위한 전용 훅
export const useWebSocket = () => {
  const ctx = useContext(WebSocketContext);
  if (!ctx) throw new Error('useWebSocket must be used within WebSocketProvider');
  return ctx;
};