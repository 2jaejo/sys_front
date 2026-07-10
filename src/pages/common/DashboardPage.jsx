import React, { useEffect, useMemo, useRef, useState } from 'react';
import axiosInstance from '@utils/Axios';
import { useWebSocket } from '@/context/WebSocketContext';
import './DashboardPage.css';
import "chartjs-adapter-date-fns"; // Timescale 사용을 위한 import
import {
  Chart, TimeScale, LinearScale,
  PointElement, LineElement, LineController,
  Legend, Tooltip, Filler,
} from "chart.js";
import { Box } from '@mui/material';
import dayjs from 'dayjs';
// 260602 이승형 260602 이승형 260602 이승형 260602 이승형 260602 이승형 260602 이승형 260602 이승형 260602 이승형
// 실시간 sensorChart 생성
// chartjs는 차트 그리는 데 필요한 구성 요소들을 등록해줘야 한다.
Chart.register(
  // 스케일: 축의 단위, 범위, 눈금 간격 등을 포괄하는 단어
  TimeScale, // X축 시간 스케일
  LinearScale, // Y축 숫자 스케일
  PointElement, // 점 그리는 요소
  LineElement, // 선 그리는 요소
  LineController, // line 차트 타입 담당
  Legend, // 차트 상단 범례 (Dataset 1, Dataset 2 같은 거)
  Tooltip, // 마우스 올렸을 때 나오는 말풍선
  Filler, // fill: true 했을 때 선 아래 영역 색칠
);

