import { useState, useEffect, useMemo, useRef } from 'react'
import { axiosInstance } from '../../utils/Axios';

import Cmt2 from '../../components/CustomMaterialTable2';
import Modal from '../../components/Modal';

import { Card, Grid, Box, Button, IconButton, Tooltip, TextField, CardHeader, Typography, ListItem, Checkbox, List } from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import FileDownloadIcon from '@mui/icons-material/FileDownload';

import { mkConfig, generateCsv, download } from 'export-to-csv';

/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////


// 그룹 관리
const Example = () => {
  // 폼 상태 관리
  const [form, setForm] = useState({ group_name: '' })
  // 추가 폼 ref (모달 open 시 JSX 스냅샷으로 고정되므로 state 대신 ref 사용)
  const addFormRef = useRef({ group_name: '', group_grade: '', note: '' })

  // 선택된 행
  const [rowSel, setRowSel] = useState({});

  // 지정된 그룹의 메뉴 체크박스 상태를 조회 및 수정하기 위한 state 변수
  // 취소 기능이 없으므로 원본을 별도로 저장할 필요가 없음
  const [selectedMenus, setSelectedMenus] = useState([]);

  // 데이터 상태 관리
  const [data, setData] = useState([])
  const [isError, setIsError] = useState(false)
  const [isLoading, setIsLoading] = useState(false)

  // 테이블 참조
  const tableRef = useRef()
  // 모달 참조
  const modalRef = useRef()

  // select 박스 옵션
  const [selectOptions, setSelectOptions] = useState({});

  // 컬럼 정의
  const columns = useMemo(() => ([
    {
      accessorKey: 'group_name',
      header: '그룹명',
      enableEditing: false,
      muiEditTextFieldProps: {
        slotProps: { htmlInput: { maxLength: 100 } }
      },
    },
    {
      accessorKey: 'group_grade',
      header: '그룹 등급',
      enableEditing: true,
      editVariant: 'select',
      editSelectOptions: selectOptions.cd017?.filter(o => o.use_yn === 'Y'),
      filterVariant: 'autocomplete',
      filterSelectOptions: selectOptions.cd017,
      muiEditTextFieldProps: {
        slotProps: { htmlInput: { maxLength: 100 } }
      },
      muiTableBodyCellProps: {
        align: 'right',
      },
    },
    {
      accessorKey: 'note',
      header: '비고',
      size: 400,
      enableEditing: true,
      muiEditTextFieldProps: {
        slotProps: { htmlInput: { maxLength: 100 } }
      },
    },
  ]), [selectOptions])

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
    // 행선택 시 행 정보를 알 수 있도록 콜백 등록
    enableRowSelection: true,
    onRowSelection: (selRows) => {
      if (selRows.length > 0) {
        setTimeout(() => {
          setRowSel(selRows[0]);
          // 그룹의 idx를 전달하여 그룹별로 허용된 메뉴 리스트들을 받아와 변수에 저장
          axiosInstance.post('/m7/getGroupMenu', { group_idx: selRows[0].idx })
            .then((res) => setSelectedMenus(res.data));
        }, 0);
      }
    },
  }
  /////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  /////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  /////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

  const csvConfig = mkConfig({
    fieldSeparator: ',',
    decimalSeparator: '.',
    useKeysAsHeaders: true,
  });

  const handleExportData = () => {
    const csv = generateCsv(csvConfig)(data);
    download(csvConfig)(csv);
  };

  /////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  /////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  /////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////


  // 첫 번째 행 자동 선택
  useEffect(() => {
    setTimeout(() => {
      tableRef.current?.tb?.setRowSelection({ [data[0]?.idx]: true });
      if (data[0]) {
        setRowSel(data[0]);
        axiosInstance.post('/m7/getGroupMenu', { group_idx: data[0].idx })
          .then((res) => setSelectedMenus(res.data));
      }
    }, 0);
  }, [data]);

  // 최초 데이터 로드
  useEffect(() => {
    const payload = { code: ['cd017'] };

    axiosInstance.post('api/getDropdown', JSON.stringify(payload))
      .then((res) => {
        const opt1 = res.data.common?.cd017?.map(item => ({
          value: item.code,
          label: item.code_name,
          code: item.code,
          use_yn: item.use_yn,
        })) ?? [];

        getFetch({ cd017: opt1 });
        setSelectOptions({ cd017: opt1 });
      })
      .catch((error) => {
        console.error('Error fetching data:', error);
      });
  }, [])

  // 데이터 조회
  const getFetch = (allOpts = selectOption) => {
    setIsLoading(true);

    axiosInstance.post(
      `/m7/getGroup`,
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

  // 데이터 수정
  const setFetch = (payload, t) => {
    axiosInstance.post(
      `/m7/setGroup`,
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

  // 메뉴 적용
  const saveMenus = () => {
    axiosInstance.post('/m7/setGroupMenu', {
      group_idx: rowSel.idx,
      menus: selectedMenus.filter(m => m.show === 'y').map(m => m.menu_id),
    })
      .then(() => {
        modalRef.current.open({
          message: '메뉴가 성공적으로 적용되었습니다.',
          confirmText: '확인',
          cancelText: '',
        });
      })
      .catch((error) => {
        modalRef.current.open({ message: error.response.data.message });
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
            label="그룹명"
            InputLabelProps={{ shrink: true }}
            value={form.group_name}
            onChange={e => setForm({ ...form, group_name: e.target.value })}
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
          size={{ xs: 12, lg: rowSel?.idx ? 10 : 12 }}
          sx={{
            height: {
              lg: '100%',
              xs: '50vh',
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

        {rowSel?.idx && (
          <Grid size={{ xs: 12, lg: 2 }}>
            <Box sx={{ height: '100%' }}>
              <Card sx={{ height: '100%' }}>
                <CardHeader title={<Typography variant="h6">메뉴 설정</Typography>} />
                <List>
                  {selectedMenus.map((menu) => (
                    <ListItem key={menu.menu_id} sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <Box sx={{ flex: 1 }}>{menu.menu_nm}</Box>
                      <Checkbox
                        checked={menu.show === 'y'}
                        onChange={(e) => {
                          setSelectedMenus(prev => prev.map(m =>
                            m.menu_id === menu.menu_id ? { ...m, show: e.target.checked ? 'y' : 'n' } : m
                          ))
                        }}
                      />
                    </ListItem>
                  ))}
                  <ListItem sx={{ justifyContent: 'flex-end' }}>
                    <Button variant="contained" onClick={saveMenus}>적용</Button>
                  </ListItem>
                </List>
              </Card>
            </Box>
          </Grid>
        )}

      </Grid>

    </>
  )
}

export default Example;
