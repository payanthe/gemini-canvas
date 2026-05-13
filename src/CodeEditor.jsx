import { useEffect, useRef } from 'react';
import { EditorView, keymap, lineNumbers, highlightActiveLine, highlightActiveLineGutter, drawSelection, dropCursor, rectangularSelection, crosshairCursor } from '@codemirror/view';
import { EditorState } from '@codemirror/state';
import { javascript } from '@codemirror/lang-javascript';
import { oneDark } from '@codemirror/theme-one-dark';
import { indentOnInput, syntaxHighlighting, defaultHighlightStyle, bracketMatching, foldGutter, foldKeymap } from '@codemirror/language';
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands';
import { searchKeymap, highlightSelectionMatches } from '@codemirror/search';
import { autocompletion, completionKeymap, closeBrackets, closeBracketsKeymap } from '@codemirror/autocomplete';

const customTheme = EditorView.theme({
  '&': {
    height: '100%',
    fontSize: '13.5px',
    fontFamily: '"Fira Code","Cascadia Code","JetBrains Mono",ui-monospace,SFMono-Regular,Consolas,monospace',
  },
  '.cm-scroller': { overflow: 'auto', lineHeight: '1.65' },
  '.cm-content': { padding: '12px 0', caretColor: '#fff' },
  '.cm-gutters': {
    borderRight: '1px solid #2e3440',
    backgroundColor: '#21252b',
    color: '#636d83',
    minWidth: '44px',
  },
  '.cm-lineNumbers .cm-gutterElement': { padding: '0 8px 0 4px' },
  '.cm-activeLine': { backgroundColor: '#2c313a' },
  '.cm-activeLineGutter': { backgroundColor: '#2c313a' },
  '.cm-selectionBackground': { backgroundColor: '#3e4451 !important' },
  '&.cm-focused .cm-selectionBackground': { backgroundColor: '#3e4451 !important' },
  '.cm-cursor': { borderLeftColor: '#528bff' },
  '.cm-matchingBracket': { backgroundColor: '#3e4451', outline: '1px solid #528bff' },
  '.cm-tooltip': { backgroundColor: '#21252b', border: '1px solid #3e4451' },
  '.cm-tooltip-autocomplete ul li[aria-selected]': { backgroundColor: '#2c313a' },
});

export default function CodeEditor({ value, onChange }) {
  const containerRef = useRef(null);
  const viewRef = useRef(null);
  const onChangeRef = useRef(onChange);
  const skipRef = useRef(false);

  useEffect(() => { onChangeRef.current = onChange; }, [onChange]);

  useEffect(() => {
    if (!containerRef.current) return;

    const view = new EditorView({
      state: EditorState.create({
        doc: value,
        extensions: [
          oneDark,
          customTheme,
          lineNumbers(),
          highlightActiveLineGutter(),
          foldGutter(),
          history(),
          closeBrackets(),
          autocompletion(),
          rectangularSelection(),
          crosshairCursor(),
          highlightActiveLine(),
          highlightSelectionMatches(),
          dropCursor(),
          drawSelection(),
          indentOnInput(),
          bracketMatching(),
          javascript({ jsx: true }),
          syntaxHighlighting(defaultHighlightStyle, { fallback: true }),
          keymap.of([
            indentWithTab,
            ...closeBracketsKeymap,
            ...defaultKeymap,
            ...searchKeymap,
            ...historyKeymap,
            ...foldKeymap,
            ...completionKeymap,
          ]),
          EditorView.updateListener.of((update) => {
            if (update.docChanged) {
              skipRef.current = true;
              onChangeRef.current(update.state.doc.toString());
            }
          }),
        ],
      }),
      parent: containerRef.current,
    });

    viewRef.current = view;
    return () => { view.destroy(); viewRef.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // sync مقدار خارجی (لود snippet / reset)
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    if (skipRef.current) { skipRef.current = false; return; }
    const current = view.state.doc.toString();
    if (current !== value) {
      view.dispatch({ changes: { from: 0, to: current.length, insert: value } });
    }
  }, [value]);

  return (
    <div
      ref={containerRef}
      style={{ direction: 'ltr', flex: 1, minHeight: 0, overflow: 'hidden' }}
    />
  );
}
