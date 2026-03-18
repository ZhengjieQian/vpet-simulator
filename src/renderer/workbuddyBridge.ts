import type { WorkBuddyComposerState, WorkBuddyResult, WorkBuddyTaskRequest } from "../shared/types";

export const defaultWorkBuddyComposerState: WorkBuddyComposerState = {
  isOpen: false,
  prompt: ""
};

function normalizeResult(result: WorkBuddyResult) {
  return {
    ok: result.ok,
    message: result.message.trim()
  };
}

export async function openWorkBuddyApp() {
  const result = await window.petApi.openWorkBuddy();
  return normalizeResult(result);
}

export async function sendWorkBuddyTask(request: WorkBuddyTaskRequest) {
  const result = await window.petApi.dispatchWorkBuddyTask(request);
  return normalizeResult(result);
}

export function createHoverTaskRequest(prompt: string): WorkBuddyTaskRequest {
  return {
    prompt: prompt.trim(),
    source: "hover-input"
  };
}
