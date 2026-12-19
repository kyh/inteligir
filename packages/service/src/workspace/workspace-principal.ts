export type SessionDoor = "page" | "phone" | "extension";

export interface AppPrincipal {
  readonly accountId: string;
  readonly actor: {
    readonly door: SessionDoor;
    readonly kind: "session";
    readonly sessionId: string;
  };
}

export interface TurnActor {
  readonly kind: "agent";
  readonly threadId: string;
  readonly turn: number;
}

export type WorkspaceActor =
  | TurnActor
  | { readonly kind: "person" | "assistant" | "import" | "fill" };

export type WorkspaceScope = "workspace" | "workspace:read";

export interface ConnectorPrincipal {
  readonly accountId: string;
  readonly actor: {
    readonly kind: "assistant";
    readonly clientId: string;
    readonly clientName: string;
    readonly grantId: string;
    readonly scopes: readonly WorkspaceScope[];
  };
}

interface AgentPrincipal {
  readonly accountId: string;
  readonly actor: TurnActor;
}

export type WorkspacePrincipal = AppPrincipal | ConnectorPrincipal | AgentPrincipal;

export const workspaceActorOf = ({ actor }: WorkspacePrincipal) => {
  switch (actor.kind) {
    case "session": {
      return { kind: "person" } satisfies WorkspaceActor;
    }

    case "assistant": {
      return { kind: "assistant" } satisfies WorkspaceActor;
    }

    case "agent": {
      return actor;
    }

    default: {
      throw new Error(`unexpected ${String(actor satisfies never)}`);
    }
  }
};

export const changesWorkspace = ({ actor }: WorkspacePrincipal) =>
  actor.kind !== "assistant" || actor.scopes.includes("workspace");
