import { useState, useEffect, useMemo, useRef } from 'react'
import { axiosInstance } from '../../utils/Axios';

import Cmt2 from '../../components/CustomMaterialTable2';
import Modal from '../../components/Modal';

import { Card, Grid, Box, Button, IconButton, Tooltip, FormControl, TextField, Select, MenuItem, InputLabel, CardHeader, Typography, ListItem, Checkbox, List } from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import FileDownloadIcon from '@mui/icons-material/FileDownload';

import { mkConfig, generateCsv, download } from 'export-to-csv';
import { MRT_ActionMenuItem } from 'material-react-table';
import dayjs from 'dayjs';

/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////


// 거래처 관리
const Example = () => {
  // 폼 상태 관리
  const [form, setForm] = useState({ user_id: '', user_nm: '', group_name: '' })
  // 추가 폼 ref (모달 open 시 JSX 스냅샷으로 고정되므로 state 대신 ref 사용)
  const addFormRef = useRef({
    user_id: '', user_nm: '', user_pw: '',
    user_pw_confirm: '', phone: '', email: '',
    qualification: '', group_idx: ''
  })

  // 비밀번호 변경 폼 입력값 추적용 ref
  const changePassRef = useRef({ user_id: '', pw: '', pw2: '' });

  // 선택된 행
  const [rowSel, setRowSel] = useState({});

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
      accessorKey: 'group_name',
      header: '소속 그룹',
      enableEditing: true,
      editVariant: 'select',
      editSelectOptions: selectOptions.groups,
      filterVariant: 'autocomplete',
      filterSelectOptions: selectOptions.groups,
    },
    {
      accessorKey: 'user_id',
      header: '아이디',
      enableEditing: (table) => !table.original.idx,
      muiEditTextFieldProps: {
        required: true,
        slotProps: { htmlInput: { maxLength: 50 } }
      },
    },
    {
      accessorKey: 'user_nm',
      header: '이름',
      enableEditing: true,
      muiEditTextFieldProps: {
        required: true,
        slotProps: { htmlInput: { maxLength: 50 } }
      },
    },
    {
      accessorKey: 'phone',
      header: '전화번호',
      enableEditing: true,
      muiEditTextFieldProps: {
        required: true,
        slotProps: { htmlInput: { maxLength: 50 } }
      },
    },
    {
      accessorKey: 'email',
      header: '이메일',
      enableEditing: true,
      muiEditTextFieldProps: {
        slotProps: { htmlInput: { maxLength: 50 } }
      },
    },
    {
      accessorKey: 'qualification',
      header: '자격 요건',
      enableEditing: true,
      editVariant: 'select',
      editSelectOptions: selectOptions.cd011?.filter(o => o.use_yn === 'Y'),
      filterVariant: 'autocomplete',
      filterSelectOptions: selectOptions.cd011,
      muiTableBodyCellProps: {
        align: 'left',
      },
    },
    {
      accessorKey: 'input_dt',
      header: '생성일',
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
      const f = t.values;

      // 필수값 체크
      if (['user_nm', 'phone'].some(key => !f[key] || f[key].trim() === '')) {
        modalRef.current.open({ message: '이름, 전화번호는 필수 입력 항목입니다.' });
        return;
      }
      const payload = { ...t.row.original, ...t.values }
      payload.qualification = resolveCode('cd011', payload.qualification);
      payload.group_idx = resolveCode('groups', payload.group_name);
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
    // 행선택 시 행 정보를 알 수 있도록 콜백 등록
    enableRowSelection: true,
    onRowSelection: (selRows) => {
      if (selRows.length > 0) {
        setTimeout(() => {
          setRowSel(selRows[0]);
        }, 0);
      }
    },

  }

  /////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  /////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  /////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////


  // 추가 클릭 이벤트
  const addHandler = () => {
    const defaultGroupCode = selectOptions.groups.find(o => o.value === '회원')?.code ?? '';

    // 모달 열 때마다 초기화
    addFormRef.current = {
      user_id: '', user_nm: '', user_pw: '',
      user_pw_confirm: '', phone: '', email: '',
      qualification: '', group_idx: defaultGroupCode
    };

    modalRef.current.open({
      title: '사용자 추가',
      content: (
        <Box sx={{ display: 'flex', paddingTop: 1, flexDirection: 'column', gap: 2 }}>
          <FormControl size="small">
            <InputLabel shrink>소속 그룹 *</InputLabel>
            <Select
              label="소속 그룹 *"
              defaultValue={defaultGroupCode}
              displayEmpty
              onChange={e => { addFormRef.current.group_idx = e.target.value }}
            >
              <MenuItem value={''} sx={{ display: 'none' }}>-- 선택 --</MenuItem>
              {selectOptions.groups.map(o => <MenuItem key={o.code} value={o.code}>{o.value}</MenuItem>)}
            </Select>
          </FormControl>
          <TextField
            size="small"
            label="아이디 *"
            defaultValue=""
            inputProps={{ maxLength: 50 }}
            InputLabelProps={{ shrink: true }}
            onChange={e => { addFormRef.current.user_id = e.target.value }}
          />
          <TextField
            size="small"
            label="이름 *"
            defaultValue=""
            inputProps={{ maxLength: 50 }}
            InputLabelProps={{ shrink: true }}
            onChange={e => { addFormRef.current.user_nm = e.target.value }}
          />
          <TextField
            size="small"
            label="비밀번호 *"
            defaultValue=""
            type="password"
            inputProps={{ maxLength: 50 }}
            InputLabelProps={{ shrink: true }}
            onChange={e => { addFormRef.current.user_pw = e.target.value }}
          />
          <TextField
            size="small"
            label="비밀번호 확인 *"
            defaultValue=""
            type="password"
            inputProps={{ maxLength: 50 }}
            InputLabelProps={{ shrink: true }}
            onChange={e => { addFormRef.current.user_pw_confirm = e.target.value }}
          />
          <TextField
            size="small"
            label="전화번호 *"
            defaultValue=""
            inputProps={{ maxLength: 50 }}
            InputLabelProps={{ shrink: true }}
            onChange={e => { addFormRef.current.phone = e.target.value }}
          />
          <TextField
            size="small"
            label="이메일"
            defaultValue=""
            inputProps={{ maxLength: 50 }}
            InputLabelProps={{ shrink: true }}
            onChange={e => { addFormRef.current.email = e.target.value }}
          />
          <FormControl size="small">
            <InputLabel shrink>자격 요건</InputLabel>
            <Select
              label="자격 요건"
              defaultValue=""
              displayEmpty
              onChange={e => { addFormRef.current.qualification = e.target.value }}
            >
              <MenuItem value={''} sx={{ display: 'none' }}>-- 선택 --</MenuItem>
              {selectOptions.cd011?.filter(o => o.use_yn === 'Y').map(o => <MenuItem key={o.code} value={o.code}>{o.value}</MenuItem>)}
            </Select>
          </FormControl>
        </Box>
      ),
      confirmText: '추가',
      onConfirm: () => {
        const f = addFormRef.current;

        // 필수값 체크
        const requiredFields = ['group_idx', 'user_id', 'user_nm', 'user_pw', 'user_pw_confirm', 'phone'];
        const hasEmpty = requiredFields.some(key => {
          const val = f[key];
          if (typeof val === 'string') return !val || val.trim() === '';
          if (typeof val === 'number') return val == null || isNaN(val);
          return !val;
        });
        if (hasEmpty) {
          modalRef.current.update({
            message: <Box sx={{ color: 'error.main', fontSize: '0.75rem', mb: 2 }}>필수 입력 항목을 확인하세요.</Box>
          });
          return;
        }

        // 비밀번호 일치 체크
        if (f.user_pw !== f.user_pw_confirm) {
          modalRef.current.update({
            message: <Box sx={{ color: 'error.main', fontSize: '0.75rem', mb: 2 }}>비밀번호가 일치하지 않습니다.</Box>
          });
          return;
        }

        addFetch({ ...f });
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

  // 비밀번호 바꾸기 위한 모달 열기
  const changePass = (row) => {
    // ref 초기화
    changePassRef.current = { user_id: row.original.user_id, pw: '', pw2: '' };

    // modal로 비밀번호 변경 창 띄움.
    modalRef.current.open({
      title: '비밀번호 변경',
      content: (
        <Box sx={{ display: 'flex', paddingTop: 1, flexDirection: 'column', gap: 2 }}>
          <TextField
            type="password"
            size="small"
            label="비밀번호"
            defaultValue=""
            InputLabelProps={{ shrink: true }}
            inputProps={{ maxLength: 50 }}
            onChange={e => { changePassRef.current.pw = e.target.value }}
          />
          <TextField
            type="password"
            size="small"
            label="비밀번호 확인"
            defaultValue=""
            InputLabelProps={{ shrink: true }}
            inputProps={{ maxLength: 50 }}
            onChange={e => { changePassRef.current.pw2 = e.target.value }}
          />
        </Box>
      ),
      confirmText: '변경',
      cancelText: '취소',
      onConfirm: () => {
        // 필수값 체크
        if (!changePassRef.current.pw || !changePassRef.current.pw2) {
          // 틀렸을 때 모달 창을 닫지 않고 update로 에러 메시지를 띄움
          modalRef.current.update({
            message: (
              <Box sx={{ color: 'error.main', fontSize: '0.75rem', mb: 2 }}>
                필수 입력 항목을 확인하세요.
              </Box>
            )
          });
          return;
        }
        // 비밀번호 일치 체크
        if (changePassRef.current.pw !== changePassRef.current.pw2) {
          modalRef.current.update({
            message: (
              <Box sx={{ color: 'error.main', fontSize: '0.75rem', mb: 2 }}>
                비밀번호가 일치하지 않습니다.
              </Box>
            )
          });
          return;
        }

        modalRef.current.close();

        const payload = {
          user_id: changePassRef.current.user_id,
          user_pw: changePassRef.current.pw,
        };
        axiosInstance.post('/m7/setPass', JSON.stringify(payload))
          .then(() => {
            getFetch();
            modalRef.current.open({
              title: '알림',
              message: '비밀번호가 성공적으로 변경되었습니다.',
              confirmText: '확인',
              cancelText: '',
            });
          })
          .catch((error) => {
            modalRef.current.open({ message: error.response.data.message });
          });
      },
    });
  };

  // 컨텍스트 메뉴 컴포넌트
  const contextMenu = ({ closeMenu, cell, row, table }) => [

    //array required
    <MRT_ActionMenuItem //or just use the normal MUI MenuItem
      icon={'🔐'}
      key={1}
      label="비밀번호 변경"
      onClick={() => {
        //your logic here
        closeMenu(); //close the menu after the action is performed

        changePass(row);
      }}
      table={table}
    />,
  ]


  /////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  /////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  /////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////


  // 최초 데이터 로드
  useEffect(() => {
    const payload = { code: ['cd011'], type: ['groups'] };

    axiosInstance.post('api/getDropdown', JSON.stringify(payload))
      .then((res) => {
        const opt1 = res.data.common?.cd011?.map(item => ({
          value: item.code_name,
          label: item.code_name,
          code: item.code,
          use_yn: item.use_yn,
        })) ?? [];

        const opt2 = res.data.groups?.map(item => ({
          value: item.group_name,
          label: item.group_name,
          code: item.idx,
        })) ?? [];

        getFetch({ cd011: opt1, groups: opt2 });
        setSelectOptions({ cd011: opt1, groups: opt2 });
      })
      .catch((error) => {
        console.error('Error fetching data:', error);
      });
  }, [])

  // 첫 번째 행 자동 선택
  useEffect(() => {
    setTimeout(() => {
      // table instance 안에 setRowSelection를 강제 변경시켜 행이 바로 선택될 수 있음
      tableRef.current?.tb?.setRowSelection({ [data[0]?.idx]: true });
      if (data[0]) {
        setRowSel(data[0]);
      }
    }, 0);
  }, [data]);

  // 데이터 조회
  const getFetch = (allOpts = selectOptions) => {
    setIsLoading(true);

    axiosInstance.post(
      `/m7/getUsers`,
      JSON.stringify(form)
    )
      .then((res) => {
        const data = res.data.map(item => ({
          ...item,
          qualification: allOpts.cd011?.find(o => o.code === item.qualification)?.label ?? item.qualification,
        }))
        setData(data);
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
      `/m7/addUser`,
      JSON.stringify(payload)
    )
      .then((res) => {
        // 데이터 성공 시 모달 닫기
        modalRef.current.close();
        getFetch()
      })
      .catch((error) => {
        console.error('Error fetching data:', error);
        // 데이터 실패 시엔 모달을 닫기 보다는 update로 이유를 알리기
        modalRef.current.update({
          message: <Box sx={{ color: 'error.main', fontSize: '0.75rem', mb: 2 }}>{error.response.data.message}</Box>
        });
      })
      .finally(() => {

      });
  }

  // 데이터 수정
  const setFetch = (payload, t) => {
    axiosInstance.post(
      `/m7/setUser`,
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
      `/m7/delUser`,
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
            label="소속 그룹"
            InputLabelProps={{ shrink: true }}
            value={form.group_name}
            onChange={e => setForm({ ...form, group_name: e.target.value })}
            slotProps={{
              htmlInput: { maxLength: 50 }
            }}
          />

          <TextField
            size="small"
            label="아이디"
            InputLabelProps={{ shrink: true }}
            value={form.user_id}
            onChange={e => setForm({ ...form, user_id: e.target.value })}
            slotProps={{
              htmlInput: { maxLength: 50 }
            }}
          />

          <TextField
            size="small"
            label="이름"
            InputLabelProps={{ shrink: true }}
            type="text"
            value={form.user_nm}
            onChange={(event) =>
              setForm({ ...form, user_nm: event.target.value })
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
                initGroup={['group_name']}
                multiSelect={false}
                tableOptions={tableOptions}
                contextMenu={contextMenu}
              />
            </Box>
          </Card>
        </Grid>
      </Grid>

    </>
  )
}

export default Example;
