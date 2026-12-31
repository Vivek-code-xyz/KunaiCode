import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.jsx';
import { BrowserRouter } from 'react-router-dom';
import { Provider } from 'react-redux';
import { ClerkProvider } from '@clerk/react';
import store from './Redux/store.js';
import { ThemeProvider } from './context/ThemeContext.jsx';

const clerkPubKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;
const clerkProxyUrl =
  import.meta.env.VITE_CLERK_PROXY_URL ||
  (clerkPubKey?.startsWith('pk_live_') && typeof window !== 'undefined'
    ? `${window.location.origin}/__clerk`
    : undefined);

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ClerkProvider
      publishableKey={clerkPubKey}
      proxyUrl={clerkProxyUrl}
      afterSignOutUrl="/"
    >
      <Provider store={store}>
        <ThemeProvider>
          <BrowserRouter>
            <App />
          </BrowserRouter>
        </ThemeProvider>
      </Provider>
    </ClerkProvider>
  </StrictMode>
);
