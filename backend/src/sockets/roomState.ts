import type { LanguageId, RoomState } from '../types/index.js';

export const roomStates = new Map<string, RoomState>();

export function getOrCreateRoomState(
  sessionId: string,
  initial: { code: string; language: LanguageId; version: number },
): RoomState {
  let room = roomStates.get(sessionId);
  if (!room) {
    room = {
      sessionId,
      code: initial.code,
      language: initial.language,
      version: initial.version,
      participants: new Map(),
      lastActivityAt: Date.now(),
      snapshotDirty: false,
    };
    roomStates.set(sessionId, room);
  }
  return room;
}

export function applyCodeChange(
  room: RoomState,
  content: string,
  clientVersion: number,
): { accepted: boolean; version: number } {
  if (clientVersion < room.version) {
    // Still accept if LWW? Spec: "The server sets version = max(serverVersion+1), stores the content"
  }
  room.version = room.version + 1;
  room.code = content;
  room.lastActivityAt = Date.now();
  room.snapshotDirty = true;
  return { accepted: true, version: room.version };
}
