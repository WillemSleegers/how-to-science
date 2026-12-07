import { DropdownMenu } from "radix-ui"
import { MoreVerticalIcon, MoonIcon, SunIcon, PanelRightIcon } from "lucide-react"

function toggleTheme() {
  const isDark = document.documentElement.classList.toggle("dark")
  localStorage.setItem("theme", isDark ? "dark" : "light")
}

// The TOC state lives as a class on <html>, so the static page layout and the
// TableOfContents islands can react to it with the `toc-hidden:` variant.
function toggleToc() {
  document.documentElement.classList.toggle("toc-hidden")
}

const itemClass =
  "flex w-full cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-sm text-foreground outline-none transition-colors focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50"

export function ActionsMenu({ showTocToggle }: { showTocToggle: boolean }) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger
        className="rounded-md text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        aria-label="Page actions"
      >
        <MoreVerticalIcon className="h-4 w-4" />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={6}
          className="z-50 min-w-44 rounded-md border bg-background p-1 shadow-md"
        >
          <DropdownMenu.Item className={itemClass} onSelect={toggleTheme}>
            <MoonIcon className="h-4 w-4 dark:hidden" />
            <SunIcon className="hidden h-4 w-4 dark:block" />
            <span className="dark:hidden">Dark mode</span>
            <span className="hidden dark:inline">Light mode</span>
          </DropdownMenu.Item>
          {showTocToggle && (
            <DropdownMenu.Item className={itemClass} onSelect={toggleToc}>
              <PanelRightIcon className="h-4 w-4" />
              <span className="toc-hidden:hidden">Hide table of contents</span>
              <span className="hidden toc-hidden:inline">Show table of contents</span>
            </DropdownMenu.Item>
          )}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  )
}
