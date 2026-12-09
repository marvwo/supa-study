import { RouterProvider } from 'react-router';
import { router } from './router';
import { useAppearance } from './useAppearance';
import { useStartupTasks } from './useStartupTasks';

export function App() {
  useAppearance();
  useStartupTasks();
  return <RouterProvider router={router} />;
}
