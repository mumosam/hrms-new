import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "../lib/authContext";
import { LeaveStoreProvider } from "../lib/leaveStore";
import { NotifProvider } from "../lib/notificationsContext";
import { TrainingStoreProvider } from "../lib/trainingStore";
import { PerformanceStoreProvider } from "../lib/performanceStore";
import { HRStampProvider } from "../lib/hrStampStore";
import { Suspense } from "react";
import AppFooter from "../components/AppFooter";

export const metadata: Metadata = {
  title: "Uwezo Fund HRMS",
  description: "Human Resource Management System",
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
};

// Loading component for Suspense fallback
function Loading() {
  return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #b22698 0%, #8a1e76 100%)' }}>
      <div className="bg-white p-8 rounded-3xl shadow-2xl">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600 mx-auto"></div>
        <p className="text-gray-500 text-sm mt-4 text-center">Loading...</p>
      </div>
    </div>
  );
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning={true}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Pacifico&display=swap" rel="stylesheet" />
      </head>
      <body suppressHydrationWarning={true} className="min-h-screen">
        <Suspense fallback={<Loading />}>
          <AuthProvider>
            <NotifProvider>
              <LeaveStoreProvider>
                <TrainingStoreProvider>
                  <PerformanceStoreProvider>
                    <HRStampProvider>
                    <div className="flex min-h-screen flex-col">
                      <main className="flex-1 pb-12">{children}</main>
                      <AppFooter />
                    </div>
                    </HRStampProvider>
                  </PerformanceStoreProvider>
                </TrainingStoreProvider>
              </LeaveStoreProvider>
            </NotifProvider>
          </AuthProvider>
        </Suspense>
      </body>
    </html>
  );
}
