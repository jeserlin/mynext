import { X } from 'lucide-react';
import { useEffect, useId, useRef, type ReactNode } from 'react';

import PostContent from 'components/postContent';

export interface ModalProps {
  open?: boolean;
  title?: string;
  content?: string;
  children?: ReactNode;
  onClose?: () => void;
}

const Modal = ({
  open = false,
  title = '',
  content = '',
  children,
  onClose = () => {},
}: ModalProps) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open === open) return;
    if (open) dialog.showModal();
    else dialog.close();
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      className={`modal ${open ? 'modal-open' : ''}`}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <div className="modal-box max-w-xl max-h-[80vh] bg-white p-0 rounded-[4px] [&_hr]:border-[#e5e7eb]">
        <div className="flex items-center justify-between px-4">
          <h3 id={titleId} className="font-bold text-lg text-secondary leading-none">{title}</h3>
          <button
            type="button"
            aria-label="close"
            onClick={onClose}
            className="btn btn-sm btn-circle btn-ghost"
          >
            <X size={20} />
          </button>
        </div>
        <hr />
        <div className="text-sm text-primary px-6 py-4 overflow-y-auto max-h-[calc(80vh-60px)]">
          {children}
          <PostContent content={content} />
        </div>
      </div>
      <form method="dialog" className="modal-backdrop">
        <button type="button" onClick={onClose}>close</button>
      </form>
    </dialog>
  );
};

export default Modal;
