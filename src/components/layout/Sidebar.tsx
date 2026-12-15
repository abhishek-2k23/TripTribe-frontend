import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { ListChecks, Wallet, Folder, Compass, Map, LogOut } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "../ui/avatar";
import useAuthStore from "@/store/useAuthStore";
import { initials } from "@/lib/refs";

const navItems = [
  { name: "My Trips", path: "/home/my-trips", icon: Map },
  { name: "Checklists", path: "/home/checklists", icon: ListChecks },
  { name: "Budget", path: "/home/budget", icon: Wallet },
  { name: "Files", path: "/home/files", icon: Folder },
];

export default function Sidebar() {
  const location = useLocation()
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.backendUser);
  const signOut = useAuthStore((s) => s.signOut);

  const handleSignOut = () => {
    navigate("/", { replace: true });
    signOut();
  };

  return (
    <aside className="w-64 h-screen bg-foreground text-white flex flex-col justify-between p-4 ">

      {/* TOP SECTION */}
      <div>
        <div className="flex items-center gap-3 mb-5 cursor-pointer" onClick={() => navigate("/home")}>
          <Compass className="h-6 w-6 text-white" />
          <span className="text-lg font-bold text-white">Trip Tribe</span>
        </div>

        <nav className="flex flex-col gap-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.name}
                to={item.path}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2 rounded-lg transition ${
                    isActive || (item.path === 'home/my-trips' && location.pathname === "/home")
                      ? "bg-background text-primary font-semibold"
                      : "hover:bg-white/20"
                  }`
                }  
              >
                <Icon size={18} />
                {item.name}
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* BOTTOM SECTION */}
      <div className="flex items-center justify-between gap-2 mt-6 pt-4 border-t border-white/20">
        <div className="flex items-center gap-2 min-w-0">
          <Avatar className="h-8 w-8">
            <AvatarImage src={user?.imageUrl ?? undefined} alt={user?.name ?? "Account"} />
            <AvatarFallback className="text-foreground text-xs">{initials(user?.name ?? user?.email)}</AvatarFallback>
          </Avatar>
          <div className="flex flex-col min-w-0">
            <span className="text-sm truncate">{user?.name ?? "Account"}</span>
            {user?.email && <span className="text-xs text-white/60 truncate">{user.email}</span>}
          </div>
        </div>
        <button
          onClick={handleSignOut}
          title="Sign out"
          aria-label="Sign out"
          className="p-2 rounded-lg hover:bg-white/20 transition shrink-0"
        >
          <LogOut size={18} />
        </button>
      </div>

    </aside>
  );
}