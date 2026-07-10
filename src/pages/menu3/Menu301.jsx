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
  const [form, setForm] = useState({ equipment_code: '', equipment_name: '' })
  // 추가 폼 ref (모달 open 시 JSX 스냅샷으로 고정되므로 state 대신 ref 사용)
  const addFormRef = useRef({ equipment_code: '', equipment_name: '' })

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
      accessorKey: 'equipment_code', 
      header: '설비 코드', 
      enableEditing: true,
      muiEditTextFieldProps: {
        required: true,
      },
      muiTableBodyCellProps: {
        align: 'left',
      },
    },
    {
      accessorKey: 'equipment_name',
      header: '설비 이름',
      enableEditing: true,
      muiEditTextFieldProps: {
        required: true,
      },
      muiTableBodyCellProps: {
        align: 'center',
      },
    },
    {
      accessorKey: 'use_yn',
      header: '사용 여부',
      enableEditing: true,
      editVariant: 'select',
      editSelectOptions: [
        { value: 'Y', label: '사용' },
        { value: 'N', label: '미사용' },
      ],
      muiEditTextFieldProps: {
        select: true,
        required: true,
      },
      muiTableBodyCellProps: {
        align: 'center',
      },
      Cell: ({ cell }) => (cell.getValue() === 'Y' ? '사용' : '미사용'),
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

        {/* <Tooltip title="삭제">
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
        </Tooltip> */}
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
    addFormRef.current = { equipment_code: '', equipment_name: '' };

    modalRef.current.open({
      title: '유틸리티 설비 추가',
      content: (
        <Box sx={{ display: 'flex', paddingTop: 1, flexDirection: 'column', gap: 2 }}>
          <TextField
            size="small"
            label="유틸리티 설비 코드"
            defaultValue=""
            inputProps={{ maxLength: 50 }}
            InputLabelProps={{ shrink: true }}
            onChange={e => { addFormRef.current.equipment_code = e.target.value }}
          />
          <TextField
            size="small"
            label="유틸리티 설비 이름"
            defaultValue=""
            inputProps={{ maxLength: 50 }}
            InputLabelProps={{ shrink: true }}
            onChange={e => { addFormRef.current.equipment_name = e.target.value }}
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

    const payload = { 
      ...form,
      equipment_type:'02'
    }

    axiosInstance.post(
      `/api/getEquipment`,
      JSON.stringify(payload)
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
  const addFetch = (params) => {
    const payload = {
      ...params,
      equipment_type:'02'
    };

    axiosInstance.post(
      `/api/addEquipment`,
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
      `/api/setEquipment`,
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
      `/api/delEquipment`,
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
            label="설비 코드"
            InputLabelProps={{ shrink: true }}
            value={form.equipment_code}
            onChange={e => setForm({ ...form, equipment_code: e.target.value })}
            slotProps={{ 
              htmlInput: { maxLength: 50 } 
            }}
          />
      
          <TextField
            size="small"
            label="설비 이름"
            InputLabelProps={{ shrink: true }}
            type="text"
            value={form.equipment_name}
            onChange={(event) =>
              setForm({ ...form, equipment_name: event.target.value })
            }
            slotProps={{
              htmlInput: { maxLength: 50 } 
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
          <Card sx={{ height: '100%', padding:1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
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
