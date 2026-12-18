import React from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes, Navigate } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
const LoginPage = React.lazy(() => import("./pages/LoginPage"));const AuthCallbackPage = React.lazy(() => import("./pages/AuthCallbackPage"));const SplashPage = React.lazy(() => import("./pages/SplashPage"));const SupportPage = React.lazy(() => import("./pages/SupportPage"));const SetPasswordPage = React.lazy(() => import("./pages/SetPasswordPage"));const SignupPage = React.lazy(() => import("./pages/SignupPage"));const ForgotPasswordPage = React.lazy(() => import("./pages/ForgotPasswordPage"));const ResetPasswordPage = React.lazy(() => import("./pages/ResetPasswordPage"));const HomePage = React.lazy(() => import("./pages/HomePage"));const TodayPage = React.lazy(() => import("./pages/TodayPage"));const JourneyPage = React.lazy(() => import("./pages/JourneyPage"));const SchedulePage = React.lazy(() => import("./pages/SchedulePage"));const BenefitsPage = React.lazy(() => import("./pages/BenefitsPage"));const NotificationsPage = React.lazy(() => import("./pages/NotificationsPage"));const RoomRevealPage = React.lazy(() => import("./pages/RoomRevealPage"));const MorePage = React.lazy(() => import("./pages/MorePage"));const AdminDashboard = React.lazy(() => import("./pages/admin/AdminDashboard"));const AdminGuests = React.lazy(() => import("./pages/admin/AdminGuests"));const AdminSchedule = React.lazy(() => import("./pages/admin/AdminSchedule"));const AdminTournaments = React.lazy(() => import("./pages/admin/AdminTournaments"));const AdminAttendance = React.lazy(() => import("./pages/admin/AdminAttendance"));const AdminNotifications = React.lazy(() => import("./pages/admin/AdminNotifications"));const AdminRooms = React.lazy(() => import("./pages/admin/AdminRooms"));const AdminGuestProfile = React.lazy(() => import("./pages/admin/AdminGuestProfile"));const AdminDressCode = React.lazy(() => import("./pages/admin/AdminDressCode"));const AdminFlightTickets = React.lazy(() => import("./pages/admin/AdminFlightTickets"));const AdminRatings = React.lazy(() => import("./pages/admin/AdminRatings"));const AdminGroupHours = React.lazy(() => import("./pages/admin/AdminGroupHours"));const AdminRestaurants = React.lazy(() => import("./pages/admin/AdminRestaurants"));const AdminLiveList = React.lazy(() => import("./pages/admin/AdminLiveList"));const TicketsPage = React.lazy(() => import("./pages/TicketsPage"));const PeersPage = React.lazy(() => import("./pages/PeersPage"));const MemoriesPage = React.lazy(() => import("./pages/MemoriesPage"));const RestaurantsPage = React.lazy(() => import("./pages/RestaurantsPage"));const NotFound = React.lazy(() => import("./pages/NotFound"));
const queryClient = new QueryClient();

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { session, loading } = useAuth();
  const [graceExpired, setGraceExpired] = React.useState(false);
  const [recheckedSession, setRecheckedSession] = React.useState<boolean | null>(null);

  React.useEffect(() => {
    if (loading || session) return;
    setGraceExpired(false);
    setRecheckedSession(null);
    // Give Supabase up to 2.5s to recover the session (handles refresh-token races / 429s)
    let cancelled = false;
    const timer = setTimeout(async () => {
      const { supabase } = await import('@/integrations/supabase/client');
      const { data: { session: latest } } = await supabase.auth.getSession();
      if (cancelled) return;
      setRecheckedSession(!!latest);
      setGraceExpired(true);
    }, 2500);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [loading, session]);

  if (loading) return <div className="min-h-screen bg-ink flex items-center justify-center"><div className="w-8 h-8 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" /></div>;
  if (session) return <>{children}</>;
  if (!graceExpired) return <div className="min-h-screen bg-ink flex items-center justify-center"><div className="w-8 h-8 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" /></div>;
  if (recheckedSession) return <div className="min-h-screen bg-ink flex items-center justify-center"><div className="w-8 h-8 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" /></div>;
  return <Navigate to="/" replace />;
};

const AdminRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAdmin, loading } = useAuth();
  if (loading) return null;
  if (!isAdmin) return <Navigate to="/home" replace />;
  return <>{children}</>;
};

const PageSpinner: React.FC = () => (
  <div className="min-h-screen bg-ink flex items-center justify-center"><div className="w-8 h-8 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" /></div>
);