const SensorChart = ({ sensorId, sensorData = [], isPowerEqp }) => {
  const WINDOW_MS = isPowerEqp ? 30000 : 60000; // 화면에 보여줄 시간 범위 
  // Chart.js가 그림을 그릴 canvas DOM을 참조하는 ref
  const canvasRef = useRef(null);
  // sensorData가 바뀔 때마다 Chart 객체를 update하기 위한 ref
  const chartRef = useRef(null);
  // requestAnimationFrame ID 보관
  const rafRef = useRef(null);
  // 현재 차트 데이터 보관(label 위치 계산할 때 쓰기 위함)
  const dataRef = useRef([]);
  // 생성된 label div들을 보관해서 나중에 위치 업데이트하거나 지울 때 쓰려고
  const labelsRef = useRef([]);
  // label div들이 붙을 부모 DOM
  const wrapRef = useRef(null);

  useEffect(() => {
    if (canvasRef.current == null) return;
    const chart = new Chart(canvasRef.current, {
      type: "line", // 꺾은선 그래프
      data: {
        datasets: isPowerEqp ? [
          {
            label: `센서 ${sensorId}`,
            data: [], // chart를 띄울 데이터
            borderColor: "#5470c6", // chart선 색
            backgroundColor: "rgba(84,112,198,0.1)", // fill: true일 때 채울 색
            pointBackgroundColor: "#5470c6", // point 색
            borderWidth: 2, // chart 선 굵기
            pointRadius: 3, // point 굵기
            tension: 0, // chart 선의 휨 정도
            fill: false, // chart 아래 채우기
            clip: { left: 0, right: 0, top: 6, bottom: 6 }, // 해당 방향으로 허용 영역 확장
          },
          {
            label: `RPM`,  // ← rpm 데이터셋 추가
            data: [],
            borderColor: "#469621",
            backgroundColor: "rgba(79, 146, 52, 0.9)",
            pointRadius: 3,
            tension: 0,
            fill: false,
            clip: { left: 0, right: 0, top: 6, bottom: 6 },
            yAxisID: "yRight",     // 오른쪽 Y축 사용
          }
        ] : [
          {
            label: `현재온도`,
            data: [],
            borderColor: "#5470c6",
            backgroundColor: "rgba(84,112,198,0.1)",
            pointBackgroundColor: "#5470c6",
            borderWidth: 2,
            pointRadius: 3,
            tension: 0,
            fill: false,
            clip: { left: 0, right: 0, top: 6, bottom: 6 },
            yAxisID: "yLeft",
          },
          {
            label: `설정온도`,
            data: [],
            borderColor: "#9c27b0",
            backgroundColor: "rgba(156,39,176,0.1)",
            pointBackgroundColor: "#9c27b0",
            borderWidth: 2,
            borderDash: [4, 4], // 설정값은 점선으로 구분
            pointRadius: 2,
            tension: 0,
            fill: false,
            clip: { left: 0, right: 0, top: 6, bottom: 6 },
            yAxisID: "yLeft",
          },
          {
            label: `현재습도`,
            data: [],
            borderColor: "#469621",
            backgroundColor: "rgba(79,146,52,0.9)",
            pointRadius: 3,
            tension: 0,
            fill: false,
            clip: { left: 0, right: 0, top: 6, bottom: 6 },
            yAxisID: "yRight",
          },
          {
            label: `설정습도`,
            data: [],
            borderColor: "#e69138",
            backgroundColor: "rgba(230,145,56,0.9)",
            borderDash: [4, 4],
            pointRadius: 2,
            tension: 0,
            fill: false,
            clip: { left: 0, right: 0, top: 6, bottom: 6 },
            yAxisID: "yRight",
          },
        ]
      },
      options: {
        animation: false,
        responsive: true, // 부모 컨테이너 크기에 맞게 차트 크기 자동 조절
        maintainAspectRatio: false, // 가로세로 비율 고정 안 함. 높이를 CSS로 직접 조절할 수 있게
        interaction: {
          mode: "index", // 마우스 x 위치 기준으로 가장 가까운 포인트 tooltip 표시
          intersect: false, // 포인트에 정확히 안 올려도 tooltip 표시
        },
        plugins: {
          // legend, tooltip 부가 기능 설정
          legend: {
            display: true, // 범례 표시
            labels: {
              usePointStyle: true,      // 포인트 스타일 사용
              pointStyle: 'line',       // 'line' = 짧은 선으로 표시
            }
          },
          tooltip: {
            callbacks: {
              label: (ctx) => {
                const unit = ctx.dataset.yAxisID === "yRight"
                  ? (isPowerEqp ? "RPM" : "%")
                  : (isPowerEqp ? "kW" : "°C");
                const decimals = isPowerEqp
                  ? (ctx.dataset.yAxisID === "yRight" ? 0 : 2)
                  : 1;
                return `${ctx.dataset.label}: ${ctx.parsed.y.toFixed(decimals)} ${unit}`;
              },
              title: (items) => dayjs(items[0].parsed.x).format("HH:mm:ss"),
            },
          },
        },
        scales: isPowerEqp ? {
          x: {
            type: "time", // X축을 timescale로 쓰겠다.
            time: { unit: "second" }, // X축 눈금 단위를 초로
            ticks: { display: false }, // X축 눈금 숫자 숨김
            grid: { display: false }, // X축 격자선 숨김
          },
          // Y축: 최솟값 0 고정, 데이터가 5 초과 시 자동 확장
          yLeft: {
            position: "left", // 왼쪽
            title: { display: true, text: "kW" },
            min: 0,
            suggestedMax: 1, // 기본 최댓값 1 (데이터가 1 이하면 고정)
            afterDataLimits: (scale) => { scale.max > 1 && (scale.max *= 1.25); } // 1 초과 시 25% 여유
          },
          yRight: {                                    // ← 오른쪽 Y축 추가
            position: "right",
            title: { display: true, text: "RPM" },
            min: 0,
            suggestedMax: 100,
            grid: { drawOnChartArea: false },        // 격자선 중복 방지 (왼쪽 축 것만 표시)
            afterDataLimits: (scale) => { scale.max > 100 && (scale.max *= 1.25); }
          },
        } : {
          x: {
            type: "time",
            time: { unit: "second" },
            ticks: { display: false },
            grid: { display: false },
          },
          yLeft: {
            position: "left",
            title: { display: true, text: "°C" },
            min: 0,
            suggestedMax: 40,
            afterDataLimits: (scale) => { scale.max > 40 && (scale.max *= 1.25); },
          },
          yRight: {
            position: "right",
            title: { display: true, text: "%" },
            min: 0,
            suggestedMax: 100,
            grid: { drawOnChartArea: false },
            afterDataLimits: (scale) => { scale.max > 100 && (scale.max *= 1.25); },
          },
        },
      },
    });
    chartRef.current = chart;
    return () => chart.destroy();
  }, [sensorId, isPowerEqp]);

  useEffect(() => {
    if (!wrapRef.current) return;
    labelsRef.current.forEach((el) => el.remove());
    labelsRef.current = Array.from({ length: 20 }, () => {
      const el = document.createElement("div");
      el.style.cssText =
        "position:absolute;font-size:10px;color:#666;transform:translateX(-50%);white-space:nowrap;bottom:0;";
      wrapRef.current.appendChild(el);
      return el;
    });
  }, []);

  const updateLabels = (chart) => {
    const xAxis = chart.scales.x;
    if (!xAxis) return;
    const visible = dataRef.current.filter(
      (d) => d.x >= chart.options.scales.x.min && d.x <= chart.options.scales.x.max
    );

    const LABEL_WIDTH = 36;
    let lastLeft = Infinity; // 직전에 표시된 라벨의 왼쪽 끝

    // 오른쪽(최신) → 왼쪽(과거) 순회, 겹치면 이전(과거) 라벨 생략
    for (let i = visible.length - 1; i >= 0; i--) {
      const el = labelsRef.current[i];
      const d = visible[i];
      if (!el || !d) { if (el) el.style.display = "none"; continue; }
      const xPixel = xAxis.getPixelForValue(d.x);
      const left = xPixel - chart.chartArea.left;
      if (left < 0 || left > chart.chartArea.width) { el.style.display = "none"; continue; }
      const labelLeft = chart.chartArea.left + left - LABEL_WIDTH / 2;
      if (labelLeft + LABEL_WIDTH > lastLeft - 4) { el.style.display = "none"; continue; }
      el.style.display = "block";
      el.style.left = `${chart.chartArea.left + left}px`;
      el.textContent = dayjs(d.x).format("HH:mm:ss");
      lastLeft = labelLeft;
    }
    for (let i = visible.length; i < labelsRef.current.length; i++) {
      labelsRef.current[i].style.display = "none";
    }
  };

  // 마운트 시 무한루프 시작 — 실제 시각 기준으로 x축을 계속 밀어줌
  useEffect(() => {
    const smoothScroll = () => {
      const chart = chartRef.current;
      if (chart) {
        const now = dayjs().valueOf() - 6000; // 데이터가 오른쪽 끝 4초 안쪽에 보이도록 offset
        // X축을 보여줄 최소 범위
        chart.options.scales.x.min = now - WINDOW_MS;
        // X축을 보여줄 최대 범위
        chart.options.scales.x.max = now;
        chart.update("none");
        updateLabels(chart);
      }
      rafRef.current = requestAnimationFrame(smoothScroll);
    };
    rafRef.current = requestAnimationFrame(smoothScroll);
    // 이전에 적용되던 raf가 있다면 객체 파괴
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); };
  }, []);

  // sensorData가 새로 들어올 때마다 chart를 update
  useEffect(() => {
    // chart는 초기화할 때 사용한 객체의 형태를 그대로 반환한다.
    const chart = chartRef.current;
    if (!chart || sensorData.length < 1) return;

    if (isPowerEqp) {
      // 화면에 보여줄 chart data와 x축 label 형성
      // kW 데이터
      const chartData = sensorData.map((d) => ({
        x: dayjs(d.timestamp).valueOf(),
        y: d.total_active_p,
      }));

      // RPM 데이터 추가
      const rpmData = sensorData.map((d) => ({
        x: dayjs(d.timestamp).valueOf(),
        y: d.rpm,
      }));

      dataRef.current = chartData;
      chart.data.datasets[0].data = chartData;
      chart.data.datasets[1].data = rpmData;  // ← rpm 데이터셋
    } else {
      // 온습도 설비: 현재온도 / 설정온도 / 현재습도 / 설정습도
      const toPoint = (field) => (d) => ({
        x: dayjs(d.insert_dt).valueOf(),
        y: d[field],
      });
      const ntData = sensorData.map(toPoint("nt"));
      const stData = sensorData.map(toPoint("st"));
      const nhData = sensorData.map(toPoint("nh"));
      const shData = sensorData.map(toPoint("sh"));

      dataRef.current = ntData; // 라벨 위치 계산 기준값 (온도 시계열)
      chart.data.datasets[0].data = ntData;
      chart.data.datasets[1].data = stData;
      chart.data.datasets[2].data = nhData;
      chart.data.datasets[3].data = shData;
    }
  }, [sensorData, isPowerEqp]);

  return (
    <Box>
      <Box
        ref={wrapRef}
        sx={{ position: "relative", width: "100%", height: 150 }}
      >
        <Box sx={{ width: "100%", height: 140 }}>
          {/*
            chart.js는 canvas 태그에서밖에 그리지 못한다.
            canvasRef는 chart 객체의 변화에 따라 그림을 그린다.
          */}
          <canvas ref={canvasRef} />
        </Box>
      </Box>
    </Box>
  );
};
// 260602 이승형 260602 이승형 260602 이승형 260602 이승형 260602 이승형 260602 이승형 260602 이승형 260602 이승형

