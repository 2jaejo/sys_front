import { useState, useEffect, useRef, useCallback } from 'react'
import { axiosInstance } from '../../utils/Axios';

import Modal from '../../components/Modal';

import { Card, Grid, Box, Button, FormControl, TextField, Select, MenuItem, InputLabel } from '@mui/material';
import TodayIcon from '@mui/icons-material/Today';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import AddIcon from '@mui/icons-material/Add';

import dayjs from 'dayjs';

import ToastCalendar from '@toast-ui/calendar';
import '@toast-ui/calendar/dist/toastui-calendar.min.css';

/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////


// 생산계획
const Example = () => {
  // 260429 이승형 260429 이승형 260429 이승형 260429 이승형 260429 이승형 260429 이승형 260429 이승형 260429 이승형
  // 수주/수주상세/설비 목록 - 모달에서 입력값을 세팅하기 위한 ref 변수
  const selectOptionsRef = useRef({ orders: [], order_details: [], equips: [] });
  // 260429 이승형 260429 이승형 260429 이승형 260429 이승형 260429 이승형 260429 이승형 260429 이승형 260429 이승형

  //추가 캘린더
  const addCalendarRef = useRef({});
  //수정 캘린더
  const editCalendarRef = useRef({});

  // 모달 참조
  const modalRef = useRef()
  const modalRef2 = useRef()

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////



  // 캘린더 DOM 컨테이너 참조 (JS 인스턴스가 마운트될 div)
  const calendarContainerRef = useRef();
  // TUI Calendar 인스턴스 참조 (React 렌더링과 무관하게 직접 제어)
  const calInstance = useRef(null);
  // 헤더에 표시할 현재 날짜 범위 텍스트 (예: 2026-04, 2026-04-01 ~ 2026-04-07)
  const [selectedDateRangeText, setSelectedDateRangeText] = useState('');
  // 현재 캘린더 뷰 모드: 'month' | 'week' | 'day'
  const [selectedView, setSelectedView] = useState('day');

  // 날짜 헬퍼: 시간 덧셈
  const addHours = (date, hours) => {
    const d = new Date(date);
    d.setHours(d.getHours() + hours);
    return d;
  };

  // 뷰 모드 옵션 (Select 드롭다운용)
  const viewModeOptions = [
    { title: '일', value: 'day' },
    { title: '주', value: 'week' },
    { title: '월', value: 'month' },
  ];

  // TUI Calendar 인스턴스 반환 헬퍼
  const getCalInstance = useCallback(() => {
    return calInstance.current;
  }, []);

  // 현재 뷰에 맞는 날짜 범위 텍스트를 계산해 상태에 저장
  const updateRenderRangeText = useCallback(() => {

    const calInstance = getCalInstance();
    if (!calInstance) {
      setSelectedDateRangeText('');
      return;
    }

    const viewName = calInstance.getViewName();
    const calDate = calInstance.getDate();
    const rangeStart = calInstance.getDateRangeStart();
    const rangeEnd = calInstance.getDateRangeEnd();

    let year = calDate.getFullYear();
    let month = calDate.getMonth() + 1;
    let date = calDate.getDate();
    let dateRangeText = '';

    let start = '';
    let end = '';

    switch (viewName) {
      case 'month': {
        dateRangeText = `${year}-${month}`;
        start = dateRangeText;
        break;
      }
      case 'week': {
        year = rangeStart.getFullYear();
        month = rangeStart.getMonth() + 1;
        date = rangeStart.getDate();
        const endMonth = rangeEnd.getMonth() + 1;
        const endDate = rangeEnd.getDate();

        start = `${year}-${month < 10 ? '0' : ''}${month}-${date < 10 ? '0' : ''}${date}`;
        end = `${year}-${endMonth < 10 ? '0' : ''}${endMonth}-${endDate < 10 ? '0' : ''
          }${endDate}`;
        dateRangeText = `${start} ~ ${end}`;

        break;
      }
      default:
        dateRangeText = `${year}-${month}-${date}`;
        start = dateRangeText;
    }

    console.group('updateRenderRangeText');
    console.log('viewName: ', viewName);
    console.log('updateRenderRangeText: ', dateRangeText);
    console.log('start: ', start);
    console.log('end: ', end);
    console.groupEnd();
    getFetch();

    setSelectedDateRangeText(dateRangeText);
  }, [getCalInstance]);

  // selectedView 변경 시 캘린더 뷰 전환 및 날짜 범위 텍스트 갱신
  useEffect(() => {
    if (calInstance.current) {
      calInstance.current.changeView(selectedView);
      updateRenderRangeText();
    }

  }, [selectedView, updateRenderRangeText]);

  // 이벤트 렌더링 완료 후 콜백
  const onAfterRenderEvent = (res) => {
    console.group('onAfterRenderEvent');
    console.log('Event Info : ', res.title);
    console.groupEnd();
  };

  // 이벤트 삭제 전 콜백 - 인스턴스에서 직접 삭제 처리
  const onBeforeDeleteEvent = (res) => {
    console.group('onBeforeDeleteEvent');
    console.log('Event Info : ', res.title);
    console.groupEnd();

    const { id, calendarId } = res;
    getCalInstance().deleteEvent(id, calendarId);
  };

  // 뷰 모드 Select 변경 핸들러
  const onChangeSelect = (ev) => {
    setSelectedView(ev.target.value);
  };

  // 요일 헤더 클릭 콜백
  const onClickDayName = (res) => {
    console.group('onClickDayName');
    console.log('Date : ', res.date);
    console.groupEnd();
  };

  // 이전/다음/오늘 네비게이션 버튼 클릭 핸들러
  // data-action 속성값(move-prev, move-next, move-today)에서 메서드명을 추출해 인스턴스에 호출
  const onClickNavi = (ev) => {
    if ((ev.target).tagName === 'BUTTON') {
      const button = ev.target;
      const actionName = (button.getAttribute('data-action') ?? 'month').replace('move-', '');
      getCalInstance()[actionName]();
      updateRenderRangeText();
    }
  };

  // 타임존 패널 접기/펼치기 버튼 클릭 콜백 - 접힘 여부에 따라 좌측 너비 테마 적용
  const onClickTimezonesCollapseBtn = (timezoneCollapsed) => {
    console.group('onClickTimezonesCollapseBtn');
    console.log('Is Timezone Collapsed?: ', timezoneCollapsed);
    console.groupEnd();

    const newTheme = {
      'week.daygridLeft.width': '100px',
      'week.timegridLeft.width': '100px',
    };
    getCalInstance().setTheme(newTheme);
  };

  // 이벤트 수정(드래그/리사이즈/팝업 수정) 전 콜백 - 변경사항을 인스턴스에 반영
  // 260429 이승형 260429 이승형 260429 이승형 260429 이승형 260429 이승형 260429 이승형 260429 이승형 260429 이승형
  // 목적 : 드래그 이동/리사이즈 시 캘린더 UI 즉시 반영 + DB에 변경된 기간 저장
  // 의도 : 사용자가 이벤트를 옮기는 순간 DB도 같이 업데이트되어 새로고침 없이 상태 유지
  const onBeforeUpdateEvent = (updateData) => {
    const targetEvent = updateData.event;
    const changes = { ...updateData.changes };
    getCalInstance().updateEvent(targetEvent.id, targetEvent.calendarId, changes);

    setFetch({
      idx: targetEvent.raw.idx,
      equip_idx: changes.calendarId ?? targetEvent.raw.equip_idx,
      start_dt: dayjs(changes.start ?? targetEvent.start).format('YYYY-MM-DDTHH:mm'),
      end_dt: dayjs(changes.end ?? targetEvent.end).format('YYYY-MM-DDTHH:mm'),
    });
  };
  // 260429 이승형 260429 이승형 260429 이승형 260429 이승형 260429 이승형 260429 이승형 260429 이승형 260429 이승형

  // 이벤트 클릭 콜백
  // 260429 이승형 260429 이승형 260429 이승형 260429 이승형 260429 이승형 260429 이승형 260429 이승형 260429 이승형
  // 목적 : 캘린더 이벤트 클릭 시 생산계획 수정/삭제 모달 표시
  // 의도 : event.raw에 DB 원본 데이터가 담겨 있어 별도 통신 없이 editRef에 세팅
  //        수정 후 getFetch로 재조회해 캘린더와 DB 동기화
  const onClickEvent = (res) => {
    const raw = res.event.raw;

    // 추가/변경 시 선택 가능한 목록은 활성 항목만 (soft-delete된 항목은 제외)
    const orderOptions = selectOptionsRef.current.orders;
    const orderDetailOptions = selectOptionsRef.current.order_details;
    const equipOptions = selectOptionsRef.current.equips;

    // 현재 값이 soft-delete로 활성 목록에서 빠졌을 수 있음 → 그 경우 get202가 내려준
    // raw 이름으로 표시만 해주고(아래 renderValue), 선택 목록 자체에는 끼워넣지 않음
    const matchedOrder = orderOptions.find(o => o.idx === raw.order_idx);
    const matchedDetail = orderDetailOptions.find(d => d.idx === raw.order_detail_idx);
    const initialOrderIdx = matchedOrder ? matchedOrder.idx : (raw.order_idx ?? '');
    const initialDetailIdx = matchedDetail ? matchedDetail.idx : (raw.order_detail_idx ?? '');

    editCalendarRef.current = {
      idx: raw.idx,
      order_detail_idx: raw.order_detail_idx,
      equip_idx: raw.equip_idx,
      start_dt: dayjs(res.event.start).format('YYYY-MM-DDTHH:mm'),
      end_dt: dayjs(res.event.end).format('YYYY-MM-DDTHH:mm'),
    };

    const buildEditContent = (orderIdx = initialOrderIdx) => (
      <Box sx={{ display: 'flex', paddingTop: 1, flexDirection: 'column', gap: 2 }}>
        <FormControl size="small">
          <InputLabel shrink>수주번호</InputLabel>
          <Select label="수주번호" defaultValue={orderIdx} displayEmpty
            renderValue={(val) => {
              const o = orderOptions.find(o => o.idx === val);
              return o ? o.order_no : (val === raw.order_idx ? raw.order_no : '');
            }}
            onChange={e => {
              editCalendarRef.current.order_detail_idx = '';
              modalRef.current.update({ content: buildEditContent(e.target.value) });
            }}>
            {orderOptions.map(o => (
              <MenuItem key={o.idx} value={o.idx}>{o.order_no}</MenuItem>
            ))}
          </Select>
        </FormControl>
        <FormControl size="small" disabled={!orderIdx}>
          <InputLabel shrink>제품</InputLabel>
          <Select label="제품"
            defaultValue={orderIdx === initialOrderIdx ? initialDetailIdx : ''}
            displayEmpty
            renderValue={(val) => {
              const d = orderDetailOptions.find(d => d.idx === val);
              return d ? d.item_name : (val === raw.order_detail_idx ? raw.item_name : '');
            }}
            onChange={e => { editCalendarRef.current.order_detail_idx = e.target.value; }}>
            {orderDetailOptions
              .filter(d => String(d.order_idx) === String(orderIdx))
              .map(d => (
                <MenuItem key={d.idx} value={d.idx}>{d.item_name}</MenuItem>
              ))}
          </Select>
        </FormControl>
        <FormControl size="small">
          <InputLabel shrink>설비</InputLabel>
          <Select label="설비" defaultValue={String(raw.equip_idx)}
            renderValue={(val) => {
              const e = equipOptions.find(e => String(e.idx) === val);
              return e ? e.equipment_name : (val === String(raw.equip_idx) ? raw.equipment_name : '');
            }}
            onChange={e => { editCalendarRef.current.equip_idx = e.target.value }}>
            {equipOptions.map(e => (
              <MenuItem key={e.idx} value={String(e.idx)}>{e.equipment_name}</MenuItem>
            ))}
          </Select>
        </FormControl>
        <TextField size="small" type="datetime-local" label="시작시간"
          InputLabelProps={{ shrink: true }}
          defaultValue={editCalendarRef.current.start_dt}
          onChange={e => { editCalendarRef.current.start_dt = e.target.value }} />
        <TextField size="small" type="datetime-local" label="종료시간"
          InputLabelProps={{ shrink: true }}
          defaultValue={editCalendarRef.current.end_dt}
          onChange={e => { editCalendarRef.current.end_dt = e.target.value }} />
      </Box>
    );

    modalRef.current.open({
      title: '생산계획 수정',
      content: buildEditContent(),
      cancelText: '취소',
      confirmText: '수정',
      onConfirm: () => {
        modalRef.current.close();
        setFetch({ ...editCalendarRef.current });
      },
      confirmText2: '삭제',
      confirmColor2: 'error',
      onConfirm2: () => {
        modalRef2.current.open({
          message: '삭제 후 해당 항목을 사용 중인 곳에서 변경이 불가능합니다. 삭제하시겠습니까?',
          cancelText: '취소',
          confirmText: '삭제',
          confirmColor: 'error',
          onConfirm: () => {
            modalRef2.current.close();
            modalRef.current.close();
            delFetch({ idx: editCalendarRef.current.idx });
          },
        });
      },
    });
  };

  // 260429 이승형 260429 이승형 260429 이승형 260429 이승형 260429 이승형 260429 이승형 260429 이승형 260429 이승형
  // 목적 : 생산계획 추가 모달 - 버튼 클릭과 날짜 드래그 양쪽에서 재사용
  // 의도 : buildContent를 addHandler 안에 두어 addCalendarRef를 클로저로 참조,
  //        수주 선택 시 update()로 제품 목록 실시간 갱신
  const addHandler = (start = new Date(), end = dayjs().add(1, 'hour').toDate()) => {
    addCalendarRef.current = {
      prod_no: '',
      order_idx: '',
      order_detail_idx: '',
      equip_idx: '',
      start_dt: dayjs(start).format('YYYY-MM-DDTHH:mm'),
      end_dt: dayjs(end).format('YYYY-MM-DDTHH:mm'),
    };

    const buildContent = (orderIdx = '') => (
      <Box sx={{ display: 'flex', paddingTop: 1, flexDirection: 'column', gap: 2 }}>
        <TextField
          size="small"
          label="계획번호"
          InputLabelProps={{ shrink: true }}
          inputProps={{ maxLength: 50 }}
          defaultValue=""
          onChange={e => { addCalendarRef.current.prod_no = e.target.value }}
        />
        <FormControl size="small">
          <InputLabel shrink>수주번호</InputLabel>
          <Select label="수주번호" defaultValue="" displayEmpty
            onChange={e => {
              addCalendarRef.current.order_idx = e.target.value;
              addCalendarRef.current.order_detail_idx = '';
              modalRef.current.update({ content: buildContent(e.target.value) });
            }}>
            <MenuItem value={''} sx={{ display: 'none' }}>-- 선택 --</MenuItem>
            {selectOptionsRef.current.orders.map(o => (
              <MenuItem key={o.idx} value={o.idx}>{o.order_no}</MenuItem>
            ))}
          </Select>
        </FormControl>
        <FormControl size="small" disabled={!orderIdx}>
          <InputLabel shrink>제품</InputLabel>
          <Select label="제품" defaultValue="" displayEmpty
            onChange={e => { addCalendarRef.current.order_detail_idx = e.target.value; }}>
            <MenuItem value={''} sx={{ display: 'none' }}>{orderIdx ? '-- 선택 --' : '수주를 선택해주세요.'}</MenuItem>
            {selectOptionsRef.current.order_details
              .filter(d => String(d.order_idx) === String(orderIdx))
              .map(d => (
                <MenuItem key={d.idx} value={d.idx}>{d.item_name}</MenuItem>
              ))}
          </Select>
        </FormControl>
        <FormControl size="small">
          <InputLabel shrink>설비</InputLabel>
          <Select label="설비" defaultValue="" displayEmpty
            onChange={e => { addCalendarRef.current.equip_idx = e.target.value; }}>
            <MenuItem value={''} sx={{ display: 'none' }}>-- 선택 --</MenuItem>
            {selectOptionsRef.current.equips.map(e => (
              <MenuItem key={e.idx} value={e.idx}>{e.equipment_name}</MenuItem>
            ))}
          </Select>
        </FormControl>
        <TextField size="small" type="datetime-local" label="시작시간"
          InputLabelProps={{ shrink: true }}
          defaultValue={addCalendarRef.current.start_dt}
          onChange={e => { addCalendarRef.current.start_dt = e.target.value }} />
        <TextField size="small" type="datetime-local" label="종료시간"
          InputLabelProps={{ shrink: true }}
          defaultValue={addCalendarRef.current.end_dt}
          onChange={e => { addCalendarRef.current.end_dt = e.target.value }} />
      </Box>
    );

    modalRef.current.open({
      title: '생산계획 추가',
      content: buildContent(),
      confirmText: '추가',
      confirmColor: 'success',
      cancelText: '취소',
      onCancel: () => {
        getCalInstance()?.clearGridSelections?.();
        modalRef.current.close();
      },
      onConfirm: () => {
        if (!addCalendarRef.current.order_detail_idx) {
          modalRef2.current.open({ message: '수주 및 제품을 선택해주세요.' });
          return;
        }
        if (!addCalendarRef.current.equip_idx) {
          modalRef2.current.open({ message: '설비를 선택해주세요.' });
          return;
        }
        const { order_idx, ...payload } = addCalendarRef.current;
        getCalInstance()?.clearGridSelections?.();
        modalRef.current.close();
        addFetch(payload);
      },
    });
  };

  // 날짜 드래그 시 addHandler 호출
  const onSelectDateTime = (selection) => {
    addHandler(selection.start, selection.end);
  };
  // 260429 이승형 260429 이승형 260429 이승형 260429 이승형 260429 이승형 260429 이승형 260429 이승형 260429 이승형
  // 260429 이승형 260429 이승형 260429 이승형 260429 이승형 260429 이승형 260429 이승형 260429 이승형 260429 이승형

  // 캘린더 마운트: 컴포넌트 최초 렌더링 시 TUI Calendar 인스턴스 생성 및 이벤트 핸들러 등록
  // 의존성 배열을 []로 고정해 한 번만 실행 (뷰 변경은 별도 useEffect에서 처리)
  useEffect(() => {
    if (!calendarContainerRef.current) return;

    const cal = new ToastCalendar(calendarContainerRef.current, {
      usageStatistics: false,
      defaultView: selectedView,
      week: {
        startDayOfWeek: 0, // 일요일 시작
        dayNames: ['일', '월', '화', '수', '목', '금', '토'],
        workweek: false, // 주말 포함
        showTimezoneCollapseButton: false,
        timezonesCollapsed: false,
        hourStart: 5,
        hourEnd: 23,
        narrowWeekend: false,
        eventView: ['time'], // 뷰에서 이벤트 표시 여부
        taskView: ['milestone', 'task'] // 뷰에서 작업 표시 여부
      },
      month: {
        startDayOfWeek: 0, // 일요일 시작
        dayNames: ['일', '월', '화', '수', '목', '금', '토'],
        visibleWeeksCount: 0, // 주 표시
      },
      calendars: [], // 캘린더 그룹은 getDropdown 후 setCalendars()로 동적 세팅
      timezone: {
        zones: [
          {
            timezoneName: 'Asia/Seoul',
            displayLabel: 'UTC+9:00',
            tooltip: 'Seoul'
          }

        ],
      },
      useDetailPopup: false,
      useFormPopup: false,
      template: {
        time(event) {
          const { start, end, title, raw } = event;
          const tooltip = [
            `생산계획번호: ${raw.prod_no}`,
            `제품명: ${title}`,
            `설비명: ${raw.equipment_name}`,
            `수주번호: ${raw.order_no}`,
            `기간: ${dayjs(start).format('YYYY-MM-DD HH:mm')} ~ ${dayjs(end).format('YYYY-MM-DD HH:mm')}`,
          ].join('\n');

          return `<span title="${tooltip}" style="color: white;">${raw.prod_no} | ${raw.equipment_name} | ${title}: [${dayjs(start).format('YYYY-MM-DD HH:mm')}] ~ [${dayjs(end).format('YYYY-MM-DD HH:mm')}] </span>`;
        },
        allday(event) {
          const { start, end, title, raw } = event;
          const tooltip = [
            `생산계획번호: ${raw.prod_no}`,
            `제품명: ${title}`,
            `설비명: ${raw.equipment_name}`,
            `수주번호: ${raw.order_no}`,
            `기간: ${dayjs(start).format('YYYY-MM-DD HH:mm')} ~ ${dayjs(end).format('YYYY-MM-DD HH:mm')}`,
          ].join('\n');

          return `<span title="${tooltip}" style="color: gray;">${title}</span>`;
        },
      },
    });

    // 이벤트 핸들러 등록 (React props 대신 .on() 방식으로 바인딩)
    cal.on('afterRenderEvent', onAfterRenderEvent);
    cal.on('selectDateTime', onSelectDateTime);
    cal.on('beforeUpdateEvent', onBeforeUpdateEvent);
    cal.on('beforeDeleteEvent', onBeforeDeleteEvent);
    cal.on('clickDayname', onClickDayName);
    cal.on('clickEvent', onClickEvent);
    cal.on('clickTimezonesCollapseBtn', onClickTimezonesCollapseBtn);

    // ref에 인스턴스 저장 후 날짜 범위 텍스트 초기화
    calInstance.current = cal;
    updateRenderRangeText();

    // 컴포넌트 언마운트 시 인스턴스 제거 (메모리 누수 방지)
    return () => {
      cal.destroy();
      calInstance.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);



  /////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  /////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  /////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////


  // 초기화
  // 260429 이승형 260429 이승형 260429 이승형 260429 이승형 260429 이승형 260429 이승형 260429 이승형 260429 이승형
  // 목적 : 수주/수주상세/설비를 초기 1회 통신으로 받아 selectOptions에 저장
  // 의도 : equips로 캘린더 색상 그룹 동적 세팅, 이후 모달에서 클라이언트 필터로만 사용해 불필요한 통신 제거
  useEffect(() => {
    axiosInstance.post('/api/getDropdown', JSON.stringify({ type: ['orders', 'order_details', 'proc_equips'] }))
      .then((res) => {
        const orders = res.data.orders ?? [];
        const order_details = res.data.order_details ?? [];
        const equips = res.data.proc_equips ?? [];

        selectOptionsRef.current = { orders, order_details, equips };

        // 장비별로 어떤 색깔의 이벤트를 표시할지 정할 수 있다.
        const calendarList = equips.map((e, i) => {
          const color = `hsl(${Math.round((i * 360) / equips.length)}, 65%, 45%)`;
          return { id: String(e.idx), name: e.equipment_name, backgroundColor: color, borderColor: color, dragBackgroundColor: color };
        });
        calInstance.current?.setCalendars(calendarList);

        getFetch();
      })
      .catch((error) => console.error('getDropdown error:', error));
  }, []);

  // 목적 : 생산계획 목록 조회 후 캘린더 이벤트로 변환하여 렌더링
  // 의도 : 추가/수정/삭제 후 항상 이 함수로 재조회해 캘린더와 DB 상태를 동기화
  const getFetch = () => {
    axiosInstance.post('/m2/get202')
      .then((res) => {
        // 이벤트로 실제 데이터를 표시할 수 있다.
        const events = res.data.map((row) => ({
          id: String(row.idx),
          calendarId: String(row.equip_idx),
          title: row.item_name,
          start: new Date(row.start_dt),
          end: new Date(row.end_dt),
          category: 'time',
          raw: row,
        }));
        calInstance.current?.clear();
        calInstance.current?.createEvents(events);
      })
      .catch((error) => console.error('getFetch error:', error));
  };

  // 260429 이승형 260429 이승형 260429 이승형 260429 이승형 260429 이승형 260429 이승형 260429 이승형 260429 이승형

  // 목적 : 생산계획 추가 후 캘린더 재조회
  const addFetch = (payload) => {
    axiosInstance.post('/m2/add202', JSON.stringify(payload))
      .then(() => getFetch())
      .catch((error) => console.error('addFetch error:', error));
  };

  // 목적 : 생산계획 수정/삭제 후 캘린더 재조회
  const setFetch = (payload) => {
    axiosInstance.post('/m2/set202', JSON.stringify(payload))
      .then(() => getFetch())
      .catch((error) => console.error('setFetch error:', error));
  };

  const delFetch = (payload) => {
    axiosInstance.post('/m2/del202', JSON.stringify(payload))
      .then(() => getFetch())
      .catch((error) => console.error('delFetch error:', error));
  };


  // 렌더링
  return (
    <>
      <Modal ref={modalRef} />
      <Modal ref={modalRef2} />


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
            gap: 1,
          }}
        >
          <Card sx={{ padding: 1, display: 'flex', minHeight: '40px' }}>

            <div style={{
              display: 'flex',
              gap: 16,
              flexWrap: 'wrap',
              alignItems: 'center',
              width: '100%',
            }}>
              <FormControl size="small">
                <InputLabel>선택</InputLabel>
                <Select
                  label="선택"
                  value={selectedView}
                  onChange={onChangeSelect}
                >
                  {viewModeOptions.map((option, index) => (
                    <MenuItem key={index} value={option.value}>{option.title}</MenuItem>
                  ))}
                </Select>
              </FormControl>
              <Button type="button" variant="contained" color="primary" size="medium" startIcon={<ArrowBackIcon />} data-action="move-prev" onClick={onClickNavi}>
                Prev
              </Button>
              <Button type="button" variant="contained" color="primary" size="medium" startIcon={<TodayIcon />} data-action="move-today" onClick={onClickNavi}>
                Today
              </Button>
              <Button type="button" variant="contained" color="primary" size="medium" startIcon={<ArrowForwardIcon />} data-action="move-next" onClick={onClickNavi}>
                Next
              </Button>

              <TextField
                size="small"
                label="날짜"
                InputLabelProps={{ shrink: true }}
                type="text"
                value={selectedDateRangeText}
                slotProps={{
                  htmlInput: { maxLength: 50 },
                }}
                disabled
              />
              <Box sx={{ marginLeft: 'auto' }}>
                <Button type="button" variant="contained" color="success" size="medium" startIcon={<AddIcon />} onClick={() => addHandler()}>
                  추가
                </Button>
              </Box>
            </div>

          </Card>

          <Card sx={{ p: 1, overflow: 'auto' }}>
            <div ref={calendarContainerRef} style={{ height: '900px' }} />
          </Card>


        </Grid>

      </Grid>


    </>
  )
}

export default Example;
