import React, { useState, useRef, useEffect } from 'react';
import { AutoFocusPlugin } from '@lexical/react/LexicalAutoFocusPlugin';
import { LexicalComposer } from '@lexical/react/LexicalComposer';
import { ContentEditable } from '@lexical/react/LexicalContentEditable';
import { LexicalErrorBoundary } from '@lexical/react/LexicalErrorBoundary';
import { HistoryPlugin } from '@lexical/react/LexicalHistoryPlugin';
import { RichTextPlugin } from '@lexical/react/LexicalRichTextPlugin';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import {
  ParagraphNode,
  TextNode,
  $getRoot,
  $isTextNode,
  $insertNodes,
} from 'lexical';
import type {
  DOMConversionMap,
  DOMExportOutputMap,
} from 'lexical';
import { $generateNodesFromDOM, $generateHtmlFromNodes } from '@lexical/html';

import ToolbarPlugin from './plugins/ToolbarPlugin';
import ExampleTheme from './LexicalEditorTheme';
import { parseAllowedFontSize, parseAllowedColor, parseAllowedFontFamily } from './LexicalEditorStyleConfig';
import '../css/LexicalEditor.css';
import { Button, FormControl, Input, FormControlLabel, Radio, RadioGroup } from '@mui/material';



const placeholder = '내용을 입력하세요...';

/* =========================
   HTML Export / Import 설정
   ========================= */

/**
 * HTML export 시 커스텀 노드를 따로 쓰지 않기 때문에
 * 현재는 빈 Map (기본 동작 사용)
 */
const exportMap: DOMExportOutputMap = new Map([]);

/**
 * HTML import 시 허용할 스타일만 추출
 * (폰트 크기 / 배경색 / 글자색)
 */
const getExtraStyles = (element: HTMLElement): string => {
  let styles = '';

  const fontSize = parseAllowedFontSize(element.style.fontSize);
  const color = parseAllowedColor(element.style.color);
  const backgroundColor = parseAllowedColor(element.style.backgroundColor);
  const fontFamily = parseAllowedFontFamily(element.style.fontFamily);
  // 기본값은 제외하고 실제 스타일만 저장
  if (fontSize && fontSize !== '15px') styles += `font-size:${fontSize};`;
  if (color && color !== '') styles += `color:${color};`;
  if (backgroundColor && backgroundColor !== '') styles += `background-color:${backgroundColor};`;
if (fontFamily) {
    styles += `font-family:${fontFamily};`;
  }
  return styles;
};

/**
 * TextNode 기준으로 HTML → Lexical 변환 규칙 확장
 * - 기존 Lexical importDOM 로직을 유지
 * - 추가 스타일만 child TextNode에 병합
 */
const constructImportMap = (): DOMConversionMap => {
  const map: DOMConversionMap = {};

  // TextNode가 지원하는 모든 태그에 대해 확장
  for (const [tag, fn] of Object.entries(TextNode.importDOM() || {})) {
    map[tag] = (node) => {
      const importer = fn(node);
      if (!importer) return null;

      return {
        ...importer,
        conversion: (el) => {
          const out = importer.conversion(el);
          // node가 이미 생성되었거나 child 변환이 없으면 그대로 반환
          if (!out || out.node || !out.forChild) return out;
          // 허용된 스타일 추출
          const extra = getExtraStyles(el);
          if (!extra) return out;

          return {
            ...out,
            forChild: (child, parent) => {
              const text = out.forChild!(child, parent);
              // TextNode에만 스타일 병합
              if ($isTextNode(text)) {
                text.setStyle(text.getStyle() + extra);
              }
              return text;
            },
          };
        },
      };
    };
  }
  return map;
};
/**
 * Lexical Editor 설정
 */
const editorConfig = {
  namespace: 'LexicalEditor',       // 에디터 고유 네임스페이스
  theme: ExampleTheme,              // 커스텀 테마
  nodes: [ParagraphNode, TextNode], // 사용 노드
  html: {
    export: exportMap,
    import: constructImportMap(),
  },
  onError(error: Error) {
    // Lexical 내부 에러를 그대로 throw
    throw error;
  },
};

/* =========================
   본문 HTML 동기화 Plugin
   ========================= */

/**
* 에디터 변경사항을 HTML 문자열로 동기화
* - React state 대신 ref 사용 (렌더링 방지)
* - 저장 시 무손실 HTML 확보 목적
*/
function ContentSyncPlugin({
  contentRef,
}: {
  contentRef: React.RefObject<string>;
}) {
  const [editor] = useLexicalComposerContext();

  useEffect(() => {
    // 에디터 상태 변경 시 리스너 등록
    return editor.registerUpdateListener(({ editorState }) => {
      editorState.read(() => {
        // Lexical 공식 API로 HTML 생성
        contentRef.current = $generateHtmlFromNodes(editor);
      });
    });
  }, [editor, contentRef]);

  return null;
}

/* =========================
   초기 HTML 주입 Plugin
   ========================= */

/**
 * 수정 페이지에서 기존 HTML을 단 1회 주입
 * - 동일 HTML 재주입 방지
 * - editor.update 안에서 root 직접 제어
 */
