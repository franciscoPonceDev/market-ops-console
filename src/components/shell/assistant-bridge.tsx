import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { flushSync } from "react-dom";

type Ask = (question: string) => void;

/** For whatever answers questions. The functions never change, so registering can't loop. */
type Assistant = {
  register: (ask: Ask) => () => void;
  setBusy: (busy: boolean) => void;
};

/** For whatever puts a question to it from elsewhere on the page. */
type Asker = {
  busy: boolean;
  ask: Ask;
  /** Opens the assistant if it is collapsed, without asking anything. */
  show: () => void;
};

const none = () => {};
const AssistantContext = createContext<Assistant>({
  register: () => none,
  setBusy: none,
});
const AskerContext = createContext<Asker>({
  busy: false,
  ask: none,
  show: none,
});

export const useAssistant = () => useContext(AssistantContext);
export const useAsker = () => useContext(AskerContext);

export function AssistantBridge({
  onShow,
  children,
}: {
  onShow: () => void;
  children: ReactNode;
}) {
  const registered = useRef<Ask | null>(null);
  const [busy, setBusy] = useState(false);

  const register = useCallback((ask: Ask) => {
    registered.current = ask;
    return () => {
      if (registered.current === ask) registered.current = null;
    };
  }, []);
  const ask = useCallback(
    (question: string) => {
      // Rendered now: the assistant takes focus, which a hidden panel can't.
      flushSync(onShow);
      registered.current?.(question);
    },
    [onShow],
  );

  // Rendered now, so the caller can focus the assistant straight away.
  const show = useCallback(() => flushSync(onShow), [onShow]);

  const assistant = useMemo(() => ({ register, setBusy }), [register]);
  const asker = useMemo(() => ({ busy, ask, show }), [busy, ask, show]);

  return (
    <AssistantContext value={assistant}>
      <AskerContext value={asker}>{children}</AskerContext>
    </AssistantContext>
  );
}
