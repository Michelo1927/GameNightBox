// What is open over a game (the ranking, a yes/no question). While something is, the game's own keys must not react:
// they check overlayOpen(), which does not depend on the order the key listeners were added in.
import { useEffect, useRef, type RefObject } from 'react';

const stack: object[] = [];

export const overlayOpen = () => stack.length > 0;

/** Marks an overlay as open while its component is mounted. `onKey` gets the keys first, and only the top overlay gets them. */
export function useOverlay(onKey: (e: KeyboardEvent) => void) {
  const cb = useRef(onKey);
  cb.current = onKey;
  useEffect(() => {
    const me = {};
    stack.push(me);
    const on = (e: KeyboardEvent) => {
      if (stack[stack.length - 1] === me) cb.current(e);
    };
    addEventListener('keydown', on, true);
    return () => {
      removeEventListener('keydown', on, true);
      stack.splice(stack.indexOf(me), 1);
    };
  }, []);
}

/**
 * Keys of a question with buttons: Esc cancels, Enter presses the selected button (the browser does it by itself). Not when
 * Enter is still held down from what opened the question; if the focus went elsewhere, it first comes back to `confirm`.
 */
export function useQuestionKeys(buttons: RefObject<HTMLElement | null>, confirm: RefObject<HTMLElement | null>, onCancel: () => void) {
  useOverlay((e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onCancel();
    } else if (e.key === 'Enter') {
      const inside = buttons.current?.contains(document.activeElement);
      if (e.repeat || !inside) e.preventDefault();
      if (!inside) confirm.current?.focus();
    } else return;
    e.stopPropagation();
  });
}
