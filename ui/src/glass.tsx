// Liquid Glass islands. The page is plain HTML: hero.js and app.js put a working HTML control in a
// slot and call glassSlot(slot, type, props). When this script arrives, each slot's control is
// replaced by its glass version. If it never does, the HTML control stays and still works.
import './glass.css'
import { createRoot, type Root } from 'react-dom/client'
import { flushSync } from 'react-dom'
import { GlassLayer } from './components/liquid-glass/glass-layer'
import { GlassTabs } from './components/liquid-glass/glass-tabs'

type ButtonProps = { label: string; ariaLabel?: string; icon?: 'play' | 'arrow'; href?: string; live?: boolean; tint?: number; size?: 'md' | 'lg'; onClick?: () => void }
type TabsProps = { label: string; options: { value: string; label: string }[]; value: string; size?: 'sm' | 'md' | 'lg'; onChange: (value: string) => void }
type Slot = { el: HTMLElement; type: 'button' | 'tabs'; props: ButtonProps | TabsProps }

const ICONS = {
  play: <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>,
  arrow: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 5v14M6 13l6 6 6-6" /></svg>,
}

// Smoked glass: the clips cut from black to white several times a second, and white text has to read
// over both. Clear glass flips its text colour with the picture, which flickers here.
const SMOKED = { tintColor: '#0b0b0b', refraction: 1.25, dark: { tint: 0.55 } }

// GlassButton has no `live` prop, and these buttons sit on playing video, so the button is the
// kit's documented building block (GlassLayer as first child of a data-glass-host element).
function VideoButton({ label, ariaLabel, icon, href, live = true, tint = 0.55, size = 'lg', onClick }: ButtonProps) {
  const height = size === 'lg' ? 'h-12 gap-2 px-6 text-[15px] [&_svg]:size-[18px]' : 'h-10 gap-2 px-5 text-sm [&_svg]:size-4'
  const className = `relative isolate inline-flex shrink-0 cursor-pointer items-center justify-center rounded-full font-semibold whitespace-nowrap select-none bg-black/55 text-white backdrop-blur-md ${height}`
  const content = (
    <>
      <GlassLayer material="clear" live={live} tint={tint} blur={2} pull={false} optics={SMOKED} />
      {icon && ICONS[icon]}
      <span>{label}</span>
    </>
  )
  return href ? (
    <a data-glass-host="" href={href} aria-label={ariaLabel} className={className}>{content}</a>
  ) : (
    <button data-glass-host="" type="button" aria-label={ariaLabel} onClick={onClick} className={className}>{content}</button>
  )
}

const roots = new WeakMap<HTMLElement, Root>()

function render({ el, type, props }: Slot) {
  let root = roots.get(el)
  if (!root) {
    el.textContent = ''
    roots.set(el, (root = createRoot(el)))
  }
  const node =
    type === 'button' ? (
      <VideoButton {...(props as ButtonProps)} />
    ) : (
      (({ label, options, value, size, onChange }: TabsProps) => (
        <GlassTabs aria-label={label} options={options} value={value} size={size} onValueChange={onChange} />
      ))(props as TabsProps)
    )
  // In the same frame as the fallback's removal, so nothing blinks.
  flushSync(() => root.render(node))
}

const queue: Slot[] = (window as any).__glassSlots ?? []
;(window as any).__glassSlots = { push: render }
queue.forEach(render)
