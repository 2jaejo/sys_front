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


// 수주 관리
const Example = () => {
  // 폼 상태 관리
  const [form, setForm] = useState({ client_name: '' })
  // 추가 폼 ref (모달 open 시 JSX 스냅샷으로 고정되므로 state 대신 ref 사용)
  const addFormRef = useRef({
    client_idx: '', order_no: '', order_date: '', due_date: '', status: '',
  })
  // 260422 이승형 260422 이승형 260422 이승형 260422 이승형 260422 이승형 260422 이승형 260422 이승형 260422 이승형
  // 다중 선택 추가 폼
  const addMultiFormRef = useRef([])
  // 260422 이승형 260422 이승형 260422 이승형 260422 이승형 260422 이승형 260422 이승형 260422 이승형 260422 이승형

  // 선택된 행
  const [rowSel, setRowSel] = useState({});

  // 데이터 상태 관리
  const [data, setData] = useState([])
  const [isError, setIsError] = useState(false)
  const [isLoading, setIsLoading] = useState(false)

  const [data2, setData2] = useState([])
  const [isError2, setIsError2] = useState(false)
  const [isLoading2, setIsLoading2] = useState(false)

  // select 박스 옵션
  const [selectOptions, setSelectOptions] = useState({});

  // 테이블 참조
  const tableRef = useRef()
  const tableRef2 = useRef()
  // 모달 참조
  const modalRef = useRef()

  // 컬럼 정의
  const columns = useMemo(() => ([
    {
      accessorKey: 'order_no',
      header: '수주번호',
      enableEditing: (table) => !table.original.idx,
      muiEditTextFieldProps: {
        required: true,
        slotProps: { htmlInput: { maxLength: 50 } }
      },
    },
    {
      accessorKey: 'client_name',
      header: '거래처명',
      enableEditing: true,
      editVariant: 'select',
      editSelectOptions: selectOptions.clients,
      muiEditTextFieldProps: {
        required: true,
      },
    },
    {
      accessorKey: 'order_date',
      header: '수주일자',
      enableEditing: true,
      muiEditTextFieldProps: {
        type: 'date',
      },
      muiTableBodyCellProps: {
        align: 'center',
      },
    },
    {
      accessorKey: 'due_date',
      header: '납기일자',
      enableEditing: true,
      muiEditTextFieldProps: {
        type: 'date',
      },
      muiTableBodyCellProps: {
        align: 'center',
      },
    },
    {
      accessorKey: 'status',
      header: '상태',
      enableEditing: true,
      editVariant: 'select',
      editSelectOptions: selectOptions.cd015?.filter(o => o.use_yn === 'Y'),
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

  // selectOptions에서 value(표시명)로 code(idx 또는 코드값)를 찾아 치환하는 헬퍼
  const resolveCode = (key, val) => {
    const opt = selectOptions[key]?.find(o => o.value === val);
    return opt ? opt.code : val;
  };

  // 테이블 옵션 정의
  const tableOptions = {
    onEditingRowSave: (t) => {
      const payload = { ...t.row.original, ...t.values }
      payload.client_idx = resolveCode('clients', payload.client_name);
      payload.status = resolveCode('cd015', payload.status);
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
    enableRowSelection: true,
    onRowSelection: (selRows) => {
      if (selRows.length > 0) {
        setTimeout(() => {
          setRowSel(selRows[0]);
          getFetch2(selRows);
        }, 0);
      }
    },
  }

  /////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

  // 컬럼 정의2
  const columns2 = useMemo(() => ([
    {
      accessorKey: 'item_name',
      header: '제품명',
      enableEditing: true,
      editVariant: 'select',
      editSelectOptions: selectOptions.items,
      muiEditTextFieldProps: {
        required: true,
      },
    },
    {
      accessorKey: 'qty',
      header: '수주 수량',
      enableEditing: true,
      muiEditTextFieldProps: {
        required: true,
        type: 'number',
        slotProps: { htmlInput: { min: 0, max: 100000000 } },
        onChange: (e) => {
          const value = parseInt(e.target.value);
          if (value < 0) e.target.value = 0;
          if (value > 100000000) e.target.value = 100000000;
        }
      },
      muiTableBodyCellProps: {
        align: 'right',
      },
      Cell: ({ cell }) => `${parseInt(cell.getValue()).toLocaleString()}`
    },
    {
      accessorKey: 'unit_price',
      header: '수주 단가',
      enableEditing: true,
      muiEditTextFieldProps: {
        required: true,
        type: 'number',
        slotProps: { htmlInput: { min: 0, max: 100000000 } },
        onChange: (e) => {
          const value = parseInt(e.target.value);
          if (value < 0) e.target.value = 0;
          if (value > 100000000) e.target.value = 100000000;
        }
      },
      muiTableBodyCellProps: {
        align: 'right',
      },
      Cell: ({ cell }) => `${parseInt(cell.getValue()).toLocaleString()}`
    },
    {
      accessorKey: 'amount',
      header: '수주 금액',
      enableEditing: false,
      muiTableBodyCellProps: {
        align: 'right',
      },
      Cell: ({ cell }) => `${parseInt(cell.getValue()).toLocaleString()}`
    },
    {
      accessorKey: 'status',
      header: '상태',
      enableEditing: true,
      editVariant: 'select',
      editSelectOptions: selectOptions.cd015?.filter(o => o.use_yn === 'Y'),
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
  ]), [selectOptions]);

  // 테이블 옵션 정의2
  const tableOptions2 = {
    onEditingRowSave: (t) => {
      const payload = { ...t.row.original, ...t.values };
      payload.item_idx = resolveCode('items', payload.item_name);
      payload.status = resolveCode('cd015', payload.status);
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


  // 추가 클릭 이벤트
  const addHandler = () => {
    // 모달 열 때마다 초기화
    addFormRef.current = {
      client_idx: '', order_no: '', order_date: '', due_date: '', status: 'ING',
    };

    modalRef.current.open({
      title: '수주 추가',
      content: (
        <Box sx={{ display: 'flex', paddingTop: 1, flexDirection: 'column', gap: 2 }}>
          <TextField
            size="small"
            label="수주번호"
            defaultValue=""
            inputProps={{ maxLength: 50 }}
            InputLabelProps={{ shrink: true }}
            onChange={e => { addFormRef.current.order_no = e.target.value }}
          />
          <FormControl size="small">
            <InputLabel shrink>거래처명</InputLabel>
            <Select
              label="거래처명"
              defaultValue=""
              displayEmpty
              onChange={e => { addFormRef.current.client_idx = e.target.value }}
            >
              <MenuItem value={''} sx={{ display: 'none' }}>-- 선택 --</MenuItem>
              {selectOptions.clients?.map(o => <MenuItem key={o.code} value={o.code}>{o.value}</MenuItem>)}
            </Select>
          </FormControl>
          <TextField
            size="small"
            label="수주일자"
            defaultValue=""
            type="date"
            InputLabelProps={{ shrink: true }}
            onChange={e => { addFormRef.current.order_date = e.target.value }}
          />
          <TextField
            size="small"
            label="납기일자"
            defaultValue=""
            type="date"
            InputLabelProps={{ shrink: true }}
            onChange={e => { addFormRef.current.due_date = e.target.value }}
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

  // 260422 이승형 260422 이승형 260422 이승형 260422 이승형 260422 이승형 260422 이승형 260422 이승형 260422 이승형
  // 추가 클릭 이벤트 (테이블2)
  const addHandler2 = () => {
    if (!rowSel.idx) {
      modalRef.current.open({ message: '수주를 선택해주세요.' });
      return;
    }

    // multiSelect된 제품의 모든 정보를 저장할 배열
    addMultiFormRef.current = [];
    // 제품별로 저장할 수정된 정보를 담기 위한 객체
    // 수주번호 참조
    const orderIdx = rowSel.idx;

    // 제품의 수만큼 row 개수를 세팅
    const itemRows = selectOptions.items?.map(o => ({ idx: o.code, item_name: o.value })) ?? [];
    // 제품명, 수량, 단가, 상태가 선택된 개수만큼 한꺼번에 저장되어야 하므로 컬럼을 다음과 같이 세팅
    const itemColumns = [
      { accessorKey: 'item_name', header: '제품명', enableEditing: false },
    ];

    modalRef.current.open({
      title: '수주 상세 추가',
      content: (
        <Box>
          <Cmt2
            columns={itemColumns}
            rows={itemRows}
            multiSelect={true}
            tableOptions={{
              // CMT2의 onRowSelectionChange 덕분에 행 선택마다
              // { idx: o.code, item_name: o.value, qty: '', unit_price: '', status: '' }의 가공된 row가 
              // 배열 형태로 addMultiFormRef에 저장
              onRowSelection: (selRows) => {
                addMultiFormRef.current = selRows.map(row => ({
                  order_idx: orderIdx,
                  item_idx: row.idx,
                  qty: 0,
                  unit_price: 0,
                  status: 'ING'
                }));
              },
              renderTopToolbarCustomActions: () => (
                <Typography variant="h6" sx={{ p: 0 }}>제품 선택</Typography>
              ),
            }}
          />
        </Box>
      ),
      confirmText: '추가',
      onConfirm: () => {
        if (addMultiFormRef.current.length === 0) {
          modalRef.current.update({
            message: <Box sx={{ color: 'error.main', fontSize: '0.75rem', mb: 2 }}>제품을 선택해주세요.</Box>
          });
          return
        };
        const alreadyAdded = new Set(data2.map(d => String(d.item_idx)));
        const filtered = addMultiFormRef.current.filter(item => !alreadyAdded.has(String(item.item_idx)));
        modalRef.current.close();
        if (filtered.length > 0) addFetch2(filtered);
      },
      cancelText: '취소',
    });
  };
  // 260422 이승형 260422 이승형 260422 이승형 260422 이승형 260422 이승형 260422 이승형 260422 이승형 260422 이승형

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
    const payload = {
      code: ['cd015'],
      type: ['clients', 'items'],
    };

    axiosInstance.post('api/getDropdown', JSON.stringify(payload))
      .then((res) => {
        const opt_cd015 = res.data.common?.cd015?.map(item => ({
          value: item.code_name,
          label: item.code_name,
          code: item.code,
          use_yn: item.use_yn,
        })) ?? [];

        const opt_clients = res.data.clients?.map(item => ({
          value: item.client_name,
          label: item.client_name,
          code: String(item.idx),
        })) ?? [];

        const opt_items = res.data.items?.map(item => ({
          value: item.item_name,
          label: item.item_name,
          code: String(item.idx),
        })) ?? [];

        setSelectOptions({ cd015: opt_cd015, clients: opt_clients, items: opt_items });
        getFetch({
          cd015: opt_cd015,
          clients: opt_clients,
          items: opt_items,
        });
      })
      .catch((error) => {
        console.error('Error fetching dropdown:', error);
        getFetch();
      });
  }, [])

  // 첫 번째 행 자동 선택
  useEffect(() => {
    setTimeout(() => {
      console.log(tableRef.current?.tb, '테이블 참조');
      console.log(tableRef.current?.tb.getTopRows());
      console.log(tableRef.current?.tb.getRowModel());
      tableRef.current?.tb?.setRowSelection({ [data[0]?.idx]: true });
    }, 0);
  }, [data]);

  // 데이터 조회
  const getFetch = (allOpts = selectOptions) => {
    setIsLoading(true);

    axiosInstance.post(
      `/m2/get201`,
      JSON.stringify(form)
    )
      .then((res) => {
        const mapped = res.data.map(row => ({
          ...row,
          status: allOpts.cd015?.find(o => o.code === row.status)?.label ?? row.status,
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
      `/m2/add201`,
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
      `/m2/set201`,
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
      `/m2/del201`,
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

  // 데이터 조회2
  const getFetch2 = (selRows, allOpts = selectOptions) => {
    setIsLoading2(true);

    axiosInstance.post(
      '/m2/get201_2',
      JSON.stringify({ order_idx: selRows[0].idx })
    )
      .then((res) => {
        const mapped = res.data.map(row => ({
          ...row,
          status: allOpts.cd015?.find(o => o.code === row.status)?.label ?? row.status,
        }));
        setData2(mapped);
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

  // 260422 이승형 260422 이승형 260422 이승형 260422 이승형 260422 이승형 260422 이승형 260422 이승형 260422 이승형
  // 데이터 배치 추가2
  const addFetch2 = (payload) => {
    // 객체를 여러 개 담은 배열으로 전달하면 동시 insert 가능
    axiosInstance.post(
      '/m2/add201_2',
      JSON.stringify(payload)
    )
      .then(() => {
        getFetch2([rowSel]);
      })
      .catch((error) => {
        console.error('Error fetching data:', error);
      });
  };
  // 260422 이승형 260422 이승형 260422 이승형 260422 이승형 260422 이승형 260422 이승형 260422 이승형 260422 이승형

  // 데이터 수정2
  const setFetch2 = (payload, t) => {
    axiosInstance.post(
      '/m2/set201_2',
      JSON.stringify(payload)
    )
      .then(() => {
        t.table.setEditingRow(null);
        getFetch2([rowSel]);
      })
      .catch((error) => {
        console.error('Error fetching data:', error);
      });
  };

  // 데이터 삭제2
  const delFetch2 = (payload) => {
    axiosInstance.post(
      '/m2/del201_2',
      JSON.stringify(payload)
    )
      .then(() => {
        getFetch2([rowSel]);
      })
      .catch((error) => {
        console.error('Error fetching data:', error);
      });
  };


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

          <Button type="button" variant="contained" color="primary" size="medium" startIcon={<SearchIcon />} onClick={getFetch}>
            조회
          </Button>

        </form>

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
  )
}

export default Example;
