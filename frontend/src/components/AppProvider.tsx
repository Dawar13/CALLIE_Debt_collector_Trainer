import type { ReactNode } from "react";
import { Toaster } from "sonner";
import Navigation from "./Navigation";
import { Footer } from "./Footer";

interface Props {
  children: ReactNode;
}

/**
 * A provider wrapping the whole app.
 *
 * You can add multiple providers here by nesting them,
 * for example context providers or query providers.
 *
 * Note: ThemeProvider is already included in AppWrapper.tsx and does not need to be added here.
 */
export const AppProvider = ({ children }: Props) => {
  return (
    <div className="min-h-screen flex flex-col">
      <Toaster 
        position="top-right"
        toastOptions={{
          style: {
            background: '#121212',
            color: '#FFFFFF',
            border: '1px solid rgba(255, 200, 87, 0.3)',
          },
          className: 'sonner-toast',
        }}
      />
      <Navigation />
      <main className="flex-1">
        {children}
      </main>
      <Footer />
    </div>
  );
};