function InitialContentPlugin({ html }: { html?: string }) {
  const [editor] = useLexicalComposerContext();
  const lastHtmlRef = useRef<string>('');

  useEffect(() => {
    if (!html) return;
    if (html === lastHtmlRef.current) return;

    lastHtmlRef.current = html;

    editor.update(() => {
      const root = $getRoot();

      // ✅ 완전 초기화
      root.clear();
      root.select(); // ⭐ 필수

      // HTML → DOM
      const dom = new DOMParser().parseFromString(html, 'text/html');

      // DOM → Lexical Nodes
      const nodes = $generateNodesFromDOM(editor, dom);

      // ✅ 반드시 insert (append ❌)
      $insertNodes(nodes);
    });
  }, [editor, html]);

  return null;
}

function ViewerInitialContentPlugin({ html }: { html: string }) {
  const [editor] = useLexicalComposerContext();
  useEffect(() => {
    if (!html) return;

    editor.update(() => {
      const root = $getRoot();
      root.clear();
      root.select();

      const dom = new DOMParser().parseFromString(html, 'text/html');
      const nodes = $generateNodesFromDOM(editor, dom);
      $insertNodes(nodes);
    });
  }, [editor, html]);

  return null;
}

/* =========================
   App
   ========================= */

type EditorPayload = {
  idx: number;
  title: string;
  content: string;
  use_yn: string;
}

type Props = {
  initialIdx?: number;
  initialTitle?: string;
  initialContent?: string;
  initialUseYn?: string;
  onSubmit?: (payload: EditorPayload) => void;
};

export default function App({
  initialIdx,
  initialTitle,
  initialContent,
  initialUseYn,
  onSubmit
}: Props) {

  /* 제목: React controlled input */
  const [title, setTitle] = useState('');
  /* 사용 여부 (Radio 버튼) */
  const [use_yn, setUse_yn] = useState('Y');
  /* 게시글 IDX (수정용) */
  const [idx, setIdx] = useState(0);

  /**
   * 본문 HTML 저장용 ref
   * - state 사용 시 입력마다 re-render 발생
   */
  const contentRef = useRef<string>('');

  // 외부 row 변경 시 title 반영
  useEffect(() => {
    setTitle(initialTitle ?? '');
  }, [initialTitle]);

  // 외부에서 전달된 use_yn 반영
  useEffect(() => {
    if (initialUseYn) {
      setUse_yn(initialUseYn);
    }
  }, [initialUseYn]);


  // 외부 row 변경 시 title 반영
  useEffect(() => {
    setIdx(initialIdx ?? 0);
  }, [initialIdx])

  return (
    <LexicalComposer initialConfig={editorConfig}>
      {/* 수정 페이지 초기 HTML 주입 */}
      <InitialContentPlugin html={initialContent} />

      <div className="editor-container">
        {/* 제목 */}
        <FormControl fullWidth variant="standard">
          <Input
            value={title}
            placeholder="제목을 입력하세요..."
            onChange={(e) => setTitle(e.target.value)}
            sx={{ height: 70, fontSize: 30, paddingLeft: 1 }}
          />
        </FormControl>
        <div style={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          height: "30px"
        }}>

        </div>
        {/* 툴바 */}
        <ToolbarPlugin />

        {/* 본문 */}
        <div className="editor-inner">
          <RichTextPlugin
            contentEditable={
              <ContentEditable
                className="editor-input"
                aria-placeholder={placeholder}
                placeholder={
                  <div className="editor-placeholder">
                    {placeholder}
                  </div>
                }
              />
            }
            ErrorBoundary={LexicalErrorBoundary}
          />

          <HistoryPlugin />
          <AutoFocusPlugin />

          {/* 본문 HTML 동기화 */}
          <ContentSyncPlugin contentRef={contentRef} />
        </div>
        <div style={{ paddingTop: '5px', paddingBottom: '5px', borderBottomLeftRadius: '10px', borderBottomRightRadius: '10px', display: 'flex', borderLeft: '1px solid #ccc', borderRight: '1px solid #ccc', borderBottom: '1px solid #ccc' }}>
          <FormControl>
            <RadioGroup
              row
              value={use_yn}
              sx={{ ml: '5px' }}
              onChange={(e) => setUse_yn(e.target.value)}
            >
              <FormControlLabel value="Y" control={<Radio />} label="사용" />
              <FormControlLabel value="N" control={<Radio />} label="미사용" />
            </RadioGroup>
          </FormControl>

          {/* 저장 */}
          <Button
            variant="contained"
            sx={{ ml: 'auto', mr: '5px' }}
            onClick={() => {
              onSubmit?.({
                idx,
                title,                 // state
                use_yn,
                content: contentRef.current, // ref (무손실)
              });
            }}
          >
            {idx === 0 ? '저장' : '수정'}
          </Button>
        </div>
      </div>
    </LexicalComposer>
  );
}

//////viewer
const readOnlyEditorConfig = {
  namespace: 'LexicalViewer',
  theme: ExampleTheme,
  nodes: [ParagraphNode, TextNode],
  editable: false,                // 핵심
  html: {
    import: constructImportMap(), // 스타일 유지
  },
  onError(error: Error) {
    throw error;
  },
};
type ViewerProps = {
  content: string; // HTML
};

export function LexicalViewer({ content }: ViewerProps) {
  return (
    <LexicalComposer initialConfig={readOnlyEditorConfig}>
      <ViewerInitialContentPlugin html={content} />

      <div className="editor-container">
        <div className="editor-inner">
          <RichTextPlugin
            contentEditable={
              <ContentEditable
                className="editor-input read-only"
              />
            }
            ErrorBoundary={LexicalErrorBoundary}
          />
        </div>
      </div>
    </LexicalComposer>
  );
}