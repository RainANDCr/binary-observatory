import React, { useState } from 'react';
import { ModuleId, SavedBookmark } from '../../storage/localStore';

interface BookmarkButtonProps {
  module: ModuleId;
  title: string;
  summary: string;
  payload: Record<string, string | number | boolean>;
  onSave: (bookmark: Omit<SavedBookmark, 'id' | 'createdAt'>) => void;
}

export const BookmarkButton: React.FC<BookmarkButtonProps> = ({
  module,
  title,
  summary,
  payload,
  onSave,
}) => {
  const [saved, setSaved] = useState(false);

  const handleClick = () => {
    onSave({ module, title, summary, payload });
    setSaved(true);
    window.setTimeout(() => setSaved(false), 1600);
  };

  return (
    <button type="button" className="btn btn-sm" onClick={handleClick}>
      <span>{saved ? '★ 已收藏到总览' : '☆ 收藏当前示例'}</span>
    </button>
  );
};
