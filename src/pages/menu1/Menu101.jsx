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
  const [form, setForm] = useState({
    client_name: '', client_manager: '', client_tel: ''
  })
  // 추가 폼 ref (모달 open 시 JSX 스냅샷으로 고정되므로 state 대신 ref 사용)
  const addFormRef = useRef({
    biz_no: '', client_name: '', client_manager: '', client_tel: '',
    client_addr: '', client_email: '', client_type: '',
    license_no: '', partner_grade: '', bank_account: '',
  })

  // 데이터 상태 관리
  const [data, setData] = useState([])
  const [isError, setIsError] = useState(false)
  const [isLoading, setIsLoading] = useState(false)

  // 260421 이승형 260421 이승형 260421 이승형 260421 이승형 260421 이승형 260421 이승형 260421 이승형 260421 이승형
  // select 박스 옵션
  const [selectOptions, setSelectOptions] = useState({});
  // 260421 이승형 260421 이승형 260421 이승형 260421 이승형 260421 이승형 260421 이승형 260421 이승형 260421 이승형

  // 테이블 참조
  const tableRef = useRef()

  // 모달 참조
  const modalRef = useRef()

  // 컬럼 정의
  const columns = useMemo(() => ([
    // 세금계산서 + 거래처 식별 때문에 필수
    {
      accessorKey: 'biz_no',
      header: '사업자 등록번호',
      enableEditing: (table) => !table.original.idx,
      muiEditTextFieldProps: {
        required: true,
        slotProps: { htmlInput: { maxLength: 50 } }
      },
      muiTableHeadCellProps: { title: '사업자 등록번호' },
    },
    {
      accessorKey: 'client_name',
      header: '거래처명',
      enableEditing: true,
      muiEditTextFieldProps: {
        required: true,
        slotProps: { htmlInput: { maxLength: 50 } }
      },
    },
    {
      accessorKey: 'client_manager',
      header: '담당자',
      enableEditing: true,
      muiEditTextFieldProps: {
        required: true,
        slotProps: { htmlInput: { maxLength: 50 } }
      },
    },
    {
      accessorKey: 'client_tel',
      header: '전화번호',
      enableEditing: true,
      muiEditTextFieldProps: {
        required: true,
        slotProps: { htmlInput: { maxLength: 50 } }
      },
    },
    // 원료 배송지 확인용
    {
      accessorKey: 'client_addr',
      header: '주소',
      enableEditing: true,
      size: 200,
      muiEditTextFieldProps: {
        required: true,
        slotProps: { htmlInput: { maxLength: 50 } }
      },
    },
    // 공문 발송용
    {
      accessorKey: 'client_email',
      header: '이메일',
      enableEditing: true,
      size: 200,
      muiEditTextFieldProps: {
        required: true,
        slotProps: { htmlInput: { maxLength: 50 } }
      },
    },
    // 원료 공급사 / 완제품 거래처 / 위탁생산업체 등을 구분해야 할 필요가 있음
    {
      accessorKey: 'client_type',
      header: '거래처유형',
      enableEditing: true,
      // 260421 이승형 260421 이승형 260421 이승형 260421 이승형 260421 이승형 260421 이승형 260421 이승형 260421 이승형
      editVariant: 'select',
      editSelectOptions: selectOptions.cd002?.filter(o => o.use_yn === 'Y'),
      filterVariant: 'autocomplete',
      filterSelectOptions: selectOptions.cd002,
      // 260421 이승형 260421 이승형 260421 이승형 260421 이승형 260421 이승형 260421 이승형 260421 이승형 260421 이승형
      muiEditTextFieldProps: {
        required: true,
        slotProps: { htmlInput: { maxLength: 50 } }
      },
      muiTableBodyCellProps: {
        align: 'center',
      },
    },
    // 허가번호 없는 업체와의 거래 자체가 위법이 될 수 있어서 반드시 관리가 필요(의약품과 관련된 모든 업체가 필요)
    {
      accessorKey: 'license_no',
      header: '허가번호',
      enableEditing: true,
      muiEditTextFieldProps: {
        required: true,
        slotProps: { htmlInput: { maxLength: 50 } }
      },
    },
    // 적격업체 관리
    // DB → A, B, C 저장
    // 화면 표시 → A (우수), B (보통) 으로 변환
    {
      accessorKey: 'partner_grade',
      header: '업체 등급',
      enableEditing: true,
      editVariant: 'select',
      editSelectOptions: selectOptions.cd003?.filter(o => o.use_yn === 'Y'),
      filterVariant: 'autocomplete',
      filterSelectOptions: selectOptions.cd003,
      muiEditTextFieldProps: {
        required: true,
        slotProps: { htmlInput: { maxLength: 50 } }
      },
      muiTableBodyCellProps: {
        align: 'center',
      },
    },
    // 결제할 때마다 계좌번호를 별도로 확인해야 할 필요 없음
    {
      accessorKey: 'bank_account',
      header: '계좌번호',
      enableEditing: true,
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

  // 260421 이승형 260421 이승형 260421 이승형 260421 이승형 260421 이승형 260421 이승형 260421 이승형 260421 이승형
  // selectOptions에서 value(code_name)로 code를 찾아 치환하는 헬퍼
  // → selectOptions["opt1"]에서 value가 "사용"인 걸 찾음
  // → { value: "사용", code: "Y" } 발견
  // → "Y" 반환
  const resolveCode = (key, val) => {
    const opt = selectOptions[key]?.find(o => o.value === val);
    return opt ? opt.code : val;
  };
  // 260421 이승형 260421 이승형 260421 이승형 260421 이승형 260421 이승형 260421 이승형 260421 이승형 260421 이승형

  // 테이블 옵션 정의
  const tableOptions = {
    onEditingRowSave: (t) => {
      const payload = { ...t.row.original, ...t.values }
      // 260421 이승형 260421 이승형 260421 이승형 260421 이승형 260421 이승형 260421 이승형 260421 이승형 260421 이승형
      // front 컬럼에는 idx가 아닌 이름으로 저장되어 있었지만 수정할 때 selectOptions에 저장되어 있던 삭별값을 꺼내어 정확한 값을 저장
      payload.client_type = resolveCode('cd002', payload.client_type);
      payload.partner_grade = resolveCode('cd003', payload.partner_grade);
      // 260421 이승형 260421 이승형 260421 이승형 260421 이승형 260421 이승형 260421 이승형 260421 이승형 260421 이승형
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
        startIcon={<FileDownloadIcon />}
        onClick={handleExportData}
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
      biz_no: '', client_name: '', client_manager: '', client_tel: '',
      client_addr: '', client_email: '', client_type: '',
      license_no: '', partner_grade: '', bank_account: '',
    };

    modalRef.current.open({
      title: '거래처 추가',
      content: (
        <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', paddingTop: 1, gap: 2 }}>
          {/* state로 리렌더링이 안 되는 문제 defaultValue로 해결 */}
          <TextField
            size="small"
            label="사업자 등록번호"
            defaultValue=""
            inputProps={{ maxLength: 50 }}
            InputLabelProps={{ shrink: true }}
            onChange={e => { addFormRef.current.biz_no = e.target.value }}
          />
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
          <TextField
            size="small"
            label="허가번호"
            defaultValue=""
            inputProps={{ maxLength: 50 }}
            InputLabelProps={{ shrink: true }}
            onChange={e => { addFormRef.current.license_no = e.target.value }}
          />
          <TextField
            size="small"
            label="계좌번호"
            defaultValue=""
            inputProps={{ maxLength: 50 }}
            InputLabelProps={{ shrink: true }}
            onChange={e => { addFormRef.current.bank_account = e.target.value }}
          />
          {/* 
            260421 이승형 260421 이승형 260421 이승형 260421 이승형 260421 이승형 260421 이승형 260421 이승형 260421 이승형 
            생성 시에 selectOptions에 저장되어 있는 식별자로 정확한 저장
            */}
          <FormControl size="small">
            <InputLabel shrink>거래처유형</InputLabel>
            <Select
              label="거래처유형"
              defaultValue=""
              displayEmpty
              onChange={e => { addFormRef.current.client_type = e.target.value }}
            >
              <MenuItem value={''} sx={{ display: 'none' }}>-- 선택 --</MenuItem>
              {selectOptions.cd002?.filter(o => o.use_yn === 'Y').map(o => <MenuItem key={o.code} value={o.code}>{o.value}</MenuItem>)}
            </Select>
          </FormControl>
          {/* 260421 이승형 260421 이승형 260421 이승형 260421 이승형 260421 이승형 260421 이승형 260421 이승형 260421 이승형 */}
          <FormControl size="small">
            <InputLabel shrink>업체 등급</InputLabel>
            <Select
              label="업체 등급"
              defaultValue=""
              displayEmpty
              onChange={e => { addFormRef.current.partner_grade = e.target.value }}
            >
              <MenuItem value={''} sx={{ display: 'none' }}>-- 선택 --</MenuItem>
              {selectOptions.cd003?.filter(o => o.use_yn === 'Y').map(o => <MenuItem key={o.code} value={o.code}>{o.value}</MenuItem>)}
            </Select>
          </FormControl>
          <TextField
            size="small"
            label="주소"
            defaultValue=""
            inputProps={{ maxLength: 50 }}
            InputLabelProps={{ shrink: true }}
            onChange={e => { addFormRef.current.client_addr = e.target.value }}
            sx={{ gridColumn: 'span 2' }}
          />
          <TextField
            size="small"
            label="이메일"
            defaultValue=""
            inputProps={{ maxLength: 50 }}
            InputLabelProps={{ shrink: true }}
            onChange={e => { addFormRef.current.client_email = e.target.value }}
            sx={{ gridColumn: 'span 2' }}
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

  // CSV Export 설정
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
    // 260421 이승형 260421 이승형 260421 이승형 260421 이승형 260421 이승형 260421 이승형 260421 이승형 260421 이승형
    // getDropdown에 code, type 별로 dropdown 필요한 dropdown메뉴를 받아올 수 있음
    const payload = { code: ['cd002', 'cd003'] };

    axiosInstance.post('api/getDropdown', JSON.stringify(payload))
      .then((res) => {
        const opt1 = res.data.common?.cd002?.map(item => ({
          value: item.code_name,
          label: item.code_name,
          code: item.code,
          use_yn: item.use_yn,
        })) ?? [];

        const opt2 = res.data.common?.cd003?.map(item => ({
          value: item.code_name,
          label: item.code_name,
          code: item.code,
          use_yn: item.use_yn,
        })) ?? [];

        setSelectOptions({
          cd002: opt1,
          cd003: opt2
        });
        getFetch({ cd002: opt1, cd003: opt2 });
      })
      .catch((error) => {
        console.error('Error fetching data:', error);
      });
    // 260421 이승형 260421 이승형 260421 이승형 260421 이승형 260421 이승형 260421 이승형 260421 이승형 260421 이승형
  }, [])

  // 데이터 조회
  const getFetch = (allOpts = selectOptions) => {
    setIsLoading(true);

    axiosInstance.post(
      `/api/get101`,
      JSON.stringify(form)
    )
      .then((res) => {
        // 260421 이승형 260421 이승형 260421 이승형 260421 이승형 260421 이승형 260421 이승형 260421 이승형 260421 이승형
        // DB code('Y'/'N') → code_name('사용'/'미사용') 변환
        // 셀 표시값과 텍스트 필터 입력값을 일치시켜 필터링이 정상 동작하도록 함
        // select 박스에 식별값이 아닌 값을 저장하는 이유는 mrt의 filter를 type으로도 filter할 수 있게 하기 위함
        // 대신 생성/수정 시 식별값을 다시 넣어 데이터를 잘 가공할 수 있게 함
        const mapped = res.data.map(row => ({
          ...row,
          client_type: allOpts.cd002?.find(o => o.code === row.client_type)?.label ?? row.client_type,
          partner_grade: allOpts.cd003?.find(o => o.code === row.partner_grade)?.label ?? row.partner_grade,
        }));
        setData(mapped);
        // 260421 이승형 260421 이승형 260421 이승형 260421 이승형 260421 이승형 260421 이승형 260421 이승형 260421 이승형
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
        // 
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


  /////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  /////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  /////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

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



