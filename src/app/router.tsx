import { lazy, Suspense, type ReactNode } from 'react';
import { createBrowserRouter } from 'react-router';
import { Layout } from './Layout';
import { RouteError, NotFound } from './RouteError';
import { HomePage } from '@/features/home/HomePage';
import { DecksPage } from '@/features/decks/DecksPage';
import { DeckPage } from '@/features/decks/DeckPage';
import { PageSpinner } from './PageSpinner';

const NoteEditorPage = lazy(() => import('@/features/notes/NoteEditorPage'));
const QuickAddPage = lazy(() => import('@/features/notes/QuickAddPage'));
const TrashPage = lazy(() => import('@/features/trash/TrashPage'));
const SettingsPage = lazy(() => import('@/features/settings/SettingsPage'));

const suspense = (node: ReactNode) => <Suspense fallback={<PageSpinner />}>{node}</Suspense>;

export const routes = [
  {
    element: <Layout />,
    errorElement: <RouteError />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'decks', element: <DecksPage /> },
      { path: 'decks/:deckId', element: <DeckPage /> },
      { path: 'decks/:deckId/add', element: suspense(<QuickAddPage />) },
      { path: 'decks/:deckId/notes/new', element: suspense(<NoteEditorPage />) },
      { path: 'notes/:noteId', element: suspense(<NoteEditorPage />) },
      { path: 'trash', element: suspense(<TrashPage />) },
      { path: 'settings', element: suspense(<SettingsPage />) },
      { path: '*', element: <NotFound /> },
    ],
  },
];

export const router = createBrowserRouter(routes);
