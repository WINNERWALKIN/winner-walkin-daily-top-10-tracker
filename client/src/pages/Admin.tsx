import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { ArrowLeft, Users, CreditCard, Calendar, ExternalLink, Trash2, AlertTriangle } from "lucide-react";
import { Link } from "wouter";
import { toast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";

function formatDate(dateStr: string) {
  if (!dateStr) return "N/A";
  const date = new Date(dateStr);
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function getStatusColor(status: string) {
  switch (status) {
    case "active": return "bg-green-500/20 text-green-400 border-green-500/30";
    case "inactive": return "bg-gray-500/20 text-gray-400 border-gray-500/30";
    case "trialing": return "bg-blue-500/20 text-blue-400 border-blue-500/30";
    default: return "bg-gray-500/20 text-gray-400 border-gray-500/30";
  }
}

export default function Admin() {
  const { user, isAuthenticated } = useAuth();
  const isAdmin = user?.email === "brink@Winnerwalkin.com";
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);

  const { data: subscribers, isLoading } = useQuery({
    queryKey: ["/api/admin/subscribers"],
    queryFn: async () => {
      const res = await fetch("/api/admin/subscribers", { credentials: "include" });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message || "Failed to load subscribers");
      }
      return res.json();
    },
    enabled: isAuthenticated && isAdmin,
  });

  const deleteUser = useMutation({
    mutationFn: async (userId: string) => {
      const res = await fetch(`/api/admin/users/${userId}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message || "Failed to delete user");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/subscribers"] });
      toast({ title: "User deleted", description: "The user and all their data have been removed." });
      setDeleteTarget(null);
    },
    onError: (err: any) => {
      toast({ title: "Delete failed", description: err.message, variant: "destructive" });
      setDeleteTarget(null);
    },
  });

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center space-y-4">
          <h1 className="text-2xl font-display font-bold text-foreground">Please Log In</h1>
          <p className="text-muted-foreground">You need to be logged in to access the admin dashboard.</p>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center space-y-4">
          <h1 className="text-2xl font-display font-bold text-foreground">Access Denied</h1>
          <p className="text-muted-foreground">You don't have permission to view this page.</p>
          <Link href="/" className="text-primary hover:underline">Go back home</Link>
        </div>
      </div>
    );
  }

  const activeCount = subscribers?.filter((s: any) => s.status === "active").length || 0;
  const totalCount = subscribers?.length || 0;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border/40 bg-card/50 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/" className="text-foreground hover:text-primary transition-colors">
              <ArrowLeft size={20} />
            </Link>
            <h1 className="text-xl font-display font-bold uppercase tracking-wider">Winner Walkin Admin</h1>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8 space-y-8">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-card p-6 rounded-xl border border-border/40">
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 bg-primary/10 rounded-lg">
                <Users className="w-5 h-5 text-primary" />
              </div>
              <span className="text-sm text-muted-foreground uppercase font-bold tracking-wider">Total Users</span>
            </div>
            <p className="text-3xl font-display font-bold text-foreground">{totalCount}</p>
          </div>
          <div className="bg-card p-6 rounded-xl border border-border/40">
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 bg-green-500/10 rounded-lg">
                <CreditCard className="w-5 h-5 text-green-500" />
              </div>
              <span className="text-sm text-muted-foreground uppercase font-bold tracking-wider">Active Subscribers</span>
            </div>
            <p className="text-3xl font-display font-bold text-green-500">{activeCount}</p>
          </div>
          <div className="bg-card p-6 rounded-xl border border-border/40">
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 bg-primary/10 rounded-lg">
                <Calendar className="w-5 h-5 text-primary" />
              </div>
              <span className="text-sm text-muted-foreground uppercase font-bold tracking-wider">Monthly Revenue</span>
            </div>
            <p className="text-3xl font-display font-bold text-foreground">${(activeCount * 2.99).toFixed(2)}</p>
          </div>
        </div>

        {/* Delete Confirmation Dialog */}
        {deleteTarget && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-card border border-border/40 rounded-2xl p-6 max-w-md w-full space-y-4">
              <div className="flex items-center gap-3 text-red-500">
                <AlertTriangle className="w-6 h-6" />
                <h3 className="text-xl font-display font-bold">Delete User</h3>
              </div>
              <p className="text-muted-foreground">
                This will permanently delete the user and all their data (tasks, streaks, vision board, etc.).
                This action cannot be undone.
              </p>
              <div className="flex gap-3 justify-end">
                <Button variant="outline" onClick={() => setDeleteTarget(null)} className="font-display font-bold">
                  CANCEL
                </Button>
                <Button
                  variant="destructive"
                  onClick={() => deleteUser.mutate(deleteTarget)}
                  disabled={deleteUser.isPending}
                  className="font-display font-bold"
                >
                  {deleteUser.isPending ? "Deleting..." : "DELETE"}
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Subscribers Table */}
        <div className="bg-card rounded-xl border border-border/40 overflow-hidden">
          <div className="p-4 border-b border-border/40">
            <h2 className="text-lg font-display font-bold uppercase tracking-wider">All Users & Subscribers</h2>
          </div>
          {isLoading ? (
            <div className="p-8 text-center text-muted-foreground">Loading...</div>
          ) : !subscribers?.length ? (
            <div className="p-8 text-center text-muted-foreground">No users yet.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border/40 bg-secondary/30">
                    <th className="text-left p-4 text-xs font-bold uppercase tracking-wider text-muted-foreground">User</th>
                    <th className="text-left p-4 text-xs font-bold uppercase tracking-wider text-muted-foreground">Email</th>
                    <th className="text-left p-4 text-xs font-bold uppercase tracking-wider text-muted-foreground">Status</th>
                    <th className="text-left p-4 text-xs font-bold uppercase tracking-wider text-muted-foreground">Joined</th>
                    <th className="text-left p-4 text-xs font-bold uppercase tracking-wider text-muted-foreground">Stripe</th>
                    <th className="text-left p-4 text-xs font-bold uppercase tracking-wider text-muted-foreground">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {subscribers.map((sub: any) => (
                    <tr key={sub.user_id} className="border-b border-border/40 hover:bg-secondary/20 transition-colors">
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-sm">
                            {(sub.first_name?.[0] || sub.email?.[0] || "?").toUpperCase()}
                          </div>
                          <div>
                            <p className="font-medium text-foreground">{sub.first_name} {sub.last_name}</p>
                            <p className="text-xs text-muted-foreground">ID: {sub.user_id}</p>
                          </div>
                        </div>
                      </td>
                      <td className="p-4 text-sm text-muted-foreground">{sub.email}</td>
                      <td className="p-4">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold uppercase border ${getStatusColor(sub.status)}`}>
                          {sub.status}
                        </span>
                      </td>
                      <td className="p-4 text-sm text-muted-foreground">{formatDate(sub.created_at)}</td>
                      <td className="p-4">
                        {sub.stripe_subscription_id ? (
                          <a
                            href={`https://dashboard.stripe.com/subscriptions/${sub.stripe_subscription_id}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-primary hover:text-primary/80 text-sm font-medium"
                          >
                            View in Stripe <ExternalLink size={12} />
                          </a>
                        ) : (
                          <span className="text-sm text-muted-foreground">—</span>
                        )}
                      </td>
                      <td className="p-4">
                        <button
                          onClick={() => setDeleteTarget(sub.user_id)}
                          className="p-2 text-red-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
                          title="Delete user"
                        >
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
