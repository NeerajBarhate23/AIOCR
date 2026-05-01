import { createBrowserRouter } from 'react-router';
import { MainLayout } from './layouts/MainLayout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Scan from './pages/Scan';
import CardDetail from './pages/CardDetail';

export const router = createBrowserRouter([
  {
    path: '/',
    Component: MainLayout,
    children: [
      { index: true, Component: Dashboard },
      { path: 'scan', Component: Scan },
      { path: 'cards/:id', Component: CardDetail },
      { path: 'login', Component: Login },
    ],
  },
]);
