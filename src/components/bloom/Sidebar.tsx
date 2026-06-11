import SidebarContent from "./SidebarContent";

export default function Sidebar({ isAdmin }: { isAdmin?: boolean }) {
  return (
    <aside className="hidden lg:flex w-[260px] shrink-0 border-r border-border sticky top-0 h-screen">
      <SidebarContent isAdmin={isAdmin} variant="desktop" />
    </aside>
  );
}