// 설비 카드: 매핑된 센서 목록과 실시간 값을 함께 표시
const DeviceSection = ({ title, devices, equipmentSensorsMap, socketSensors, highlighted }) => (
  <section className="device-section">
    <h3 className="device-section-title">
      {title} <span className="device-count">({devices.length}대)</span>
    </h3>
    <div className="sensor-card-grid">
      {devices.map((device) => {
        const eqCode = device.equipment_code ?? device.idx;
        const sensorList = equipmentSensorsMap[eqCode] ?? [];
        const isLive = sensorList.some((s) => !!socketSensors[s.sensor_code]);
        const isHighlighted = sensorList.some((s) => !!highlighted[s.sensor_code]);
        const isPowerEqp = device.equipment_type === '01'
        return (
          <div
            key={eqCode}
            className={`sensor-card${isHighlighted ? ' highlight' : ''}${!isLive ? ' offline' : ''}`}
          >
            <div className="sensor-card-header">
              <span className="sensor-card-title">{device.equipment_name ?? eqCode}</span>
              <span className={`sensor-status-badge ${isLive ? 'online' : 'offline'}`}>
                {isLive ? '● 수신중' : '○ 대기'}
              </span>
            </div>
            <div className="sensor-card-subtitle">{eqCode}</div>
            <div className="sensor-data-grid">
              {sensorList.length > 0
                ? sensorList.map((sensorInfo) => {
                  const sc = sensorInfo.sensor_code;
                  // 260604 이승형 260604 이승형 260604 이승형 260604 이승형 260604 이승형 260604 이승형 260604 이승형 260604 이승형
                  const rows = socketSensors[sc] ?? [];
                  const avg = (vals) => {
                    const f = vals.filter(v => v != null);
                    return f.length ? f.reduce((a, b) => a + b, 0) / f.length : null;
                  };
                  const cols = isPowerEqp ? [
                    { key: 'timestamp', label: '시간', getValue: (row) => row.timestamp != null ? dayjs(row.timestamp).format('HH:mm:ss') : '-' },
                    { key: 'total_active_p', label: '현재 전력', getValue: (row) => row.total_active_p != null ? `${Number(row.total_active_p).toFixed(3)}kW` : '-' },
                    { key: 'rpm', label: 'RPM', getValue: (row) => row.rpm != null ? `${Number(row.rpm).toFixed(0)}rpm` : '-' },
                    { key: 'avg_current', label: '전류', getValue: (row) => { const v = avg([row.current_r, row.current_s, row.current_t]); return v != null ? `${v.toFixed(1)}A` : '-'; } },
                    { key: 'avg_voltage', label: '전압', getValue: (row) => { const v = avg([row.voltage_rs, row.voltage_st, row.voltage_tr]); return v != null ? `${v.toFixed(1)}V` : '-'; } },
                    { key: 'avg_pf', label: '역률', getValue: (row) => row.avg_pf != null ? `${Number(row.avg_pf).toFixed(3) * 100}%` : '-' },
                  ] : [
                    { key: 'timestamp', label: '시간', getValue: (row) => row.insert_dt != null ? dayjs(row.insert_dt).format('HH:mm:ss') : '-' },
                    { key: 'nt', label: '현재온도', getValue: (row) => row.nt != null ? `${row.nt}°C` : '-' },
                    { key: 'nh', label: '현재습도', getValue: (row) => row.nh != null ? `${row.nh}%` : '-' },
                    { key: 'st', label: '설정온도', getValue: (row) => row.st != null ? `${row.st}°C` : '-' },
                    { key: 'sh', label: '설정습도', getValue: (row) => row.sh != null ? `${row.sh}%` : '-' },
                  ];
                  // 260604 이승형 260604 이승형 260604 이승형 260604 이승형 260604 이승형 260604 이승형 260604 이승형 260604 이승형
                  return (
                    <div key={sc} className={`sensor-entry${highlighted[sc] ? ' highlight' : ''}`}>
                      {/* 260602 이승형 260602 이승형 260602 이승형 260602 이승형 260602 이승형 260602 이승형 260602 이승형 260602 이승형 */}
                      <SensorChart sensorId={sc} sensorData={socketSensors[sc]} isPowerEqp={isPowerEqp} />
                      {/* 260602 이승형 260602 이승형 260602 이승형 260602 이승형 260602 이승형 260602 이승형 260602 이승형 260602 이승형 */}
                      <div className="sensor-entry-name">{sensorInfo.sensor_name ?? sc}</div>
                      {/* 260604 이승형 260604 이승형 260604 이승형 260604 이승형 260604 이승형 260604 이승형 260604 이승형 260604 이승형 */}
                      {rows.length > 0 ? (
                        <div className="sensor-history-wrap">
                          <table className="sensor-history-table">
                            <thead>
                              <tr>
                                <th>No.</th>
                                {cols.map(col => <th key={col.key}>{col.label}</th>)}
                              </tr>
                            </thead>
                            <tbody>
                              {[...rows].reverse().map((row, i) => (
                                <tr key={i}>
                                  <td>{rows.length - i}</td>
                                  {cols.map(col => (
                                    <td key={col.key}>{col.getValue(row)}</td>
                                  ))}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      ) : (
                        <div className="sensor-no-data">—</div>
                      )}
                      {/* 260604 이승형 260604 이승형 260604 이승형 260604 이승형 260604 이승형 260604 이승형 260604 이승형 260604 이승형 */}
                    </div>
                  );
                })
                : <div className="sensor-no-data">센서 없음</div>
              }
            </div>
          </div>
        );
      })}
    </div>
  </section>
);


const DashboardPage = () => {
  const [devices, setDevices] = useState([]);
  const [sensors, setSensors] = useState([]);
  const [sensorMap, setSensorMap] = useState([]);

  const { sensorData: socketSensors, highlighted } = useWebSocket();
  // DB에서 설비/센서/매핑 목록 조회
  useEffect(() => {
    axiosInstance.post('/api/getEquipments', {})
      .then((res) => setDevices(Array.isArray(res.data) ? res.data : []))
      .catch(() => { });

    axiosInstance.post('/api/getSensors', {})
      .then((res) => setSensors(Array.isArray(res.data) ? res.data : []))
      .catch(() => { });

    axiosInstance.post('/api/getSensorMap', {})
      .then((res) => setSensorMap(Array.isArray(res.data) ? res.data : []))
      .catch(() => { });
  }, []);


  // equipment_code → [sensorInfo, ...] 매핑 (sensors + sensorMap 기반)
  const equipmentSensorsMap = useMemo(() => {
    const sensorByCode = sensors.reduce((acc, s) => {
      acc[s.sensor_code] = s;
      return acc;
    }, {});
    return sensorMap.reduce((acc, mapping) => {
      const eqCode = mapping.equipment_code;
      const sc = mapping.sensor_code;
      if (!eqCode || !sc) return acc;
      if (!acc[eqCode]) acc[eqCode] = [];
      acc[eqCode].push(sensorByCode[sc] ?? { sensor_code: sc });
      return acc;
    }, {});
  }, [sensors, sensorMap]);

  // 매핑된 sensor_code Set (미매핑 센서 구분용)
  const mappedCodes = useMemo(
    () => new Set(sensorMap.map((m) => m.sensor_code).filter(Boolean)),
    [sensorMap]
  );


  // equipment_type별 그룹핑
  const groupedDevices = useMemo(() => devices.reduce((acc, device) => {
    const type = device.equipment_type === '02' ? '유틸리티 설비' : '공정 설비';
    if (!acc[type]) acc[type] = [];
    acc[type].push(device);
    return acc;
  }, {}), [devices]);
  return (
    <div className="dashboard-page">
      {Object.entries(groupedDevices).map(([type, list]) => (
        <DeviceSection
          key={type}
          title={type}
          devices={list}
          equipmentSensorsMap={equipmentSensorsMap}
          socketSensors={socketSensors}
          highlighted={highlighted}
        />
      ))}

    </div>
  );

};

export default DashboardPage;