'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { createPortal } from 'react-dom';
import { MessageCircle, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { formatDistanceToNow } from 'date-fns';
import { socialClientApi } from '@/lib/social/client-api';
import { resolveSocialAvatar } from '@/lib/social/avatar';
import type { SocialCommentVM, SocialCommentsResponse } from '@/lib/social/types';
import { toast } from 'sonner';

type ContentType = 'post' | 'reel' | 'product';

interface CommentSheetContent {
  id: string;
  type?: ContentType;
  user?: { id?: string };
  is_comments_enabled?: boolean;
}

interface CommentSheetProps {
  post: CommentSheetContent | null;
  isOpen: boolean;
  onClose: () => void;
  onCountChange?: (count: number) => void;
}

interface MyProfileSummary {
  userId: string | null;
  username: string;
  avatarUrl: string;
}

interface MyProfileResponse {
  profile?: {
    user_id?: string | null;
    username?: string | null;
    avatar_url?: string | null;
  } | null;
}

function resolveContentType(post: CommentSheetContent | null): ContentType {
  if (!post?.type) return 'post';
  if (post.type === 'reel' || post.type === 'product') return post.type;
  return 'post';
}

function formatTime(value?: string): string {
  if (!value) return 'now';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return 'now';
  return formatDistanceToNow(parsed, { addSuffix: true });
}

function profileHrefFromUsername(username?: string | null): string | null {
  const normalized = String(username ?? '').trim();
  if (!normalized) return null;
  if (['you', 'user', 'creator', 'seller'].includes(normalized.toLowerCase())) {
    return null;
  }
  return `/social/profile/${encodeURIComponent(normalized)}`;
}

function upsertComment(
  items: SocialCommentVM[],
  incoming: SocialCommentVM,
): SocialCommentVM[] {
  if (incoming.parent_comment_id) {
    return items.map((item) => {
      if (item.id !== incoming.parent_comment_id) return item;
      const existingReplies = item.replies ?? [];
      const nextReplies = [incoming, ...existingReplies.filter((reply) => reply.id !== incoming.id)];
      return {
        ...item,
        replies: nextReplies,
        reply_count: nextReplies.length,
      };
    });
  }
  return [incoming, ...items.filter((item) => item.id !== incoming.id)];
}

function patchCommentBody(
  items: SocialCommentVM[],
  commentId: string,
  body: string,
): SocialCommentVM[] {
  return items.map((item) => {
    if (item.id === commentId) {
      return {
        ...item,
        body,
      };
    }
    const replies = item.replies ?? [];
    if (!replies.length) return item;
    return {
      ...item,
      replies: replies.map((reply) =>
        reply.id === commentId
          ? {
              ...reply,
              body,
            }
          : reply,
      ),
    };
  });
}

function removeComment(items: SocialCommentVM[], commentId: string): SocialCommentVM[] {
  const topLevel = items.filter((item) => item.id !== commentId);
  return topLevel.map((item) => {
    const replies = (item.replies ?? []).filter((reply) => reply.id !== commentId);
    return {
      ...item,
      replies,
      reply_count: replies.length,
    };
  });
}

function findCommentById(items: SocialCommentVM[], commentId: string): SocialCommentVM | null {
  for (const item of items) {
    if (item.id === commentId) return item;
    const reply = (item.replies ?? []).find((candidate) => candidate.id === commentId);
    if (reply) return reply;
  }
  return null;
}

export function CommentSheet({ post, isOpen, onClose, onCountChange }: CommentSheetProps) {
  const contentType = resolveContentType(post);
  const [isMounted, setIsMounted] = useState(false);
  const [comments, setComments] = useState<SocialCommentVM[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [totalCount, setTotalCount] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [newComment, setNewComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [replyTo, setReplyTo] = useState<SocialCommentVM | null>(null);
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editingBody, setEditingBody] = useState('');
  const [myProfile, setMyProfile] = useState<MyProfileSummary>({
    userId: null,
    username: 'you',
    avatarUrl: resolveSocialAvatar(null),
  });
  const [sheetInlineStyle, setSheetInlineStyle] = useState<
    { left?: string; right?: string; width?: string } | undefined
  >(undefined);
  const onCountChangeRef = useRef(onCountChange);

  useEffect(() => {
    onCountChangeRef.current = onCountChange;
  }, [onCountChange]);

  const commentsEnabled = useMemo(() => {
    if (contentType !== 'post') return true;
    return post?.is_comments_enabled !== false;
  }, [contentType, post?.is_comments_enabled]);

  const loadComments = useCallback(
    async (cursor?: string, append = false) => {
      if (!post?.id) return;
      if (append) {
        setIsLoadingMore(true);
      } else {
        setIsLoading(true);
      }
      try {
        const response = (await socialClientApi.getComments(contentType, post.id, {
          cursor,
          limit: 20,
        })) as SocialCommentsResponse;
        const incoming = response.items ?? [];
        setComments((prev) => {
          if (!append) return incoming;
          const seen = new Set(prev.map((item) => item.id));
          const merged = [...prev];
          for (const item of incoming) {
            if (!seen.has(item.id)) {
              merged.push(item);
            }
          }
          return merged;
        });
        setNextCursor(response.nextCursor ?? null);
        const nextCount = Number(response.totalCount ?? 0);
        setTotalCount(nextCount);
        onCountChangeRef.current?.(nextCount);
      } catch {
        toast.error('Failed to load comments');
      } finally {
        setIsLoading(false);
        setIsLoadingMore(false);
      }
    },
    [contentType, post?.id],
  );

  useEffect(() => {
    setIsMounted(true);
    return () => setIsMounted(false);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    void (async () => {
      try {
        const profile = await socialClientApi.getMyProfile();
        const data = profile as MyProfileResponse | null;
        if (data?.profile) {
          setMyProfile({
            userId: data.profile.user_id ?? null,
            username: data.profile.username ?? 'you',
            avatarUrl: resolveSocialAvatar(data.profile.avatar_url),
          });
        }
      } catch {
        setMyProfile({
          userId: null,
          username: 'you',
          avatarUrl: resolveSocialAvatar(null),
        });
      }
    })();
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !post?.id) return;
    setComments([]);
    setNextCursor(null);
    setTotalCount(0);
    setReplyTo(null);
    setEditingCommentId(null);
    setEditingBody('');
    void loadComments(undefined, false);
  }, [isOpen, post?.id, contentType, loadComments]);

  useEffect(() => {
    if (!isOpen || !post?.id) {
      setSheetInlineStyle(undefined);
      return;
    }

    const updateSheetPosition = () => {
      if (typeof window === 'undefined') return;
      if (window.innerWidth <= 900) {
        setSheetInlineStyle(undefined);
        return;
      }

      const anchor = document.querySelector(
        `[data-comment-anchor="${contentType}:${post.id}"]`,
      ) as HTMLElement | null;

      if (!anchor) {
        setSheetInlineStyle(undefined);
        return;
      }

      const rect = anchor.getBoundingClientRect();
      const viewportPadding = 10;
      const maxWidth = Math.min(680, window.innerWidth - viewportPadding * 2);
      const width = Math.min(rect.width, maxWidth);
      const left = Math.max(
        viewportPadding,
        Math.min(
          rect.left + (rect.width - width) / 2,
          window.innerWidth - width - viewportPadding,
        ),
      );

      setSheetInlineStyle({
        left: `${left}px`,
        right: 'auto',
        width: `${width}px`,
      });
    };

    updateSheetPosition();
    window.addEventListener('resize', updateSheetPosition);
    return () => {
      window.removeEventListener('resize', updateSheetPosition);
    };
  }, [contentType, isOpen, post?.id]);

  const submitComment = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!post?.id || !newComment.trim()) return;
    if (!commentsEnabled) {
      toast.error('Comments are disabled for this post');
      return;
    }

    const optimisticId = `temp-${Date.now()}`;
    const optimisticComment: SocialCommentVM = {
      id: optimisticId,
      parent_comment_id: replyTo?.id ?? null,
      content_type: contentType,
      content_id: post.id,
      user_id: myProfile.userId,
      username: myProfile.username,
      display_name: myProfile.username,
      avatar_url: myProfile.avatarUrl,
      body: newComment.trim(),
      likes_count: 0,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      reply_count: 0,
      replies: [],
      can_edit: true,
      can_delete: true,
    };

    const previous = comments;
    setComments((prev) => upsertComment(prev, optimisticComment));
    setTotalCount((value) => value + 1);
    setIsSubmitting(true);
    const submitBody = newComment.trim();
    setNewComment('');
    const parentCommentId = replyTo?.id;
    setReplyTo(null);

    try {
      const response = (await socialClientApi.createComment(contentType, post.id, {
        body: submitBody,
        parentCommentId: parentCommentId ?? undefined,
      })) as { comment?: SocialCommentVM; commentsCount?: number };
      const createdComment = response.comment;
      if (!createdComment) {
        throw new Error('Comment missing');
      }
      setComments((prev) => {
        const withoutOptimistic = removeComment(prev, optimisticId);
        return upsertComment(withoutOptimistic, createdComment);
      });
      if (typeof response.commentsCount === 'number') {
        setTotalCount(response.commentsCount);
        onCountChangeRef.current?.(response.commentsCount);
      }
    } catch {
      setComments(previous);
      setTotalCount((value) => Math.max(0, value - 1));
      setNewComment(submitBody);
      if (parentCommentId) {
        const found = findCommentById(previous, parentCommentId);
        setReplyTo(found);
      }
      toast.error('Failed to post comment');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    const previous = comments;
    setComments((prev) => removeComment(prev, commentId));
    setTotalCount((value) => Math.max(0, value - 1));
    try {
      const response = (await socialClientApi.deleteComment(commentId)) as {
        commentsCount?: number;
      };
      if (typeof response.commentsCount === 'number') {
        setTotalCount(response.commentsCount);
        onCountChangeRef.current?.(response.commentsCount);
      }
      if (editingCommentId === commentId) {
        setEditingCommentId(null);
        setEditingBody('');
      }
    } catch {
      setComments(previous);
      setTotalCount((value) => value + 1);
      toast.error('Failed to delete comment');
    }
  };

  const handleStartEdit = (comment: SocialCommentVM) => {
    setEditingCommentId(comment.id);
    setEditingBody(comment.body ?? '');
  };

  const handleSaveEdit = async () => {
    const commentId = editingCommentId;
    if (!commentId || !editingBody.trim()) return;
    const previous = comments;
    setComments((prev) => patchCommentBody(prev, commentId, editingBody.trim()));
    try {
      await socialClientApi.updateComment(commentId, { body: editingBody.trim() });
      setEditingCommentId(null);
      setEditingBody('');
    } catch {
      setComments(previous);
      toast.error('Failed to update comment');
    }
  };

  if (!post || !isMounted) return null;

  const sheet = (
    <AnimatePresence>
      {isOpen ? (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="social-comment-overlay fixed inset-0 z-[10020] bg-black/60"
            onClick={onClose}
          />

          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 300 }}
            className="social-comment-sheet"
            style={sheetInlineStyle}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="social-comment-handle-wrap">
              <div className="social-comment-handle" />
            </div>

            <div className="social-comment-header">
              <h2 className="social-comment-title">
                Comments{totalCount > 0 ? ` (${totalCount})` : ''}
              </h2>
              <button
                type="button"
                onClick={onClose}
                className="social-comment-close"
                aria-label="Close comments"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {!commentsEnabled ? (
              <div className="social-comment-disabled">
                Comments are disabled for this post.
              </div>
            ) : null}

            <div className="social-comment-scroll">
              {isLoading ? (
                <div className="social-comment-loading">Loading comments...</div>
              ) : comments.length === 0 ? (
                <div className="social-comment-empty">
                  <MessageCircle className="social-comment-empty-icon" />
                  <p className="social-comment-empty-title">No comments yet</p>
                  <p className="social-comment-empty-sub">Start the conversation.</p>
                </div>
              ) : (
                <div className="social-comment-list">
                  {comments.map((comment) => (
                    <CommentBlock
                      key={comment.id}
                      comment={comment}
                      myUserId={myProfile.userId}
                      editingCommentId={editingCommentId}
                      editingBody={editingBody}
                      onEditingBodyChange={setEditingBody}
                      onStartEdit={handleStartEdit}
                      onSaveEdit={handleSaveEdit}
                      onCancelEdit={() => {
                        setEditingCommentId(null);
                        setEditingBody('');
                      }}
                      onReply={(target) => setReplyTo(target)}
                      onDelete={handleDeleteComment}
                    />
                  ))}

                  {nextCursor ? (
                    <button
                      type="button"
                      className="social-comment-load-more"
                      onClick={() => void loadComments(nextCursor, true)}
                      disabled={isLoadingMore}
                    >
                      {isLoadingMore ? 'Loading...' : 'Load more comments'}
                    </button>
                  ) : null}
                </div>
              )}
            </div>

            {replyTo ? (
              <div className="social-comment-replying">
                Replying to @{replyTo.username ?? 'user'}{' '}
                <button
                  type="button"
                  className="social-comment-replying-cancel"
                  onClick={() => setReplyTo(null)}
                >
                  Cancel
                </button>
              </div>
            ) : null}

            <form
              onSubmit={submitComment}
              className="social-comment-form"
            >
              <div className="social-comment-input-row">
                <img
                  src={myProfile.avatarUrl}
                  alt="Your avatar"
                  className="social-comment-input-avatar"
                />
                <input
                  type="text"
                  value={newComment}
                  onChange={(event) => setNewComment(event.target.value)}
                  placeholder={replyTo ? `Reply to @${replyTo.username ?? 'user'}...` : 'Add a comment...'}
                  className="social-comment-input"
                  disabled={isSubmitting || !commentsEnabled}
                />
                <motion.button
                  type="submit"
                  disabled={!newComment.trim() || isSubmitting || !commentsEnabled}
                  whileTap={{ scale: 0.95 }}
                  className="social-comment-post-btn"
                >
                  Post
                </motion.button>
              </div>
            </form>
          </motion.div>
        </>
      ) : null}
    </AnimatePresence>
  );

  return createPortal(sheet, document.body);
}

