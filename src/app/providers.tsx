import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { ThemeProvider, DefaultTheme } from 'styled-components';
import { lightTheme, darkTheme, GlobalStyle } from '@/styles';
import { useThemeStore, useAuthStore } from '@/store';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 1000 * 60 * 5, // 5 minutes
      refetchOnWindowFocus: false,
    },
  },
});

// Cache keys like ['student-me'] aren't per-user, so drop everything when the signed-in user
// changes — otherwise the next account can be served the previous one's data and IDs.
useAuthStore.subscribe(
  state => state.user?.id,
  () => queryClient.clear()
);

// The refresh cookie is shared by all tabs. If another tab signs in or out, this one would
// keep showing its old user while picking up the new user's token, so reload it.
window.addEventListener('storage', event => {
  if (event.key !== useAuthStore.persist.getOptions().name) return;
  const otherUserId = event.newValue ? JSON.parse(event.newValue).state?.user?.id : undefined;
  if (otherUserId !== useAuthStore.getState().user?.id) window.location.reload();
});

function ThemeWrapper({ children }: { children: React.ReactNode }) {
  const { theme } = useThemeStore();
  const currentTheme = theme === 'dark' ? darkTheme : lightTheme;

  return (
    <ThemeProvider theme={currentTheme as DefaultTheme}>
      <GlobalStyle />
      {children}
    </ThemeProvider>
  );
}

interface ProvidersProps {
  children: React.ReactNode;
}

export const Providers: React.FC<ProvidersProps> = ({ children }) => {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <ThemeWrapper>{children}</ThemeWrapper>
      </BrowserRouter>
      {import.meta.env.DEV && <ReactQueryDevtools initialIsOpen={false} />}
    </QueryClientProvider>
  );
};
