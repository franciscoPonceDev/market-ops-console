/** Keeps a mock's answers waiting: handlers await `opened()`, and `hold` closes the gate until the returned function is called. */
export function responseGate() {
  let gate = Promise.resolve();
  return {
    hold: () => {
      let release = () => {};
      gate = new Promise((resolve) => (release = resolve));
      return release;
    },
    opened: () => gate,
  };
}
