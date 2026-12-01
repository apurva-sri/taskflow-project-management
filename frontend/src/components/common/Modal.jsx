const Modal = ({ open, title, subtitle, onClose, children }) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 py-6"
      onClick={(e) => {
        if (e.target === e.currentTarget && onClose) {
          onClose();
        }
      }}
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto border border-neutral-200 bg-white p-6 shadow-xl">
        {(title || subtitle) && (
          <div className="mb-6">
            {title && <h2 className="text-xl font-semibold">{title}</h2>}
            {subtitle && (
              <p className="mt-1 text-sm text-neutral-500">{subtitle}</p>
            )}
          </div>
        )}

        {children}
      </div>
    </div>
  );
};

export default Modal;
