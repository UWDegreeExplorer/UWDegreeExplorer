import { Switch, Route, Router as WouterRouter } from "wouter";
import { GoogleOAuthProvider } from "@react-oauth/google";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import Home from "@/pages/home";
import Login from "@/pages/login";
import Register from "@/pages/register";
import ForgotPassword from "@/pages/forgot-password";
import NewPost from "@/pages/new-post";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 10 * 1000, // Keep data fresh for 10 seconds
      gcTime: 5 * 60 * 1000,
      retry: 1,
      refetchOnWindowFocus: true,
      // No global polling: only the few queries that must notice changes made
      // by other people (unread counts, open conversations) poll themselves.
    },
  },
});

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/post/:id" component={Home} />
      <Route path="/new" component={NewPost} />
      <Route path="/settings" component={Home} />
      <Route path="/bookmarks" component={Home} />
      <Route path="/likes" component={Home} />
      <Route path="/activity" component={Home} />
      <Route path="/courses" component={Home} />
      <Route path="/degree" component={Home} />
      <Route path="/calendar" component={Home} />
      <Route path="/workload" component={Home} />
      <Route path="/grades" component={Home} />
      <Route path="/breadth" component={Home} />
      <Route path="/login" component={Login} />
      <Route path="/register" component={Register} />
      <Route path="/forgot-password" component={ForgotPassword} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

  const content = (
    <TooltipProvider>
      <WouterRouter base={(import.meta.env.BASE_URL || "/").replace(/\/$/, "")}>
        <Router />
      </WouterRouter>
      <Toaster />
    </TooltipProvider>
  );

  return (
    <QueryClientProvider client={queryClient}>
      {clientId ? (
        <GoogleOAuthProvider clientId={clientId}>
          {content}
        </GoogleOAuthProvider>
      ) : (
        content
      )}
    </QueryClientProvider>
  );
}

export default App;
