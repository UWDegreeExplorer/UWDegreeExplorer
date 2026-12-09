import {
  useAdminGetStatsOverview,
  useAdminGetDailyStats,
  useAdminGetSectionStats,
  useAdminListActivity,
} from "@workspace/api-client-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Users, FileText, AlertTriangle, MessageSquare, TrendingUp } from "lucide-react";
import { Area, AreaChart, CartesianGrid, XAxis, YAxis, Tooltip as RechartsTooltip, ResponsiveContainer } from "recharts";
import { format, parseISO } from "date-fns";
import { SectionBadge } from "@/components/status-badge";

function StatCard({ title, value, description, icon: Icon, loading }: any) {
  return (
    <Card className="shadow-sm">
      <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
        <Icon className="w-4 h-4 text-muted-foreground opacity-50" />
      </CardHeader>
      <CardContent>
        {loading ? (
          <Skeleton className="h-8 w-24 mb-1" />
        ) : (
          <div className="text-2xl font-bold text-foreground">{value}</div>
        )}
        {loading ? (
          <Skeleton className="h-4 w-32" />
        ) : (
          <p className="text-xs text-muted-foreground mt-1">{description}</p>
        )}
      </CardContent>
    </Card>
  );
}

export default function Dashboard() {
  const { data: stats, isLoading: statsLoading } = useAdminGetStatsOverview();
  const { data: dailyStats, isLoading: dailyLoading } = useAdminGetDailyStats();
  const { data: sectionStats, isLoading: sectionLoading } = useAdminGetSectionStats();
  const { data: activity, isLoading: activityLoading } = useAdminListActivity({ limit: 10 });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground">Overview of community health and recent activity.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard 
          title="Total Users" 
          value={(stats?.totalUsers ?? 0).toLocaleString()} 
          description={stats ? `+${stats.newUsersToday ?? 0} today` : ""}
          icon={Users}
          loading={statsLoading}
        />
        <StatCard 
          title="Total Posts" 
          value={(stats?.totalPosts ?? 0).toLocaleString()} 
          description={stats ? `+${stats.postsToday ?? 0} today` : ""}
          icon={FileText}
          loading={statsLoading}
        />
        <StatCard 
          title="Flagged Content" 
          value={((stats?.flaggedPosts ?? 0) + (stats?.flaggedComments ?? 0)).toLocaleString()} 
          description={stats ? `${stats.openReports ?? 0} open reports` : ""}
          icon={AlertTriangle}
          loading={statsLoading}
        />
        <StatCard 
          title="Active Users" 
          value={(stats?.activeUsers ?? 0).toLocaleString()} 
          description={stats ? `${Math.round(((stats.activeUsers ?? 0) / Math.max(stats.totalUsers ?? 1, 1)) * 100)}% of total` : ""}
          icon={TrendingUp}
          loading={statsLoading}
        />
      </div>

      <div className="grid gap-6 md:grid-cols-7">
        <Card className="col-span-4 shadow-sm">
          <CardHeader>
            <CardTitle>Activity (Last 14 Days)</CardTitle>
            <CardDescription>Posts, comments, and signups over time</CardDescription>
          </CardHeader>
          <CardContent className="h-[300px]">
            {dailyLoading ? (
              <Skeleton className="w-full h-full" />
            ) : Array.isArray(dailyStats) && dailyStats.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={dailyStats} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorPosts" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="colorComments" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--chart-2))" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="hsl(var(--chart-2))" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                  <XAxis 
                    dataKey="date" 
                    tickFormatter={(val) => format(parseISO(val), "MMM d")}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }}
                    dy={10}
                  />
                  <YAxis 
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }}
                  />
                  <RechartsTooltip 
                    contentStyle={{ backgroundColor: "hsl(var(--card))", borderRadius: "8px", border: "1px solid hsl(var(--border))", boxShadow: "var(--shadow-sm)" }}
                    labelFormatter={(val) => format(parseISO(val as string), "MMM d, yyyy")}
                  />
                  <Area type="monotone" dataKey="posts" name="Posts" stroke="hsl(var(--primary))" fillOpacity={1} fill="url(#colorPosts)" strokeWidth={2} />
                  <Area type="monotone" dataKey="comments" name="Comments" stroke="hsl(var(--chart-2))" fillOpacity={1} fill="url(#colorComments)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="w-full h-full flex items-center justify-center text-muted-foreground">No data available</div>
            )}
          </CardContent>
        </Card>

        <Card className="col-span-3 shadow-sm flex flex-col">
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
            <CardDescription>Latest events across the community</CardDescription>
          </CardHeader>
          <CardContent className="flex-1 overflow-hidden">
            <div className="space-y-4">
              {activityLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <Skeleton className="h-8 w-8 rounded-full" />
                    <div className="space-y-1 flex-1">
                      <Skeleton className="h-4 w-3/4" />
                      <Skeleton className="h-3 w-1/2" />
                    </div>
                  </div>
                ))
              ) : Array.isArray(activity) && activity.length > 0 ? (
                activity.map((event) => (
                  <div key={event.id} className="flex items-start gap-3 text-sm">
                    <div className="mt-0.5 bg-muted p-1.5 rounded-md text-muted-foreground">
                      {event.type.includes('flagged') ? <AlertTriangle className="h-3.5 w-3.5 text-amber-500" /> :
                       event.type.includes('post') ? <FileText className="h-3.5 w-3.5" /> :
                       event.type.includes('comment') ? <MessageSquare className="h-3.5 w-3.5" /> :
                       <Users className="h-3.5 w-3.5" />}
                    </div>
                    <div className="flex-1 space-y-0.5">
                      <p className="text-foreground">
                        <span className="font-medium">{event.actorName}</span> {event.message}
                      </p>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <span>{format(parseISO(event.createdAt), "h:mm a")}</span>
                        {event.section && (
                          <>
                            <span>•</span>
                            <span className="text-xs">{event.section}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center text-muted-foreground py-8">No recent activity</div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
