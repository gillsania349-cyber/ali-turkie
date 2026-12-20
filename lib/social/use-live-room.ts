'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';

export interface LiveChatEvent {
  id: string;
  userId: string;
  username: string;
  avatarUrl: string;
  body: string;
  createdAt: string;
}

export interface LiveReactionEvent {
  id: string;
  emoji: string;
  username: string;
}

interface UseLiveRoomOptions {
  sessionId: string;
  enabled: boolean;
  isHost: boolean;
  userId?: string;
  username?: string;
  avatarUrl?: string;
  /** The host's camera/mic. Published to every viewer that joins. */
  localStream?: MediaStream | null;
}

const ICE_SERVERS: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
};

function socketBaseUrl(): string {
  const api = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';
  return api.replace(/\/$/, '');
}

/**
 * Live room realtime: chat, emoji reactions, viewer presence and the WebRTC
 * handshake that carries the host's camera to viewers.
 *
 * Everything is event-driven over one socket — there is no polling. Video is
 * peer-to-peer in a mesh (the host holds one connection per viewer), which
 * suits small audiences; a media server would be needed to scale further.
 */
export function useLiveRoom({
  sessionId,
  enabled,
  isHost,
  userId,
  username,
  avatarUrl,
  localStream,
}: UseLiveRoomOptions) {
  const [connected, setConnected] = useState(false);
  const [viewerCount, setViewerCount] = useState(0);
  const [chatEvents, setChatEvents] = useState<LiveChatEvent[]>([]);
  const [reactions, setReactions] = useState<LiveReactionEvent[]>([]);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [hostOnline, setHostOnline] = useState(false);

  const socketRef = useRef<Socket | null>(null);
  /** Host side: one connection per viewer socket id. */
  const peersRef = useRef<Map<string, RTCPeerConnection>>(new Map());
  /** Viewer side: the single connection back to the host. */
  const viewerPeerRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    localStreamRef.current = localStream ?? null;
  }, [localStream]);

  const closeAllPeers = useCallback(() => {
    peersRef.current.forEach((peer) => peer.close());
    peersRef.current.clear();
    viewerPeerRef.current?.close();
    viewerPeerRef.current = null;
    setRemoteStream(null);
  }, []);

  /** Host: build a connection for one viewer and send it an offer. */
  const createPeerForViewer = useCallback(async (viewerSocketId: string) => {
    const socket = socketRef.current;
    const stream = localStreamRef.current;
    if (!socket || !stream) return;

    peersRef.current.get(viewerSocketId)?.close();
    const peer = new RTCPeerConnection(ICE_SERVERS);
    peersRef.current.set(viewerSocketId, peer);

    stream.getTracks().forEach((track) => peer.addTrack(track, stream));

    peer.onicecandidate = (event) => {
      if (event.candidate) {
        socket.emit('webrtc:ice', {
          to: viewerSocketId,
          candidate: event.candidate.toJSON(),
        });
      }
    };

    const offer = await peer.createOffer();
    await peer.setLocalDescription(offer);
    socket.emit('webrtc:offer', {
      to: viewerSocketId,
      description: peer.localDescription,
    });
  }, []);

  useEffect(() => {
    if (!enabled || !sessionId) return;

    const socket = io(`${socketBaseUrl()}/live`, {
      transports: ['websocket', 'polling'],
      withCredentials: true,
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      setConnected(true);
      socket.emit(
        'join',
        { sessionId, userId, username, avatarUrl, isHost },
        (ack: { ok?: boolean; hostOnline?: boolean } | undefined) => {
          setHostOnline(Boolean(ack?.hostOnline));
        },
      );
    });

    socket.on('disconnect', () => {
      setConnected(false);
      closeAllPeers();
    });

    socket.on('viewers', (payload: { count: number }) => {
      setViewerCount(Number(payload?.count ?? 0));
    });

    socket.on('chat', (message: LiveChatEvent) => {
      setChatEvents((previous) => [...previous.slice(-199), message]);
    });

    socket.on('reaction', (reaction: LiveReactionEvent) => {
      setReactions((previous) => [...previous.slice(-24), reaction]);
      // Reactions are ephemeral: drop them after the float animation.
      window.setTimeout(() => {
        setReactions((previous) =>
          previous.filter((entry) => entry.id !== reaction.id),
        );
      }, 4000);
    });

    socket.on('host:ready', () => setHostOnline(true));
    socket.on('host:left', () => {
      setHostOnline(false);
      closeAllPeers();
    });

    // Host: a viewer arrived (or reconnected) — send them the stream.
    socket.on('viewer:joined', (payload: { socketId: string }) => {
      if (!isHost || !payload?.socketId) return;
      void createPeerForViewer(payload.socketId);
    });

    socket.on('peer:left', (payload: { socketId: string }) => {
      const peer = peersRef.current.get(payload?.socketId ?? '');
      if (peer) {
        peer.close();
        peersRef.current.delete(payload.socketId);
      }
    });

    // Viewer: answer the host's offer and surface the incoming stream.
    socket.on(
      'webrtc:offer',
      async (payload: { from: string; description: RTCSessionDescriptionInit }) => {
        if (isHost || !payload?.from) return;
        viewerPeerRef.current?.close();
        const peer = new RTCPeerConnection(ICE_SERVERS);
        viewerPeerRef.current = peer;

        peer.ontrack = (event) => {
          setRemoteStream(event.streams[0] ?? null);
        };
        peer.onicecandidate = (event) => {
          if (event.candidate) {
            socket.emit('webrtc:ice', {
              to: payload.from,
              candidate: event.candidate.toJSON(),
            });
          }
        };

        await peer.setRemoteDescription(payload.description);
        const answer = await peer.createAnswer();
        await peer.setLocalDescription(answer);
        socket.emit('webrtc:answer', {
          to: payload.from,
          description: peer.localDescription,
        });
      },
    );

    // Host: a viewer answered.
    socket.on(
      'webrtc:answer',
      async (payload: { from: string; description: RTCSessionDescriptionInit }) => {
        const peer = peersRef.current.get(payload?.from ?? '');
        if (!peer) return;
        await peer.setRemoteDescription(payload.description);
      },
    );

    socket.on(
      'webrtc:ice',
      async (payload: { from: string; candidate: RTCIceCandidateInit }) => {
        const peer = isHost
          ? peersRef.current.get(payload?.from ?? '')
          : viewerPeerRef.current;
        if (!peer || !payload?.candidate) return;
        try {
          await peer.addIceCandidate(payload.candidate);
        } catch {
          // Candidates can arrive before the description is set; ignore.
        }
      },
    );

    return () => {
      closeAllPeers();
      socket.removeAllListeners();
      socket.disconnect();
      socketRef.current = null;
      setConnected(false);
    };
  }, [
    avatarUrl,
    closeAllPeers,
    createPeerForViewer,
    enabled,
    isHost,
    sessionId,
    userId,
    username,
  ]);

  // If the host's camera starts (or is re-acquired after a refresh) while
  // viewers are already connected, republish to each of them.
  useEffect(() => {
    if (!isHost || !localStream) return;
    peersRef.current.forEach((_peer, viewerSocketId) => {
      void createPeerForViewer(viewerSocketId);
    });
  }, [createPeerForViewer, isHost, localStream]);

  const sendChat = useCallback((body: string) => {
    const trimmed = body.trim();
    if (!trimmed) return false;
    socketRef.current?.emit('chat', { body: trimmed });
    return true;
  }, []);

  const sendReaction = useCallback((emoji: string) => {
    socketRef.current?.emit('reaction', { emoji });
  }, []);

  return useMemo(
    () => ({
      connected,
      viewerCount,
      chatEvents,
      reactions,
      remoteStream,
      hostOnline,
      sendChat,
      sendReaction,
    }),
    [
      chatEvents,
      connected,
      hostOnline,
      reactions,
      remoteStream,
      sendChat,
      sendReaction,
      viewerCount,
    ],
  );
}
