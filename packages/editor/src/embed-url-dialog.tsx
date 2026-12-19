import { useState } from "react";
import { useEditorRef, usePluginOption } from "platejs/react";

import { Button } from "@repo/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@repo/ui/components/dialog";
import { Input } from "@repo/ui/components/input";
import { isImeComposing } from "@repo/ui/lib/ime";

import { EmbedPromptPlugin } from "@repo/editor/embed-prompt";
import { insertEmbedFromUrl } from "@repo/editor/inserts/embed";

const EmbedUrlForm = () => {
  const editor = useEditorRef();
  const [url, setUrl] = useState("");
  const [refused, setRefused] = useState(false);
  const trimmed = url.trim();

  const submit = () => {
    if (!trimmed) {
      return;
    }

    if (!insertEmbedFromUrl(editor, trimmed)) {
      setRefused(true);

      return;
    }

    editor.setOption(EmbedPromptPlugin, "open", false);
    editor.tf.focus();
  };

  return (
    <div className="flex flex-col gap-3">
      <Input
        autoFocus
        aria-invalid={refused}
        value={url}
        onChange={(e) => {
          setUrl(e.target.value);
          setRefused(false);
        }}
        placeholder="https://…"
        onKeyDown={(e) => {
          if (isImeComposing(e)) {
            return;
          }

          if (e.key === "Enter") {
            submit();
          }
        }}
      />
      {refused ? (
        <p className="text-body text-destructive">
          Only a web link embeds. Paste one that starts with https://
        </p>
      ) : null}
      <Button variant="primary" onClick={submit} disabled={!trimmed}>
        Embed
      </Button>
    </div>
  );
};

export const EmbedPrompt = () => {
  const editor = useEditorRef();
  const open = usePluginOption(EmbedPromptPlugin, "open");

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        editor.setOption(EmbedPromptPlugin, "open", next);
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Embed from URL</DialogTitle>
          <DialogDescription>
            A video, tweet, PDF or page. Your workspace loads nothing from the web, so it shows as a
            card that opens in your browser.
          </DialogDescription>
        </DialogHeader>
        <EmbedUrlForm />
      </DialogContent>
    </Dialog>
  );
};
