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


// 자재 관리
const Example = () => {
  // 폼 상태 관리
  const [form, setForm] = useState({
    raw_no: '', raw_name: ''
  })
  // 추가 폼 ref (모달 open 시 JSX 스냅샷으로 고정되므로 state 대신 ref 사용)
  const addFormRef = useRef({
    raw_no: '', raw_name: '', raw_type: '', quality_std: '',
    raw_spec: '', raw_unit: '', supplier_idx: '',
    storage_condition: '', storage_temp: '', origin: '', hazmat_yn: '',
  })

  // 데이터 상태 관리
  const [data, setData] = useState([])
  const [isError, setIsError] = useState(false)
  const [isLoading, setIsLoading] = useState(false)

  // select 박스 옵션
  const [selectOptions, setSelectOptions] = useState({});

  // 테이블 참조
  const tableRef = useRef()
  // 모달 참조
  const modalRef = useRef()

  // 컬럼 정의
  const columns = useMemo(() => ([
    {
      accessorKey: 'raw_no',
      header: '자재번호',
      enableEditing: (table) => !table.original.idx,
      muiEditTextFieldProps: {
        required: true,
        slotProps: { htmlInput: { maxLength: 50 } }
      },
    },
    {
      accessorKey: 'raw_name',
      header: '자재명',
      enableEditing: true,
      size: 200,
      muiEditTextFieldProps: {
        required: true,
        slotProps: { htmlInput: { maxLength: 50 } }
      },
    },
    {
      accessorKey: 'raw_type',
      header: '자재유형',
      enableEditing: true,
      editVariant: 'select',
      editSelectOptions: selectOptions.cd006?.filter(o => o.use_yn === 'Y'),
      filterVariant: 'autocomplete',
      filterSelectOptions: selectOptions.cd006,
      muiEditTextFieldProps: {
        required: true,
        slotProps: { htmlInput: { maxLength: 50 } }
      },
      muiTableBodyCellProps: {
        align: 'center',
      },
    },
    // 원자재는 공정서 기준이 중요
    // 이 원자재가 어떤 기준을 만족해야 하는가를 정의
    {
      accessorKey: 'quality_std',
      header: '품질기준',
      enableEditing: true,
      editVariant: 'select',
      editSelectOptions: selectOptions.cd008?.filter(o => o.use_yn === 'Y'),
      filterVariant: 'autocomplete',
      filterSelectOptions: selectOptions.cd008,
      muiEditTextFieldProps: {
        required: true,
        slotProps: { htmlInput: { maxLength: 50 } }
      },
    },
    // 같은 원자재라도 포장 크기나 치수가 다르면 다른 자재로 관리해야 함
    // 규격이 없으면 "25kg짜리 포대"랑 "1kg짜리 소포장"을 구분 못 함
    {
      accessorKey: 'raw_spec',
      header: '규격',
      enableEditing: true,
      muiEditTextFieldProps: {
        required: true,
        slotProps: { htmlInput: { maxLength: 50 } }
      },
    },
    // 원자재를 얼마나 썼는지, 얼마나 남았는지 세는 기준
    // 단위가 없으면 재고를 뭘로 세는지 기준이 없기 때문에 필요
    {
      accessorKey: 'raw_unit',
      header: '단위',
      enableEditing: true,
      editVariant: 'select',
      editSelectOptions: selectOptions.cd007?.filter(o => o.use_yn === 'Y'),
      filterVariant: 'autocomplete',
      filterSelectOptions: selectOptions.cd007,
      muiEditTextFieldProps: {
        required: true,
        slotProps: { htmlInput: { maxLength: 50 } }
      },
    },
    // 같은 원자재를 여러 거래처에서 납품받을 수 있음
    {
      accessorKey: 'supplier_name',
      header: '공급업체',
      enableEditing: true,
      editVariant: 'select',
      editSelectOptions: selectOptions.suppliers,
      muiEditTextFieldProps: {
        required: true,
        slotProps: { htmlInput: { maxLength: 50 } }
      },
    },
    {
      accessorKey: 'storage_condition',
      header: '보관조건',
      enableEditing: true,
      editVariant: 'select',
      editSelectOptions: selectOptions.cd005?.filter(o => o.use_yn === 'Y'),
      filterVariant: 'autocomplete',
      filterSelectOptions: selectOptions.cd005,
      muiEditTextFieldProps: {
        required: true,
        slotProps: { htmlInput: { maxLength: 50 } }
      },
      muiTableBodyCellProps: {
        align: 'center',
      },
    },
    {
      accessorKey: 'storage_temp',
      header: '보관온도',
      enableEditing: true,
      muiEditTextFieldProps: {
        required: true,
        slotProps: { htmlInput: { maxLength: 50 } }
      },
    },
    // 원산지는 허가/품질 관리에 필요
    {
      accessorKey: 'origin',
      header: '원산지',
      enableEditing: true,
      editVariant: 'select',
      editSelectOptions: selectOptions.cd009?.filter(o => o.use_yn === 'Y'),
      filterVariant: 'autocomplete',
      filterSelectOptions: selectOptions.cd009,
      muiEditTextFieldProps: {
        required: true,
        slotProps: { htmlInput: { maxLength: 50 } }
      },
    },
    {
      accessorKey: 'hazmat_yn',
      header: '위험물 여부',
      enableEditing: true,
      editVariant: 'select',
      editSelectOptions: selectOptions.cd012?.filter(o => o.use_yn === 'Y'),
      filterVariant: 'autocomplete',
      filterSelectOptions: selectOptions.cd012,
      muiEditTextFieldProps: {
        required: true,
        slotProps: { htmlInput: { maxLength: 50 } }
      },
      muiTableBodyCellProps: {
        align: 'center',
      },
    },
    {
      accessorKey: 'created_by',
      header: '생성자',
      enableEditing: false,
    },
    {
      accessorKey: 'created_at',
      header: '생성일',
      enableEditing: false,
      muiTableBodyCellProps: {
        align: 'center',
      },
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
      muiTableBodyCellProps: {
        align: 'center',
      },
    },
  ]), [selectOptions])

  // selectOptions에서 value(code_name)로 code를 찾아 치환하는 헬퍼
  const resolveCode = (key, val) => {
    const opt = selectOptions[key]?.find(o => o.value === val);
    return opt ? opt.code : val;
  };

  // 테이블 옵션 정의
  const tableOptions = {
    onEditingRowSave: (t) => {
      const payload = { ...t.row.original, ...t.values }
      payload.storage_condition = resolveCode('cd005', payload.storage_condition);
      payload.raw_type = resolveCode('cd006', payload.raw_type);
      payload.raw_unit = resolveCode('cd007', payload.raw_unit);
      payload.quality_std = resolveCode('cd008', payload.quality_std);
      payload.origin = resolveCode('cd009', payload.origin);
      payload.hazmat_yn = resolveCode('cd012', payload.hazmat_yn);
      payload.supplier_idx = resolveCode('suppliers', payload.supplier_name);
      setFetch(payload, t)
    },
    enableEditing: true,
    editDisplayMode: 'row',
    enableRowActions: true,
    renderRowActions: (t) => (
      <Box sx={{ display: 'flex' }}>
        <Tooltip title="수정">
          <IconButton onClick={() => {
            t.table.setEditingRow(t.row)
          }}>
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
                const payload = t.row.original
                delFetch(payload)
              },
            })
          }}>
            <DeleteIcon />
          </IconButton>
        </Tooltip>
      </Box>
    ),
    renderTopToolbarCustomActions: () => (
      <Button
        onClick={handleExportData}
        startIcon={<FileDownloadIcon />}
      >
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
    // 모달 열 때마다 초기화
    addFormRef.current = {
      raw_no: '', raw_name: '', raw_type: '', quality_std: '',
      raw_spec: '', raw_unit: '', supplier_idx: '',
      storage_condition: '', storage_temp: '', origin: '', hazmat_yn: '',
    };

    modalRef.current.open({
      title: '자재 추가',
      content: (
        <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', paddingTop: 1, gap: 2 }}>
          <TextField
            size="small"
            label="자재번호"
            defaultValue=""
            inputProps={{ maxLength: 50 }}
            InputLabelProps={{ shrink: true }}
            onChange={e => { addFormRef.current.raw_no = e.target.value }}
          />
          <FormControl size="small">
            <InputLabel shrink>품질기준</InputLabel>
            <Select
              label="품질기준"
              defaultValue=""
              displayEmpty
              onChange={e => { addFormRef.current.quality_std = e.target.value }}
            >
              <MenuItem value={''} sx={{ display: 'none' }}>-- 선택 --</MenuItem>
              {selectOptions.cd008?.filter(o => o.use_yn === 'Y').map(o => <MenuItem key={o.code} value={o.code}>{o.value}</MenuItem>)}
            </Select>
          </FormControl>
          <TextField
            size="small"
            label="자재명"
            defaultValue=""
            inputProps={{ maxLength: 50 }}
            InputLabelProps={{ shrink: true }}
            onChange={e => { addFormRef.current.raw_name = e.target.value }}
            sx={{ gridColumn: 'span 2' }}
          />
          <FormControl size="small">
            <InputLabel shrink>자재유형</InputLabel>
            <Select
              label="자재유형"
              defaultValue=""
              displayEmpty
              onChange={e => { addFormRef.current.raw_type = e.target.value }}
            >
              <MenuItem value={''} sx={{ display: 'none' }}>-- 선택 --</MenuItem>
              {selectOptions.cd006?.filter(o => o.use_yn === 'Y').map(o => <MenuItem key={o.code} value={o.code}>{o.value}</MenuItem>)}
            </Select>
          </FormControl>
          <FormControl size="small">
            <InputLabel shrink>단위</InputLabel>
            <Select
              label="단위"
              defaultValue=""
              displayEmpty
              onChange={e => { addFormRef.current.raw_unit = e.target.value }}
            >
              <MenuItem value={''} sx={{ display: 'none' }}>-- 선택 --</MenuItem>
              {selectOptions.cd007?.filter(o => o.use_yn === 'Y').map(o => <MenuItem key={o.code} value={o.code}>{o.value}</MenuItem>)}
            </Select>
          </FormControl>
          <TextField
            size="small"
            label="규격"
            defaultValue=""
            inputProps={{ maxLength: 50 }}
            InputLabelProps={{ shrink: true }}
            onChange={e => { addFormRef.current.raw_spec = e.target.value }}
          />
          <TextField
            size="small"
            label="보관온도"
            defaultValue=""
            inputProps={{ maxLength: 50 }}
            InputLabelProps={{ shrink: true }}
            onChange={e => { addFormRef.current.storage_temp = e.target.value }}
          />
          <FormControl size="small">
            <InputLabel shrink>공급업체</InputLabel>
            <Select
              label="공급업체"
              defaultValue=""
              displayEmpty
              onChange={e => { addFormRef.current.supplier_idx = e.target.value }}
            >
              <MenuItem value={''} sx={{ display: 'none' }}>-- 선택 --</MenuItem>
              {selectOptions.suppliers.map(o => <MenuItem key={o.code} value={o.code}>{o.value}</MenuItem>)}
            </Select>
          </FormControl>
          <FormControl size="small">
            <InputLabel shrink>보관조건</InputLabel>
            <Select
              label="보관조건"
              defaultValue=""
              displayEmpty
              onChange={e => { addFormRef.current.storage_condition = e.target.value }}
            >
              <MenuItem value={''} sx={{ display: 'none' }}>-- 선택 --</MenuItem>
              {selectOptions.cd005?.filter(o => o.use_yn === 'Y').map(o => <MenuItem key={o.code} value={o.code}>{o.value}</MenuItem>)}
            </Select>
          </FormControl>
          <FormControl size="small">
            <InputLabel shrink>원산지</InputLabel>
            <Select
              label="원산지"
              defaultValue=""
              displayEmpty
              onChange={e => { addFormRef.current.origin = e.target.value }}
            >
              <MenuItem value={''} sx={{ display: 'none' }}>-- 선택 --</MenuItem>
              {selectOptions.cd009?.filter(o => o.use_yn === 'Y').map(o => <MenuItem key={o.code} value={o.code}>{o.value}</MenuItem>)}
            </Select>
          </FormControl>
          <FormControl size="small">
            <InputLabel shrink>위험물 여부</InputLabel>
            <Select
              label="위험물 여부"
              defaultValue=""
              displayEmpty
              onChange={e => { addFormRef.current.hazmat_yn = e.target.value }}
            >
              <MenuItem value={''} sx={{ display: 'none' }}>-- 선택 --</MenuItem>
              {selectOptions.cd012?.filter(o => o.use_yn === 'Y').map(o => <MenuItem key={o.code} value={o.code}>{o.value}</MenuItem>)}
            </Select>
          </FormControl>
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

  const handleExportRows = () => {
    const rowData = rows.map((row) => row.original);
    const csv = generateCsv(csvConfig)(rowData);
    download(csvConfig)(csv);
  };

  const handleExportData = () => {
    const csv = generateCsv(csvConfig)(data);
    download(csvConfig)(csv);
  };


  /////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  /////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  /////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////


  // 최초 데이터 로드
  useEffect(() => {
    const payload = {
      code: ['cd005', 'cd006', 'cd007', 'cd008', 'cd009', 'cd012'],
      type: ['suppliers']
    };

    axiosInstance.post('api/getDropdown', JSON.stringify(payload))
      .then((res) => {
        const opt1 = res.data.common?.cd005?.map(item => ({
          value: item.code_name,
          label: item.code_name,
          code: item.code,
          use_yn: item.use_yn,
        })) ?? [];

        const opt2 = res.data.common?.cd006?.map(item => ({
          value: item.code_name,
          label: item.code_name,
          code: item.code,
          use_yn: item.use_yn,
        })) ?? [];

        const opt3 = res.data.common?.cd007?.map(item => ({
          value: item.code_name,
          label: item.code_name,
          code: item.code,
          use_yn: item.use_yn,
        })) ?? [];

        const opt4 = res.data.common?.cd008?.map(item => ({
          value: item.code_name,
          label: item.code_name,
          code: item.code,
          use_yn: item.use_yn,
        })) ?? [];

        const opt5 = res.data.common?.cd009?.map(item => ({
          value: item.code_name,
          label: item.code_name,
          code: item.code,
          use_yn: item.use_yn,
        })) ?? [];

        const opt6 = res.data.common?.cd012?.map(item => ({
          value: item.code_name,
          label: item.code_name,
          code: item.code,
          use_yn: item.use_yn,
        })) ?? [];

        const opt7 = res.data.suppliers.map(item => ({
          value: item.supplier_name,
          label: item.supplier_name,
          code: String(item.idx),
        })) ?? [];

        setSelectOptions({
          cd005: opt1,
          cd006: opt2,
          cd007: opt3,
          cd008: opt4,
          cd009: opt5,
          cd012: opt6,
          suppliers: opt7,
        });
        getFetch({
          cd005: opt1,
          cd006: opt2,
          cd007: opt3,
          cd008: opt4,
          cd009: opt5,
          cd012: opt6,
          suppliers: opt7,
        });
      })
      .catch((error) => {
        console.error('Error fetching data:', error);
      });
  }, [])

  // 데이터 조회
  const getFetch = (allOpts = selectOptions) => {
    setIsLoading(true);

    axiosInstance.post(
      `/api/get103`,
      JSON.stringify(form)
    )
      .then((res) => {
        const mapped = res.data.map(row => ({
          ...row,
          storage_condition: allOpts.cd005?.find(o => o.code === row.storage_condition)?.label ?? row.storage_condition,
          raw_type: allOpts.cd006?.find(o => o.code === row.raw_type)?.label ?? row.raw_type,
          raw_unit: allOpts.cd007?.find(o => o.code === row.raw_unit)?.label ?? row.raw_unit,
          quality_std: allOpts.cd008?.find(o => o.code === row.quality_std)?.label ?? row.quality_std,
          origin: allOpts.cd009?.find(o => o.code === row.origin)?.label ?? row.origin,
          hazmat_yn: allOpts.cd012?.find(o => o.code === row.hazmat_yn)?.label ?? row.hazmat_yn,
          supplier_name: allOpts.suppliers?.find(o => o.code === row.supplier_idx)?.label ?? row.supplier_name,
        }));
        setData(mapped);
        setIsError(false);
      })
      .catch((error) => {
        console.error('Error fetching data:', error);
        setIsError(true);
      })
      .finally(() => {
        setIsLoading(false)

      });
  }

  // 데이터 추가
  const addFetch = (payload) => {
    axiosInstance.post(
      `/api/add103`,
      JSON.stringify(payload)
    )
      .then((res) => {
        getFetch()
      })
      .catch((error) => {
        console.error('Error fetching data:', error);
      })
      .finally(() => {

      });
  }

  // 데이터 수정
  const setFetch = (payload, t) => {
    axiosInstance.post(
      `/api/set103`,
      JSON.stringify(payload)
    )
      .then((res) => {
        t.table.setEditingRow(null)
        getFetch()
      })
      .catch((error) => {
        console.error('Error fetching data:', error);
      })
      .finally(() => {

      });
  }

  // 데이터 삭제
  const delFetch = (payload) => {
    axiosInstance.post(
      `/api/del103`,
      JSON.stringify(payload)
    )
      .then((res) => {
        getFetch()
      })
      .catch((error) => {
        console.error('Error fetching data:', error);
      })
      .finally(() => {

      });
  }


  // 렌더링
  return (
    <>
      <Modal ref={modalRef} />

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
            label="자재번호"
            InputLabelProps={{ shrink: true }}
            value={form.raw_no}
            onChange={e => setForm({ ...form, raw_no: e.target.value })}
            slotProps={{
              htmlInput: { maxLength: 50 }
            }}
          />

          <TextField
            size="small"
            label="자재명"
            InputLabelProps={{ shrink: true }}
            type="text"
            value={form.raw_name}
            onChange={(event) =>
              setForm({ ...form, raw_name: event.target.value })
            }
            slotProps={{
              htmlInput: { maxLength: 50 }
            }}
          />


          <Button type="button" variant="contained" color="primary" size="medium" startIcon={<SearchIcon />} onClick={() => getFetch()}>
            조회
          </Button>



        </form>

      </Card>

      <Grid container spacing={1} sx={{ flex: 1, minHeight: 0 }}>

        <Grid
          size={{ xs: 12, lg: 12 }}
          sx={{
            height: {
              lg: '100%',
              xs: '50vh', // sm에서 auto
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
