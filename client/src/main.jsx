import { createRoot } from 'react-dom/client';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import AccountLayout from './AccountLayout.jsx';
import AuthForm from './AuthForm.jsx';
import Account, { loadAccount, ConnectionError } from './Account.jsx';
import Home from './Home.jsx';
import './styles.css';

const protectedAccount = {
  loader: loadAccount,
  element: <Account />,
  errorElement: <ConnectionError />,
  hydrateFallbackElement: <p role="status">Checking your session…</p>,
};

const router = createBrowserRouter([
  {
    element: <AccountLayout />,
    children: [
      { path: '/', ...protectedAccount },
      { path: '/account', ...protectedAccount },
      { path: '/login', element: <AuthForm key="login" /> },
      { path: '/register', element: <AuthForm key="register" registering /> },
    ],
  },
  { path: '/health', element: <Home /> },
]);

createRoot(document.getElementById('root')).render(<RouterProvider router={router} />);
