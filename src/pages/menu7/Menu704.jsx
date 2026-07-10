import { useState, useEffect, useMemo, useRef } from 'react'
import { axiosInstance } from '../../utils/Axios';

import Cmt2 from '../../components/CustomMaterialTable2';
import Modal from '../../components/Modal';

import { Card, Grid, Box, Button, IconButton, Tooltip, FormControl, TextField, Select, MenuItem, InputLabel, CardHeader, Typography } from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import FileDownloadIcon from '@mui/icons-material/FileDownload';
import CloseIcon from '@mui/icons-material/Close';

import { mkConfig, generateCsv, download } from 'export-to-csv';
import LexicalEditor from '../../components/LexicalEditor';

/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////


// 거래처 관리
const Example = () => {
  // 폼 상태 관리
  const [form, setForm] = useState({ title: '' })

  // 데이터 상태 관리
  const [data, setData] = useState([])
  const [isError, setIsError] = useState(false)
  const [isLoading, setIsLoading] = useState(false)

  // 선택된 행 (null = 에디터 닫힘)
  // rowSel 초기값을 null로 — null이면 에디터 숨김, 객체면 표시
  const [rowSel, setRowSel] = useState(null)

  // 테이블 참조
  const tableRef = useRef()
  // 모달 참조
  const modalRef = useRef()
  const modalRef2 = useRef()
  // 저장/수정 후 첫 행 자동 선택 방지 플래그
  const skipAutoSelectRef = useRef(false)

  const [editorKey, setEditorKey] = useState(0);

  // 컬럼 정의
  const columns = useMemo(() => ([
    {
      accessorKey: 'title',
      header: '제목',
      enableEditing: true,
      size: 300,
      Cell: ({ cell }) => (
        <Typography variant="inherit" noWrap>{cell.getValue()}</Typography>
      ),
    },
    {
      accessorKey: 'use_yn',
      header: '사용여부',
      enableEditing: true,
      muiTableBodyCellProps: {
        align: 'center',
      },
    },
    {
      accessorKey: 'crt_by',
      header: '등록자',
      enableEditing: false,
    },
    {
      accessorKey: 'crt_at',
      header: '등록일시',
      enableEditing: false,
      muiTableBodyCellProps: { align: 'center' },
    },
    {
      accessorKey: 'upd_by',
      header: '수정자',
      enableEditing: false,
    },
    {
      accessorKey: 'upd_at',
      header: '수정일시',
      enableEditing: false,
      muiTableBodyCellProps: { align: 'center' },
    },
  ]), [])

  // 테이블 옵션 정의
  const tableOptions = {
    enableEditing: true,
    editDisplayMode: 'row',
    enableRowActions: true,
    renderRowActions: (t) => (
      <Box sx={{ display: 'flex' }}>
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

    // 260421 이승형 260421 이승형 260421 이승형 260421 이승형 260421 이승형 260421 이승형 260421 이승형 260421 이승형
    renderToolbarAlertBannerContent: ({ groupedAlert, selectedAlert, table }) => (
      <>
        {groupedAlert}
        {selectedAlert}
      </>
    ),

    enableRowSelection: true,
    // 행 선택 시 → rowSel에 데이터 세팅 → 에디터 표시
    // 행 해제 시 → rowSel = null → 에디터 숨김
    onRowSelection: (selRows) => {
      if (selRows.length > 0) {
        setTimeout(() => {
          const row = selRows[0]
          setEditorKey(prev => prev + 1)
          setRowSel({
            idx: row.idx,
            title: row.title,
            content: row.content,
            use_yn: row.use_yn === '사용' ? 'Y' : 'N',
          });
        }, 0);
      } else {
        setRowSel(null);
      }
    },
    // 260421 이승형 260421 이승형 260421 이승형 260421 이승형 260421 이승형 260421 이승형 260421 이승형 260421 이승형

  }

  /////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  /////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  /////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////


  // 260421 이승형 260421 이승형 260421 이승형 260421 이승형 260421 이승형 260421 이승형 260421 이승형 260421 이승형
  // 추가 클릭 이벤트
  // 추가 클릭 시 행 선택을 해제하고 lexical 추가 초기값을 세팅
  const addHandler = () => {
    tableRef.current?.tb?.setRowSelection({});
    setEditorKey(prev => prev + 1)
    setRowSel({ idx: 0, title: '', content: '', use_yn: 'Y' });
  }

  // 공지사항 저장 시 행 선택을 해제하고 lexical을 숨김
  const closeEditor = () => {
    skipAutoSelectRef.current = true;
    setRowSel(null);
    tableRef.current?.tb?.setRowSelection({});
  };
  // 260421 이승형 260421 이승형 260421 이승형 260421 이승형 260421 이승형 260421 이승형 260421 이승형 260421 이승형

  // editorForm.idx === 0 → 추가 (addFetch 호출)
  // editorForm.idx !== 0 → 수정 (setFetch 호출)
  const handleSave = (editorData) => {
    if (rowSel?.idx !== 0) {
      modalRef.current.open({
        message: '수정하시겠습니까?',
        cancelText: '취소',
        confirmText: '수정',
        onConfirm: () => {
          modalRef.current.close();
          setFetch(editorData);
        },
      });
    } else {
      modalRef.current.open({
        message: '저장하시겠습니까?',
        cancelText: '취소',
        confirmText: '저장',
        onConfirm: () => {
          modalRef.current.close();
          const { idx, ...data } = editorData;
          addFetch(data);
        },
      });
    }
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
    getFetch()
  }, [])

  // 첫 번째 행 자동 선택
  useEffect(() => {
    if (skipAutoSelectRef.current) {
      skipAutoSelectRef.current = false;
      return;
    }
    setTimeout(() => {
      tableRef.current?.tb?.setRowSelection({ [data[0]?.idx]: true });
    }, 0);
  }, [data]);

  // 데이터 조회
  const getFetch = () => {
    setIsLoading(true);

    axiosInstance.post(
      `/m7/getNotice`,
      JSON.stringify(form)
    )
      .then((res) => {

        const mapped = res.data.map(item => ({
          ...item,
          use_yn: item.use_yn === 'Y' ? '사용' : '미사용'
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
      `/m7/addNotice`,
      JSON.stringify(payload)
    )
      .then((res) => {
        // 260421 이승형 260421 이승형 260421 이승형 260421 이승형 260421 이승형 260421 이승형 260421 이승형 260421 이승형
        // 저장 성공 후 → closeEditor() 호출 → 테이블 선택 해제 + 에디터 숨김
        closeEditor();
        getFetch();
      })
      .catch((error) => {
        console.error('Error fetching data:', error);
      })
      .finally(() => {

      });
  }

  // 데이터 수정
  const setFetch = (payload) => {
    axiosInstance.post(
      `/m7/setNotice`,
      JSON.stringify(payload)
    )
      .then((res) => {
        closeEditor();
        getFetch();
        modalRef2.current.open({ message: '수정되었습니다.', autoCloseDelay: 1500 });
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
      `/m7/delNotice`,
      JSON.stringify(payload)
    )
      .then((res) => {
        if (rowSel !== null) closeEditor();
        else skipAutoSelectRef.current = true;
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
      <Modal ref={modalRef2} />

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
            label="제목"
            InputLabelProps={{ shrink: true }}
            value={form.title}
            onChange={e => setForm({ ...form, title: e.target.value })}
            slotProps={{ htmlInput: { maxLength: 100 } }}
          />

          <Button type="button" variant="contained" color="primary" size="medium" startIcon={<SearchIcon />} onClick={getFetch}>
            조회
          </Button>



        </div>

      </Card>

      <Grid container spacing={1} sx={{ flex: 1, minHeight: 0 }}>

        <Grid
          size={{ xs: 12, lg: rowSel ? 6 : 12 }}
          sx={{
            height: {
              lg: '100%',
              xs: rowSel ? '50vh' : '100%',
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
        {rowSel !== null && (
          <Grid
            size={{ xs: 12, lg: 6 }}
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
            <Card sx={{ height: '100%', overflowY: 'auto', position: 'relative' }}>
              <IconButton
                sx={{ position: 'absolute', top: 8, right: 8, zIndex: 1 }}
                onClick={closeEditor}
              >
                <CloseIcon />
              </IconButton>
              <LexicalEditor
                key={editorKey}
                initialIdx={rowSel.idx}
                initialTitle={rowSel.title}
                initialContent={rowSel.content}
                initialUseYn={rowSel.use_yn}
                onSubmit={handleSave}
              />
            </Card>
          </Grid>
        )}
      </Grid>

    </>
  )
}

export default Example;
