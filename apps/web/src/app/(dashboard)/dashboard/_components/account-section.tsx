"use client";

import { alertDialog } from "@repo/ui/components/alert-dialog";
import { toast } from "@repo/ui/components/sonner";
import { Button } from "@repo/ui/components/ui/button";
import { useMutation } from "@tanstack/react-query";

import { Panel, Row } from "#/components/panel.tsx";
import { Section } from "#/components/section.tsx";
import { authClient } from "#/lib/auth-client.ts";
import { authFailureOf } from "#/lib/auth-failure.ts";
import { siteConfig } from "#/lib/site-config.ts";

const failureText = (error: Error) => {
  const { code, message } = authFailureOf(error);

  return code === "SESSION_EXPIRED"
    ? "You signed in more than a day ago. Sign out, sign in again, then delete your account."
    : message;
};

interface AccountSectionProps {
  email: string;
  username: string;
}

export const AccountSection = ({ email, username }: AccountSectionProps) => {
  const remove = useMutation({
    mutationFn: async () => await authClient.deleteUser(),
    networkMode: "always",
    onError: (error) => {
      toast.error(failureText(error));
    },
    onSuccess: () => {
      window.location.assign("/");
    },
  });

  const ask = () => {
    alertDialog.confirm({
      confirmLabel: "Delete my account",
      destructive: true,
      description:
        "Your account, the copy of your notes here, your keys and your connections are deleted for good, and every device and agent is disconnected. The notes on your devices stay.",
      onConfirm: async () => {
        await remove.mutateAsync();
      },
      title: `Delete your ${siteConfig.name} account?`,
    });
  };

  return (
    <Section title="Account">
      <Panel>
        <Row label={username} hint={`You sign in with ${email}.`} />
        <Row
          label="Delete this account"
          hint="This deletes everything kept here. The notes on your devices stay."
          action={
            <Button size="compact" variant="destructive" onClick={ask}>
              Delete my account
            </Button>
          }
        />
      </Panel>
    </Section>
  );
};