const AppRoutes = () => (
  <React.Suspense fallback={<PageSpinner />}>
  <Routes>
    <Route path="/" element={<SplashPage />} />
    <Route path="/login" element={<LoginPage />} />
    <Route path="/auth/callback" element={<AuthCallbackPage />} />
    <Route path="/signup" element={<SignupPage />} />
    <Route path="/forgot-password" element={<ForgotPasswordPage />} />
    <Route path="/reset-password" element={<ResetPasswordPage />} />
    <Route path="/set-password" element={<SetPasswordPage />} />
    <Route path="/home" element={<ProtectedRoute><HomePage /></ProtectedRoute>} />
    <Route path="/today" element={<ProtectedRoute><TodayPage /></ProtectedRoute>} />
    <Route path="/journey" element={<ProtectedRoute><JourneyPage /></ProtectedRoute>} />
    <Route path="/schedule" element={<ProtectedRoute><SchedulePage /></ProtectedRoute>} />
    <Route path="/benefits" element={<ProtectedRoute><BenefitsPage /></ProtectedRoute>} />
    <Route path="/notifications" element={<ProtectedRoute><NotificationsPage /></ProtectedRoute>} />
    <Route path="/room" element={<ProtectedRoute><RoomRevealPage /></ProtectedRoute>} />
    <Route path="/more" element={<ProtectedRoute><MorePage /></ProtectedRoute>} />
    <Route path="/support" element={<ProtectedRoute><SupportPage /></ProtectedRoute>} />
    <Route path="/peers" element={<ProtectedRoute><PeersPage /></ProtectedRoute>} />
    <Route path="/memories" element={<ProtectedRoute><MemoriesPage /></ProtectedRoute>} />
    <Route path="/restaurants" element={<ProtectedRoute><RestaurantsPage /></ProtectedRoute>} />
    <Route path="/admin" element={<ProtectedRoute><AdminRoute><AdminDashboard /></AdminRoute></ProtectedRoute>} />
    <Route path="/admin/guests" element={<ProtectedRoute><AdminRoute><AdminGuests /></AdminRoute></ProtectedRoute>} />
    <Route path="/admin/schedule" element={<ProtectedRoute><AdminRoute><AdminSchedule /></AdminRoute></ProtectedRoute>} />
    <Route path="/admin/attendance" element={<ProtectedRoute><AdminRoute><AdminAttendance /></AdminRoute></ProtectedRoute>} />
    <Route path="/admin/live-lists" element={<ProtectedRoute><AdminRoute><AdminLiveList /></AdminRoute></ProtectedRoute>} />
    <Route path="/admin/notifications" element={<ProtectedRoute><AdminRoute><AdminNotifications /></AdminRoute></ProtectedRoute>} />
    <Route path="/admin/rooms" element={<ProtectedRoute><AdminRoute><AdminRooms /></AdminRoute></ProtectedRoute>} />
    <Route path="/admin/tournaments" element={<ProtectedRoute><AdminRoute><AdminTournaments /></AdminRoute></ProtectedRoute>} />
    <Route path="/admin/profiles" element={<ProtectedRoute><AdminRoute><AdminGuestProfile /></AdminRoute></ProtectedRoute>} />
    <Route path="/admin/dress-code" element={<ProtectedRoute><AdminRoute><AdminDressCode /></AdminRoute></ProtectedRoute>} />
    <Route path="/admin/flight-tickets" element={<ProtectedRoute><AdminRoute><AdminFlightTickets /></AdminRoute></ProtectedRoute>} />
    <Route path="/admin/ratings" element={<ProtectedRoute><AdminRoute><AdminRatings /></AdminRoute></ProtectedRoute>} />
    <Route path="/admin/group-hours" element={<ProtectedRoute><AdminRoute><AdminGroupHours /></AdminRoute></ProtectedRoute>} />
    <Route path="/admin/restaurants" element={<ProtectedRoute><AdminRoute><AdminRestaurants /></AdminRoute></ProtectedRoute>} />
    <Route path="/tickets" element={<ProtectedRoute><TicketsPage /></ProtectedRoute>} />
    <Route path="/tournaments" element={<Navigate to="/schedule" replace />} />
    <Route path="*" element={<NotFound />} />
  </Routes>
  </React.Suspense>
);

const App = () => (
  <QueryClientProvider client={queryClient}>
    <LanguageProvider>
      <AuthProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <AppRoutes />
          </BrowserRouter>
        </TooltipProvider>
      </AuthProvider>
    </LanguageProvider>
  </QueryClientProvider>
);

export default App;
