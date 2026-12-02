'use client'

import { useEffect, useRef, useState } from 'react'

// ponytail: draggable promo window floating over the terminal; starts top-left of desktop-main.
export default function ContactPopup() {
  const [open, setOpen] = useState(false)
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null) // null = CSS default position
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const t = setTimeout(() => setOpen(true), 2600) // pop in after the boot animation settles
    return () => clearTimeout(t)
  }, [])

  const onPointerDown = (e: React.PointerEvent) => {
    // don't start a drag when the close controls are pressed
    if ((e.target as HTMLElement).closest('button')) return
    const el = ref.current
    if (!el) return
    const parent = el.offsetParent as HTMLElement | null
    const pRect = parent ? parent.getBoundingClientRect() : { left: 0, top: 0 } as DOMRect
    const rect = el.getBoundingClientRect()
    const grabX = e.clientX - rect.left
    const grabY = e.clientY - rect.top

    const move = (ev: PointerEvent) => {
      setPos({ x: ev.clientX - pRect.left - grabX, y: ev.clientY - pRect.top - grabY })
    }
    const up = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
  }

  if (!open) return null

  const style = pos ? { left: `${pos.x}px`, top: `${pos.y}px` } : undefined

  return (
    <div
      ref={ref}
      className={`contact-popup${pos ? ' is-moved' : ''}`}
      style={style}
      role="dialog"
      aria-label="Contact"
    >
      <div className="contact-popup-chrome" onPointerDown={onPointerDown}>
        <div className="terminal-window-dots">
          <button
            className="window-dot window-dot--red"
            onClick={() => setOpen(false)}
            aria-label="Close contact window"
          />
          <span className="window-dot window-dot--amber" />
          <span className="window-dot window-dot--green" />
        </div>
        <span className="contact-popup-title">contact.txt</span>
        <button className="contact-popup-x" onClick={() => setOpen(false)} aria-label="Close">×</button>
      </div>

      <div className="contact-popup-body">
        <div className="contact-popup-label"><span className="contact-popup-dot" /> for contact</div>
        <a
          className="contact-popup-link"
          href="https://ayberkaydin.com.tr#contact"
          target="_blank"
          rel="noreferrer"
        >
          ayberkaydin.com.tr&nbsp;→
        </a>
      </div>
    </div>
  )
}
