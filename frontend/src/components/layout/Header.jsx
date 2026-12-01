import { Menu, LogOut } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useNavigate } from "react-router-dom";

const Header = ({ onMenuClick }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <header className="flex h-16 items-center justify-between border-b border-neutral-200 bg-white px-4 sm:px-6">
      <button
        onClick={onMenuClick}
        className="p-2 text-neutral-600 hover:bg-neutral-100 lg:hidden"
        aria-label="Open navigation"
      >
        <Menu size={20} />
      </button>

      <div className="hidden text-sm text-neutral-500 lg:block">
        Workspace / Overview
      </div>

      <div className="flex items-center gap-4">
        <div className="hidden text-right sm:block">
          <p className="text-sm font-medium text-neutral-900">{user?.name}</p>

          <p className="text-xs text-neutral-500">{user?.role}</p>
        </div>

        <div className="flex h-9 w-9 items-center justify-center border border-neutral-200 bg-neutral-100 text-sm font-medium">
          {user?.name?.charAt(0)?.toUpperCase() || "U"}
        </div>

        <button
          onClick={handleLogout}
          className="flex items-center gap-2 px-2 py-2 text-sm text-neutral-600 hover:text-red-600"
          title="Logout"
        >
          <LogOut size={18} />
          <span className="hidden sm:inline">Logout</span>
        </button>
      </div>
    </header>
  );
};

export default Header;
