import { SIGN_IN_CODE_LENGTH } from "@repo/contract/account/account-schema";
import { FILING_RULES_MAX, modelKeySchema } from "@repo/contract/library/library-wire";
import { Button } from "@repo/ui/components/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@repo/ui/components/dialog";
import { Input } from "@repo/ui/components/input";
import { toast } from "@repo/ui/lib/toast";
import { Switch } from "@repo/ui/components/switch";
import { Textarea } from "@repo/ui/components/textarea";
import { skipToken, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { authClient } from "#/lib/auth-client.ts";
import { usePageLibrary } from "../cloud/library-context.tsx";
import { refusalText } from "@repo/contract/rpc/refusal-text";
import { CellAnswer } from "../cloud/needs-connection.tsx";
import type { CloudWire } from "../cloud/v1.ts";
import { relativeTimeLabel, useNow } from "../relative-time.ts";
import { FILING_RULES_TEXT } from "./filing-rules.ts";
import { Row, Section } from "./settings-chrome.tsx";

const ACCOUNT_FRESH_MS = 30_000;

const accountReads = (orpc: CloudWire["orpc"]) => ({
  agent: orpc.library.agent.status.queryOptions({ staleTime: ACCOUNT_FRESH_MS }),
  assistants: orpc.account.assistants.list.queryOptions({ staleTime: ACCOUNT_FRESH_MS }),
  devices: orpc.account.devices.list.queryOptions({ staleTime: ACCOUNT_FRESH_MS }),
  modelKey: orpc.library.agent.modelKey.queryOptions({ staleTime: ACCOUNT_FRESH_MS }),
});

const DevicesRow = () => {
  const { orpc } = usePageLibrary().wire;
  const queryClient = useQueryClient();
  const nowMs = useNow();
  const devices = useQuery(accountReads(orpc).devices);

  const revoke = useMutation(
    orpc.account.devices.revoke.mutationOptions({
      onError: (cause) => {
        toast.error(refusalText(cause, "That device couldn't be signed out."));
      },
      onSuccess: async () => {
        await queryClient.invalidateQueries({ queryKey: orpc.account.devices.key() });
      },
    }),
  );

  return (
    <Row label="Devices" description="Everywhere you're signed in." stacked>
      <CellAnswer query={devices} failed="The devices couldn't be read.">
        {(data) => (
          <ul className="m-0 flex list-none flex-col p-0" aria-label="Devices">
            {data.devices.map((device) => (
              <li key={device.id} className="flex h-9 items-center gap-2">
                <span className="truncate">{device.name}</span>
                <span className="text-caption text-muted-foreground">
                  {relativeTimeLabel(device.lastSeenAt, nowMs)}
                </span>
                {device.current ? (
                  <span className="ml-auto text-caption text-muted-foreground">This device</span>
                ) : (
                  <Button
                    variant="ghost"
                    className="ml-auto"
                    aria-label={`Sign out ${device.name}`}
                    disabled={revoke.isPending && revoke.variables.id === device.id}
                    onClick={() => {
                      revoke.mutate({ id: device.id });
                    }}
                  >
                    Sign out
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </CellAnswer>
    </Row>
  );
};

const AssistantsRow = () => {
  const { orpc } = usePageLibrary().wire;
  const queryClient = useQueryClient();
  const assistants = useQuery(accountReads(orpc).assistants);

  const revoke = useMutation(
    orpc.account.assistants.revoke.mutationOptions({
      onError: (cause) => {
        toast.error(refusalText(cause, "That assistant couldn't be disconnected."));
      },
      onSuccess: async () => {
        toast.success("Disconnected. It can't reach your library anymore.");
        await queryClient.invalidateQueries({ queryKey: orpc.account.assistants.key() });
      },
    }),
  );

  return (
    <CellAnswer query={assistants} failed="The connected assistants couldn't be read.">
      {(data) =>
        data.assistants.length === 0 ? (
          <Row
            label="Connected assistants"
            description="None. Claude or ChatGPT can reach your library once you connect it."
          />
        ) : (
          <Row label="Connected assistants" stacked>
            <ul className="m-0 flex list-none flex-col p-0" aria-label="Connected assistants">
              {data.assistants.map((assistant) => (
                <li key={assistant.grantId} className="flex h-9 items-center gap-2">
                  <span className="truncate">{assistant.clientName}</span>
                  <span className="text-caption text-muted-foreground">
                    {assistant.scopes.includes("library") ? "Reads and changes" : "Reads only"}
                  </span>
                  <Button
                    variant="ghost"
                    className="ml-auto"
                    aria-label={`Disconnect ${assistant.clientName}`}
                    disabled={revoke.isPending && revoke.variables.grantId === assistant.grantId}
                    onClick={() => {
                      revoke.mutate({ grantId: assistant.grantId });
                    }}
                  >
                    Disconnect
                  </Button>
                </li>
              ))}
            </ul>
          </Row>
        )
      }
    </CellAnswer>
  );
};

const TIME = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" });

const AgentRow = () => {
  const { orpc } = usePageLibrary().wire;
  const queryClient = useQueryClient();
  const status = useQuery(accountReads(orpc).agent);

  const setEnabled = useMutation(
    orpc.library.agent.setEnabled.mutationOptions({
      onError: (cause) => {
        toast.error(refusalText(cause, "The built-in agent couldn't be switched."));
      },
      onSuccess: async () => {
        await queryClient.invalidateQueries({ queryKey: orpc.library.agent.status.key() });
      },
    }),
  );

  const asked = setEnabled.isPending ? setEnabled.variables.enabled : null;

  return (
    <CellAnswer query={status} failed="The built-in agent's state couldn't be read.">
      {(data) => (
        <Row
          label="Built-in agent"
          description={
            data.enabled
              ? `${String(data.turnsLeft)} turns left today; more at ${TIME.format(data.resetsAt)}.`
              : "Off: it answers nothing, and your conversations stay readable."
          }
        >
          <span className="-mr-2.5 flex">
            <Switch
              aria-label="Built-in agent"
              checked={asked ?? data.enabled}
              disabled={setEnabled.isPending}
              onCheckedChange={(enabled) => {
                setEnabled.mutate({ enabled });
              }}
            />
          </span>
        </Row>
      )}
    </CellAnswer>
  );
};

const ModelKeyRow = () => {
  const { orpc } = usePageLibrary().wire;
  const queryClient = useQueryClient();
  const held = useQuery(accountReads(orpc).modelKey);
  const [typed, setTyped] = useState("");
  const [wrong, setWrong] = useState<string | null>(null);

  const save = useMutation(
    orpc.library.agent.setModelKey.mutationOptions({
      onError: (cause) => {
        toast.error(refusalText(cause, "Your key couldn't be saved."));
      },
      onSuccess: async (data) => {
        setTyped("");
        toast.success(
          data.hint === null
            ? "Removed. The agent runs on the daily allowance again."
            : "Saved. The agent's next answer runs on your key.",
        );
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: orpc.library.agent.status.key() }),
          queryClient.invalidateQueries({ queryKey: orpc.library.agent.modelKey.key() }),
        ]);
      },
    }),
  );

  return (
    <CellAnswer query={held} failed="Your key couldn't be read.">
      {(data) =>
        data.hint === null ? (
          <Row
            label="Your Anthropic key"
            description="Optional. With your own key the agent answers up to 200 turns a day, billed to your Anthropic account."
            stacked
          >
            <form
              className="flex flex-col gap-1"
              onSubmit={(event) => {
                event.preventDefault();
                const parsed = modelKeySchema.safeParse(typed);

                if (parsed.success) {
                  setWrong(null);
                  save.mutate({ key: parsed.data });
                } else {
                  setWrong(parsed.error.issues[0]?.message ?? "That key can't be read.");
                }
              }}
            >
              <div className="flex gap-2">
                <Input
                  type="password"
                  aria-label="Anthropic key"
                  autoComplete="off"
                  placeholder="sk-ant-…"
                  value={typed}
                  onChange={(event) => {
                    setTyped(event.target.value);
                    setWrong(null);
                  }}
                />
                <Button
                  type="submit"
                  variant="secondary"
                  disabled={typed.trim() === "" || save.isPending}
                >
                  Save
                </Button>
              </div>
              {wrong === null ? null : (
                <span className="text-caption text-destructive" role="alert">
                  {wrong}
                </span>
              )}
            </form>
          </Row>
        ) : (
          <Row
            label="Your Anthropic key"
            description="The agent runs on your key, up to 200 turns a day, billed to your Anthropic account."
          >
            <span className="flex items-center gap-2">
              <span className="text-muted-foreground">Ending …{data.hint}</span>
              <Button
                variant="secondary"
                disabled={save.isPending}
                onClick={() => {
                  save.mutate({ key: null });
                }}
              >
                Remove
              </Button>
            </span>
          </Row>
        )
      }
    </CellAnswer>
  );
};

const RulesEditor = ({ initial, onSaved }: { initial: string; onSaved: () => void }) => {
  const { orpc } = usePageLibrary().wire;
  const queryClient = useQueryClient();
  const [text, setText] = useState(initial);

  const save = useMutation(
    orpc.library.agent.setRules.mutationOptions({
      onError: (cause) => {
        toast.error(refusalText(cause, "The filing rules couldn't be saved."));
      },
      onSuccess: async () => {
        toast.success("Saved. The agent follows them from its next answer.");
        await queryClient.invalidateQueries({ queryKey: orpc.library.agent.rules.key() });
        onSaved();
      },
    }),
  );

  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        save.mutate({ rules: text });
      }}
    >
      <Textarea
        aria-label="Filing rules"
        className="min-h-72 font-mono"
        maxLength={FILING_RULES_MAX}
        value={text}
        onChange={(event) => {
          setText(event.target.value);
        }}
      />
      <Button type="submit" className="self-end" disabled={save.isPending}>
        Save
      </Button>
    </form>
  );
};

const FilingRulesRow = () => {
  const { orpc } = usePageLibrary().wire;
  const [open, setOpen] = useState(false);

  const rules = useQuery(
    orpc.library.agent.rules.queryOptions({ input: open ? undefined : skipToken }),
  );

  return (
    <Row label="Filing rules" description="How the agent files and tags what you save.">
      <Button
        variant="secondary"
        onClick={() => {
          setOpen(true);
        }}
      >
        Edit filing rules…
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl">
          <DialogTitle>Filing rules</DialogTitle>
          <DialogDescription>
            Write them as you would to a person. The agent reads them in every conversation.
          </DialogDescription>
          <CellAnswer query={rules} failed="The filing rules couldn't be read.">
            {(data) => (
              <RulesEditor
                initial={data.rules ?? FILING_RULES_TEXT}
                onSaved={() => {
                  setOpen(false);
                }}
              />
            )}
          </CellAnswer>
        </DialogContent>
      </Dialog>
    </Row>
  );
};

const DeleteAccountSteps = () => {
  const { account, left, wire } = usePageLibrary();
  const [step, setStep] = useState<"ask" | "code">("ask");
  const [code, setCode] = useState("");

  const send = useMutation({
    mutationFn: async (_ask: "first" | "again") =>
      await authClient.emailOtp.sendVerificationOtp({
        email: account.email,
        fetchOptions: { throw: true },
        type: "sign-in",
      }),
    onError: (cause) => {
      toast.error(refusalText(cause, "The code couldn't be sent. Try again."));
    },
    onSuccess: (_sent, ask) => {
      setStep("code");

      if (ask === "again") {
        toast.success("Sent a new code.");
      }
    },
  });

  const remove = useMutation({
    mutationFn: async (typed: string) => await wire.client.account.delete({ code: typed }),
    onError: (cause) => {
      toast.error(refusalText(cause, "The account couldn't be deleted."));
    },
    onSuccess: () => {
      left("deleted");
    },
  });

  if (step === "ask") {
    return (
      <Button
        variant="secondary"
        disabled={send.isPending}
        onClick={() => {
          send.mutate("first");
        }}
      >
        Email me a code
      </Button>
    );
  }

  const typed = code.trim();
  const complete = typed.length === SIGN_IN_CODE_LENGTH;

  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={(event) => {
        event.preventDefault();

        if (complete) {
          remove.mutate(typed);
        }
      }}
    >
      <Input
        aria-label="Code from the email"
        autoComplete="one-time-code"
        inputMode="numeric"
        maxLength={SIGN_IN_CODE_LENGTH}
        value={code}
        onChange={(event) => {
          setCode(event.target.value);
        }}
      />
      <Button type="submit" variant="destructive" disabled={!complete || remove.isPending}>
        Delete everything
      </Button>
      <Button
        type="button"
        variant="ghost"
        disabled={send.isPending}
        onClick={() => {
          send.mutate("again");
        }}
      >
        Send a new code
      </Button>
    </form>
  );
};

