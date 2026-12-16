import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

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
  /** Makes the assistant visible, so it can take focus once a question is sent. */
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
  const ask = useCallback((question: string) => {
    registered.current?.(question);
  }, []);

  const assistant = useMemo(() => ({ register, setBusy }), [register]);
  const asker = useMemo(
    () => ({ busy, ask, show: onShow }),
    [busy, ask, onShow],
  );

  return (
    <AssistantContext value={assistant}>
      <AskerContext value={asker}>{children}</AskerContext>
    </AssistantContext>
  );
}
