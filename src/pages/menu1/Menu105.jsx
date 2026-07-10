import { useState, useEffect, useMemo, useRef } from 'react'
import { axiosInstance } from '../../utils/Axios';

import Cmt2 from '../../components/CustomMaterialTable2';
import Modal from '../../components/Modal';

import { Card, Grid, Box, Button, IconButton, Tooltip, FormControl, TextField, Select, MenuItem, InputLabel, Typography } from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import FileDownloadIcon from '@mui/icons-material/FileDownload';

import { mkConfig, generateCsv, download } from 'export-to-csv';

/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////


// 공정별 작업자 관리
const Example = () => {
  // 폼 상태 관리
  const [form, setForm] = useState({ proc_name: '', user_nm: '' })
  // 추가 폼 ref (모달 open 시 JSX 스냅샷으로 고정되므로 state 대신 ref 사용)
  const addMultiFormRef = useRef([])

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
      accessorKey: 'proc_name',
      header: '공정명',
      enableEditing: true,
      editVariant: 'select',
      editSelectOptions: selectOptions.procs,
    },
    {
      accessorKey: 'user_nm',
      header: '작업자명',
      enableEditing: true,
      editVariant: 'select',
      editSelectOptions: selectOptions.users,
    },
    {
      accessorKey: 'qualification',
      header: '자격 요건',
      enableEditing: false,
    },
    {
      accessorKey: 'role',
      header: '역할',
      enableEditing: true,
      editVariant: 'select',
      editSelectOptions: selectOptions.cd013?.filter(o => o.use_yn === 'Y'),
      filterVariant: 'autocomplete',
      filterSelectOptions: selectOptions.cd013,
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
      payload.role = resolveCode('cd013', payload.role);
      payload.proc_idx = resolveCode('procs', payload.proc_name);
      payload.user_idx = resolveCode('users', payload.user_nm);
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

    // multiSelect된 제품의 모든 정보를 저장할 배열
    addMultiFormRef.current = [];
    // 제품별로 저장할 수정된 정보를 담기 위한 객체
    let procIdx = null;

    // 제품의 수만큼 row 개수를 세팅
    const userRows = selectOptions.users?.map(o => ({
      idx: o.code,
      user_id: o.value,
      user_nm: o.user_nm
    })) ?? [];
    // 제품명, 수량, 단가, 상태가 선택된 개수만큼 한꺼번에 저장되어야 하므로 컬럼을 다음과 같이 세팅
    const userColumns = [
      { accessorKey: 'user_id', header: '작업자 ID', enableEditing: false },
      { accessorKey: 'user_nm', header: '작업자명', enableEditing: false },
    ];

    modalRef.current.open({
      title: '공정별 작업자추가',
      content: (
        <Box sx={{ display: 'flex', paddingTop: 1, flexDirection: 'column', gap: 2 }}>
          <FormControl size="small">
            <InputLabel shrink>공정</InputLabel>
            <Select
              label="공정"
              defaultValue=""
              displayEmpty
              onChange={e => { procIdx = e.target.value }}
            >
              <MenuItem value={''} sx={{ display: 'none' }}>-- 선택 --</MenuItem>
              {selectOptions.procs.map(o => <MenuItem key={o.code} value={o.code}>{o.value}</MenuItem>)}
            </Select>
          </FormControl>
          <Cmt2
            columns={userColumns}
            rows={userRows}
            multiSelect={true}
            tableOptions={{
              // CMT2의 onRowSelectionChange 덕분에 행 선택마다
              // { idx: o.code, item_name: o.value, qty: '', unit_price: '', status: '' }의 가공된 row가 
              // 배열 형태로 addMultiFormRef에 저장
              onRowSelection: (selRows) => { addMultiFormRef.current = selRows; },
              renderTopToolbarCustomActions: () => (
                <Typography variant="h6" sx={{ p: 0 }}>작업자 선택</Typography>
              ),
            }}
          />
        </Box>
      ),
      confirmText: '추가',
      onConfirm: () => {
        if (procIdx == null) {
          modalRef.current.update({
            message: <Box sx={{ color: 'error.main', fontSize: '0.75rem', mb: 2 }}>공정을 선택해주세요.</Box>
          });
          return
        };
        modalRef.current.close();
        const inserts = addMultiFormRef.current.map(row => {
          return {
            proc_idx: procIdx,
            user_idx: row.idx,
            role: null
          };
        });
        addFetch(inserts);
      },
      cancelText: '취소',
    });
  };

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
      code: ['cd013'],
      type: ['procs', 'users']
    };

    axiosInstance.post('api/getDropdown', JSON.stringify(payload))
      .then((res) => {
        const opt1 = res.data.common?.cd013?.map(item => ({
          value: item.code_name,
          label: item.code_name,
          code: item.code,
          use_yn: item.use_yn,
        })) ?? [];

        const opt2 = res.data.procs?.map(item => ({
          value: item.proc_name,
          label: item.proc_name,
          code: item.idx,
        })) ?? [];

        const opt3 = res.data.users?.map(item => ({
          value: item.user_id,
          label: item.user_id,
          code: item.idx,
          user_nm: item.user_nm,
        })) ?? [];

        setSelectOptions({
          cd013: opt1,
          procs: opt2,
          users: opt3,
        });
        getFetch({
          cd013: opt1,
          procs: opt2,
          users: opt3,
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
      `/api/get105`,
      JSON.stringify(form)
    )
      .then((res) => {
        const mapped = res.data.map(row => ({
          ...row,
          role: allOpts.cd013?.find(o => o.code === row.role)?.label ?? row.role,
          proc_name: allOpts.procs?.find(o => o.code === row.proc_idx)?.value ?? row.proc_name,
          user_id: allOpts.users?.find(o => o.code === row.user_idx)?.value ?? row.user_idx,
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
      `/api/add105`,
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
      `/api/set105`,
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
      `/api/del105`,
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

          <TextField
            size="small"
            label="작업자명"
            InputLabelProps={{ shrink: true }}
            value={form.user_nm}
            onChange={e => setForm({ ...form, user_nm: e.target.value })}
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
                initGroup={['proc_name']}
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
