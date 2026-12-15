import { Route, Routes } from "react-router-dom";
import { lazy, Suspense } from "react";
import NotFound from "@/NotFound";
import { Spinner } from "@/components/ui/spinner";

const HomePage = lazy(() => import("@/appsource/page"));
const LoginPage = lazy(() => import("@/appsource/login/page"));
const AuthCallbackPage = lazy(() => import("@/appsource/auth/callback/page"));
const DashboardPage = lazy(() => import("@/appsource/dashboard/page"));
const OverviewPage = lazy(() => import("@/appsource/dashboard/overview/page"));
const SettingsPage = lazy(() => import("@/appsource/dashboard/settings/page"));
const ChatPage = lazy(() => import("@/appsource/chat/[repoId]/page"));

export default function App() {
  return (
    <Suspense fallback={<div className="flex min-h-svh items-center justify-center"><Spinner className="size-6" /></div>}>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/auth/callback" element={<AuthCallbackPage />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/dashboard/overview" element={<OverviewPage />} />
        <Route path="/dashboard/settings" element={<SettingsPage />} />
        <Route path="/chat/:repoId" element={<ChatPage />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  );
}
