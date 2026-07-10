import { useState, useEffect, useMemo, useRef } from 'react'
import { axiosInstance } from '../../utils/Axios';

import Cmt2 from '../../components/CustomMaterialTable2';
import Modal from '../../components/Modal';

import { Card, Grid, Box, Button, IconButton, Tooltip, FormControl, TextField, Select, MenuItem, InputLabel } from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import FileDownloadIcon from '@mui/icons-material/FileDownload';

import { mkConfig, generateCsv, download } from 'export-to-csv';

/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////


// 설비 정비 관리
const Example = () => {
  // 폼 상태 관리
  const [form, setForm] = useState({ equipment_name: '', completed_datetime: '', failure_datetime: '' })
  // 추가 폼 ref (모달 open 시 JSX 스냅샷으로 고정되므로 state 대신 ref 사용)
  const addFormRef = useRef({
    equipment_code: '', maintenance_code: '', completed_datetime: '', failure_datetime: '',
    maintenance_type: '', work_result: '', event_trigger: '',
    // note: '',
  })

  // 데이터 상태 관리
  const [data, setData] = useState([])
  const [isError, setIsError] = useState(false)
  const [isLoading, setIsLoading] = useState(false)

  // select 박스 옵션
  const [selectOptions, setSelectOptions] = useState({})

  // 테이블 참조
  const tableRef = useRef()
  // 모달 참조
  const modalRef = useRef()

  // 컬럼 정의
  const columns = useMemo(() => ([
    {
      accessorKey: 'maintenance_code',
      header: '정비 코드',
      enableEditing: true,
      muiEditTextFieldProps: {
        required: true,
        slotProps: { htmlInput: { maxLength: 50 } }
      },
    },
    {
      accessorKey: 'equipment_name',
      header: '설비명',
      enableEditing: true,
      editVariant: 'select',
      editSelectOptions: selectOptions.equips,
      filterVariant: 'autocomplete',
      filterSelectOptions: selectOptions.equips,
      muiEditTextFieldProps: { required: true },
    },
    {
      accessorKey: 'failure_datetime',
      header: '고장 발생일시',
      enableEditing: true,
      muiEditTextFieldProps: {
        type: 'date',
        slotProps: { htmlInput: { type: 'date' } },
      },
      muiTableBodyCellProps: { align: 'center' },
    },
    {
      accessorKey: 'completed_datetime',
      header: '정비 완료일시',
      enableEditing: true,
      muiEditTextFieldProps: {
        type: 'date',
        slotProps: { htmlInput: { type: 'date' } },
      },
      muiTableBodyCellProps: { align: 'center' },
    },
    {
      accessorKey: 'maintenance_type',
      header: '보전 유형',
      enableEditing: true,
      editVariant: 'select',
      editSelectOptions: selectOptions.cd018?.filter(o => o.use_yn === 'Y'),
      filterVariant: 'autocomplete',
      filterSelectOptions: selectOptions.cd018,
      muiTableBodyCellProps: { align: 'center' },
    },
    {
      accessorKey: 'work_result',
      header: '작업 결과',
      enableEditing: true,
      editVariant: 'select',
      editSelectOptions: selectOptions.cd019?.filter(o => o.use_yn === 'Y'),
      filterVariant: 'autocomplete',
      filterSelectOptions: selectOptions.cd019,
      muiTableBodyCellProps: { align: 'center' },
    },
    {
      accessorKey: 'event_trigger',
      header: '발생 원인',
      enableEditing: true,
      size: 220,
      muiEditTextFieldProps: {
        slotProps: { htmlInput: { maxLength: 200 } }
      },
    },
    // {
    //   accessorKey: 'note',
    //   header: '비고',
    //   enableEditing: true,
    //   size: 250,
    //   muiEditTextFieldProps: {
    //     slotProps: { htmlInput: { maxLength: 200 } }
    //   },
    // },
    {
      accessorKey: 'created_by',
      header: '생성자',
      enableEditing: false,
    },
    {
      accessorKey: 'created_at',
      header: '생성일',
      enableEditing: false,
      muiTableBodyCellProps: { align: 'center' },
    },
    {
      accessorKey: 'updated_by',
      header: '수정자',
      enableEditing: false,
    },
    {
      accessorKey: 'updated_at',
      header: '수정일',
      enableEditing: false,
      muiTableBodyCellProps: { align: 'center' },
    },
  ]), [selectOptions])

  // selectOptions에서 value(label)로 code를 찾아 치환하는 헬퍼
  const resolveCode = (key, val) => {
    const opt = selectOptions[key]?.find(o => o.value === val);
    return opt ? opt.code : val;
  };

  // 테이블 옵션 정의
  const tableOptions = {
    onEditingRowSave: (t) => {
      const payload = { ...t.row.original, ...t.values }
      payload.equipment_code = resolveCode('equips', payload.equipment_name);
      payload.maintenance_type = resolveCode('cd018', payload.maintenance_type);
      payload.work_result = resolveCode('cd019', payload.work_result);
      setFetch(payload, t)
    },
    enableEditing: true,
    editDisplayMode: 'row',
    enableRowActions: true,
    renderRowActions: (t) => (
      <Box sx={{ display: 'flex' }}>
        <Tooltip title="수정">
          <IconButton onClick={() => t.table.setEditingRow(t.row)}>
            <EditIcon />
          </IconButton>
        </Tooltip>
        <Tooltip title="삭제">
          <IconButton color="error" onClick={() => {
            modalRef.current.open({
              message: '삭제 후 해당 항목을 사용 중인 곳에서 변경이 불가능합니다. 삭제하시겠습니까?',
              cancelText: '취소',
              confirmText: '삭제',
              confirmColor: 'error',
              onConfirm: () => {
                modalRef.current.close();
                delFetch(t.row.original)
              },
            })
          }}>
            <DeleteIcon />
          </IconButton>
        </Tooltip>
      </Box>
    ),
    renderTopToolbarCustomActions: () => (
      <Button onClick={handleExportData} startIcon={<FileDownloadIcon />}>
        Export to CSV
      </Button>
    ),
    renderBottomToolbarCustomActions: () => (
      <Button type="button" variant="contained" color="success" size="medium" startIcon={<AddIcon />} onClick={addHandler}>
        추가
      </Button>
    ),
  }

  /////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  /////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  /////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////


  // 추가 클릭 이벤트
  const addHandler = () => {
    addFormRef.current = {
      equipment_code: '', maintenance_code: '', completed_datetime: '', failure_datetime: '',
      maintenance_type: '', work_result: '', event_trigger: '',
      // note: '',
    };

    modalRef.current.open({
      title: '정비 추가',
      content: (
        <Box sx={{ display: 'flex', paddingTop: 1, flexDirection: 'column', gap: 2 }}>
          <TextField
            size="small"
            label="정비 코드"
            defaultValue=""
            inputProps={{ maxLength: 50 }}
            InputLabelProps={{ shrink: true }}
            onChange={e => { addFormRef.current.maintenance_code = e.target.value }}
          />
          <TextField
            size="small"
            label="완료일"
            type="date"
            defaultValue=""
            InputLabelProps={{ shrink: true }}
            onChange={e => { addFormRef.current.completed_datetime = e.target.value }}
          />
          <TextField
            size="small"
            label="고장 발생일시"
            type="date"
            defaultValue=""
            InputLabelProps={{ shrink: true }}
            onChange={e => { addFormRef.current.failure_datetime = e.target.value }}
          />
          <FormControl size="small">
            <InputLabel shrink>설비명</InputLabel>
            <Select
              label="설비명"
              defaultValue=""
              displayEmpty
              onChange={e => { addFormRef.current.equipment_code = e.target.value }}
            >
              <MenuItem value={''} sx={{ display: 'none' }}>-- 선택 --</MenuItem>
              {selectOptions.equips?.map(o => <MenuItem key={o.code} value={o.code}>{o.value}</MenuItem>)}
            </Select>
          </FormControl>
          <FormControl size="small">
            <InputLabel shrink>작업 결과</InputLabel>
            <Select
              label="작업 결과"
              defaultValue=""
              displayEmpty
              onChange={e => { addFormRef.current.work_result = e.target.value }}
            >
              <MenuItem value={''} sx={{ display: 'none' }}>-- 선택 --</MenuItem>
              {selectOptions.cd019?.filter(o => o.use_yn === 'Y').map(o => <MenuItem key={o.code} value={o.code}>{o.value}</MenuItem>)}
            </Select>
          </FormControl>
          <FormControl size="small">
            <InputLabel shrink>보전 유형</InputLabel>
            <Select
              label="보전 유형"
              defaultValue=""
              displayEmpty
              onChange={e => { addFormRef.current.maintenance_type = e.target.value }}
            >
              <MenuItem value={''} sx={{ display: 'none' }}>-- 선택 --</MenuItem>
              {selectOptions.cd018?.filter(o => o.use_yn === 'Y').map(o => <MenuItem key={o.code} value={o.code}>{o.value}</MenuItem>)}
            </Select>
          </FormControl>
          <TextField
            size="small"
            label="발생 원인"
            defaultValue=""
            inputProps={{ maxLength: 200 }}
            InputLabelProps={{ shrink: true }}
            onChange={e => { addFormRef.current.event_trigger = e.target.value }}
          />
          {/* <TextField
            size="small"
            label="비고"
            defaultValue=""
            inputProps={{ maxLength: 200 }}
            InputLabelProps={{ shrink: true }}
            onChange={e => { addFormRef.current.note = e.target.value }}
            sx={{ gridColumn: 'span 2' }}
          /> */}
        </Box>
      ),
      confirmText: '추가',
      onConfirm: () => {
        modalRef.current.close();
        addFetch({ ...addFormRef.current });
      },
      cancelText: '취소',
    })
  }

  const csvConfig = mkConfig({
    fieldSeparator: ',',
    decimalSeparator: '.',
    useKeysAsHeaders: true,
  });

  const handleExportData = () => {
    const csv = generateCsv(csvConfig)(data);
    download(csvConfig)(csv);
  };


  /////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  /////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  /////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////


  // 최초 데이터 로드
  useEffect(() => {
    const payload = { type: 'equips', code: ['cd018', 'cd019'] };

    axiosInstance.post('api/getDropdown', JSON.stringify(payload))
      .then((res) => {
        const equipOpts = res.data.equips?.map(item => ({
          value: item.equipment_name,
          label: item.equipment_name,
          code: item.equipment_code,
        })) ?? [];

        const cd018Opts = res.data.common?.cd018?.map(item => ({
          value: item.code_name,
          label: item.code_name,
          code: item.code,
          use_yn: item.use_yn,
        })) ?? [];

        const cd019Opts = res.data.common?.cd019?.map(item => ({
          value: item.code_name,
          label: item.code_name,
          code: item.code,
          use_yn: item.use_yn,
        })) ?? [];

        setSelectOptions({ equips: equipOpts, cd018: cd018Opts, cd019: cd019Opts });
        getFetch({ equips: equipOpts, cd018: cd018Opts, cd019: cd019Opts });
      })
      .catch((error) => {
        console.error('Error fetching data:', error);
      });
  }, [])

  // 데이터 조회
  const getFetch = (allOpts = selectOptions) => {
    setIsLoading(true);

    axiosInstance.post(
      '/m4/getEquipmentMaintenance',
      JSON.stringify(form)
    )
      .then((res) => {
        const mapped = res.data.map(row => ({
          ...row,
          maintenance_type: allOpts.cd018?.find(o => o.code === row.maintenance_type)?.label ?? row.maintenance_type,
          work_result: allOpts.cd019?.find(o => o.code === row.work_result)?.label ?? row.work_result,
        }));
        setData(mapped);
        setIsError(false);
      })
      .catch((error) => {
        console.error('Error fetching data:', error);
        setIsError(true);
      })
      .finally(() => {
        setIsLoading(false);
      });
  }

  // 데이터 추가
  const addFetch = (payload) => {
    axiosInstance.post(
      '/m4/addEquipmentMaintenance',
      JSON.stringify(payload)
    )
      .then(() => getFetch())
      .catch((error) => console.error('Error fetching data:', error));
  }

  // 데이터 수정
  const setFetch = (payload, t) => {
    axiosInstance.post(
      '/m4/updEquipmentMaintenance',
      JSON.stringify(payload)
    )
      .then(() => {
        t.table.setEditingRow(null);
        getFetch();
      })
      .catch((error) => console.error('Error fetching data:', error));
  }

  // 데이터 삭제
  const delFetch = (payload) => {
    axiosInstance.post(
      '/m4/delEquipmentMaintenance',
      JSON.stringify(payload)
    )
      .then(() => getFetch())
      .catch((error) => console.error('Error fetching data:', error));
  }


  // 렌더링
  return (
    <>
      <Modal ref={modalRef} />

      <Card sx={{ mb: 1, p: 1 }}>
        <div
          style={{
            display: 'flex',
            gap: 16,
            flexWrap: 'wrap',
            alignItems: 'center',
          }}
        >
          <TextField
            size="small"
            label="설비명"
            type="text"
            InputLabelProps={{ shrink: true }}
            value={form.equipment_name}
            onChange={e => setForm({ ...form, equipment_name: e.target.value })}
          />

          <TextField
            size="small"
            label="고장 발생일시"
            type="date"
            InputLabelProps={{ shrink: true }}
            value={form.failure_datetime}
            onChange={e => setForm({ ...form, failure_datetime: e.target.value })}
          />

          <TextField
            size="small"
            label="정비 완료일시"
            type="date"
            InputLabelProps={{ shrink: true }}
            value={form.completed_datetime}
            onChange={e => setForm({ ...form, completed_datetime: e.target.value })}
          />

          <Button type="button" variant="contained" color="primary" size="medium" startIcon={<SearchIcon />} onClick={() => getFetch()}>
            조회
          </Button>
        </div>
      </Card>

      <Grid container spacing={1} sx={{ flex: 1, minHeight: 0 }}>
        <Grid
          size={{ xs: 12, lg: 12 }}
          sx={{
            height: {
              lg: '100%',
              xs: '50vh',
            },
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <Card sx={{ height: '100%', padding: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
            <Box sx={{ flex: 1, minHeight: 0 }}>
              <Cmt2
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
      </Grid>
    </>
  )
}

export default Example;
