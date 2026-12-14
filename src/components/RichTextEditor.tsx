import React, { useEffect, useRef } from 'react';
import styled, { css } from 'styled-components';
import { RiBold, RiItalic, RiUnderline, RiListUnordered, RiListOrdered, RiLink } from 'react-icons/ri';
import { cleanPastedHtml, sanitizeHtml } from '@/utils/richText';

// Shared by the editor and wherever the saved content is shown.
export const richTextContentStyles = css`
  /* The app's reset hides list markers. */
  ul {
    list-style: disc;
  }
  ul ul {
    list-style: circle;
  }
  ol {
    list-style: decimal;
  }
  h3 {
    margin: 8px 0 4px;
  }
  p {
    margin: 0 0 8px;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    margin: 8px 0;
    white-space: normal;
  }
  th,
  td {
    border: 1px solid ${({ theme }) => theme.colors.border};
    padding: 4px 8px;
    text-align: left;
    vertical-align: top;
  }
  td p,
  th p {
    margin: 0;
  }
`;

const Wrap = styled.div<{ $error?: boolean }>`
  border: 1px solid ${({ theme, $error }) => ($error ? theme.colors.danger : theme.colors.border)};
  border-radius: 4px;
  background: ${({ theme }) => theme.colors.surface};
  overflow: hidden;

  &:focus-within {
    border-color: ${({ theme }) => theme.colors.primary};
  }
`;

const Toolbar = styled.div`
  display: flex;
  gap: 2px;
  padding: 4px;
  border-bottom: 1px solid ${({ theme }) => theme.colors.border};
`;

const ToolButton = styled.button`
  width: 28px;
  height: 28px;
  border: none;
  border-radius: 4px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: transparent;
  color: ${({ theme }) => theme.colors.textSecondary};
  cursor: pointer;

  &:hover {
    background: ${({ theme }) => theme.colors.primaryLight};
    color: ${({ theme }) => theme.colors.primary};
  }
`;

const Editable = styled.div`
  min-height: 110px;
  max-height: 260px;
  overflow-y: auto;
  padding: 10px 12px;
  font-size: ${({ theme }) => theme.fontSize.base};
  line-height: 1.5;
  color: ${({ theme }) => theme.colors.text};
  outline: none;

  &:empty::before {
    content: attr(data-placeholder);
    color: ${({ theme }) => theme.colors.textMuted};
    pointer-events: none;
  }
  ul, ol { margin: 4px 0; padding-left: 22px; }
  a { color: ${({ theme }) => theme.colors.primary}; }
  ${richTextContentStyles}
`;

interface RichTextEditorProps {
  id?: string;
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  error?: boolean;
}

export const RichTextEditor: React.FC<RichTextEditorProps> = ({
  id,
  value,
  onChange,
  placeholder,
  error,
}) => {
  const ref = useRef<HTMLDivElement>(null);

  // Sync from props only when the DOM differs (e.g. reset on close) to keep the caret stable.
  useEffect(() => {
    if (ref.current && ref.current.innerHTML !== value) ref.current.innerHTML = value;
  }, [value]);

  const emit = () => {
    const html = ref.current?.innerHTML ?? '';
    onChange(ref.current?.textContent?.trim() ? html : '');
  };

  const exec = (cmd: string, arg?: string) => {
    ref.current?.focus();
    document.execCommand(cmd, false, arg);
    emit();
  };

  const addLink = () => {
    const url = window.prompt('Link URL (https://…)');
    if (url && /^https?:\/\//i.test(url.trim())) exec('createLink', url.trim());
  };

  const tools: [string, React.ReactNode, () => void][] = [
    ['Bold', <RiBold size={16} />, () => exec('bold')],
    ['Italic', <RiItalic size={16} />, () => exec('italic')],
    ['Underline', <RiUnderline size={16} />, () => exec('underline')],
    ['Bulleted list', <RiListUnordered size={16} />, () => exec('insertUnorderedList')],
    ['Numbered list', <RiListOrdered size={16} />, () => exec('insertOrderedList')],
    ['Link', <RiLink size={16} />, addLink],
  ];

  return (
    <Wrap $error={error}>
      <Toolbar>
        {tools.map(([label, icon, run]) => (
          <ToolButton
            key={label}
            type="button"
            aria-label={label}
            title={label}
            onMouseDown={e => e.preventDefault()}
            onClick={run}
          >
            {icon}
          </ToolButton>
        ))}
      </Toolbar>
      <Editable
        id={id}
        ref={ref}
        contentEditable
        suppressContentEditableWarning
        data-placeholder={placeholder}
        onInput={emit}
        onBlur={() => {
          if (ref.current) {
            const clean = sanitizeHtml(ref.current.innerHTML);
            if (clean !== ref.current.innerHTML) ref.current.innerHTML = clean;
            emit();
          }
        }}
        onPaste={e => {
          e.preventDefault();
          const html = e.clipboardData.getData('text/html');
          const text = e.clipboardData.getData('text/plain');
          document.execCommand(
            html ? 'insertHTML' : 'insertText',
            false,
            html ? cleanPastedHtml(html) : text
          );
        }}
      />
    </Wrap>
  );
};

export default RichTextEditor;
