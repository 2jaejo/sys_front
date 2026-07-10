import { use, useEffect, useState, useCallback, forwardRef, useImperativeHandle } from 'react';
import {
  MaterialReactTable,
  useMaterialReactTable,
  MRT_EditActionButtons,
  MRT_ActionMenuItem,
  createRow,
  MRT_ExpandButton,
  MRT_ExpandAllButton,
  MRT_EditCellTextField,
} from 'material-react-table';
import {
  Box
  , IconButton
  , Tooltip
  , Button
  , MenuItem
  , Typography
  , Chip
  , DialogTitle
  , DialogContent
  , DialogActions,
  TextField

} from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import AddIcon from '@mui/icons-material/Add';
import ManageAccountsIcon from '@mui/icons-material/ManageAccounts';

import { PanoramaSharp } from '@mui/icons-material';
import { findParentElementFromClassName } from '@mui/x-data-grid/internals';


const DataTable = forwardRef(({
  tableRef = {},
  title = '',
  columns,
  rows,
  error,
  loading,
  refetch,
  initGroup = [], // 초기 그룹화 컬럼 배열
  initColumn = {}, // 초기 컬럼 가시성 설정 객체 (예: { columnKey: true/false })
  multiSelect = true, // 다중 선택 여부
  stickyHeader = true, // 헤더 고정 여부
  fullHeight = true, // 부모 높이 채우기 (옵션 확장)
  enableRowNumbers = true, // 행 번호 표시 여부


  // 밀도 설정 관련
  defaultDensity = 'compact', // 'compact' | 'comfortable' | 'spacious'
  columnVisibilityProp = {}, // 컬럼 가시성 설정 객체 (예: { columnKey: true/false })
  fontSize = '0.85rem', // 기본 폰트 사이즈

  contextMenu = null, // 컨텍스트 메뉴 컴포넌트 (예: <Menu>...</Menu>)
  tableOptions = {

  },

}, ref) => {

  // 🔑 부모에게 노출할 API 정의
  useImperativeHandle(ref, () => ({
    tb: table, // 전체 인스턴스 노출 (선택)
    setCreatingRow: table.setCreatingRow,
    getSelectedRowModel: () => table.getSelectedRowModel(),

  }));


  //data and fetching state
  const [data, setData] = useState(rows);
  const [isError, setIsError] = useState(error);
  const [isLoading, setIsLoading] = useState(loading);
  const [isRefetching, setIsRefetching] = useState(refetch);
  const [rowSelection, setRowSelection] = useState({});
  const [showColumnFilters, setShowColumnFilters] = useState(false);
  const [columnFilters, setColumnFilters] = useState([]);
  const [density, setDensity] = useState(defaultDensity);


  useEffect(() => {
    setData(rows);
    setIsError(error);
    setIsLoading(loading);
    setIsRefetching(refetch);
  }, [rows, error, loading, refetch]);



  const table = useMaterialReactTable({

    onTableInstanceChange: (instance) => {
      tableRef.current = instance;
    },
    localization: {
      noRecordsToDisplay: '데이터가 없습니다.',
      showHideSearch: '검색 숨기기/보이기',
      showHideFilters: '필터 숨기기/보이기',
      showHideColumns: '컬럼 숨기기/보이기',
      toggleDensity: '테이블 밀도 변경',
      filterByColumn: '컬럼별 필터링',
      clearSort: '정렬 초기화',
      sortByColumnAsc: '오름차순 정렬',
      sortByColumnDesc: '내림차순 정렬',
      clearFilter: '필터 초기화',
      groupByColumn: '컬럼 그룹화',
      ungroupByColumn: '컬럼 그룹화 해제',
      selectedCountOfRowCountRowsSelected: '선택된 행 [ {selectedCount} / {rowCount} ]',
      clearSelection: '선택 초기화',
      dropToGroupBy: '여기에 드롭하여 그룹화',
      cancel: '취소',
      save: '저장',
      searchResults: '검색 결과',
      searchResultsFound: '검색 결과 {count}개',
      clearSearch: '검색 초기화',
      groupedBy: '그룹화된 컬럼',
      hideColumn: '컬럼 숨기기',
      showColumn: '컬럼 보이기',
      showAllColumns: '모든 컬럼 보기',
      search: '검색',
      previousPage: '이전 페이지',
      goToPreviousPage: '이전 페이지로 이동',
      nextPage: '다음 페이지',
      goToNextPage: '다음 페이지로 이동',
      firstPage: '첫 페이지',
      lastPage: '마지막 페이지',
      pageIndex: '페이지 인덱스',
      pageSize: '페이지 크기',
      of: ' / ',
      rowsPerPage: '페이지 당 행 수',
    },

    defaultColumn: {
      minSize: 20, //allow columns to get smaller than default
      maxSize: 1000, //allow columns to get larger than default
      size: 140, //make columns wider by default
    },

    columns,

    data,

    getRowId: (row) => row.idx,

    groupedColumnMode: 'remove',
    // 초기 상태
    initialState: {
      columnVisibility: { idx: false, cp_cd: false, ...initColumn },
      showColumnFilters: false,
      density: defaultDensity,
      grouping: initGroup,
      expanded: true,
      pagination: { pageIndex: 0, pageSize: 1000 },
      columnOrder: [
        'mrt-row-expand',
        'mrt-row-actions',
        'mrt-row-select',
        'mrt-row-numbers',
        ...columns.map(col => col.accessorKey || col.id)
      ]
    },

    // 상태 관리
    state: {
      isLoading: isLoading,
      showAlertBanner: isError,
      showProgressBars: isRefetching,
      rowSelection,
      showColumnFilters,
      columnFilters,
      columnOrder: [
        'mrt-row-expand',
        'mrt-row-actions',
        'mrt-row-select',
        'mrt-row-numbers',
        ...columns.map(col => col.accessorKey || col.id)
      ]

      // columnVisibility:(prev) => ({ ...prev, ...initColumn }),

    },

    onShowColumnFiltersChange: (showColFiltersUpdater) => {

      if (!showColFiltersUpdater) {
        setColumnFilters([]);
      }

      setShowColumnFilters(showColFiltersUpdater);
    },
    onColumnFiltersChange: setColumnFilters,

    // 컬럼 숨기기/보이기
    // enableHiding: false,

    // 셀 클릭으로 복사 https
    // enableClickToCopy: true,

    // 행 번호
    enableRowNumbers,

    // 선택
    enableRowSelection: true,
    enableMultiRowSelection: multiSelect,
    onRowSelectionChange: useCallback(
      (updater) => {
        setRowSelection((prev) => {
          const next = typeof updater === 'function' ? updater(prev) : updater;

          // 부모 콜백에도 선택 행 전달 (옵션)
          if (typeof tableOptions?.onRowSelection === 'function') {
            const selectedRows = Array.isArray(data)
              ? data.filter((r) => r && r.idx !== undefined && next[r.idx])
              : [];
            tableOptions.onRowSelection(selectedRows, next);
          }

          return next;
        });
      },
      [data, tableOptions]
    ),

    // 밀도 토글
    enableDensityToggle: true,

    // 페이징
    enablePagination: true,
    paginationDisplayMode: 'pages',
    muiPaginationProps: () => ({
      color: 'primary',
      shape: 'rounded',
      showRowsPerPage: true,
      variant: 'outlined',
      rowsPerPageOptions: [5, 10, 20, 50, 100, 1000],
    }),

    // 전체화면
    enableFullScreenToggle: false,

    // 그룹화
    enableGrouping: true,

    // 컬럼 리사이징
    enableColumnResizing: true,
    columnResizeMode: 'onEnd',

    // 가상화
    enableRowVirtualization: true,
    enableColumnVirtualization: true,

    // 헤더고정
    enableStickyHeader: stickyHeader,

    // 셀 액션 메뉴
    enableCellActions: contextMenu ? true : false,
    renderCellActionMenuItems: contextMenu,


    // Row actions 컬럼의  버튼 간격 조절
    displayColumnDefOptions: {
      'mrt-row-actions': {
        visibleInShowHideMenu: false,
        size: 80,
        grow: false,
        muiTableBodyCellProps: {
          sx: {
            '& > div': {
              gap: 0,
            },
            borderRight: '1px solid #dddddd'
          },
        },
      },
      'mrt-row-numbers': {
        visibleInShowHideMenu: false,
        muiTableHeadCellProps: {
          children: 'No.',
        },
        muiTableBodyCellProps: {
          align: 'right',
        },
      },
      'mrt-row-select': {
        visibleInShowHideMenu: false,
        muiTableBodyCellProps: {
          align: 'center',
        },
      },
      'mrt-row-expand': {
        enableResizing: true,
        size: 240,
        minSize: 30,
        maxSize: 300,
        Cell: ({ row, table, cell }) => {
          if (row.getIsGrouped()) {
            const { grouping } = table.getState();
            const groupKey = grouping[row.depth];

            const column = columns.find(col => col.accessorKey === groupKey);

            let displayValue = row.groupingValue;

            if (column?.Cell) {
              displayValue = column.Cell({ row, cell: { getValue: () => row.original[groupKey] } });
            }

            if (displayValue === 'null' || displayValue === null || displayValue === '' || displayValue === undefined)
              displayValue = '(정보없음)'

            return (
              <>
                <MRT_ExpandButton row={row} table={table} />
                {displayValue}
              </>
            );
          }

          // 260428 이승형 260428 이승형 260428 이승형 260428 이승형 260428 이승형 260428 이승형 260428 이승형 260428 이승형
          // remove: 그룹화된 컬럼은 테이블에서 제거되며, 집계 값만 mrt-row-expand 디스플레이 컬럼의 확장 버튼 옆에 표시
          // 그래서 그룹화 상태에서는 해당 컬럼이 mrt_row_expand로 대체된다.
          // 현재 테이블의 그룹화 상태와 편집 중인 행 정보를 가져옴
          const { grouping, editingRow } = table.getState();

          // 현재 렌더링 중인 행이 편집 중인 행인지 확인
          const isEditing = editingRow?.id === row.id;

          if (isEditing && grouping.length > 0) {
            return (
              <>
                <MRT_ExpandButton row={row} table={table} />
                {grouping.map((groupKey) => {

                  // groupKey(예: 'group_name')에 해당하는 컬럼 인스턴스를 가져옴
                  const col = table.getColumn(groupKey);
                  if (!col) return null;

                  // groupedColumnMode: 'remove'로 인해 해당 셀이 실제로 존재하지 않으므로
                  // MRT_EditCellTextField가 요구하는 cell 객체를 직접 만들어줌
                  const fakeCell = {
                    // 셀 고유 ID
                    id: `${row.id}_${groupKey}`,
                    // 셀 값 반환: 편집 중 변경된 값(_valuesCache) 우선, 없으면 원본값
                    getValue: () => row._valuesCache[groupKey] ?? row.original[groupKey],
                    // 셀이 속한 행
                    row,
                    // 셀이 속한 컬럼
                    column: col,
                    // MRT 내부에서 사용하는 컨텍스트 반환 함수
                    // MRT 내부에서 렌더링할 때 컴포넌트들이 cell.getContext()를 호출해서 
                    // cell, column, row, table 정보를 가져옴
                    getContext: () => ({ cell: fakeCell, column: col, row, table }),
                  };

                  // 만들어진 fakeCell로 편집 컴포넌트 렌더링
                  return <MRT_EditCellTextField key={groupKey} cell={fakeCell} table={table} />;
                })}
              </>
            );
          }
          // 260428 이승형 260428 이승형 260428 이승형 260428 이승형 260428 이승형 260428 이승형 260428 이승형 260428 이승형

          return <MRT_ExpandButton row={row} table={table} />;
        },
      },
    },

    // 렌더링 (상단)
    // renderTopToolbarCustomActions: () => (
    //   <Typography variant="h6" sx={{ p: 0 }}>{title}</Typography>
    // ),

    // 렌더링 (하단)


    //optionally customize modal content
    renderCreateRowDialogContent: ({ table, row, internalEditComponents }) => {
      return (
        <Box sx={{ padding: '1rem' }}>
          <DialogTitle variant="h6">추가</DialogTitle>
          <DialogContent
            sx={{
              display: 'flex',
              flexDirection: 'column',
              gap: '2rem',
              overflow: 'auto',
              paddingTop: '1rem !important',
            }}
          >
            {table.getState().grouping.map((columnId) => {
              const column = table.getColumn(columnId);
              if (!column) return null;

              const editVariant = column.columnDef.editVariant;
              const selectOptions = column.columnDef.editSelectOptions || [];

              if (editVariant === 'select') {
                return (
                  <TextField
                    key={columnId}
                    select
                    label={column.columnDef.header}
                    size='small'
                    variant="outlined"
                    defaultValue={row._valuesCache[columnId] ?? ''}
                    onChange={(e) => row._valuesCache[columnId] = e.target.value}
                  >
                    {selectOptions.map((option) => {
                      // MRT select options는 string 또는 { label, value } 형태 둘 다 가능
                      const value = typeof option === 'string' ? option : option.value;
                      const label = typeof option === 'string' ? option : option.label;
                      return (
                        <MenuItem key={value} value={value}>
                          {label}
                        </MenuItem>
                      );
                    })}
                  </TextField>
                );
              }

              return (
                <TextField
                  key={columnId}
                  label={column.columnDef.header}
                  size='small'
                  variant="outlined"
                  defaultValue={row._valuesCache[columnId] ?? ''}
                  onChange={(e) => row._valuesCache[columnId] = e.target.value}
                />
              );
            })}
            {internalEditComponents}
          </DialogContent>
          <DialogActions>
            <MRT_EditActionButtons variant="text" table={table} row={row} />
          </DialogActions>
        </Box>
      );
    },


    // 테이블 제목 (상단 툴바)
    // renderTopToolbar: () => (
    //   <Box sx={{ px: 2, py: 1, fontWeight: 'bold', fontSize: '1.1rem', color: 'var(--text-primary)' }}>
    //     {tableOptions?.title || '데이터 테이블'}
    //   </Box>
    // ),

    // 상태 표시줄 옵션
    positionToolbarAlertBanner: 'top',
    // positionToolbarDropZone: 'top',
    // renderToolbarAlertBannerContent: (params) => {},
    // rowPinningDisplayMode: 'select-bottom',
    // 상태 표시줄 커스텀 렌더링 (예: 에러 메시지, 선택된 행 정보, 그룹핑 상태 등)
    renderToolbarAlertBannerContent: ({ groupedAlert, selectedAlert, table }) => (
      <>
        {groupedAlert}
        {/* {selectedAlert}  */}
      </>
    ),


    muiTopToolbarProps: {
      sx: {
        "& .MuiBox-root": {
          minHeight: '3.5rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          p: '0 0 0 10px',
        },
      },
    },

    muiBottomToolbarProps: {
      sx: {
        "& .MuiBox-root": {
          minHeight: '3.5rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          p: '0 0 0 10px',
        },
      },
    },

    // 에러 상태 배너
    muiToolbarAlertBannerProps: isError ? {
      color: 'error',
      children: 'Error loading data',
      sx: {
        "& .MuiAlert-message": {
          p: 0,
        },

      },
    } : {
      sx: {
        "& .MuiAlert-message": {
          p: 0,
        },

      },
    },

    // 테이블 페이퍼 높이 조절
    muiTablePaperProps: fullHeight ? {
      sx: {
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
      }
    } : undefined,

    // 테이블 컨테이너 높이 조절
    muiTableContainerProps: fullHeight ? {
      sx: {
        flex: 1,
        height: '100%',
        minHeight: 0,
        overflow: 'auto', // 스크롤 영역
      }
    } : {
      sx: {
        minHeight: '200px',
        height: '100%',
        overflow: 'auto',
      }
    },




    // 편집 모드 텍스트필드 스타일
    muiEditTextFieldProps: {
      variant: 'outlined',
      // sx: {
      //   fontSize: '12px',
      //   '& .MuiInputBase-root': {
      //     height: 26,
      //   },
      //   '& input': {
      //     padding: '4px 6px',
      //   },
      // },
    },

    // 상단 툴바
    // muiTopToolbarProps: {
    //   sx: {
    //     minHeight: 26,
    //     // padding: '4px 8px',
    //   },
    // },

    // 하단 툴바
    // muiBottomToolbarProps: {
    //   sx: {
    //     '& .MuiLinearProgress-root': {
    //       display: 'none', // 하단 progress bar 숨김
    //     },
    //     minHeight: 56,
    //   }
    // },

    muiTableBodyProps: {
      sx: {
        //stripe the rows, make odd rows a darker color
        '& tr:nth-of-type(odd) > td': {
          backgroundColor: '#f5f5f5',
        },
      },
    },

    muiTableProps: {
      sx: {
        caption: {
          captionSide: 'top',
        },
      },
    },
    muiTableHeadCellProps: {
      sx: {
        fontSize,
        borderRight: '1px solid #dddddd',
        '& .Mui-TableHeadCell-Content': {
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          width: '100%',
        },
      },
    },
    muiTableBodyCellProps: {
      sx: {
        fontSize,
        borderRight: '1px solid #dddddd',
      },
    },



    // 테이블 바디 행 스타일
    // muiTableBodyRowProps:{
    //   sx: {
    //     height: 26,
    //   },
    // },



    // 추가 옵션들
    ...tableOptions,

  });

  // 부모 콜백으로 선택된 행 전달
  // useEffect(() => {
  //   if (typeof tableOptions.onRowSelectionChange !== 'function') return;
  //   try {
  //     const selectedRows = Array.isArray(data)
  //       ? data.filter((r) => r && r.idx !== undefined && rowSelection[r.idx])
  //       : [];
  //     onRowSelectionChange(selectedRows, rowSelection);
  //   } catch (e) {
  //     // 안전하게 무시
  //   }
  // }, [rowSelection, data, tableOptions.onRowSelectionChange]);

  // useEffect(() => {
  //   //fetch data based on row selection state or something
  // }, [table.getState().rowSelection]);

  return (
    <div
      style={{
        height: fullHeight ? '100%' : 'auto',
        minHeight: 0,
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <MaterialReactTable table={table} />
    </div>
  );
});

export default DataTable;
