import { doneSchema, vaultBase } from "../vault/vault-base.ts";
import {
  createWorkflowInput,
  saveWorkflowInput,
  turnWorkflowInput,
  undoneSchema,
  workflowIdInput,
  workflowListSchema,
  workflowRunsSchema,
  workflowSchema,
} from "./workflows-schema.ts";

/**
 * What a person has done by itself when something happens. The dashboard's alone: an agent that reads
 * strangers' pages must not be talked into orders that stand.
 */
export const workflowsContract = {
  create: vaultBase.input(createWorkflowInput).output(workflowIdInput),
  delete: vaultBase.input(workflowIdInput).output(doneSchema),
  list: vaultBase.output(workflowListSchema),
  read: vaultBase.input(workflowIdInput).output(workflowSchema),
  runs: vaultBase.input(workflowIdInput).output(workflowRunsSchema),
  save: vaultBase.input(saveWorkflowInput).output(doneSchema),
  /** Takes the last event of its kind through the workflow, and changes nothing. */
  try: vaultBase.input(workflowIdInput).output(doneSchema),
  turn: vaultBase.input(turnWorkflowInput).output(doneSchema),
  /** Puts back the notes a run changed. */
  undo: vaultBase.input(workflowIdInput).output(undoneSchema),
};
