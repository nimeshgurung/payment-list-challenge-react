import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";
import { t } from "@/common/i18n";
import { PaymentsPage } from "@/modules/payments";
import { AppErrorBoundary } from "./AppErrorBoundary";

const createQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });

function App() {
  const [queryClient] = useState(createQueryClient);

  return (
    <QueryClientProvider client={queryClient}>
      <div className="min-h-screen bg-gray-50">
        <header className="bg-white shadow-sm">
          <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
            <h1 className="text-3xl font-bold text-gray-900">{t("APP_TITLE")}</h1>
          </div>
        </header>
        <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
          <AppErrorBoundary>
            <PaymentsPage />
          </AppErrorBoundary>
        </main>
      </div>
    </QueryClientProvider>
  );
}

export default App;
