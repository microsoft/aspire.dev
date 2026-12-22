import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { createTooltip, hideAll } = vi.hoisted(() => ({
  createTooltip:
    vi.fn<(element: TooltipElement, options: TooltipOptions) => TooltipElement['_tippy']>(),
  hideAll: vi.fn(),
}));
vi.mock('tippy.js', () => ({ default: createTooltip, hideAll }));

interface TooltipOptions {
  content: string;
  onClickOutside: (instance: { hide(): void }) => void;
  onShown: (instance: unknown) => void;
  onHidden: (instance: unknown) => void;
  popperOptions?: { strategy: string };
  onMount?: (instance: unknown) => void;
}

class TooltipElement {
  attributes = new Map<string, string>();
  popoverHost: object | null = null;
  _tippy?: {
    state: { isDestroyed: boolean };
    hide: ReturnType<typeof vi.fn>;
    destroy: ReturnType<typeof vi.fn>;
  };

  constructor(title: string) {
    this.setAttribute('title', title);
  }

  getAttribute(name: string) {
    return this.attributes.get(name) ?? null;
  }

  setAttribute(name: string, value: string) {
    this.attributes.set(name, value);
  }

  closest(selector: string) {
    return selector === '[popover]' ? this.popoverHost : null;
  }
}

describe('title tooltip navigation lifecycle', () => {
  let elements: TooltipElement[];
  let document: EventTarget & {
    readyState: string;
    activeElement: TooltipElement | null;
    querySelectorAll: () => TooltipElement[];
    __aspireTooltipsCleanup?: () => void;
  };

  beforeEach(() => {
    vi.resetModules();
    elements = [new TooltipElement('Initial title')];
    document = Object.assign(new EventTarget(), {
      readyState: 'complete',
      activeElement: null as TooltipElement | null,
      querySelectorAll: () => elements,
    });
    vi.stubGlobal('document', document);
    vi.stubGlobal(
      'window',
      Object.assign(new EventTarget(), {
        setInterval: (handler: () => void, ms?: number) => globalThis.setInterval(handler, ms),
        setTimeout: (handler: () => void, ms?: number) => globalThis.setTimeout(handler, ms),
      })
    );
    hideAll.mockReset();
    createTooltip.mockReset().mockImplementation((element: TooltipElement) => {
      const instance = {
        state: { isDestroyed: false },
        hide: vi.fn(),
        destroy: vi.fn(() => {
          instance.state.isDestroyed = true;
          delete element._tippy;
        }),
      };
      element._tippy = instance;
      return instance;
    });
  });

  afterEach(() => vi.unstubAllGlobals());

  it('initializes once with existing defaults and removes the native title', async () => {
    await import('@scripts/tooltips');
    expect(createTooltip).toHaveBeenCalledWith(
      elements[0],
      expect.objectContaining({
        content: 'Initial title',
        allowHTML: true,
        theme: 'default',
        maxWidth: 'none',
        placement: 'auto',
        interactive: false,
        delay: [0, 0],
        duration: [0, 0],
        hideOnClick: true,
        animation: 'scale',
      })
    );
    const instance = elements[0]._tippy;
    expect(elements[0].getAttribute('title')).toBe('');
    document.dispatchEvent(new Event('astro:page-load'));
    document.dispatchEvent(new Event('astro:page-load'));
    expect(createTooltip).toHaveBeenCalledOnce();
    expect(elements[0]._tippy).toBe(instance);
  });

  it('waits for DOM readiness and honors per-element placement and interactivity', async () => {
    document.readyState = 'loading';
    elements[0].setAttribute('data-tooltip-placement', 'top');
    elements[0].setAttribute('data-tooltip-interactive', 'true');
    await import('@scripts/tooltips');
    expect(createTooltip).not.toHaveBeenCalled();
    document.dispatchEvent(new Event('DOMContentLoaded'));
    document.dispatchEvent(new Event('astro:page-load'));
    expect(createTooltip).toHaveBeenCalledOnce();
    expect(createTooltip).toHaveBeenCalledWith(
      elements[0],
      expect.objectContaining({
        placement: 'top',
        interactive: true,
      })
    );
  });

  it('destroys outgoing instances, restores titles and reinitializes persisted and new nodes', async () => {
    const outgoing = elements[0];
    const persisted = new TooltipElement('Persisted title');
    elements.push(persisted);
    await import('@scripts/tooltips');
    const oldInstances = elements.map((element) => element._tippy!);

    document.dispatchEvent(new Event('astro:before-swap'));
    for (const instance of oldInstances) expect(instance.destroy).toHaveBeenCalledOnce();
    expect(outgoing.getAttribute('title')).toBe('Initial title');
    expect(persisted.getAttribute('title')).toBe('Persisted title');

    elements = [persisted, new TooltipElement('New page title')];
    document.dispatchEvent(new Event('astro:page-load'));
    expect(createTooltip).toHaveBeenCalledTimes(4);
    expect(persisted._tippy).not.toBe(oldInstances[1]);
    expect(createTooltip.mock.calls.slice(2).map(([, options]) => options.content)).toEqual([
      'Persisted title',
      'New page title',
    ]);
    document.dispatchEvent(new Event('astro:page-load'));
    expect(createTooltip).toHaveBeenCalledTimes(4);
    document.dispatchEvent(new Event('astro:before-swap'));
    expect(oldInstances[0].destroy).toHaveBeenCalledOnce();
  });

  it('preserves title edits during teardown and skips empty or externally owned tooltips', async () => {
    const external = new TooltipElement('Other tooltip');
    external._tippy = { state: { isDestroyed: false }, hide: vi.fn(), destroy: vi.fn() };
    elements.push(new TooltipElement(''), external);
    await import('@scripts/tooltips');
    expect(createTooltip).toHaveBeenCalledOnce();
    elements[0].setAttribute('title', 'Updated title');
    document.dispatchEvent(new Event('astro:before-swap'));
    expect(elements[0].getAttribute('title')).toBe('Updated title');
    expect(external._tippy.destroy).not.toHaveBeenCalled();
  });

  it('retains Escape and outside-click dismissal', async () => {
    await import('@scripts/tooltips');
    document.activeElement = elements[0];
    const instance = elements[0]._tippy!;
    document.dispatchEvent(Object.assign(new Event('keydown'), { key: 'Escape' }));
    createTooltip.mock.calls[0][1].onClickOutside(instance);
    expect(instance.hide).toHaveBeenCalledTimes(2);
  });

  it('registers only one lifecycle when the module is evaluated again', async () => {
    const addListener = vi.spyOn(document, 'addEventListener');
    await import('@scripts/tooltips');
    vi.resetModules();
    await import('@scripts/tooltips');
    expect(addListener.mock.calls.map(([event]) => event)).toEqual([
      'astro:before-swap', 'astro:page-load', 'keydown', 'pointerdown', 'pointermove', 'keydown',
      'astro:before-preparation', 'visibilitychange',
    ]);

    document.activeElement = elements[0];
    const instance = elements[0]._tippy!;
    document.dispatchEvent(Object.assign(new Event('keydown'), { key: 'Escape' }));
    expect(instance.hide).toHaveBeenCalledOnce();
    document.dispatchEvent(new Event('astro:before-swap'));
    expect(instance.destroy).toHaveBeenCalledOnce();
    document.dispatchEvent(new Event('astro:page-load'));
    expect(createTooltip).toHaveBeenCalledTimes(2);
  });

  it.each(['loading', 'complete'])('disposes listeners and instances before HMR with readyState %s', async (readyState) => {
    document.readyState = readyState;
    await import('@scripts/tooltips');
    const instance = elements[0]._tippy;
    expect(document.__aspireTooltipsCleanup).toBeTypeOf('function');
    document.__aspireTooltipsCleanup!();
    if (instance) expect(instance.destroy).toHaveBeenCalledOnce();
    expect(elements[0].getAttribute('title')).toBe('Initial title');
    expect(Reflect.has(document, '__aspireTooltipsCleanup')).toBe(false);
    createTooltip.mockClear();

    document.dispatchEvent(new Event('DOMContentLoaded'));
    document.dispatchEvent(new Event('astro:page-load'));
    expect(createTooltip).not.toHaveBeenCalled();
    vi.resetModules();
    document.readyState = 'complete';
    await import('@scripts/tooltips');
    expect(createTooltip).toHaveBeenCalledOnce();
    document.activeElement = elements[0];
    document.dispatchEvent(Object.assign(new Event('keydown'), { key: 'Escape' }));
    expect(elements[0]._tippy!.hide).toHaveBeenCalledOnce();
  });

  it('promotes tooltips for references inside a popover into the top layer', async () => {
    const settle = Promise.withResolvers<void>();
    elements[0].popoverHost = { getAnimations: () => [{ finished: settle.promise }] };
    const plain = new TooltipElement('Plain title');
    elements.push(plain);
    await import('@scripts/tooltips');
    const [[, inPopover], [, outside]] = createTooltip.mock.calls;
    expect(inPopover.popperOptions).toEqual({ strategy: 'fixed' });
    expect(outside.popperOptions).toBeUndefined();
    expect(outside.onMount).toBeUndefined();

    let open = false;
    const popper = {
      setAttribute: vi.fn(),
      classList: { add: vi.fn() },
      showPopover: vi.fn(() => (open = true)),
      hidePopover: vi.fn(() => (open = false)),
      matches: (query: string) => query === ':popover-open' && open,
    };
    const update = vi.fn();
    expect(inPopover.onMount).toBeTypeOf('function');
    inPopover.onMount?.({ popper, popperInstance: { update }, reference: elements[0] });
    expect(popper.setAttribute).toHaveBeenCalledWith('popover', 'manual');
    expect(popper.showPopover).toHaveBeenCalledOnce();
    expect(update).toHaveBeenCalledOnce();
    settle.resolve();
    await vi.waitFor(() => expect(update).toHaveBeenCalledTimes(2));
    inPopover.onHidden({ popper });
    expect(popper.hidePopover).toHaveBeenCalledOnce();

    // Browsers without the Popover API throw on ':popover-open' and lack hidePopover().
    const legacyPopper = {
      matches: (query: string) => {
        if (query === ':popover-open') throw new SyntaxError('unknown pseudo-class');
        return false;
      },
    };
    expect(() => inPopover.onHidden({ popper: legacyPopper })).not.toThrow();
    expect(() => outside.onHidden({ popper: legacyPopper })).not.toThrow();
  });

  describe('stuck tooltip monitor', () => {
    function shownInstance(reference: Partial<{ hovered: boolean; rendered: boolean }>) {
      const state = { hovered: true, rendered: true, ...reference };
      const instance = {
        reference: {
          isConnected: true,
          getClientRects: () => (state.rendered ? [{}] : []),
          matches: () => state.hovered,
        },
        popper: { matches: () => false },
        props: { interactive: false },
        hide: vi.fn(),
      };
      createTooltip.mock.calls[0][1].onShown(instance);
      return { instance, state };
    }

    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it('hides once the reference is no longer hovered/focused or is no longer rendered', async () => {
      await import('@scripts/tooltips');
      const unhovered = shownInstance({});
      vi.advanceTimersByTime(300);
      expect(unhovered.instance.hide).not.toHaveBeenCalled();
      unhovered.state.hovered = false;
      vi.advanceTimersByTime(300);
      expect(unhovered.instance.hide).toHaveBeenCalled();

      const removed = shownInstance({});
      removed.state.rendered = false;
      vi.advanceTimersByTime(300);
      expect(removed.instance.hide).toHaveBeenCalled();
    });

    it('auto-hides touch-triggered tooltips even while :hover sticks', async () => {
      await import('@scripts/tooltips');
      document.dispatchEvent(Object.assign(new Event('pointerdown'), { pointerType: 'touch' }));
      const { instance } = shownInstance({});
      vi.advanceTimersByTime(1400);
      expect(instance.hide).not.toHaveBeenCalled();
      vi.advanceTimersByTime(200);
      expect(instance.hide).toHaveBeenCalled();
    });

    it.each([
      ['mouse', () => Object.assign(new Event('pointermove'), { pointerType: 'mouse' })],
      ['keyboard', () => Object.assign(new Event('keydown'), { key: 'Tab' })],
    ])('does not auto-hide %s-triggered tooltips after an earlier tap', async (_, nextInput) => {
      await import('@scripts/tooltips');
      document.dispatchEvent(Object.assign(new Event('pointerdown'), { pointerType: 'touch' }));
      document.dispatchEvent(nextInput());
      const { instance } = shownInstance({});
      vi.advanceTimersByTime(3000);
      expect(instance.hide).not.toHaveBeenCalled();
    });

    it('stops monitoring after the tooltip hides', async () => {
      await import('@scripts/tooltips');
      const { instance, state } = shownInstance({});
      createTooltip.mock.calls[0][1].onHidden(instance);
      state.rendered = false;
      vi.advanceTimersByTime(1000);
      expect(instance.hide).not.toHaveBeenCalled();
    });

    it('hides all tooltips on navigation and tab hide, but not on scroll (focus scrolls into view)', async () => {
      await import('@scripts/tooltips');
      window.dispatchEvent(new Event('scroll'));
      window.dispatchEvent(new Event('resize'));
      expect(hideAll).not.toHaveBeenCalled();
      document.dispatchEvent(new Event('astro:before-preparation'));
      Object.assign(document, { visibilityState: 'hidden' });
      document.dispatchEvent(new Event('visibilitychange'));
      expect(hideAll).toHaveBeenCalledTimes(2);
    });
  });

  it('honors the text-only API reference flag after navigation', async () => {
    elements[0].setAttribute('data-tippy-allowhtml', 'false');
    await import('@scripts/tooltips');
    document.dispatchEvent(new Event('astro:before-swap'));
    document.dispatchEvent(new Event('astro:page-load'));
    expect(createTooltip).toHaveBeenCalledTimes(2);
    for (const [, options] of createTooltip.mock.calls) {
      expect(options).toMatchObject({ allowHTML: false });
    }
  });
});
