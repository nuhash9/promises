'use client';

import { useEffect, useState, useTransition } from 'react';
import { Promise, User } from '@/types';
import {
  acceptPromise,
  declinePromise,
  cancelPromise,
  markPromiseKept,
  markPromiseBroken,
  acceptBrokenPromise,
  disputePromise,
} from '@/lib/actions';

interface PromiseCardProps {
  promise: Promise;
  promiser: User | undefined;
  promisee: User | undefined;
  currentUserId: string;
}

function formatTimestamp(timestamp?: number): string {
  if (!timestamp) {
    return 'Unavailable';
  }

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(timestamp));
}

function getDisputeLoss(stake: number): number {
  return Math.max(1, Math.ceil(stake * 0.1));
}

export default function PromiseCard({ promise, promiser, promisee, currentUserId }: PromiseCardProps) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState('');
  const [now, setNow] = useState(0);

  useEffect(() => {
    setNow(Date.now());

    const intervalId = window.setInterval(() => {
      setNow(Date.now());
    }, 60_000);

    return () => window.clearInterval(intervalId);
  }, []);
  
  const isPromiser = currentUserId === promise.promiserId;
  const isPromisee = currentUserId === promise.promiseeId;
  const deadlinePassed = now >= promise.deadline;
  const disputeLoss = getDisputeLoss(promise.stake);
  const promiserRefundAfterDispute = Math.max(0, promise.stake - disputeLoss);

  const statusColors = {
    pending: 'bg-stone-100 text-stone-600 border-stone-200',
    accepted: 'bg-stone-800 text-white border-stone-800',
    broken_pending: 'bg-amber-50 text-amber-900 border-amber-200',
    kept: 'bg-white text-stone-800 border-stone-800',
    broken: 'bg-red-50 text-red-900 border-red-200',
    disputed: 'bg-amber-50 text-amber-900 border-amber-200',
    declined: 'bg-stone-50 text-stone-400 border-stone-200 decoration-line-through',
    expired: 'bg-stone-50 text-stone-500 border-stone-200',
  };

  const statusLabels = {
    pending: 'Pending',
    accepted: 'In Progress',
    broken_pending: 'Broken Pending',
    kept: 'Kept',
    broken: 'Broken',
    disputed: 'Disputed',
    declined: 'Declined',
    expired: 'Expired',
  };

  const canAccept = isPromisee && promise.status === 'pending';
  const canDecline = isPromisee && promise.status === 'pending';
  const canCancel = isPromiser && promise.status === 'pending';
  const canMarkKept = isPromisee && promise.status === 'accepted';
  const canMarkBroken = isPromisee && promise.status === 'accepted' && deadlinePassed;
  const canAcceptBroken = isPromiser && promise.status === 'broken_pending';
  const canDispute = isPromiser && promise.status === 'broken_pending';

  const handleAccept = () => {
    setError('');
    startTransition(async () => {
      const result = await acceptPromise(promise.id);
      if (!result.success) {
        setError(result.error || 'Failed to accept promise');
      }
    });
  };

  const handleDecline = () => {
    setError('');
    startTransition(async () => {
      const result = await declinePromise(promise.id);
      if (!result.success) {
        setError(result.error || 'Failed to decline promise');
      }
    });
  };

  const handleCancel = () => {
    setError('');
    startTransition(async () => {
      const result = await cancelPromise(promise.id);
      if (!result.success) {
        setError(result.error || 'Failed to cancel promise');
      }
    });
  };

  const handleMarkKept = () => {
    setError('');
    startTransition(async () => {
      const result = await markPromiseKept(promise.id);
      if (!result.success) {
        setError(result.error || 'Failed to mark promise as kept');
      }
    });
  };

  const handleMarkBroken = () => {
    setError('');
    startTransition(async () => {
      const result = await markPromiseBroken(promise.id);
      if (!result.success) {
        setError(result.error || 'Failed to mark promise as broken');
      }
    });
  };

  const handleAcceptBroken = () => {
    setError('');
    startTransition(async () => {
      const result = await acceptBrokenPromise(promise.id);
      if (!result.success) {
        setError(result.error || 'Failed to accept broken ruling');
      }
    });
  };

  const handleDispute = () => {
    setError('');
    startTransition(async () => {
      const result = await disputePromise(promise.id);
      if (!result.success) {
        setError(result.error || 'Failed to dispute ruling');
      }
    });
  };

  return (
    <div className="bg-white border border-stone-200 p-6 transition-all duration-200 group hover:border-stone-400">
      <div className="flex justify-between items-start mb-4">
        <div className="flex-1">
          <p className="text-sm font-medium text-stone-500 uppercase tracking-wider">
            <span className="text-stone-900">@{promiser?.username}</span>
            <span className="text-stone-300 mx-2">&rarr;</span>
            <span className="text-stone-900">@{promisee?.username}</span>
          </p>
        </div>
        <span className={`text-xs px-2 py-1 border ${statusColors[promise.status]} font-medium uppercase tracking-wide`}>
          {statusLabels[promise.status]}
        </span>
      </div>

      <p className="text-stone-900 mb-6 text-xl font-serif leading-relaxed">
        {promise.description}
      </p>

      {error && (
        <div className="mb-3 p-2 bg-red-50 border border-red-200 text-red-700 text-sm">
          {error}
        </div>
      )}

      <div className="flex justify-between items-center">
        <div className="text-sm text-stone-500 space-y-1">
          <p>
            <span className="font-medium text-stone-700">{promise.stake} trust</span> at stake
          </p>
          <p>
            Deadline:{' '}
            <time dateTime={new Date(promise.deadline).toISOString()} suppressHydrationWarning>
              {formatTimestamp(promise.deadline)}
            </time>
          </p>
          {promise.status === 'broken_pending' && promise.disputeWindowEndsAt && (
            <p>
              Respond by:{' '}
              <time dateTime={new Date(promise.disputeWindowEndsAt).toISOString()} suppressHydrationWarning>
                {formatTimestamp(promise.disputeWindowEndsAt)}
              </time>
            </p>
          )}
        </div>

        <div className="flex gap-3">
          {canAccept && (
            <button
              onClick={handleAccept}
              disabled={isPending}
              className="bg-green-100 border border-green-200 text-green-900 px-4 py-2 text-xs uppercase tracking-wider font-semibold hover:bg-green-200 transition disabled:opacity-50"
            >
              Accept
            </button>
          )}
          
          {canDecline && (
            <button
              onClick={handleDecline}
              disabled={isPending}
              className="bg-white border border-stone-300 text-stone-600 px-4 py-2 text-xs uppercase tracking-wider font-semibold hover:bg-stone-50 transition disabled:opacity-50"
            >
              Decline
            </button>
          )}

          {canMarkKept && (
            <>
              <button
                onClick={handleMarkKept}
                disabled={isPending}
                className="bg-green-100 border border-green-200 text-green-900 px-4 py-2 text-xs uppercase tracking-wider font-semibold hover:bg-green-200 transition disabled:opacity-50"
              >
                Mark Kept
              </button>
            </>
          )}

          {canMarkBroken && (
            <button
              onClick={handleMarkBroken}
              disabled={isPending}
              className="bg-white border border-red-200 text-red-700 px-4 py-2 text-xs uppercase tracking-wider font-semibold hover:bg-red-50 transition disabled:opacity-50"
            >
              Propose Broken
            </button>
          )}

          {canAcceptBroken && (
            <button
              onClick={handleAcceptBroken}
              disabled={isPending}
              className="bg-white border border-red-200 text-red-700 px-4 py-2 text-xs uppercase tracking-wider font-semibold hover:bg-red-50 transition disabled:opacity-50"
            >
              Accept Broken
            </button>
          )}

          {canDispute && (
            <button
              onClick={handleDispute}
              disabled={isPending}
              className="bg-amber-100 border border-amber-200 text-amber-900 px-4 py-2 text-xs uppercase tracking-wider font-semibold hover:bg-amber-200 transition disabled:opacity-50"
            >
              Dispute
            </button>
          )}

          {canCancel && (
            <button
              onClick={handleCancel}
              disabled={isPending}
              className="bg-white border border-stone-300 text-stone-600 px-4 py-2 text-xs uppercase tracking-wider font-semibold hover:bg-stone-50 transition disabled:opacity-50"
            >
              Cancel
            </button>
          )}

          {promise.status === 'accepted' && isPromiser && (
            <span className="text-xs text-stone-500 font-medium uppercase tracking-wide py-2">
              Fulfill your promise by the deadline
            </span>
          )}
        </div>
      </div>

      {promise.status === 'accepted' && isPromisee && !deadlinePassed && (
        <div className="mt-3 text-sm text-stone-600 bg-stone-50 border border-stone-200 p-2">
          You can mark this promise kept anytime. You can only mark it broken after the deadline passes.
        </div>
      )}

      {promise.status === 'broken_pending' && isPromiser && (
        <div className="mt-3 text-sm text-amber-900 bg-amber-50 border border-amber-200 p-2">
          The promisee proposed a broken outcome. Accept it or dispute it within 24 hours. If you dispute,
          you each lose {disputeLoss} trust and you recover {promiserRefundAfterDispute} trust from the stake.
        </div>
      )}

      {promise.status === 'broken_pending' && isPromisee && promise.disputeWindowEndsAt && (
        <div className="mt-3 text-sm text-amber-900 bg-amber-50 border border-amber-200 p-2">
          You proposed a broken outcome. The promiser can respond until{' '}
          <time dateTime={new Date(promise.disputeWindowEndsAt).toISOString()} suppressHydrationWarning>
            {formatTimestamp(promise.disputeWindowEndsAt)}
          </time>
          .
        </div>
      )}

      {promise.status === 'kept' && (
        <div className="mt-3 text-sm text-green-700 bg-green-50 border border-green-200 p-2">
          {isPromiser ? 'You got your stake back + 50% bonus!' : 'You earned a 50% bonus for their kept promise!'}
        </div>
      )}

      {promise.status === 'broken' && (
        <div className="mt-3 text-sm text-red-700 bg-red-50 border border-red-200 p-2">
          {isPromisee ? 'You received their stake.' : 'They received your stake.'}
        </div>
      )}

      {promise.status === 'disputed' && (
        <div className="mt-3 text-sm text-amber-900 bg-amber-50 border border-amber-200 p-2">
          {isPromiser
            ? `You disputed this ruling. Both sides lost ${disputeLoss} trust, and you recovered ${promiserRefundAfterDispute} trust.`
            : `This ruling was disputed. Both sides lost ${disputeLoss} trust, and the promiser recovered ${promiserRefundAfterDispute} trust.`}
        </div>
      )}

      {promise.status === 'expired' && (
        <div className="mt-3 text-sm text-stone-700 bg-stone-50 border border-stone-200 p-2">
          {isPromiser
            ? 'This promise expired and your stake was returned.'
            : 'This promise expired before it was finalized, so the stake was returned to the promiser.'}
        </div>
      )}
    </div>
  );
}
