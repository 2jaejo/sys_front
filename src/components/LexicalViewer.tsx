// LexicalViewer.tsx
import  { useEffect } from 'react';
import { LexicalComposer } from '@lexical/react/LexicalComposer';
import { RichTextPlugin } from '@lexical/react/LexicalRichTextPlugin';
import { ContentEditable } from '@lexical/react/LexicalContentEditable';
import { LexicalErrorBoundary } from '@lexical/react/LexicalErrorBoundary';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { $generateNodesFromDOM } from '@lexical/html';
import {
  ParagraphNode,
  TextNode,
  $getRoot,
  $isTextNode,
} from 'lexical';
import type {
  DOMConversionMap,
} from 'lexical';
import ExampleTheme from './LexicalEditorTheme';
import { parseAllowedFontSize } from './LexicalEditorStyleConfig';

const getExtraStyles = (element: HTMLElement): string => {
  let styles = '';

  // 허용된 font-size만 파싱
  const fontSize = parseAllowedFontSize(element.style.fontSize);

  // 기본값은 제외하고 실제 스타일만 저장
  if (fontSize && fontSize !== '15px') styles += `font-size:${fontSize};`;

  return styles;
};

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

function ViewerInitialContentPlugin({ html }: { html: string }) {
  const [editor] = useLexicalComposerContext();

  useEffect(() => {
    if (!html) return;

    editor.update(() => {
      const root = $getRoot();
      root.clear();

      const dom = new DOMParser().parseFromString(html, 'text/html');
      const nodes = $generateNodesFromDOM(editor, dom);
      root.append(...nodes);
    });
  }, [editor, html]);

  return null;
}

const viewerConfig = {
  namespace: 'LexicalViewer',
  theme: ExampleTheme,
  nodes: [ParagraphNode, TextNode],
  editable: false,
  html: {
    import: constructImportMap(),
  },
  onError(error: Error) {
    throw error;
  },
};

type ViewerProps = {
  content: string; // HTML
};

export default function LexicalViewer({ content }: ViewerProps) {
  return (
    <LexicalComposer initialConfig={viewerConfig}>
      <ViewerInitialContentPlugin html={content} />

      <RichTextPlugin
        contentEditable={
          <ContentEditable className="editor-input read-only" />
        }
        ErrorBoundary={LexicalErrorBoundary}
      />
    </LexicalComposer>
  );
}
