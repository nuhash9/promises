import type { PromiseWithPeople } from '@/types';
import PromiseCard from './PromiseCard';

export default function PromiseList({
  promises,
  currentUserId,
  emptyMessage,
}: {
  promises: PromiseWithPeople[];
  currentUserId: string;
  emptyMessage?: string;
}) {
  if (!promises.length) return emptyMessage ? <p className="list-empty">{emptyMessage}</p> : null;
  return <div className="commitment-list">{promises.map(promise => <PromiseCard key={promise.id} promise={promise} currentUserId={currentUserId} />)}</div>;
}
