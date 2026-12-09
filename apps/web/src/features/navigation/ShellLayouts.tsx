/**
 * The three arrangements of the app shell. Each receives the same
 * ShellContent and only decides how to place it on screen.
 */
import { useRef, useState, type ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { Panel, PanelGroup, PanelResizeHandle, type ImperativePanelHandle } from "react-resizable-panels";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type ShellContent =
  | {
      kind: "page";
      node: ReactNode;
      /** "auto" scrolls the page; "hidden" lets the content manage scrolling. */
      overflow: "auto" | "hidden";
      centered?: boolean;
    }
  | {
      kind: "split";
      list: ReactNode;
      /** The selected item, or null to show `placeholder`. */
      detail: ReactNode | null;
      placeholder: ReactNode;
      /** On mobile, a back bar above the detail; leave out when the detail has its own. */
      mobileBack?: { label: string; onBack: () => void };
    };

const viewportWidth = () => (typeof window !== "undefined" ? window.innerWidth : 1200);

function ResizeHandle() {
  return (
    <PanelResizeHandle className="w-1.5 flex items-center justify-center group bg-border hover:bg-primary/50 data-[active]:bg-primary/80 transition-colors">
      <div className="w-0.5 h-8 bg-muted-foreground/30 group-hover:bg-white data-[active]:bg-white rounded-full" />
    </PanelResizeHandle>
  );
}

const overflowClass = (overflow: "auto" | "hidden") =>
  overflow === "auto" ? "overflow-y-auto" : "overflow-hidden flex flex-col";

export function DesktopShell({
  content,
  renderRail,
}: {
  content: ShellContent;
  renderRail: (rail: { isCollapsed: boolean; onToggle: () => void }) => ReactNode;
}) {
  const sidebarRef = useRef<ImperativePanelHandle>(null);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const toggle = () => {
    if (isCollapsed) sidebarRef.current?.expand();
    else sidebarRef.current?.collapse();
  };

  return (
    <PanelGroup direction="horizontal">
      <Panel
        ref={sidebarRef}
        defaultSize={20}
        minSize={(220 / viewportWidth()) * 100}
        maxSize={30}
        collapsible
        collapsedSize={4}
        onCollapse={() => setIsCollapsed(true)}
        onExpand={() => setIsCollapsed(false)}
      >
        {renderRail({ isCollapsed, onToggle: toggle })}
      </Panel>
      <ResizeHandle />
      {content.kind === "page" ? (
        <Panel defaultSize={80} minSize={60}>
          <main
            className={cn(
              "flex-1 flex flex-col bg-background h-full min-w-0",
              overflowClass(content.overflow),
              content.centered && "items-center justify-center",
            )}
          >
            {content.node}
          </main>
        </Panel>
      ) : (
        <>
          <Panel defaultSize={35} minSize={(320 / viewportWidth()) * 100}>
            {content.list}
          </Panel>
          <ResizeHandle />
          <Panel defaultSize={45} minSize={(360 / viewportWidth()) * 100}>
            <main className="flex-1 flex flex-col bg-background h-full min-w-0">
              {content.detail ?? content.placeholder}
            </main>
          </Panel>
        </>
      )}
    </PanelGroup>
  );
}

export function TabletShell({ content }: { content: ShellContent }) {
  return (
    <div className="flex h-full w-full">
      {content.kind === "page" ? (
        <main className={cn("flex-1 min-w-0 bg-background h-full", overflowClass(content.overflow))}>
          {content.node}
        </main>
      ) : (
        <>
          <div className="basis-[38%] max-w-[360px] min-w-[300px] shrink-0 h-full border-r border-border">
            {content.list}
          </div>
          <main className="flex-1 min-w-0 bg-background h-full overflow-hidden">
            {content.detail ?? content.placeholder}
          </main>
        </>
      )}
    </div>
  );
}

function BackBar({ label, onBack }: { label: string; onBack: () => void }) {
  return (
    <div className="px-3 py-1.5 border-b border-border flex items-center bg-card/10 backdrop-blur-sm sticky top-0 z-10">
      <Button
        variant="ghost"
        size="sm"
        onClick={onBack}
        className="-ml-1 gap-1.5 h-8 text-muted-foreground hover:text-foreground transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span className="text-xs font-medium">{label}</span>
      </Button>
    </div>
  );
}

/** Mobile shows one column at a time with a back bar to leave it. */
export function MobileShell({ content, onHome }: { content: ShellContent; onHome: () => void }) {
  let body: ReactNode;
  if (content.kind === "page") {
    body = (
      <div className="flex-1 flex flex-col h-full overflow-hidden">
        <BackBar label="Home" onBack={onHome} />
        <div className={cn("flex-1", overflowClass(content.overflow))}>{content.node}</div>
      </div>
    );
  } else if (content.detail && content.mobileBack) {
    body = (
      <div className="flex-1 flex flex-col h-full overflow-hidden">
        <BackBar label={content.mobileBack.label} onBack={content.mobileBack.onBack} />
        <div className="flex-1 overflow-hidden flex flex-col">{content.detail}</div>
      </div>
    );
  } else {
    body = <div className="flex-1 flex flex-col h-full overflow-hidden">{content.detail ?? content.list}</div>;
  }
  return <div className="h-full w-full flex flex-col bg-background">{body}</div>;
}
