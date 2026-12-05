import { useState } from 'react';
import { useRetroAlert } from '../retro-alert/RetroAlertProvider';
import type { DuplicateGroup } from './duplicateCandidates';

export type ArchiveCopiesResult = {
  archivedIds: string[];
  failures: Array<{ id: string; message: string }>;
};

type DuplicateReviewPageProps = {
  groups: DuplicateGroup[];
  onArchiveCopies(ids: string[]): Promise<ArchiveCopiesResult>;
};

export function DuplicateReviewPage({ groups, onArchiveCopies }: DuplicateReviewPageProps) {
  const { confirm } = useRetroAlert();
  const [keepers, setKeepers] = useState<Record<string, string>>({});
  const [busyGroup, setBusyGroup] = useState<string | null>(null);
  const [results, setResults] = useState<Record<string, ArchiveCopiesResult>>({});

  async function archiveCopies(group: DuplicateGroup) {
    const keeperId = keepers[group.canonicalUrl];
    if (!keeperId) return;
    const copies = group.items.filter((item) => item.id !== keeperId);
    const accepted = await confirm({
      id: `archive-duplicate-copies-${group.canonicalUrl}`,
      variant: 'warning',
      title: 'Archive possible duplicates?',
      message: `Archive ${copies.length} other ${copies.length === 1 ? 'link' : 'links'} from the active library? You can restore them from Archive later.`,
      confirmLabel: 'Archive copies',
      cancelLabel: 'Cancel',
    });
    if (!accepted) return;

    setBusyGroup(group.canonicalUrl);
    setResults((current) => ({ ...current, [group.canonicalUrl]: { archivedIds: [], failures: [] } }));
    try {
      const result = await onArchiveCopies(copies.map((item) => item.id));
      setResults((current) => ({ ...current, [group.canonicalUrl]: result }));
    } catch (error) {
      setResults((current) => ({
        ...current,
        [group.canonicalUrl]: {
          archivedIds: [],
          failures: [{ id: '', message: error instanceof Error ? error.message : 'The copies could not be archived.' }],
        },
      }));
    } finally {
      setBusyGroup(null);
    }
  }

  return (
    <section className="duplicate-review-page" aria-label="Review possible duplicate links">
      {groups.length ? <>
        <div className="duplicate-review-summary"><strong>{groups.length} possible {groups.length === 1 ? 'group' : 'groups'}</strong><span>Choose one link to keep in each group. Copies are archived, never deleted.</span></div>
        <div className="duplicate-group-list">
          {groups.map((group, groupIndex) => {
            const keeperId = keepers[group.canonicalUrl] ?? '';
            const result = results[group.canonicalUrl];
            const busy = busyGroup === group.canonicalUrl;
            const radioName = `duplicate-keeper-${groupIndex}`;
            return <article className="duplicate-group-card" key={group.canonicalUrl}>
              <header className="duplicate-group-heading">
                <div><p className="eyebrow">POSSIBLE MATCH</p><h2>{group.items.length} saved versions</h2></div>
                <span className="duplicate-match-count">{group.items.length}</span>
              </header>
              <p className="duplicate-match-reason">{group.reasons.length ? `Matched after ${group.reasons.join(' and ')}.` : 'These links have the same normalized URL.'}</p>
              <p className="duplicate-canonical-url"><span>Compared link</span><code>{group.canonicalUrl}</code></p>
              <fieldset className="duplicate-keeper-list" disabled={busy}>
                <legend>Choose the link to keep</legend>
                {group.items.map((item) => {
                  const memberships = item.categories.map((category) => {
                    if (category.categoryPurpose === 'watch_later') return category.completedAt ? 'Watched' : 'Watch Later';
                    if (category.categoryPurpose === 'read_later') return category.completedAt ? 'Read' : 'Read Later';
                    return category.categoryName;
                  });
                  const details = [...new Set([...memberships, ...(item.tags ?? []).map((tag) => tag.name), ...(item.isFavorite ? ['Favorite'] : [])])];
                  return <div className="duplicate-resource-choice" key={item.id}>
                    <label className="duplicate-resource-select">
                      <input type="radio" name={radioName} value={item.id} checked={keeperId === item.id} onChange={() => setKeepers((current) => ({ ...current, [group.canonicalUrl]: item.id }))} />
                      <span className="duplicate-resource-copy">
                        <strong>{item.title}</strong>
                        <small>{details.join(' · ') || 'No collection or tags'}</small>
                      </span>
                      {keeperId === item.id ? <span className="duplicate-keeper-badge">Keep</span> : null}
                    </label>
                    <a className="duplicate-resource-url" href={item.url} target="_blank" rel="noreferrer">{item.url}</a>
                  </div>;
                })}
              </fieldset>
              {result ? <div className={`duplicate-result${result.failures.length ? ' has-failures' : ''}`} role="status" aria-live="polite">
                {result.archivedIds.length ? <span>{result.archivedIds.length} {result.archivedIds.length === 1 ? 'copy' : 'copies'} archived.</span> : null}
                {result.failures.map((failure) => {
                  const failedItem = group.items.find((item) => item.id === failure.id);
                  return <span key={failure.id || failure.message}>{failedItem ? `${failedItem.title}: ` : ''}${failure.message}</span>;
                })}
              </div> : null}
              <button className="primary-button duplicate-archive-button" disabled={!keeperId || busyGroup !== null} onClick={() => void archiveCopies(group)} type="button">{busy ? 'Archiving copies…' : `Keep selected and archive ${group.items.length - 1} ${group.items.length === 2 ? 'copy' : 'copies'}`}</button>
            </article>;
          })}
        </div>
      </> : <div className="duplicate-empty-state"><span className="duplicate-empty-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5h12v15H8z" /><path d="M4 16V3h12" /><path d="M11 10h6M11 14h6" /></svg></span><h2>No possible duplicates</h2><p>RetroVault checks active links for common tracking parameters, a leading www, and a trailing slash. It keeps meaningful query details and fragments separate.</p></div>}
    </section>
  );
}
