import React, { useState, useEffect, useRef, forwardRef, useImperativeHandle } from 'react';
import { Dialog, DialogTitle, DialogContent, DialogContentText, DialogActions, Button } from '@mui/material';


const Modal = forwardRef(( _, ref) => {
  const [isOpen, setIsOpen] = useState(false);
  const [modalOptions, setModalOptions] = useState({});
  const autoCloseTimeoutRef = useRef(null);

  // 부모 컴포넌트에서 ref를 통해 open, close를 호출할 수 있도록 설정
  useImperativeHandle(ref, () => ({
    open: (options = {}) => {
      // 옵션 업데이트
      const fullOptions = {
        isLoading: false,
        title: "알림",
        closeBtn: true,
        message: "",
        fields: [],
        content: <div></div>,
        cancelText: "",
        cancelClass: "btn btn-secondary",
        confirmText: "확인",
        confirmClass: "btn btn-primary",
        confirmText2: "",
        confirmClass2: "btn btn-primary",
        onCancel: () => setIsOpen(false),
        onConfirm: () => setIsOpen(false),
        onConfirm2: () => setIsOpen(false),
        ...options,
      };

      setModalOptions(fullOptions);
      setIsOpen(true);

      // 이전 타이머 클리어
      if (autoCloseTimeoutRef.current) {
        clearTimeout(autoCloseTimeoutRef.current);
        autoCloseTimeoutRef.current = null;
      }

      // autoCloseDelay가 설정된 경우만 자동 닫기 실행
      if (typeof fullOptions.autoCloseDelay === 'number') {
        autoCloseTimeoutRef.current = setTimeout(() => {
          setIsOpen(false);
        }, fullOptions.autoCloseDelay);
      }
    },
    close: () => setIsOpen(false),
    update: (partialOptions) => {
      setModalOptions(prev => ({
        ...prev,
        ...partialOptions,
      }));
    }
  }));


  const onCancle = (() => {
    modalOptions.onCancel(false);
  });
  
  const onConfirm = (() => {
    modalOptions.onConfirm(true);
  });

  const onConfirm2 = (() => {
    modalOptions.onConfirm2(true);
  });



  if (!isOpen) return null;

  return (
    <Dialog
      open={isOpen}
      onClose={onCancle}
      aria-labelledby="confirm-dialog-title"
      aria-describedby="confirm-dialog-description"
      slotProps={{
        paper: {
          sx: {
            p: 1,
          },
        },
      }}
    >
      <DialogTitle id="confirm-dialog-title">{modalOptions.title}</DialogTitle>
      <DialogContent>
        <DialogContentText id="confirm-dialog-description">
          {modalOptions.message}
        </DialogContentText>
        {modalOptions.content}
      </DialogContent>
      <DialogActions>
        {modalOptions.cancelText && (
          <Button onClick={onCancle} color="primary">
            {modalOptions.cancelText}
          </Button>
        )}
        <Button onClick={onConfirm} color={modalOptions.confirmColor} variant="contained" autoFocus>
          {modalOptions.confirmText}
        </Button>
        {modalOptions.confirmText2 && (
          <Button onClick={onConfirm2} color={modalOptions.confirmColor2} variant="contained" autoFocus>
            {modalOptions.confirmText2}
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
});

export default Modal;