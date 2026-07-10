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


// 거래처 관리
const Example = () => {
  // 폼 상태 관리
  const [form, setForm] = useState({ client_name: '', client_manager: '', client_tel: '' })
  // 추가 폼 ref (모달 open 시 JSX 스냅샷으로 고정되므로 state 대신 ref 사용)
  const addFormRef = useRef({ client_name: '', client_manager: '', client_tel: '' })

  // 데이터 상태 관리
  const [data, setData] = useState([])
  const [isError, setIsError] = useState(false)
  const [isLoading, setIsLoading] = useState(false)

  // 테이블 참조
  const tableRef = useRef()
  // 모달 참조
  const modalRef = useRef()

  // 컬럼 정의
  const columns = useMemo(() => ([
    {
      accessorKey: 'client_name',
      header: '거래처명',
      enableEditing: true,
      muiEditTextFieldProps: {
        required: true,
      },
      muiTableBodyCellProps: {
        align: 'left',
      },
    },
    {
      accessorKey: 'client_manager',
      header: '담당자',
      enableEditing: true,
      muiEditTextFieldProps: {
        required: true,
      },
      muiTableBodyCellProps: {
        align: 'center',
      },
    },
    {
      accessorKey: 'client_tel',
      header: '전화번호',
      enableEditing: true,
      muiEditTextFieldProps: {
        required: true,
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
    },
  ]), [])

  // 테이블 옵션 정의
  const tableOptions = {
    onEditingRowSave: (t) => {
      const payload = { ...t.row.original, ...t.values }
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
              message: '삭제시 복구가 불가능 합니다. 삭제하시겠습니까?',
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
    addFormRef.current = { client_name: '', client_manager: '', client_tel: '' };

    modalRef.current.open({
      title: '거래처 추가',
      content: (
        <Box sx={{ display: 'flex', paddingTop: 1, flexDirection: 'column', gap: 2 }}>
          <TextField
            size="small"
            label="거래처명"
            defaultValue=""
            inputProps={{ maxLength: 50 }}
            InputLabelProps={{ shrink: true }}
            onChange={e => { addFormRef.current.client_name = e.target.value }}
          />
          <TextField
            size="small"
            label="담당자"
            defaultValue=""
            inputProps={{ maxLength: 50 }}
            InputLabelProps={{ shrink: true }}
            onChange={e => { addFormRef.current.client_manager = e.target.value }}
          />
          <TextField
            size="small"
            label="전화번호"
            defaultValue=""
            inputProps={{ maxLength: 50 }}
            InputLabelProps={{ shrink: true }}
            onChange={e => { addFormRef.current.client_tel = e.target.value }}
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
    getFetch()
  }, [])

  // 데이터 조회
  const getFetch = () => {
    setIsLoading(true);

    axiosInstance.post(
      `/api/get101`,
      JSON.stringify(form)
    )
      .then((res) => {
        setData(res.data);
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
      `/api/add101`,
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
      `/api/set101`,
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
      `/api/del101`,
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
            label="거래처명"
            InputLabelProps={{ shrink: true }}
            value={form.client_name}
            onChange={e => setForm({ ...form, client_name: e.target.value })}
            slotProps={{
              htmlInput: { maxLength: 50 }
            }}
          />

          <TextField
            size="small"
            label="담당자"
            InputLabelProps={{ shrink: true }}
            type="text"
            value={form.client_manager}
            onChange={(event) =>
              setForm({ ...form, client_manager: event.target.value })
            }
            slotProps={{
              htmlInput: { maxLength: 50 }
            }}
          />

          <TextField
            size="small"
            label="전화번호"
            InputLabelProps={{ shrink: true }}
            type="text"
            value={form.client_tel}
            onChange={(event) =>
              setForm({ ...form, client_tel: event.target.value })
            }
            slotProps={{
              htmlInput: { maxLength: 50 },
            }}
          />

          <Button type="button" variant="contained" color="primary" size="medium" startIcon={<SearchIcon />} onClick={getFetch}>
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
            minHeight: 0,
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
