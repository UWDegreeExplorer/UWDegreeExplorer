import { Switch, Route, Router as WouterRouter, useLocation } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import { AdminLayout } from "@/components/layout/admin-layout";
import { useAdminSession } from "@/lib/auth";
import { Loader2 } from "lucide-react";

import Dashboard from "@/pages/dashboard";
import Users from "@/pages/users";
import UserDetail from "@/pages/user-detail";
import Posts from "@/pages/posts";
import PostDetail from "@/pages/post-detail";
import Comments from "@/pages/comments";
import Sections from "@/pages/sections";
import Reports from "@/pages/reports";
import Login from "@/pages/login";

const queryClient = new QueryClient();

function Router() {
  const [location] = useLocation();
  const { user, isLoading } = useAdminSession();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
      </div>
    );
  }

  // Not signed in as an administrator: always show the login page.
  if (!user && location !== "/login") {
    return <Login />;
  }

  return (
    <Switch>
      <Route path="/login" component={Login} />
      <Route>
        <AdminLayout>
          <Switch>
            <Route path="/" component={Dashboard} />
            <Route path="/users" component={Users} />
            <Route path="/users/:id" component={UserDetail} />
            <Route path="/posts" component={Posts} />
            <Route path="/posts/:id" component={PostDetail} />
            <Route path="/comments" component={Comments} />
            <Route path="/reports" component={Reports} />
            <Route path="/sections" component={Sections} />
            <Route component={NotFound} />
          </Switch>
        </AdminLayout>
      </Route>
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
