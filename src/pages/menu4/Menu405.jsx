import { useState, useEffect, useMemo, useRef } from 'react'
import { axiosInstance } from '../../utils/Axios';

import Cmt2 from '../../components/CustomMaterialTable2';

import { Card, Grid, Box, Button, TextField, Tooltip } from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import FileDownloadIcon from '@mui/icons-material/FileDownload';

import { mkConfig, generateCsv, download } from 'export-to-csv';

import dayjs from 'dayjs';

/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////


const Example = () => {
  // 폼 상태 관리
  const [form, setForm] = useState({
    stdt: dayjs().format('YYYY-MM-DD'),
    endt: dayjs().format('YYYY-MM-DD'),
    sensor_name: '',
    sensor_code: '',
    equipment_name: '',
  });

  // 선택된 행
  const [rowSel, setRowSel] = useState({});

  // 데이터 상태 관리
  const [data, setData] = useState([]);
  const [isError, setIsError] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const [data2, setData2] = useState([]);
  const [isError2, setIsError2] = useState(false);
  const [isLoading2, setIsLoading2] = useState(false);

  // 테이블 참조
  const tableRef = useRef();
  const tableRef2 = useRef();

  // 컬럼 정의
  const columns = useMemo(() => ([
    {
      accessorKey: 'equipment_name',
      header: '설비명',
      enableEditing: false,
    },
    {
      accessorKey: 'sensor_name',
      header: '센서명',
      enableEditing: false,
    },
    {
      accessorKey: 'sensor_code',
      header: '센서 코드',
      enableEditing: false,
    },
  ]), []);

  const csvConfig = mkConfig({
    fieldSeparator: ',',
    decimalSeparator: '.',
    useKeysAsHeaders: true,
  });

  const handleExportData = () => {
    const csv = generateCsv(csvConfig)(data);
    download(csvConfig)(csv);
  };

  const handleExportData2 = () => {
    const csv = generateCsv(csvConfig)(data2);
    download(csvConfig)(csv);
  };

  // 테이블 옵션
  const tableOptions = {
    enableRowSelection: true,
    onRowSelection: (selRows) => {
      if (selRows.length > 0) {
        setRowSel(selRows[0]);
        getFetch2(selRows);
      }
    },
    renderTopToolbarCustomActions: () => (
      <Button onClick={handleExportData} startIcon={<FileDownloadIcon />}>
        Export to CSV
      </Button>
    ),
  };

  // 첫 번째 행 자동 선택
  useEffect(() => {
    setTimeout(() => {
      tableRef.current?.tb?.setRowSelection({ [data[0]?.idx]: true });
    }, 0);
  }, [data]);

  /////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

  // 컬럼 정의2
  const columns2 = useMemo(() => ([
    {
      accessorKey: 'insert_dt',
      header: '입력 일자 시간',
      muiTableBodyCellProps: { align: 'center' },
    },
    {
      accessorKey: 'total_active_p',
      header: '순간 전력량',
      muiTableBodyCellProps: { align: 'right' },
    },
    {
      accessorKey: 'accum_energy',
      header: '누적 전력량',
      muiTableBodyCellProps: { align: 'right' },
    },
    {
      accessorKey: 'current_r',
      header: 'R상 전류',
      muiTableBodyCellProps: { align: 'right' },
    },
    {
      accessorKey: 'current_s',
      header: 'S상 전류',
      muiTableBodyCellProps: { align: 'right' },
    },
    {
      accessorKey: 'current_t',
      header: 'T상 전류',
      muiTableBodyCellProps: { align: 'right' },
    },
    {
      accessorKey: 'voltage_rs',
      header: '선간 전압 RS',
      muiTableBodyCellProps: { align: 'right' },
    },
    {
      accessorKey: 'voltage_st',
      header: '선간 전압 ST',
      muiTableBodyCellProps: { align: 'right' },
    },
    {
      accessorKey: 'voltage_tr',
      header: '선간 전압 TR',
      muiTableBodyCellProps: { align: 'right' },
    },
    {
      accessorKey: 'avg_pf',
      header: '평균 역률',
      muiTableBodyCellProps: { align: 'right' },
    },
    {
      accessorKey: 'is_estimated',
      header: '실측/추정 구분',
      muiTableBodyCellProps: { align: 'center' },
    },
  ]), []);

  // 테이블 옵션2
  const tableOptions2 = {
    enableRowSelection: false,
    renderTopToolbarCustomActions: () => (
      <Button onClick={handleExportData2} startIcon={<FileDownloadIcon />}>
        Export to CSV
      </Button>
    ),
  };

  /////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  /////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  /////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////


  // 최초 데이터 로드
  useEffect(() => {
    getFetch();
  }, []);

  // 데이터 조회
  const getFetch = () => {
    setIsLoading(true);

    axiosInstance.post('/api/getEquipSensor', JSON.stringify({
      sensor_code: form.sensor_code,
      sensor_name: form.sensor_name,
      equipment_name: form.equipment_name,
    }))
      .then((res) => {
        setData(res.data);
        setIsError(false);
      })
      .catch((error) => {
        console.error('Error fetching data:', error);
        setIsError(true);
      })
      .finally(() => {
        setIsLoading(false);
      });
  };

  // 데이터 조회2
  const getFetch2 = (selRows) => {
    setIsLoading2(true);

    axiosInstance.post('/m4/getPowerLog', JSON.stringify({
      ...selRows[0],
      fromDate: form.stdt,
      toDate: dayjs(form.endt).add(1, 'day').format('YYYY-MM-DD'),
    }))
      .then((res) => {
        setData2(res.data.map(row => ({
          ...row,
          insert_dt: dayjs(row.insert_dt).format('YYYY-MM-DD HH:mm:ss'),
          current_r: `${parseFloat(row.current_r).toLocaleString()} A`,
          current_s: `${parseFloat(row.current_s).toLocaleString()} A`,
          current_t: `${parseFloat(row.current_t).toLocaleString()} A`,
          voltage_rs: `${parseFloat(row.voltage_rs || 0).toLocaleString()} V`,
          voltage_st: `${parseFloat(row.voltage_st || 0).toLocaleString()} V`,
          voltage_tr: `${parseFloat(row.voltage_tr || 0).toLocaleString()} V`,
          total_active_p: `${parseFloat(row.total_active_p).toLocaleString()} kW`,
          accum_energy: `${parseFloat(row.accum_energy || 0).toLocaleString()} kWh`,
          is_estimated: parseInt(row.is_estimated) === 0 ? '추정' : '실측',
        })));
        setIsError2(false);
      })
      .catch((error) => {
        console.error('Error fetching data:', error);
        setIsError2(true);
      })
      .finally(() => {
        setIsLoading2(false);
      });
  };


  /////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  /////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  /////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////


  return (
    <>
      <Card sx={{ mb: 1, p: 1 }}>
        <form
          style={{
            display: 'flex',
            gap: 16,
            flexWrap: 'wrap',
            alignItems: 'center',
          }}
        >
          <TextField
            size="small"
            label="시작일"
            type='date'
            InputLabelProps={{ shrink: true }}
            value={form.stdt}
            onChange={(e) => setForm({ ...form, stdt: e.target.value })}
            slotProps={{ htmlInput: { maxLength: 100 } }}
          />

          <TextField
            size="small"
            label="종료일"
            type='date'
            InputLabelProps={{ shrink: true }}
            value={form.endt}
            onChange={(e) => setForm({ ...form, endt: e.target.value })}
            slotProps={{ htmlInput: { maxLength: 100 } }}
          />

          <TextField
            size="small"
            label="설비명"
            InputLabelProps={{ shrink: true }}
            value={form.equipment_name}
            onChange={(e) => setForm({ ...form, equipment_name: e.target.value })}
            slotProps={{ htmlInput: { maxLength: 100 } }}
          />

          <TextField
            size="small"
            label="센서명"
            InputLabelProps={{ shrink: true }}
            value={form.sensor_name}
            onChange={(e) => setForm({ ...form, sensor_name: e.target.value })}
            slotProps={{ htmlInput: { maxLength: 100 } }}
          />

          <TextField
            size="small"
            label="센서 ID"
            InputLabelProps={{ shrink: true }}
            value={form.sensor_code}
            onChange={(e) => setForm({ ...form, sensor_code: e.target.value })}
            slotProps={{ htmlInput: { maxLength: 100 } }}
          />

          <Button type="button" variant="contained" color="primary" size="medium" startIcon={<SearchIcon />} onClick={getFetch}>
            조회
          </Button>
        </form>
      </Card>

      <Grid container spacing={1} sx={{ flex: 1, minHeight: 0 }}>

        <Grid
          size={{ xs: 12, lg: 4 }}
          sx={{
            height: { lg: '100%', xs: '50vh' },
            display: 'flex',
            flexDirection: 'column',
            minHeight: 0,
          }}
        >
          <Card sx={{ height: '100%', padding: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
            <Box sx={{ flex: 1, minHeight: 0 }}>
              <Cmt2
                title={'센서 목록'}
                ref={tableRef}
                columns={columns}
                rows={data}
                error={isError}
                loading={isLoading}
                multiSelect={false}
                tableOptions={tableOptions}
              />
            </Box>
          </Card>
        </Grid>

        <Grid
          size={{ xs: 12, lg: 8 }}
          sx={{
            height: { lg: '100%', xs: '50vh' },
            display: 'flex',
            flexDirection: 'column',
            minHeight: 0,
          }}
        >
          <Card sx={{ height: '100%', padding: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
            <Box sx={{ flex: 1, minHeight: 0 }}>
              <Cmt2
                title={'센서 측정 이력'}
                ref={tableRef2}
                columns={columns2}
                rows={data2}
                error={isError2}
                loading={isLoading2}
                multiSelect={false}
                tableOptions={tableOptions2}
              />
            </Box>
          </Card>
        </Grid>

      </Grid>
    </>
  );
};

export default Example;
