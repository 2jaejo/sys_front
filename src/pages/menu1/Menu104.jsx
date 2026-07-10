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


// 공정 관리
const Example = () => {
  // 폼 상태 관리
  const [form, setForm] = useState({ proc_no: '', proc_name: '' })
  // 추가 폼 ref (모달 open 시 JSX 스냅샷으로 고정되므로 state 대신 ref 사용)
  const addFormRef = useRef({
    proc_no: '', proc_name: '', proc_type: '', proc_order: '',
    sop_no: '', clean_grade: '',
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
      accessorKey: 'proc_no',
      header: '공정번호',
      enableEditing: (table) => !table.original.idx,
      muiEditTextFieldProps: {
        required: true,
        slotProps: { htmlInput: { maxLength: 50 } }
      },
    },
    {
      accessorKey: 'proc_name',
      header: '공정명',
      enableEditing: true,
      muiEditTextFieldProps: {
        required: true,
        slotProps: { htmlInput: { maxLength: 50 } }
      },
    },
    {
      accessorKey: 'proc_type',
      header: '공정유형',
      enableEditing: true,
      editVariant: 'select',
      editSelectOptions: selectOptions.cd010?.filter(o => o.use_yn === 'Y'),
      filterVariant: 'autocomplete',
      filterSelectOptions: selectOptions.cd010,
      muiEditTextFieldProps: {
        required: true,
        slotProps: { htmlInput: { maxLength: 50 } }
      },
      muiTableBodyCellProps: {
        align: 'center',
      },
    },
    // 원료준비 → 제형화 → 멸균 → 충진 순서가 바뀌면 안 됨
    {
      accessorKey: 'proc_order',
      header: '공정순서',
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
    },
    {
      accessorKey: 'sop_no',
      header: '표준작업지시서 번호',
      enableEditing: true,
      muiEditTextFieldProps: {
        required: true,
        slotProps: { htmlInput: { maxLength: 50 } }
      },
      muiTableBodyCellProps: {
        align: 'center',
      },
      muiTableHeadCellProps: { title: '표준작업지시서 번호' },
    },
    {
      accessorKey: 'clean_grade',
      header: '청정도 등급',
      enableEditing: true,
      editVariant: 'select',
      editSelectOptions: selectOptions.cd014?.filter(o => o.use_yn === 'Y'),
      filterVariant: 'autocomplete',
      filterSelectOptions: selectOptions.cd014,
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
      payload.proc_type = resolveCode('cd010', payload.proc_type);
      payload.clean_grade = resolveCode('cd014', payload.clean_grade);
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
      proc_no: '', proc_name: '', proc_type: '', proc_order: '',
      sop_no: '', clean_grade: '',
    };

    modalRef.current.open({
      title: '공정 추가',
      content: (
        <Box sx={{ display: 'flex', paddingTop: 1, flexDirection: 'column', gap: 2 }}>
          <TextField
            size="small"
            label="공정번호"
            defaultValue=""
            inputProps={{ maxLength: 50 }}
            InputLabelProps={{ shrink: true }}
            onChange={e => { addFormRef.current.proc_no = e.target.value }}
          />
          <TextField
            size="small"
            label="공정명"
            defaultValue=""
            inputProps={{ maxLength: 50 }}
            InputLabelProps={{ shrink: true }}
            onChange={e => { addFormRef.current.proc_name = e.target.value }}
          />
          <FormControl size="small">
            <InputLabel shrink>공정유형</InputLabel>
            <Select
              label="공정유형"
              defaultValue=""
              displayEmpty
              onChange={e => { addFormRef.current.proc_type = e.target.value }}
            >
              <MenuItem value={''} sx={{ display: 'none' }}>-- 선택 --</MenuItem>
              {selectOptions.cd010?.filter(o => o.use_yn === 'Y').map(o => <MenuItem key={o.code} value={o.code}>{o.value}</MenuItem>)}
            </Select>
          </FormControl>
          <TextField
            size="small"
            label="공정순서"
            type="number"
            defaultValue=""
            inputProps={{ min: 0, max: 10000, }}
            InputLabelProps={{ shrink: true }}
            onChange={e => {
              const value = parseInt(e.target.value);
              if (value < 0) e.target.value = 0;
              if (value > 10000) e.target.value = 10000;
              addFormRef.current.proc_order = e.target.value
            }}
          />
          <TextField
            size="small"
            label="표준작업지시서 번호"
            defaultValue=""
            inputProps={{ maxLength: 50 }}
            InputLabelProps={{ shrink: true }}
            onChange={e => { addFormRef.current.sop_no = e.target.value }}
          />
          <FormControl size="small">
            <InputLabel shrink>청정도 등급</InputLabel>
            <Select
              label="청정도 등급"
              defaultValue=""
              displayEmpty
              onChange={e => { addFormRef.current.clean_grade = e.target.value }}
            >
              <MenuItem value={''} sx={{ display: 'none' }}>-- 선택 --</MenuItem>
              {selectOptions.cd014?.filter(o => o.use_yn === 'Y').map(o => <MenuItem key={o.code} value={o.code}>{o.value}</MenuItem>)}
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
    const payload = { code: ['cd010', 'cd014'] };

    axiosInstance.post('api/getDropdown', JSON.stringify(payload))
      .then((res) => {
        const opt1 = res.data.common?.cd010?.map(item => ({
          value: item.code_name,
          label: item.code_name,
          code: item.code,
          use_yn: item.use_yn,
        })) ?? [];

        const opt2 = res.data.common?.cd014?.map(item => ({
          value: item.code_name,
          label: item.code_name,
          code: item.code,
          use_yn: item.use_yn,
        })) ?? [];

        setSelectOptions({ cd010: opt1, cd014: opt2 });
        getFetch({ cd010: opt1, cd014: opt2 });
      })
      .catch((error) => {
        console.error('Error fetching data:', error);
      });
  }, [])

  // 데이터 조회
  const getFetch = (allOpts = selectOptions) => {
    setIsLoading(true);

    axiosInstance.post(
      `/api/get104`,
      JSON.stringify(form)
    )
      .then((res) => {
        const mapped = res.data.map(row => ({
          ...row,
          proc_type: allOpts.cd010?.find(o => o.code === row.proc_type)?.label ?? row.proc_type,
          clean_grade: allOpts.cd014?.find(o => o.code === row.clean_grade)?.label ?? row.clean_grade,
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
      `/api/add104`,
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
      `/api/set104`,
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
      `/api/del104`,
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
            label="공정번호"
            InputLabelProps={{ shrink: true }}
            value={form.proc_no}
            onChange={e => setForm({ ...form, proc_no: e.target.value })}
            slotProps={{
              htmlInput: { maxLength: 50 }
            }}
          />

          <TextField
            size="small"
            label="공정명"
            InputLabelProps={{ shrink: true }}
            type="text"
            value={form.proc_name}
            onChange={(event) =>
              setForm({ ...form, proc_name: event.target.value })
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
