// حسابدار همیار ERP — setup تست (jsdom polyfills)
import '@testing-library/jest-dom/vitest'

// شبیه‌سازی index.html — jsdom صفحه پیش‌فرض را لود نمی‌کند (قانون ۲ RULES)
document.documentElement.setAttribute('dir', 'rtl')
document.documentElement.setAttribute('lang', 'fa')

if (!window.matchMedia) {
  window.matchMedia = ((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia
}

if (!('ResizeObserver' in window)) {
  class ResizeObserverStub {
    private cb: ResizeObserverCallback
    constructor(cb: ResizeObserverCallback) {
      this.cb = cb
    }
    observe(target: Element): void {
      // اطلاع اندازه قطعی به virtualizer — اندازه‌های jsdom صفر است (بخش ۸ SPEC)
      const rect = {
        width: 1280,
        height: 800,
        top: 0,
        left: 0,
        right: 1280,
        bottom: 800,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      }
      this.cb([{ target, contentRect: rect } as unknown as ResizeObserverEntry], this as unknown as ResizeObserver)
    }
    unobserve(): void {}
    disconnect(): void {}
  }
  ;(window as unknown as { ResizeObserver: unknown }).ResizeObserver = ResizeObserverStub
}

// اندازه‌گیری هندسی قطعی در jsdom — برای Virtual Scrolling و موقعیت Popover
const gbr = Element.prototype.getBoundingClientRect as unknown as { __hdPatched?: boolean }
if (!gbr.__hdPatched) {
  Element.prototype.getBoundingClientRect = function (): DOMRect {
    const rect = {
      width: 1200,
      height: 800,
      top: 0,
      left: 0,
      right: 1200,
      bottom: 800,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    }
    return rect as DOMRect
  }
  ;(Element.prototype.getBoundingClientRect as unknown as { __hdPatched?: boolean }).__hdPatched = true
}

if (!Element.prototype.scrollIntoView) {
  Element.prototype.scrollIntoView = () => {}
}

// اندازه هندسی قطعی برای virtualizer (virtual-core از clientHeight/offsetHeight می‌خواند — در jsdom صفر است)
for (const prop of ['clientHeight', 'offsetHeight'] as const) {
  Object.defineProperty(HTMLElement.prototype, prop, { configurable: true, get() { return 800 } })
}
for (const prop of ['clientWidth', 'offsetWidth'] as const) {
  Object.defineProperty(HTMLElement.prototype, prop, { configurable: true, get() { return 1200 } })
}

if (!window.scrollTo) {
  window.scrollTo = () => {}
}
