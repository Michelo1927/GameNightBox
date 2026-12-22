// Yes/no question in a dialog of the app. The browser's confirm() is not used: some browsers
// (embedded panes, some TV and in-app browsers) never show it and answer "no" by themselves.
import { useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { tr } from './i18n';
import { useQuestionKeys } from './overlay';

interface Props {
  message: string;
  yes: string;
  done: (ok: boolean) => void;
}

function Dialog({ message, yes, done }: Props) {
  const buttons = useRef<HTMLDivElement>(null);
  const confirm = useRef<HTMLButtonElement>(null);
  useQuestionKeys(buttons, confirm, () => done(false));
  return (
    <div className="ask-backdrop" onClick={() => done(false)}>
      <div className="ask" role="dialog" aria-modal onClick={(e) => e.stopPropagation()}>
        <p>{message}</p>
        <div className="ask-buttons" ref={buttons}>
          <button className="btn ghost" onClick={() => done(false)}>{tr('Annulla', 'Cancel')}</button>
          <button className="btn primary" ref={confirm} autoFocus onClick={() => done(true)}>{yes}</button>
        </div>
      </div>
    </div>
  );
}

/** Resolves true if the user confirms. `yes` is the label of the confirm button. */
export function ask(message: string, yes = 'Sì'): Promise<boolean> {
  return new Promise((resolve) => {
    const host = document.createElement('div');
    document.body.appendChild(host);
    const root = createRoot(host);
    let closed = false;
    const done = (ok: boolean) => {
      if (closed) return;
      closed = true;
      root.unmount();
      host.remove();
      resolve(ok);
    };
    root.render(<Dialog message={message} yes={yes} done={done} />);
  });
}
