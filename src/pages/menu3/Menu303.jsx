import React, { useEffect, useMemo, useRef, useState } from 'react';
import axiosInstance from '@utils/Axios';
import { useWebSocket } from '@/context/WebSocketContext';
import '../common/DashboardPage.css';
import "chartjs-adapter-date-fns"; // Timescale 사용을 위한 import
import {
  Chart, TimeScale, LinearScale,
  PointElement, LineElement, LineController,
  Legend, Tooltip, Filler,
} from "chart.js";
import { Box } from '@mui/material';
import dayjs from 'dayjs';

Chart.register(
  TimeScale,
  LinearScale,
  PointElement,
  LineElement,
  LineController,
  Legend,
  Tooltip,
  Filler,
);

// 유틸리티 설비(온습도) 전용 실시간 차트
const SensorChart = ({ sensorId, sensorData = [] }) => {
  const WINDOW_MS = 60000; // 화면에 보여줄 시간 범위
  const canvasRef = useRef(null);
  const chartRef = useRef(null);
  const rafRef = useRef(null);
  const dataRef = useRef([]);
  const labelsRef = useRef([]);
  const wrapRef = useRef(null);

  useEffect(() => {
    if (canvasRef.current == null) return;
    const chart = new Chart(canvasRef.current, {
      type: "line",
      data: {
        datasets: [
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
        ],
      },
      options: {
        animation: false,
        responsive: true,
        maintainAspectRatio: false,
        interaction: {
          mode: "index",
          intersect: false,
        },
        plugins: {
          legend: {
            display: true,
            labels: {
              usePointStyle: true,
              pointStyle: 'line',
            },
          },
          tooltip: {
            callbacks: {
              label: (ctx) => {
                const unit = ctx.dataset.yAxisID === "yRight" ? "%" : "°C";
                return `${ctx.dataset.label}: ${ctx.parsed.y.toFixed(1)} ${unit}`;
              },
              title: (items) => dayjs(items[0].parsed.x).format("HH:mm:ss"),
            },
          },
        },
        scales: {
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
  }, [sensorId]);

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
    let lastLeft = Infinity;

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

  useEffect(() => {
    const smoothScroll = () => {
      const chart = chartRef.current;
      if (chart) {
        const now = dayjs().valueOf() - 6000;
        chart.options.scales.x.min = now - WINDOW_MS;
        chart.options.scales.x.max = now;
        chart.update("none");
        updateLabels(chart);
      }
      rafRef.current = requestAnimationFrame(smoothScroll);
    };
    rafRef.current = requestAnimationFrame(smoothScroll);
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); };
  }, []);

  useEffect(() => {
    const chart = chartRef.current;
    if (!chart || sensorData.length < 1) return;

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
  }, [sensorData]);

  return (
    <Box>
      <Box
        ref={wrapRef}
        sx={{ position: "relative", width: "100%", height: 150 }}
      >
        <Box sx={{ width: "100%", height: 140 }}>
          <canvas ref={canvasRef} />
        </Box>
      </Box>
    </Box>
  );
};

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
                  const rows = socketSensors[sc] ?? [];

                  const cols = [
                    { key: 'timestamp', label: '시간', getValue: (row) => row.insert_dt != null ? dayjs(row.insert_dt).format('HH:mm:ss') : '-' },
                    { key: 'nt', label: '현재온도', getValue: (row) => row.nt != null ? `${row.nt}°C` : '-' },
                    { key: 'st', label: '설정온도', getValue: (row) => row.st != null ? `${row.st}°C` : '-' },
                    { key: 'nh', label: '현재습도', getValue: (row) => row.nh != null ? `${row.nh}%` : '-' },
                    { key: 'sh', label: '설정습도', getValue: (row) => row.sh != null ? `${row.sh}%` : '-' },
                  ];

                  return (
                    <div key={sc} className={`sensor-entry${highlighted[sc] ? ' highlight' : ''}`}>
                      <SensorChart sensorId={sc} sensorData={rows} />
                      <div className="sensor-entry-name">{sensorInfo.sensor_name ?? sc}</div>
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


const Example = () => {
  const [devices, setDevices] = useState([]);
  const [sensors, setSensors] = useState([]);
  const [sensorMap, setSensorMap] = useState([]);

  const { sensorData: socketSensors, highlighted } = useWebSocket();

  // DB에서 유틸리티 설비/센서/매핑 목록 조회
  useEffect(() => {
    axiosInstance.post('/api/getEquipments', {})
      .then((res) => setDevices(Array.isArray(res.data) ? res.data.filter(e => e.equipment_type === '02') : []))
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

  return (
    <div className="dashboard-page">
      <DeviceSection
        title="유틸리티 설비"
        devices={devices}
        equipmentSensorsMap={equipmentSensorsMap}
        socketSensors={socketSensors}
        highlighted={highlighted}
      />
    </div>
  );
};

export default Example;