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


// 제품 관리
const Example = () => {
  // 폼 상태 관리
  const [form, setForm] = useState({
    item_no: '', item_name: '',
  })
  // 추가 폼 ref (모달 open 시 JSX 스냅샷으로 고정되므로 state 대신 ref 사용)
  const addFormRef = useRef({
    item_no: '', item_name: '', approval_no: '', item_type: '',
    item_spec: '', item_dosage: '', storage_condition: '',
    storage_temp: '', shelf_life: '',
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
      accessorKey: 'item_no',
      header: '제품번호',
      enableEditing: (table) => !table.original.idx,
      muiEditTextFieldProps: {
        required: true,
        slotProps: { htmlInput: { maxLength: 50 } }
      },
    },
    {
      accessorKey: 'item_name',
      header: '제품명',
      enableEditing: true,
      size: 200,
      muiEditTextFieldProps: {
        required: true,
        slotProps: { htmlInput: { maxLength: 50 } }
      },
    },
    {
      accessorKey: 'approval_no',
      header: '품목허가번호',
      enableEditing: true,
      muiEditTextFieldProps: {
        required: true,
        slotProps: { htmlInput: { maxLength: 50 } }
      },
      muiTableHeadCellProps: { title: '품목 허가번호' },
    },
    {
      accessorKey: 'item_type',
      header: '제품유형',
      enableEditing: true,
      editVariant: 'select',
      editSelectOptions: selectOptions.cd004?.filter(o => o.use_yn === 'Y'),
      filterVariant: 'autocomplete',
      filterSelectOptions: selectOptions.cd004,
      muiEditTextFieldProps: {
        required: true,
        slotProps: { htmlInput: { maxLength: 50 } }
      },
      muiTableBodyCellProps: {
        align: 'center',
      },
    },
    // 같은 용량이라도 농도/함량이 다르면 다른 제품
    // (예: 100mL짜리 시럽이라도 100mg/mL과 200mg/mL은 다른 제품)
    {
      accessorKey: 'item_spec',
      header: '규격',
      enableEditing: true,
      muiEditTextFieldProps: {
        required: true,
        slotProps: { htmlInput: { maxLength: 50 } }
      },
    },
    // 50ml짜리 빨간약이랑 100ml짜리 빨간약은 다른 제품이므로
    // 용량이 없으면 같은 제품명이 두 개 있을 때 구분이 안 됨
    {
      accessorKey: 'item_dosage',
      header: '용량',
      enableEditing: true,
      muiEditTextFieldProps: {
        required: true,
        slotProps: { htmlInput: { maxLength: 50 } }
      },
    },
    // 제품마다 "냉장", "실온", "차광" 등 보관 방법이 다름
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
    // 제품 생산 완료 시 "생산일 + 유효기간 = 유통기한" 자동 계산으로 
    // 유통기한 계산 실수 가능성을 없앰
    {
      accessorKey: 'shelf_life',
      header: '유효기간(개월)',
      enableEditing: true,
      // 숫자는 min, max
      muiEditTextFieldProps: {
        required: true,
        type: 'number',
        slotProps: { htmlInput: { min: 0, max: 10000 } },
        // 키보드 입력 min, max 초과, 미만 감지용
        onChange: (e) => {
          const value = parseInt(e.target.value);
          if (value < 0) e.target.value = 0;
          if (value > 10000) e.target.value = 10000;
        }
      },
      muiTableBodyCellProps: {
        align: 'right',
      },
      muiTableHeadCellProps: { title: '유효기간(개월)' },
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
      payload.item_type = resolveCode('cd004', payload.item_type);
      payload.storage_condition = resolveCode('cd005', payload.storage_condition);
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
      item_no: '', item_name: '', approval_no: '', item_type: '',
      item_spec: '', item_dosage: '', storage_condition: '',
      storage_temp: '', shelf_life: '',
    };

    modalRef.current.open({
      title: '제품 추가',
      content: (
        <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', paddingTop: 1, gap: 2 }}>
          <TextField
            size="small"
            label="제품번호"
            defaultValue=""
            inputProps={{ maxLength: 50 }}
            InputLabelProps={{ shrink: true }}
            onChange={e => { addFormRef.current.item_no = e.target.value }}
          />
          <TextField
            size="small"
            label="품목허가번호"
            defaultValue=""
            inputProps={{ maxLength: 50 }}
            InputLabelProps={{ shrink: true }}
            onChange={e => { addFormRef.current.approval_no = e.target.value }}
          />
          <TextField
            size="small"
            label="제품명"
            defaultValue=""
            inputProps={{ maxLength: 50 }}
            InputLabelProps={{ shrink: true }}
            onChange={e => { addFormRef.current.item_name = e.target.value }}
            sx={{ gridColumn: 'span 2' }}
          />
          <FormControl size="small">
            <InputLabel shrink>제품유형</InputLabel>
            <Select
              label="제품유형"
              defaultValue=""
              displayEmpty
              onChange={e => { addFormRef.current.item_type = e.target.value }}
              sx={{ gridColumn: 'span 2' }}
            >
              <MenuItem value={''} sx={{ display: 'none' }}>-- 선택 --</MenuItem>
              {selectOptions.cd004?.filter(o => o.use_yn === 'Y').map(o => <MenuItem key={o.code} value={o.code}>{o.value}</MenuItem>)}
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
          <TextField
            size="small"
            label="규격"
            defaultValue=""
            inputProps={{ maxLength: 50 }}
            InputLabelProps={{ shrink: true }}
            onChange={e => { addFormRef.current.item_spec = e.target.value }}
          />
          <TextField
            size="small"
            label="용량"
            defaultValue=""
            inputProps={{ maxLength: 50 }}
            InputLabelProps={{ shrink: true }}
            onChange={e => { addFormRef.current.item_dosage = e.target.value }}
          />
          <TextField
            size="small"
            label="보관온도"
            defaultValue=""
            inputProps={{ maxLength: 50 }}
            InputLabelProps={{ shrink: true }}
            onChange={e => { addFormRef.current.storage_temp = e.target.value }}
          />
          <TextField
            size="small"
            label="유효기간(개월)"
            type="number"
            defaultValue=""
            inputProps={{ min: 0, max: 10000, }}
            InputLabelProps={{ shrink: true }}
            onChange={e => {
              const value = parseInt(e.target.value);
              if (value < 0) e.target.value = 0;
              if (value > 10000) e.target.value = 10000;
              addFormRef.current.shelf_life = e.target.value
            }}
          />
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
    const payload = { code: ['cd004', 'cd005'] };

    axiosInstance.post('api/getDropdown', JSON.stringify(payload))
      .then((res) => {
        const opt1 = res.data.common?.cd004?.map(item => ({
          value: item.code_name,
          label: item.code_name,
          code: item.code,
          use_yn: item.use_yn,
        })) ?? [];

        const opt2 = res.data.common?.cd005?.map(item => ({
          value: item.code_name,
          label: item.code_name,
          code: item.code,
          use_yn: item.use_yn,
        })) ?? [];

        setSelectOptions({ cd004: opt1, cd005: opt2 });
        getFetch({ cd004: opt1, cd005: opt2 });
      })
      .catch((error) => {
        console.error('Error fetching data:', error);
      });
  }, [])

  // 데이터 조회
  const getFetch = (allOpts = selectOptions) => {
    setIsLoading(true);

    axiosInstance.post(
      `/api/get102`,
      JSON.stringify(form)
    )
      .then((res) => {
        const mapped = res.data.map(row => ({
          ...row,
          item_type: allOpts.cd004?.find(o => o.code === row.item_type)?.label ?? row.item_type,
          storage_condition: allOpts.cd005?.find(o => o.code === row.storage_condition)?.label ?? row.storage_condition,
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
      `/api/add102`,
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
      `/api/set102`,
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
      `/api/del102`,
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
            label="제품번호"
            InputLabelProps={{ shrink: true }}
            value={form.item_no}
            onChange={e => setForm({ ...form, item_no: e.target.value })}
            slotProps={{
              htmlInput: { maxLength: 50 }
            }}
          />

          <TextField
            size="small"
            label="제품명"
            InputLabelProps={{ shrink: true }}
            type="text"
            value={form.item_name}
            onChange={(event) =>
              setForm({ ...form, item_name: event.target.value })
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
