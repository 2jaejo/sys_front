import { useState, useEffect, useMemo, useRef } from 'react';
import { axiosInstance } from '../../utils/Axios';

import Cmt2 from '../../components/CustomMaterialTable2';
import Modal from '../../components/Modal';

import { Card, Grid, Box, Button, IconButton, Tooltip, TextField } from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';

import FileDownloadIcon from '@mui/icons-material/FileDownload';
import { download, generateCsv, mkConfig } from 'export-to-csv';

/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

// 시스템 코드
// 컬럼을 추가할 때 오타를 방지하고 시스템 코드만 관리하면 기존 컬럼들을 관리할 필요가 없기 때문
const Example = () => {
  // 폼 상태 관리
  const [form, setForm] = useState({ group_name: '' });

  // 추가 폼 ref (모달 open 시 JSX 스냅샷으로 고정되므로 state 대신 ref 사용)
  const addFormRef = useRef({ group_code: '', group_name: '', comment: '' });
  const addFormRef2 = useRef({ group_code: '', code: '', code_name: '', comment: '' });

  // 데이터 상태 관리
  const [data, setData] = useState([]);
  const [isError, setIsError] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const [data2, setData2] = useState([]);
  const [isError2, setIsError2] = useState(false);
  const [isLoading2, setIsLoading2] = useState(false);

  // 선택된 행
  const [rowSel, setRowSel] = useState({});

  // 테이블 참조
  const tableRef = useRef();
  const tableRef2 = useRef();

  // 모달 참조
  const modalRef = useRef();

  // 컬럼 정의
  const columns = useMemo(() => ([
    {
      accessorKey: 'group_code',
      header: '그룹코드',
      enableEditing: (row) => row.id === 'mrt-row-create',
      muiEditTextFieldProps: {
        required: true,
        slotProps: { htmlInput: { maxLength: 50 } },
      },
    },
    {
      accessorKey: 'group_name',
      header: '그룹명',
      enableEditing: true,
      muiEditTextFieldProps: {
        required: true,
        slotProps: { htmlInput: { maxLength: 50 } },
      },
    },
    {
      accessorKey: 'comment',
      header: '비고',
      minSize: 300,
      muiEditTextFieldProps: {
        slotProps: { htmlInput: { maxLength: 100 } },
      },
    },
  ]), []);

  // 테이블 옵션 정의
  const tableOptions = {
    onEditingRowSave: (t) => {
      const payload = { ...t.row.original, ...t.values };
      setFetch(payload, t);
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
                delFetch(t.row.original);
              },
            });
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
    enableRowSelection: true,
    onRowSelection: (selRows) => {
      if (selRows.length > 0) {
        setTimeout(() => {
          setRowSel(selRows[0]);
          getFetch2(selRows);
        }, 0);
      }
    },
  };

  /////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

  // 컬럼 정의2
  const columns2 = useMemo(() => ([
    {
      accessorKey: 'group_code',
      header: '그룹코드',
      enableEditing: false,
    },
    {
      accessorKey: 'code',
      header: '코드',
      enableEditing: (row) => row.id === 'mrt-row-create',
      muiEditTextFieldProps: {
        required: true,
        slotProps: { htmlInput: { maxLength: 50 } },
      },
    },
    {
      accessorKey: 'code_name',
      header: '코드명',
      enableEditing: true,
      muiEditTextFieldProps: {
        required: true,
        slotProps: { htmlInput: { maxLength: 50 } },
      },
    },
    {
      accessorKey: 'comment',
      header: '비고',
      muiEditTextFieldProps: {
        slotProps: { htmlInput: { maxLength: 100 } },
      },
    },
  ]), []);

  // 테이블 옵션 정의2
  const tableOptions2 = {
    onEditingRowSave: (t) => {
      const payload = { ...t.row.original, ...t.values };
      setFetch2(payload, t);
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
                delFetch2(t.row.original);
              },
            });
          }}>
            <DeleteIcon />
          </IconButton>
        </Tooltip>
      </Box>
    ),
    renderTopToolbarCustomActions: () => (
      <Button
        onClick={handleExportData2}
        startIcon={<FileDownloadIcon />}
      >
        Export to CSV
      </Button>
    ),

    renderBottomToolbarCustomActions: () => (
      <Button type="button" variant="contained" color="success" size="medium" startIcon={<AddIcon />} onClick={addHandler2}>
        추가
      </Button>
    ),
    enableRowSelection: false,
  };

  /////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  /////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  /////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////


  // 추가 클릭 이벤트 (테이블1)
  const addHandler = () => {
    addFormRef.current = { group_code: '', group_name: '', comment: '' };

    modalRef.current.open({
      title: '그룹코드 추가',
      content: (
        <Box sx={{ display: 'flex', paddingTop: 1, flexDirection: 'column', gap: 2 }}>
          <TextField
            size="small"
            label="그룹코드"
            defaultValue=""
            inputProps={{ maxLength: 50 }}
            InputLabelProps={{ shrink: true }}
            onChange={e => { addFormRef.current.group_code = e.target.value; }}
          />
          <TextField
            size="small"
            label="그룹명"
            defaultValue=""
            inputProps={{ maxLength: 50 }}
            InputLabelProps={{ shrink: true }}
            onChange={e => { addFormRef.current.group_name = e.target.value; }}
          />
          <TextField
            size="small"
            label="비고"
            defaultValue=""
            inputProps={{ maxLength: 100 }}
            InputLabelProps={{ shrink: true }}
            onChange={e => { addFormRef.current.comment = e.target.value; }}
          />
        </Box>
      ),
      confirmText: '추가',
      onConfirm: () => {
        modalRef.current.close();
        addFetch({ ...addFormRef.current });
      },
      cancelText: '취소',
    });
  };

  // 추가 클릭 이벤트 (테이블2)
  const addHandler2 = () => {
    if (!rowSel.group_code) {
      modalRef.current.open({ message: '그룹코드를 선택해주세요.' });
      return;
    }

    addFormRef2.current = { group_code: rowSel.group_code, code: '', code_name: '', comment: '' };

    modalRef.current.open({
      title: '코드 추가',
      content: (
        <Box sx={{ display: 'flex', paddingTop: 1, flexDirection: 'column', gap: 2 }}>
          <TextField
            size="small"
            label="코드"
            defaultValue=""
            inputProps={{ maxLength: 50 }}
            InputLabelProps={{ shrink: true }}
            onChange={e => { addFormRef2.current.code = e.target.value; }}
          />
          <TextField
            size="small"
            label="코드명"
            defaultValue=""
            inputProps={{ maxLength: 50 }}
            InputLabelProps={{ shrink: true }}
            onChange={e => { addFormRef2.current.code_name = e.target.value; }}
          />
          <TextField
            size="small"
            label="비고"
            defaultValue=""
            inputProps={{ maxLength: 100 }}
            InputLabelProps={{ shrink: true }}
            onChange={e => { addFormRef2.current.comment = e.target.value; }}
          />
        </Box>
      ),
      confirmText: '추가',
      onConfirm: () => {
        modalRef.current.close();
        addFetch2({ ...addFormRef2.current });
      },
      cancelText: '취소',
    });
  };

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

  /////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  /////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  /////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////


  // 최초 데이터 로드
  useEffect(() => {
    const payload = { code: ['cd001'] };

    axiosInstance.post('api/getDropdown', JSON.stringify(payload))
      .then((res) => {
        getFetch();
      })
      .catch((error) => {
        console.error('Error fetching data:', error);
      });
  }, []);

  // 첫 번째 행 자동 선택
  useEffect(() => {
    setTimeout(() => {
      tableRef.current?.tb?.setRowSelection({ [data[0]?.idx]: true });
    }, 0);
  }, [data]);

  /////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  /////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  /////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////


  // 데이터 조회
  const getFetch = () => {
    setIsLoading(true);

    axiosInstance.post(
      '/m7/getCommGroup',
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
        setIsLoading(false);
      });
  };

  // 데이터 추가
  const addFetch = (payload) => {
    axiosInstance.post(
      '/m7/addCommGroup',
      JSON.stringify(payload)
    )
      .then(() => {
        getFetch();
      })
      .catch((error) => {
        console.error('Error fetching data:', error);
      });
  };

  // 데이터 수정
  const setFetch = (payload, t) => {
    axiosInstance.post(
      '/m7/setCommGroup',
      JSON.stringify(payload)
    )
      .then(() => {
        t.table.setEditingRow(null);
        getFetch();
      })
      .catch((error) => {
        console.error('Error fetching data:', error);
      });
  };

  // 데이터 삭제
  const delFetch = (payload) => {
    axiosInstance.post(
      '/m7/delCommGroup',
      JSON.stringify(payload)
    )
      .then(() => {
        getFetch();
      })
      .catch((error) => {
        console.error('Error fetching data:', error);
      });
  };

  // 데이터 조회2
  const getFetch2 = (selRows) => {
    setIsLoading2(true);

    axiosInstance.post(
      '/m7/getComm',
      JSON.stringify(selRows[0])
    )
      .then((res) => {
        setData2(res.data);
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

  // 데이터 추가2
  const addFetch2 = (payload) => {
    axiosInstance.post(
      '/m7/addComm',
      JSON.stringify(payload)
    )
      .then(() => {
        getFetch2([rowSel]);
      })
      .catch((error) => {
        console.error('Error fetching data:', error);
      });
  };

  // 데이터 수정2
  const setFetch2 = (payload, t) => {
    axiosInstance.post(
      '/m7/setComm',
      JSON.stringify(payload)
    )
      .then(() => {
        t.table.setEditingRow(null);
        const selectedData = tableRef.current.getSelectedRowModel().rows.map(row => row.original);
        getFetch2(selectedData);
      })
      .catch((error) => {
        console.error('Error fetching data:', error);
      });
  };

  // 데이터 삭제2
  const delFetch2 = (payload) => {
    axiosInstance.post(
      '/m7/delComm',
      JSON.stringify(payload)
    )
      .then(() => {
        const selectedData = tableRef.current.getSelectedRowModel().rows.map(row => row.original);
        getFetch2(selectedData);
      })
      .catch((error) => {
        console.error('Error fetching data:', error);
      });
  };

  /////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  /////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  /////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////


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
            label="그룹명"
            InputLabelProps={{ shrink: true }}
            value={form.group_name}
            onChange={e => setForm({ ...form, group_name: e.target.value })}
            slotProps={{ htmlInput: { maxLength: 50 } }}
          />
          <Button type="button" variant="contained" color="primary" size="medium" startIcon={<SearchIcon />} onClick={getFetch}>
            조회
          </Button>
        </div>
      </Card>

      <Grid container spacing={1} sx={{ flex: 1, minHeight: 0 }}>

        <Grid
          size={{ xs: 12, lg: 6 }}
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
          size={{ xs: 12, lg: 6 }}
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
