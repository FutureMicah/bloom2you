import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Menu } from "lucide-react";
import Sidebar from "./Sidebar";

export default function MobileNav({ isAdmin }: { isAdmin?: boolean }) {
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="lg:hidden">
          <Menu className="h-5 w-5" />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="p-0 w-[280px]">
        <div className="lg:hidden block">
          {/* render sidebar in mobile */}
          <div className="block">
            <Sidebar isAdmin={isAdmin} />
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}