function CommentBlock({
  comment,
  myUserId,
  editingCommentId,
  editingBody,
  onEditingBodyChange,
  onStartEdit,
  onSaveEdit,
  onCancelEdit,
  onReply,
  onDelete,
}: {
  comment: SocialCommentVM;
  myUserId: string | null;
  editingCommentId: string | null;
  editingBody: string;
  onEditingBodyChange: (value: string) => void;
  onStartEdit: (comment: SocialCommentVM) => void;
  onSaveEdit: () => void;
  onCancelEdit: () => void;
  onReply: (comment: SocialCommentVM) => void;
  onDelete: (commentId: string) => void;
}) {
  const isEditing = editingCommentId === comment.id;
  const isOwner = Boolean(myUserId) && myUserId === comment.user_id;
  const replies = comment.replies ?? [];
  const commentProfileHref = profileHrefFromUsername(comment.username);

  return (
    <div className="social-comment-item">
      <div className="social-comment-item-row">
        {commentProfileHref ? (
          <Link href={commentProfileHref}>
            <img
              src={resolveSocialAvatar(comment.avatar_url)}
              alt={comment.username ?? 'user'}
              className="social-comment-avatar"
            />
          </Link>
        ) : (
          <img
            src={resolveSocialAvatar(comment.avatar_url)}
            alt={comment.username ?? 'user'}
            className="social-comment-avatar"
          />
        )}
        <div className="social-comment-content">
          {isEditing ? (
            <div className="social-comment-edit-wrap">
              <textarea
                value={editingBody}
                onChange={(event) => onEditingBodyChange(event.target.value)}
                className="social-comment-edit-input"
                rows={2}
              />
              <div className="social-comment-edit-actions">
                <button
                  type="button"
                  className="social-comment-edit-btn"
                  onClick={onCancelEdit}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="social-comment-edit-btn primary"
                  onClick={onSaveEdit}
                >
                  Save
                </button>
              </div>
            </div>
          ) : (
            <p className="social-comment-text">
              {commentProfileHref ? (
                <Link href={commentProfileHref} className="social-comment-username">
                  {comment.username ?? 'user'}
                </Link>
              ) : (
                <span className="social-comment-username">{comment.username ?? 'user'}</span>
              )}
              <span className="social-comment-body">{comment.body}</span>
            </p>
          )}

          <div className="social-comment-meta">
            <span>{formatTime(comment.created_at)}</span>
            <button
              type="button"
              className="social-comment-meta-btn"
              onClick={() => onReply(comment)}
            >
              Reply
            </button>
            {isOwner ? (
              <>
                <button
                  type="button"
                  className="social-comment-meta-btn"
                  onClick={() => onStartEdit(comment)}
                >
                  Edit
                </button>
                <button
                  type="button"
                  className="social-comment-meta-btn danger"
                  onClick={() => onDelete(comment.id)}
                >
                  Delete
                </button>
              </>
            ) : null}
          </div>
        </div>
      </div>

      {replies.length ? (
        <div className="social-comment-replies">
          {replies.map((reply) => {
            const replyEditing = editingCommentId === reply.id;
            const replyOwner = Boolean(myUserId) && myUserId === reply.user_id;
            const replyProfileHref = profileHrefFromUsername(reply.username);
            return (
              <div key={reply.id} className="social-comment-item-row">
                {replyProfileHref ? (
                  <Link href={replyProfileHref}>
                    <img
                      src={resolveSocialAvatar(reply.avatar_url)}
                      alt={reply.username ?? 'user'}
                      className="social-comment-avatar small"
                    />
                  </Link>
                ) : (
                  <img
                    src={resolveSocialAvatar(reply.avatar_url)}
                    alt={reply.username ?? 'user'}
                    className="social-comment-avatar small"
                  />
                )}
                <div className="social-comment-content">

                  {replyEditing ? (
                    <div className="social-comment-edit-wrap">
                      <textarea
                        value={editingBody}
                        onChange={(event) => onEditingBodyChange(event.target.value)}
                        className="social-comment-edit-input"
                        rows={2}
                      />
                      <div className="social-comment-edit-actions">
                        <button
                          type="button"
                          className="social-comment-edit-btn"
                          onClick={onCancelEdit}
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          className="social-comment-edit-btn primary"
                          onClick={onSaveEdit}
                        >
                          Save
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="social-comment-text small">
                      {replyProfileHref ? (
                        <Link href={replyProfileHref} className="social-comment-username small">
                          {reply.username ?? 'user'}
                        </Link>
                      ) : (
                        <span className="social-comment-username small">
                          {reply.username ?? 'user'}
                        </span>
                      )}
                      <span className="social-comment-body small">{reply.body}</span>
                    </p>
                  )}

                  <div className="social-comment-meta">
                    <span>{formatTime(reply.created_at)}</span>
                    <button
                      type="button"
                      className="social-comment-meta-btn"
                      onClick={() => onReply(comment)}
                    >
                      Reply
                    </button>
                    {replyOwner ? (
                      <>
                        <button
                          type="button"
                          className="social-comment-meta-btn"
                          onClick={() => onStartEdit(reply)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="social-comment-meta-btn danger"
                          onClick={() => onDelete(reply.id)}
                        >
                          Delete
                        </button>
                      </>
                    ) : null}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
