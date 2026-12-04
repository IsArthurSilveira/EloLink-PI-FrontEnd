import React, { useState } from 'react';
import { Post } from '../types';

export interface PostEditInput {
  title: string;
  content: string;
  imageUrl: string;
}

interface EditPostModalProps {
  post: Post;
  onClose: () => void;
  onSave: (postId: string, changes: PostEditInput) => Promise<boolean>;
}

export const EditPostModal: React.FC<EditPostModalProps> = ({ post, onClose, onSave }) => {
  const [title, setTitle] = useState(post.title || '');
  const [content, setContent] = useState(post.content);
  const [imageUrl, setImageUrl] = useState(post.mediaUrl || '');
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!content.trim() || isSaving) return;

    setIsSaving(true);
    try {
      if (await onSave(post.id, { title, content: content.trim(), imageUrl: imageUrl.trim() })) {
        onClose();
      }
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-4"
      onClick={() => {
        if (!isSaving) onClose();
      }}
    >
      <form
        onSubmit={handleSave}
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-xl space-y-4 rounded-2xl border border-purple-900/50 bg-[#080B16] p-5 shadow-2xl"
        aria-label="Editar publicação"
      >
        <h2 className="text-lg font-bold text-white">Editar publicação</h2>
        <label className="block space-y-1.5 text-xs font-semibold text-zinc-300">
          Título
          <input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={150}
            className="w-full rounded-lg border border-purple-950/60 bg-[#0C0F1D] px-3 py-2 text-sm text-white outline-none focus:border-purple-500"
          />
        </label>
        <label className="block space-y-1.5 text-xs font-semibold text-zinc-300">
          Conteúdo
          <textarea
            value={content}
            onChange={(event) => setContent(event.target.value)}
            maxLength={5000}
            required
            rows={6}
            className="w-full resize-y rounded-lg border border-purple-950/60 bg-[#0C0F1D] px-3 py-2 text-sm text-white outline-none focus:border-purple-500"
          />
        </label>
        <label className="block space-y-1.5 text-xs font-semibold text-zinc-300">
          URL da imagem
          <input
            type="url"
            value={imageUrl}
            onChange={(event) => setImageUrl(event.target.value)}
            placeholder="https://..."
            className="w-full rounded-lg border border-purple-950/60 bg-[#0C0F1D] px-3 py-2 text-sm text-white outline-none focus:border-purple-500"
          />
        </label>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="rounded-lg px-4 py-2 text-sm font-semibold text-zinc-300 hover:bg-zinc-800 disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={isSaving || !content.trim()}
            className="rounded-lg bg-purple-600 px-4 py-2 text-sm font-bold text-white hover:bg-purple-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSaving ? 'Salvando...' : 'Salvar'}
          </button>
        </div>
      </form>
    </div>
  );
};
