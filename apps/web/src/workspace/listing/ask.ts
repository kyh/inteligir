import { createStore } from "zustand/vanilla";

interface NameAsk {
  readonly title: string;
  readonly label: string;
  readonly initial: string;
  readonly confirm: string;
  readonly refuse?: (name: string) => string | null;
}

interface FolderAsk {
  readonly count: number;
  readonly title?: string;
}

interface PickedFolder {
  readonly parentId: string | null;
}

type Answer<Value> = (value: Value | null) => void;

export type Ask =
  | (NameAsk & { readonly kind: "name"; readonly answer: Answer<string> })
  | (FolderAsk & { readonly kind: "parent"; readonly answer: Answer<PickedFolder> });

interface Asks {
  readonly open: Ask | null;
  readonly made: number;
}

export const asks = createStore<Asks>()(() => ({ made: 0, open: null }));

export const dismissAsk = () => {
  asks.getState().open?.answer(null);
};

const asking = async <Value>(ask: (answer: Answer<Value>) => Ask) =>
  // oxlint-disable-next-line promise/avoid-new -- the answer arrives from a press on the mounted host, so there is no upstream promise to return
  await new Promise<Value | null>((resolve) => {
    dismissAsk();

    const open = ask((value) => {
      if (asks.getState().open === open) {
        asks.setState({ open: null });
        resolve(value);
      }
    });

    asks.setState(({ made }) => ({ made: made + 1, open }));
  });

export const askName = async (ask: NameAsk) =>
  await asking<string>((answer) => ({ ...ask, answer, kind: "name" }));

export const askFolder = async (ask: FolderAsk) =>
  await asking<PickedFolder>((answer) => ({ ...ask, answer, kind: "parent" }));
