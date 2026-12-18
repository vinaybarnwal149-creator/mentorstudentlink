'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { useChat } from '@/hooks/useChat';
import { useCodeSync } from '@/hooks/useCodeSync';
import { useMediaDevices } from '@/hooks/useMediaDevices';
import { useSocket } from '@/hooks/useSocket';
import { useTimer } from '@/hooks/useTimer';
import { useWebRTC } from '@/hooks/useWebRTC';
import { api } from '@/lib/api';
import type { Profile, Session } from '@/types';
import { ChatPanel } from './ChatPanel';
import { CodeEditor } from './CodeEditor';
import { ControlBar } from './ControlBar';
import { TopBar } from './TopBar';
import { VideoPanel } from './VideoPanel';

type MobileTab = 'code' | 'video' | 'chat';

export function RoomShell({
  initialSession,
  user,
}: {
  initialSession: Session;
  user: Profile;
}) {
  const router = useRouter();
  const [session, setSession] = useState<Session>(initialSession);
  const [mobileTab, setMobileTab] = useState<MobileTab>('code');
  const [endDialogOpen, setEndDialogOpen] = useState(false);
  const [leaveDialogOpen, setLeaveDialogOpen] = useState(false);
  const [ending, setEnding] = useState(false);

  const isEnded = session.status === 'ended';
  const {
    socket,
    connectionState,
    participants,
    replacedByAnotherTab,
    initialState,
    joinError,
    reconnectHere,
  } = useSocket(session.id, !isEnded);

  // Auto-activate if mentor enters a scheduled session (FR-3.5)
  useEffect(() => {
    if (user.role === 'mentor' && session.status === 'scheduled' && connectionState === 'connected') {
      api
        .startSession(session.id)
        .then((res) => setSession(res.session))
        .catch(() => {});
    }
  }, [user.role, session.id, session.status, connectionState]);

  useEffect(() => {
    if (!socket) return;
    const onStarted = (payload: { startedAt: string }) => {
      setSession((prev) => ({ ...prev, status: 'active', startedAt: payload.startedAt }));
      toast.success('Session started');
    };
    const onEnded = (payload: { endedAt: string }) => {
      setSession((prev) => ({ ...prev, status: 'ended', endedAt: payload.endedAt }));
    };
    socket.on('session:started', onStarted);
    socket.on('session:ended', onEnded);
    return () => {
      socket.off('session:started', onStarted);
      socket.off('session:ended', onEnded);
    };
  }, [socket]);

  const { code, language, handleLocalCodeChange, handleLanguageChange } = useCodeSync(
    socket,
    session.id,
    initialState?.code ?? '',
    initialState?.language ?? session.language,
    initialState?.version ?? 0,
  );

  const { messages, sendMessage } = useChat(socket, session.id, true);

  const {
    localStream,
    audioEnabled,
    videoEnabled,
    mediaError,
    toggleAudio,
    toggleVideo,
    retryMedia,
    stopTracks,
  } = useMediaDevices(!isEnded);

  const peer = participants.find((p) => p.userId !== user.id);
  const peerOnline = Boolean(peer);
  const remoteName =
    peer?.fullName ??
    (user.role === 'mentor' ? session.studentName || 'Student' : session.mentorName || 'Mentor');

  const { remoteStream, rtcState, remoteMediaState, retryConnection } = useWebRTC({
    socket,
    sessionId: session.id,
    role: user.role,
    localStream,
    audioEnabled,
    videoEnabled,
    peerOnline,
  });

  const elapsedSeconds = useTimer(session.startedAt, session.status === 'active');

  const handleStart = async () => {
    try {
      const res = await api.startSession(session.id);
      setSession(res.session);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to start session');
    }
  };

  const handleEndConfirm = async () => {
    setEnding(true);
    try {
      const res = await api.endSession(session.id);
      setSession(res.session);
      stopTracks();
      setEndDialogOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to end session');
    } finally {
      setEnding(false);
    }
  };

  const handleLeaveConfirm = () => {
    stopTracks();
    router.push('/dashboard');
  };

  const editorReadOnly =
    isEnded ||
    connectionState === 'reconnecting' ||
    (user.role === 'student' && session.status === 'scheduled');

  return (
    <div className="flex h-screen flex-col bg-[#0B0F19]">
      <TopBar
        session={session}
        role={user.role}
        language={language}
        elapsedSeconds={elapsedSeconds}
        participants={participants}
        onLanguageChange={handleLanguageChange}
        onStartSession={handleStart}
        onEndSessionClick={() => setEndDialogOpen(true)}
      />

      {connectionState === 'reconnecting' && !isEnded && (
        <div className="bg-amber-500/20 px-4 py-1.5 text-center text-xs font-medium text-amber-300">
          Connection lost. Reconnecting… Editor is temporarily read-only.
        </div>
      )}

      {user.role === 'student' && session.status === 'scheduled' && (
        <div className="bg-indigo-500/15 px-4 py-1.5 text-center text-xs font-medium text-indigo-300">
          Waiting for mentor to start the session…
        </div>
      )}

      {joinError && (
        <div className="bg-red-500/20 px-4 py-1.5 text-center text-xs font-medium text-red-300">
          {joinError}
        </div>
      )}

      {/* Mobile Tabs (<1024px) */}
      <div className="grid grid-cols-3 border-b border-gray-800 bg-[#111827] lg:hidden">
        {(['code', 'video', 'chat'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setMobileTab(t)}
            className={`py-2.5 text-xs font-semibold uppercase tracking-wider ${
              mobileTab === t
                ? 'border-b-2 border-indigo-500 text-indigo-400'
                : 'text-gray-400'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Main Workspace */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* Editor (~65% desktop) */}
        <div
          className={`min-h-0 flex-1 lg:block lg:w-[65%] ${
            mobileTab === 'code' ? 'block' : 'hidden'
          }`}
        >
          <CodeEditor
            value={code}
            language={language}
            readOnly={editorReadOnly}
            onChange={handleLocalCodeChange}
          />
        </div>

        {/* Right Side Panel: Video + Chat (~35% desktop) */}
        <div
          className={`flex min-h-0 w-full flex-col border-l border-gray-800 lg:flex lg:w-[35%] ${
            mobileTab === 'video' || mobileTab === 'chat' ? 'flex' : 'hidden'
          }`}
        >
          <div className={`${mobileTab === 'chat' ? 'hidden lg:block' : 'block'}`}>
            <VideoPanel
              localStream={localStream}
              remoteStream={remoteStream}
              localName={user.fullName}
              remoteName={remoteName}
              peerOnline={peerOnline}
              audioEnabled={audioEnabled}
              videoEnabled={videoEnabled}
              remoteMediaState={remoteMediaState}
              mediaError={mediaError}
              rtcState={rtcState}
              onRetryMedia={retryMedia}
              onRetryRtc={retryConnection}
            />
          </div>

          <div
            className={`min-h-0 flex-1 border-t border-gray-800 ${
              mobileTab === 'video' ? 'hidden lg:block' : 'block'
            }`}
          >
            <ChatPanel
              messages={messages}
              currentUserId={user.id}
              disabled={isEnded}
              onSend={sendMessage}
            />
          </div>
        </div>
      </div>

      <ControlBar
        audioEnabled={audioEnabled}
        videoEnabled={videoEnabled}
        connectionState={connectionState}
        onToggleAudio={toggleAudio}
        onToggleVideo={toggleVideo}
        onLeave={() => (isEnded ? router.push('/dashboard') : setLeaveDialogOpen(true))}
      />

      {/* Duplicate Tab Modal */}
      {replacedByAnotherTab && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-sm rounded-xl border border-gray-800 bg-[#111827] p-6 text-center">
            <h2 className="text-lg font-semibold text-white">Session open in another tab</h2>
            <p className="mt-2 text-sm text-gray-400">
              You joined this session from another tab or window.
            </p>
            <button
              type="button"
              onClick={reconnectHere}
              className="mt-5 w-full rounded-lg bg-indigo-600 py-2 text-sm font-semibold text-white hover:bg-indigo-500"
            >
              Use this tab
            </button>
          </div>
        </div>
      )}

      {/* Session Ended Modal */}
      {isEnded && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-sm rounded-xl border border-gray-800 bg-[#111827] p-6 text-center">
            <h2 className="text-lg font-semibold text-white">Session Ended</h2>
            <p className="mt-2 text-sm text-gray-400">
              This session has ended. View the final code and chat transcript in the summary.
            </p>
            <div className="mt-5 flex gap-2">
              <button
                type="button"
                onClick={() => router.push('/dashboard')}
                className="flex-1 rounded-lg border border-gray-700 py-2 text-sm text-gray-300 hover:bg-gray-800"
              >
                Dashboard
              </button>
              <button
                type="button"
                onClick={() => router.push(`/session/${session.id}/summary`)}
                className="flex-1 rounded-lg bg-indigo-600 py-2 text-sm font-semibold text-white hover:bg-indigo-500"
              >
                View Summary
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={endDialogOpen}
        title="End this session?"
        description="Both participants will be disconnected and the session will become read-only."
        confirmLabel="End Session"
        danger
        loading={ending}
        onConfirm={handleEndConfirm}
        onCancel={() => setEndDialogOpen(false)}
      />

      <ConfirmDialog
        open={leaveDialogOpen}
        title="Leave live room?"
        description="The session will remain active so you can rejoin later."
        confirmLabel="Leave Room"
        onConfirm={handleLeaveConfirm}
        onCancel={() => setLeaveDialogOpen(false)}
      />
    </div>
  );
}
