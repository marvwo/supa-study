import { useState } from 'react';
import { Link } from 'react-router';
import { ChevronRight, FolderPlus, Pencil, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { totalCount, type DeckNode } from '@/domain/decks/tree';
import type { Deck, Id } from '@/domain/types';
import { languageName } from '@/domain/languages';
import { cn } from '@/shared/lib/cn';
import { Menu } from '@/shared/ui/Menu';
import { deckColorClass } from '@/shared/ui/colors';

const STORAGE_KEY = 'supa-study.expanded-decks';

function useExpanded() {
  const [expanded, setExpanded] = useState<Set<Id>>(() => {
    try {
      return new Set(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]') as Id[]);
    } catch {
      return new Set();
    }
  });
  const toggle = (id: Id) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      localStorage.setItem(STORAGE_KEY, JSON.stringify([...next]));
      return next;
    });
  return { expanded, toggle };
}

interface TreeActions {
  counts: Map<Id, number>;
  onCreateChild: (parentId: Id) => void;
  onEdit: (deck: Deck) => void;
  onTrash: (deck: Deck) => void;
}

interface DeckTreeProps extends TreeActions {
  nodes: DeckNode[];
}

export function DeckTree({ nodes, ...actions }: DeckTreeProps) {
  const { expanded, toggle } = useExpanded();
  return (
    <ul role="tree" className="card divide-line divide-y overflow-visible">
      {nodes.map((node) => (
        <DeckTreeItem
          key={node.deck.id}
          node={node}
          expanded={expanded}
          toggle={toggle}
          {...actions}
        />
      ))}
    </ul>
  );
}

function DeckTreeItem({
  node,
  expanded,
  toggle,
  counts,
  onCreateChild,
  onEdit,
  onTrash,
}: TreeActions & { node: DeckNode; expanded: Set<Id>; toggle: (id: Id) => void }) {
  const { t, i18n } = useTranslation();
  const { deck, children, depth } = node;
  const hasChildren = children.length > 0;
  const isOpen = expanded.has(deck.id);
  const total = totalCount(node, counts);

  return (
    <li
      role="treeitem"
      aria-expanded={hasChildren ? isOpen : undefined}
      aria-level={depth + 1}
      aria-selected={false}
      className="list-none"
    >
      <div
        className="flex items-center gap-1 py-1 pr-1"
        style={{ paddingLeft: `${0.25 + depth * 1.25}rem` }}
      >
        {hasChildren ? (
          <button
            type="button"
            onClick={() => toggle(deck.id)}
            aria-label={t(isOpen ? 'decks.collapse' : 'decks.expand', { name: deck.name })}
            className="text-ink-faint hover:bg-sunken inline-flex size-11 shrink-0 items-center justify-center rounded-xl"
          >
            <ChevronRight
              aria-hidden
              className={cn('size-5 transition-transform', isOpen && 'rotate-90')}
            />
          </button>
        ) : (
          <span className="size-11 shrink-0" aria-hidden />
        )}
        <Link
          to={`/decks/${deck.id}`}
          className="hover:bg-sunken flex min-h-12 min-w-0 flex-1 items-center gap-3 rounded-xl px-2"
        >
          <span
            aria-hidden
            className={cn('size-3 shrink-0 rounded-full', deckColorClass[deck.color])}
          />
          <span className="min-w-0 flex-1">
            <span className="block truncate font-semibold">{deck.name}</span>
            <span className="text-ink-faint block truncate text-sm">
              {languageName(deck.tgtLang, i18n.language)} · {t('decks.wordCount', { count: total })}
            </span>
          </span>
        </Link>
        <Menu
          label={t('decks.actionsFor', { name: deck.name })}
          items={[
            {
              label: t('decks.addSubdeck'),
              icon: <FolderPlus aria-hidden className="size-4" />,
              onSelect: () => onCreateChild(deck.id),
            },
            {
              label: t('common.edit'),
              icon: <Pencil aria-hidden className="size-4" />,
              onSelect: () => onEdit(deck),
            },
            {
              label: t('decks.trashConfirm'),
              icon: <Trash2 aria-hidden className="size-4" />,
              onSelect: () => onTrash(deck),
              danger: true,
            },
          ]}
        />
      </div>
      {hasChildren && isOpen && (
        <ul role="group" className="border-line border-t">
          {children.map((child) => (
            <DeckTreeItem
              key={child.deck.id}
              node={child}
              expanded={expanded}
              toggle={toggle}
              counts={counts}
              onCreateChild={onCreateChild}
              onEdit={onEdit}
              onTrash={onTrash}
            />
          ))}
        </ul>
      )}
    </li>
  );
}
