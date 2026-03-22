import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
  User,
  Mail,
  CalendarDays,
  LayoutDashboard,
  History,
  LogOut,
  ShieldCheck,
} from "lucide-react";

export default function Profile() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  if (!user) return null;

  const joinedDate = new Date(user.joinedAt).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <div className="container mx-auto max-w-2xl px-4 py-10 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-foreground">Your Profile</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Account details and quick access to your activity.
        </p>
      </div>

      {/* Avatar + name card */}
      <Card className="border-border">
        <CardContent className="px-6 py-6">
          <div className="flex items-center gap-5">
            {/* Avatar */}
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-primary text-xl font-bold text-primary-foreground select-none">
              {user.avatarInitials}
            </div>
            {/* Info */}
            <div className="min-w-0">
              <p className="text-xl font-semibold text-foreground truncate">
                {user.fullName}
              </p>
              <p className="text-sm text-muted-foreground truncate">
                {user.email}
              </p>
              <div className="mt-1.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                <ShieldCheck className="h-3.5 w-3.5 text-signal-buy" />
                Demo account · Educational use only
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Account details */}
      <Card className="border-border">
        <CardHeader className="pb-3">
          <CardTitle className="text-base text-foreground">
            Account details
          </CardTitle>
        </CardHeader>
        <CardContent className="px-6 pb-6 space-y-4">
          <div className="flex items-center gap-3">
            <User className="h-4 w-4 text-muted-foreground shrink-0" />
            <div>
              <p className="text-xs text-muted-foreground">Full name</p>
              <p className="text-sm font-medium text-foreground">
                {user.fullName}
              </p>
            </div>
          </div>
          <Separator />
          <div className="flex items-center gap-3">
            <Mail className="h-4 w-4 text-muted-foreground shrink-0" />
            <div>
              <p className="text-xs text-muted-foreground">Email address</p>
              <p className="text-sm font-medium text-foreground">
                {user.email}
              </p>
            </div>
          </div>
          <Separator />
          <div className="flex items-center gap-3">
            <CalendarDays className="h-4 w-4 text-muted-foreground shrink-0" />
            <div>
              <p className="text-xs text-muted-foreground">Member since</p>
              <p className="text-sm font-medium text-foreground">
                {joinedDate}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Quick links */}
      <Card className="border-border">
        <CardHeader className="pb-3">
          <CardTitle className="text-base text-foreground">
            Quick access
          </CardTitle>
        </CardHeader>
        <CardContent className="px-6 pb-6 grid grid-cols-2 gap-3">
          <Button
            variant="outline"
            asChild
            className="flex items-center gap-2 justify-start"
          >
            <Link to="/dashboard">
              <LayoutDashboard className="h-4 w-4" />
              Dashboard
            </Link>
          </Button>
          <Button
            variant="outline"
            asChild
            className="flex items-center gap-2 justify-start"
          >
            <Link to="/history">
              <History className="h-4 w-4" />
              Analysis History
            </Link>
          </Button>
        </CardContent>
      </Card>

      {/* Sign out */}
      <Card className="border-border">
        <CardContent className="px-6 py-4 flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-foreground">Sign out</p>
            <p className="text-xs text-muted-foreground">
              You will be returned to the home page.
            </p>
          </div>
          <Button
            variant="outline"
            onClick={handleLogout}
            className="flex items-center gap-2 border-signal-sell/40 text-signal-sell hover:bg-signal-sell-bg hover:border-signal-sell"
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
