import { createRoot } from 'react-dom/client';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import AccountLayout from './AccountLayout.jsx';
import AuthForm from './AuthForm.jsx';
import Account, { loadAccount, ConnectionError, SignedInLayout } from './Account.jsx';
import { CreateGroup, GroupDetails, MyGroups, loadGroups } from './Groups.jsx';
import { InvitePage } from './Invites.jsx';
import Home from './Home.jsx';
import './styles.css';

const router = createBrowserRouter([
  {
    loader: loadAccount,
    element: <SignedInLayout />,
    errorElement: <ConnectionError />,
    hydrateFallbackElement: <p role="status">Checking your session…</p>,
    children: [
      { path: '/', loader: loadGroups, element: <MyGroups /> },
      { path: '/groups', loader: loadGroups, element: <MyGroups /> },
      { path: '/groups/new', element: <CreateGroup /> },
      { path: '/groups/:groupId', loader: loadGroups, element: <GroupDetails /> },
      { path: '/account', element: <Account /> },
    ],
  },
  {
    element: <AccountLayout />,
    children: [
      { path: '/login', element: <AuthForm key="login" /> },
      { path: '/register', element: <AuthForm key="register" registering /> },
      { path: '/invite', element: <InvitePage /> },
    ],
  },
  { path: '/health', element: <Home /> },
]);

createRoot(document.getElementById('root')).render(<RouterProvider router={router} />);
