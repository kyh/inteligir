import { feedKindName } from "@repo/contract/library/feeds";
import type { FeedRow } from "@repo/contract/library/feeds";
import { refusalText } from "@repo/contract/rpc/refusal-text";
import { Button } from "@repo/ui/components/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@repo/ui/components/dropdown-menu";
import { Input } from "@repo/ui/components/input";
import { toast } from "@repo/ui/components/sonner";
import { formatCount } from "@repo/ui/lib/plural";
import { DotsHorizontal as MoreIcon } from "@untitledui/icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { usePageLibrary, useLibraryQueries } from "../cloud/library-context.tsx";
import { CellAnswer, useOnline } from "../cloud/needs-connection.tsx";
import { askFolder } from "../library/ask.ts";
import { folderPaths } from "../library/folder-paths.ts";
import { relativeTimeLabel, useNow } from "../relative-time.ts";
import { Row, Section } from "./settings-chrome.tsx";

const FEEDS_FRESH_MS = 30_000;

const hostOf = (address: string) => {
  try {
    return new URL(address).hostname.replace(/^www\./u, "");
  } catch {
    return address;
  }
};

const feedStanding = (feed: FeedRow, nowMs: number) => {
  if (feed.failure !== null) {
    return feed.failure;
  }

  if (feed.checkedAt === null) {
    return "Its newest posts arrive within a few minutes.";
  }

  return `Checked ${relativeTimeLabel(feed.checkedAt, nowMs, { inSentence: true })}, ${formatCount(feed.landed)} saved.`;
};

const useFeedsKey = () => {
  const { orpc } = usePageLibrary().wire;
  const queryClient = useQueryClient();

  return async () => {
    await queryClient.invalidateQueries({ queryKey: orpc.library.feeds.list.key() });
  };
};

const FollowRow = () => {
  const { orpc } = usePageLibrary().wire;
  const online = useOnline();
  const refresh = useFeedsKey();
  const [address, setAddress] = useState("");

  const follow = useMutation(
    orpc.library.feeds.follow.mutationOptions({
      onError: (cause) => {
        toast.error(refusalText(cause, "That feed couldn't be followed."));
      },
      onSuccess: async ({ created, feed }) => {
        toast.success(created ? `Following ${feed.title}.` : `You already follow ${feed.title}.`);
        setAddress("");
        await refresh();
      },
    }),
  );

  const typed = address.trim();

  return (
    <Row
      label="Follow a feed"
      description="A site or blog, a YouTube channel or playlist, or an Are.na channel. New posts arrive as saved pages, checked every hour."
      stacked
    >
      <form
        className="flex gap-2"
        onSubmit={(event) => {
          event.preventDefault();

          if (typed !== "") {
            follow.mutate({ address: typed });
          }
        }}
      >
        <Input
          aria-label="The address to follow"
          className="flex-1"
          inputMode="url"
          placeholder="https://"
          value={address}
          onChange={(event) => {
            setAddress(event.target.value);
          }}
        />
        <Button type="submit" disabled={!online || typed === "" || follow.isPending}>
          {follow.isPending ? "Finding its feed…" : "Follow"}
        </Button>
      </form>
    </Row>
  );
};

const FeedMenu = ({ feed }: { feed: FeedRow }) => {
  const { orpc } = usePageLibrary().wire;
  const online = useOnline();
  const refresh = useFeedsKey();

  const check = useMutation(
    orpc.library.feeds.check.mutationOptions({
      onError: (cause) => {
        toast.error(refusalText(cause, "The feed couldn't be checked."));
      },
      onSuccess: () => {
        toast.success(`Checking ${feed.title} now.`);
      },
    }),
  );

  const file = useMutation(
    orpc.library.feeds.file.mutationOptions({
      onError: (cause) => {
        toast.error(refusalText(cause, "The feed's folder couldn't be changed."));
      },
      onSuccess: refresh,
    }),
  );

  const unfollow = useMutation(
    orpc.library.feeds.unfollow.mutationOptions({
      onError: (cause) => {
        toast.error(refusalText(cause, "The feed couldn't be unfollowed."));
      },
      onSuccess: async () => {
        toast.success(`Unfollowed ${feed.title}. What it saved stays.`);
        await refresh();
      },
    }),
  );

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        disabled={!online}
        render={<Button variant="ghost" size="icon" aria-label={`More for ${feed.title}`} />}
      >
        <MoreIcon />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem
          onClick={() => {
            check.mutate({ id: feed.id });
          }}
        >
          Check now
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => {
            void (async () => {
              const picked = await askFolder({ count: 1, title: "File new posts in" });

              if (picked !== null) {
                file.mutate({ id: feed.id, parentId: picked.parentId });
              }
            })();
          }}
        >
          File new posts in…
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          onClick={() => {
            unfollow.mutate({ id: feed.id });
          }}
        >
          Unfollow
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

const FeedList = () => {
  const { orpc } = usePageLibrary().wire;
  const nowMs = useNow();
  const feeds = useQuery(orpc.library.feeds.list.queryOptions({ staleTime: FEEDS_FRESH_MS }));
  const containers = useQuery(useLibraryQueries().scopes()).data?.containers ?? [];
  const folderNames = new Map(folderPaths(containers).map((row) => [row.id, row.label]));

  return (
    <CellAnswer query={feeds} failed="The feeds couldn't be read.">
      {(data) =>
        data.feeds.length === 0 ? null : (
          <ul className="m-0 list-none p-0" aria-label="Followed feeds">
            {data.feeds.map((feed) => (
              <li key={feed.id}>
                <Row
                  label={feed.title}
                  description={
                    <>
                      {feedKindName(feed.kind)} · {hostOf(feed.address)} · into{" "}
                      {feed.parentId === null
                        ? "Unsorted"
                        : (folderNames.get(feed.parentId) ?? "Unsorted")}
                      <br />
                      <span data-feed-failed={feed.failure !== null}>
                        {feedStanding(feed, nowMs)}
                      </span>
                    </>
                  }
                >
                  <FeedMenu feed={feed} />
                </Row>
              </li>
            ))}
          </ul>
        )
      }
    </CellAnswer>
  );
};

export const FeedsSection = () => (
  <Section id="feeds" title="Feeds">
    <FollowRow />
    <FeedList />
  </Section>
);
