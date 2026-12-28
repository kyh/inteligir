import { showRefusal } from "../cloud/show-refusal.ts";
import { unsyncedNotes } from "../cloud/unsynced-notes.ts";
import {
  isWorkWaiting,
  SIGN_OUT_ASKS,
  waitingWork,
  waitingWorkText,
} from "@repo/client/waiting-work";
import { SIGN_IN_CODE_LENGTH } from "@repo/contract/account/account-schema";
import { FILING_RULES_MAX } from "@repo/contract/workspace/workspace-wire";
import { Button } from "@repo/ui/components/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@repo/ui/components/dialog";
import { Input } from "@repo/ui/components/input";
import { confirm } from "@repo/ui/lib/confirm";
import { toast } from "@repo/ui/lib/toast";
import { Switch } from "@repo/ui/components/switch";
import { Textarea } from "@repo/ui/components/textarea";
import { skipToken, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { authClient } from "#/lib/auth-client.ts";
import { usePageWorkspace } from "../cloud/workspace-context.tsx";
import { WorkspaceAnswer } from "../cloud/needs-connection.tsx";
import { relativeTimeLabel, useNow } from "../relative-time.ts";
import { FILING_RULES_TEXT } from "./filing-rules.ts";
import { Row, Section } from "./settings-chrome.tsx";

const ACCOUNT_FRESH_MS = 30_000;

const DevicesRow = () => {
  const { orpc } = usePageWorkspace().wire;
  const queryClient = useQueryClient();
  const nowMs = useNow();
  const devices = useQuery(orpc.account.devices.list.queryOptions({ staleTime: ACCOUNT_FRESH_MS }));

  const revoke = useMutation(
    orpc.account.devices.revoke.mutationOptions({
      onError: showRefusal("That device couldn't be signed out."),
      onSuccess: async () => {
        await queryClient.invalidateQueries({ queryKey: orpc.account.devices.key() });
      },
    }),
  );

  return (
    <Row label="Devices" description="Everywhere you're signed in." stacked>
      <WorkspaceAnswer query={devices} failed="The devices couldn't be read.">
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
      </WorkspaceAnswer>
    </Row>
  );
};

const accessOf = ({
  mayChange,
  reaches,
}: {
  mayChange: boolean;
  reaches: "vault" | "workspace";
}) => {
  if (reaches === "vault") {
    return mayChange ? "Reads and changes your Obsidian vault" : "Only reads your Obsidian vault";
  }

  return mayChange ? "Reads and changes" : "Reads only";
};

const AssistantsRow = () => {
  const { orpc } = usePageWorkspace().wire;
  const queryClient = useQueryClient();

  const assistants = useQuery(
    orpc.account.assistants.list.queryOptions({ staleTime: ACCOUNT_FRESH_MS }),
  );

  const revoke = useMutation(
    orpc.account.assistants.revoke.mutationOptions({
      onError: showRefusal("That assistant couldn't be disconnected."),
      onSuccess: async () => {
        toast.success("Disconnected. Its access has ended.");
        await queryClient.invalidateQueries({ queryKey: orpc.account.assistants.key() });
      },
    }),
  );

  return (
    <WorkspaceAnswer query={assistants} failed="The connected assistants couldn't be read.">
      {(data) =>
        data.assistants.length === 0 ? (
          <Row
            label="Connected assistants"
            description="None. Claude or ChatGPT can reach your workspace once you connect it."
          />
        ) : (
          <Row label="Connected assistants" stacked>
            <ul className="m-0 flex list-none flex-col p-0" aria-label="Connected assistants">
              {data.assistants.map((assistant) => (
                <li key={assistant.grantId} className="flex h-9 items-center gap-2">
                  <span className="truncate">{assistant.clientName}</span>
                  <span className="text-caption text-muted-foreground">{accessOf(assistant)}</span>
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
    </WorkspaceAnswer>
  );
};

const TIME = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" });

const AgentRow = () => {
  const { orpc } = usePageWorkspace().wire;
  const queryClient = useQueryClient();

  const status = useQuery(
    orpc.workspace.agent.status.queryOptions({ staleTime: ACCOUNT_FRESH_MS }),
  );

  const setEnabled = useMutation(
    orpc.workspace.agent.setEnabled.mutationOptions({
      onError: showRefusal("The built-in agent couldn't be switched."),
      onSuccess: async () => {
        await queryClient.invalidateQueries({ queryKey: orpc.workspace.agent.status.key() });
      },
    }),
  );

  const asked = setEnabled.isPending ? setEnabled.variables.enabled : null;

  return (
    <WorkspaceAnswer query={status} failed="The built-in agent's state couldn't be read.">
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
    </WorkspaceAnswer>
  );
};

const AiReadingRow = () => {
  const { queries, wire } = usePageWorkspace();
  const { orpc } = wire;
  const queryClient = useQueryClient();
  const status = useQuery(queries.aiReading());

  const setEnabled = useMutation(
    orpc.workspace.aiReading.setEnabled.mutationOptions({
      onError: showRefusal("AI reading couldn't be switched."),
      onSuccess: async () => {
        await queryClient.invalidateQueries({ queryKey: orpc.workspace.aiReading.key() });
      },
    }),
  );

  const asked = setEnabled.isPending ? setEnabled.variables.enabled : null;

  return (
    <WorkspaceAnswer query={status} failed="Whether AI reading is on couldn't be read.">
      {(data) => (
        <Row
          label="AI reading"
          description={
            data.enabled
              ? "AI models read what you save, so search matches by meaning and finds words in pictures, recordings and YouTube videos."
              : "Off: search matches words only, and can't find the words in new pictures, recordings or YouTube videos."
          }
        >
          <span className="-mr-2.5 flex">
            <Switch
              aria-label="AI reading"
              checked={asked ?? data.enabled}
              disabled={setEnabled.isPending}
              onCheckedChange={(enabled) => {
                setEnabled.mutate({ enabled });
              }}
            />
          </span>
        </Row>
      )}
    </WorkspaceAnswer>
  );
};

const RulesEditor = ({ initial, onSaved }: { initial: string; onSaved: () => void }) => {
  const { orpc } = usePageWorkspace().wire;
  const queryClient = useQueryClient();
  const [text, setText] = useState(initial);

  const save = useMutation(
    orpc.workspace.agent.setRules.mutationOptions({
      onError: showRefusal("The filing rules couldn't be saved."),
      onSuccess: async () => {
        toast.success("Saved. The agent follows them from its next answer.");
        await queryClient.invalidateQueries({ queryKey: orpc.workspace.agent.rules.key() });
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
  const { orpc } = usePageWorkspace().wire;
  const [open, setOpen] = useState(false);

  const rules = useQuery(
    orpc.workspace.agent.rules.queryOptions({ input: open ? undefined : skipToken }),
  );

  return (
    <Row label="Filing rules" description="How the agent files what you save.">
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
          <WorkspaceAnswer query={rules} failed="The filing rules couldn't be read.">
            {(data) => (
              <RulesEditor
                initial={data.rules ?? FILING_RULES_TEXT}
                onSaved={() => {
                  setOpen(false);
                }}
              />
            )}
          </WorkspaceAnswer>
        </DialogContent>
      </Dialog>
    </Row>
  );
};

const DeleteAccountSteps = () => {
  const { account, left, wire } = usePageWorkspace();
  const [step, setStep] = useState<"ask" | "code">("ask");
  const [code, setCode] = useState("");

  const send = useMutation({
    mutationFn: async () =>
      await authClient.emailOtp.sendVerificationOtp({
        email: account.email,
        type: "sign-in",
      }),
    onError: showRefusal("The code couldn't be sent. Try again."),
    onSuccess: () => {
      setStep("code");
    },
  });

  const remove = useMutation({
    mutationFn: async (typed: string) => await wire.client.account.delete({ code: typed }),
    onError: showRefusal("The account couldn't be deleted."),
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
          send.mutate();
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
          send.mutate(undefined, {
            onSuccess: () => {
              toast.success("Sent a new code.");
            },
          });
        }}
      >
        Send a new code
      </Button>
    </form>
  );
};

const DeleteAccount = () => {
  const { account } = usePageWorkspace();
  const [open, setOpen] = useState(false);

  return (
    <Row
      label="Delete account"
      description="Your workspace, its files and your conversations, for good."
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
            Your workspace, its files and your conversations with the agent are deleted from our
            cloud for good. To go on, enter the code we email to {account.email}.
          </DialogDescription>
          <DeleteAccountSteps />
        </DialogContent>
      </Dialog>
    </Row>
  );
};

export const AccountSection = () => {
  const { account, left, wire } = usePageWorkspace();
  const queryClient = useQueryClient();

  const signOut = useMutation({
    mutationFn: async () => {
      await authClient.signOut();
    },
    onError: showRefusal("Signing out didn't work. Try again."),
    onSuccess: () => {
      left("signed-out");
    },
  });

  const handleSignOut = async () => {
    const work = waitingWork(queryClient, wire.orpc, { noteIds: unsyncedNotes(), saves: 0 });

    if (
      !isWorkWaiting(work) ||
      (await confirm({
        body: waitingWorkText(work),
        confirmLabel: "Sign out",
        destructive: true,
        title: SIGN_OUT_ASKS,
      }))
    ) {
      signOut.mutate();
    }
  };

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
              void handleSignOut();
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
        <FilingRulesRow />
        <AiReadingRow />
      </Section>
    </>
  );
};