const DeleteAccount = () => {
  const { account } = usePageLibrary();
  const [open, setOpen] = useState(false);

  return (
    <Row
      label="Delete account"
      description="Your library, its files and your conversations, for good."
    >
      <Button
        variant="destructive"
        onClick={() => {
          setOpen(true);
        }}
      >
        Delete account…
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogTitle>Delete your account?</DialogTitle>
          <DialogDescription>
            Your library, its files and your conversations with the agent are deleted from our cloud
            for good. To go on, enter the code we email to {account.email}.
          </DialogDescription>
          <DeleteAccountSteps />
        </DialogContent>
      </Dialog>
    </Row>
  );
};

export const AccountSection = () => {
  const { account, left } = usePageLibrary();

  const signOut = useMutation({
    mutationFn: async () => {
      await authClient.signOut({ fetchOptions: { throw: true } });
    },
    onError: (cause) => {
      toast.error(refusalText(cause, "Signing out didn't work. Try again."));
    },
    onSuccess: () => {
      left("signed-out");
    },
  });

  return (
    <>
      <Section id="account" title="Account">
        <Row
          label={account.name === "" ? "Signed in" : account.name}
          description={<span className="select-text">{account.email}</span>}
        >
          <Button
            variant="secondary"
            disabled={signOut.isPending}
            onClick={() => {
              signOut.mutate();
            }}
          >
            Sign out
          </Button>
        </Row>
        <DevicesRow />
        <AssistantsRow />
        <DeleteAccount />
      </Section>
      <Section id="agent" title="Agent">
        <AgentRow />
        <ModelKeyRow />
        <FilingRulesRow />
      </Section>
    </>
  );
};
