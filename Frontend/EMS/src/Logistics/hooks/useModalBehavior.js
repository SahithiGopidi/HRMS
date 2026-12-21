import { useCallback, useEffect, useId, useRef, useState } from "react";

const modalStack = [];
let bodyLockCount = 0;
let previousBodyOverflow = "";

function acquireBodyScrollLock() {
  if (typeof document === "undefined") return;
  if (bodyLockCount === 0) {
    previousBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
  }
  bodyLockCount += 1;
}

function releaseBodyScrollLock() {
  if (typeof document === "undefined") return;
  bodyLockCount = Math.max(0, bodyLockCount - 1);
  if (bodyLockCount === 0) {
    document.body.style.overflow = previousBodyOverflow || "";
    previousBodyOverflow = "";
  }
}

/**
 * Shared accessible modal behavior hook for Logistics centered modals:
 * - Prevents background page scroll while open (reference-counted for nested dialogs)
 * - Escape key handling scoped to the topmost open modal
 * - Safe backdrop click (requires mousedown + click on backdrop)
 * - Focus save & restore ONLY on open/close transitions (never on keystroke re-renders)
 * - Unsaved changes confirmation guard (explicit `isDirty` or DOM form input tracking)
 */
export function useModalBehavior({
  open,
  busy = false,
  isDirty = false,
  trackFormDirty = true,
  onClose,
}) {
  const modalId = useId();
  const containerRef = useRef(null);
  const previousFocusRef = useRef(null);
  const backdropMouseDownRef = useRef(false);

  const [prevOpen, setPrevOpen] = useState(open);
  const [showDiscardConfirm, setShowDiscardConfirm] = useState(false);
  const hasDomChangesRef = useRef(false);

  // Reset discard dialog when `open` transitions (including parent-driven close on save).
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (showDiscardConfirm) setShowDiscardConfirm(false);
  }

  // Keep latest values in refs inside an effect so callbacks and open/close lifecycle stay stable across renders.
  const onCloseRef = useRef(onClose);
  const busyRef = useRef(busy);
  const isDirtyRef = useRef(isDirty);
  const trackFormDirtyRef = useRef(trackFormDirty);
  const showDiscardConfirmRef = useRef(showDiscardConfirm);

  useEffect(() => {
    onCloseRef.current = onClose;
    busyRef.current = busy;
    isDirtyRef.current = isDirty;
    trackFormDirtyRef.current = trackFormDirty;
    showDiscardConfirmRef.current = showDiscardConfirm;
  });

  const requestClose = useCallback(() => {
    if (busyRef.current) return;
    const dirty = Boolean(
      isDirtyRef.current || (trackFormDirtyRef.current && hasDomChangesRef.current)
    );
    if (dirty) {
      setShowDiscardConfirm(true);
      return;
    }
    hasDomChangesRef.current = false;
    setShowDiscardConfirm(false);
    onCloseRef.current?.();
  }, []);

  const confirmDiscard = useCallback(() => {
    setShowDiscardConfirm(false);
    hasDomChangesRef.current = false;
    onCloseRef.current?.();
  }, []);

  const cancelDiscard = useCallback(() => {
    setShowDiscardConfirm(false);
  }, []);

  const resetDirty = useCallback(() => {
    hasDomChangesRef.current = false;
  }, []);

  // Modal lifecycle effect: runs strictly when `open` toggles (or `modalId` changes),
  // never on typing, validation updates, or inline `onClose` re-renders.
  useEffect(() => {
    hasDomChangesRef.current = false;
    if (!open) return undefined;

    previousFocusRef.current = document.activeElement;
    modalStack.push(modalId);
    acquireBodyScrollLock();

    const focusTimer = window.setTimeout(() => {
      if (containerRef.current && !containerRef.current.contains(document.activeElement)) {
        containerRef.current.focus();
      }
    }, 10);

    const handleKeyDown = (event) => {
      if (event.key !== "Escape") return;
      if (modalStack[modalStack.length - 1] !== modalId) return;
      if (showDiscardConfirmRef.current) {
        event.stopPropagation();
        setShowDiscardConfirm(false);
        return;
      }
      if (!busyRef.current) {
        event.stopPropagation();
        requestClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener("keydown", handleKeyDown);
      const stackIdx = modalStack.lastIndexOf(modalId);
      if (stackIdx !== -1) {
        modalStack.splice(stackIdx, 1);
      }
      releaseBodyScrollLock();
      const prevEl = previousFocusRef.current;
      previousFocusRef.current = null;
      if (prevEl && typeof prevEl.focus === "function" && prevEl.isConnected) {
        prevEl.focus();
      }
    };
  }, [modalId, open, requestClose]);

  const markDirtyFromEvent = useCallback((event) => {
    if (!trackFormDirtyRef.current || hasDomChangesRef.current) return;
    const target = event?.target;
    if (!target) return;
    const tag = String(target.tagName || "").toUpperCase();
    if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") {
      hasDomChangesRef.current = true;
    }
  }, []);

  const backdropProps = {
    onMouseDown: (e) => {
      backdropMouseDownRef.current = e.target === e.currentTarget;
    },
    onClick: (e) => {
      const startedOnBackdrop = backdropMouseDownRef.current;
      backdropMouseDownRef.current = false;
      if (startedOnBackdrop && e.target === e.currentTarget && !busyRef.current) {
        requestClose();
      }
    },
  };

  const containerProps = {
    ref: containerRef,
    tabIndex: -1,
    onInputCapture: markDirtyFromEvent,
    onChangeCapture: markDirtyFromEvent,
  };

  return {
    containerRef,
    backdropProps,
    containerProps,
    isDirty: Boolean(isDirty),
    requestClose,
    showDiscardConfirm,
    confirmDiscard,
    cancelDiscard,
    resetDirty,
  };
}

export default useModalBehavior;
