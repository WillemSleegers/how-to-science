import { useState, useEffect } from "react"
import type { Heading } from "@/lib/headings"

// Hydrated island: only the active-heading highlight needs the browser.
// Hiding the TOC is handled by the `toc-hidden` class on <html> (set by
// ActionsMenu), so the open/closed state needs no shared React state.

function useActiveHeading(headings: Heading[]) {
  const [activeId, setActiveId] = useState("")

  useEffect(() => {
    const onScroll = () => {
      const atBottom = window.innerHeight + window.scrollY >= document.body.scrollHeight - 4
      if (atBottom) { setActiveId(headings[headings.length - 1]?.id ?? ""); return }
      const threshold = window.innerHeight * 0.5
      let active = ""
      for (const h of headings) {
        const el = document.getElementById(h.id)
        if (el && el.getBoundingClientRect().top <= threshold) active = h.id
      }
      setActiveId(active)
    }
    window.addEventListener("scroll", onScroll, { passive: true })
    onScroll()
    return () => window.removeEventListener("scroll", onScroll)
  }, [headings])

  return activeId
}

function TocLinks({ headings, activeId }: { headings: Heading[]; activeId: string }) {
  return (
    <ul className="space-y-1">
      {headings.map((h) => (
        <li key={h.id} style={{ paddingLeft: `${(h.level - 2) * 12}px` }}>
          <a
            href={`#${h.id}`}
            onClick={(e) => {
              e.preventDefault()
              document.getElementById(h.id)?.scrollIntoView({ behavior: "smooth" })
            }}
            className={`block text-sm transition-colors ${
              activeId === h.id
                ? "font-medium text-primary"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {h.text}
          </a>
        </li>
      ))}
    </ul>
  )
}

export function TableOfContents({
  headings,
  variant,
}: {
  headings: Heading[]
  variant: "panel" | "inline"
}) {
  const activeId = useActiveHeading(headings)

  if (variant === "inline") {
    return (
      <nav className="not-prose mb-8 min-[72rem]:hidden toc-hidden:hidden">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          On this page
        </p>
        <TocLinks headings={headings} activeId={activeId} />
      </nav>
    )
  }

  return (
    <div className="sticky top-0 hidden min-w-0 max-h-screen self-start overflow-hidden opacity-100 transition-opacity duration-300 ease-in-out min-[72rem]:block toc-hidden:opacity-0">
      <div className="max-h-screen w-56 overflow-y-auto py-8 pr-6">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          On this page
        </p>
        <TocLinks headings={headings} activeId={activeId} />
      </div>
    </div>
  )
}
