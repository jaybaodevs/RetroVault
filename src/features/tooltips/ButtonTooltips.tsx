import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

type TooltipState = {
  label: string;
  left: number;
  top: number;
  placement: 'above' | 'below';
  container: HTMLElement;
};

function getControl(target: EventTarget | null): HTMLElement | null {
  return target instanceof Element
    ? target.closest<HTMLElement>('button, [role="button"], summary')
    : null;
}

function getLabel(control: HTMLElement): string {
  const explicit = control.dataset.tooltip || control.getAttribute('aria-label') || control.title;
  if (explicit?.trim()) return explicit.trim();

  const content = control.cloneNode(true) as HTMLElement;
  content.querySelectorAll('[aria-hidden="true"], svg, .shortcut-hint').forEach((node) => node.remove());
  return (content.textContent ?? '').replace(/\s+/g, ' ').trim();
}

function tooltipFor(control: HTMLElement): TooltipState | null {
  if (!control.isConnected || control.matches(':disabled')) return null;
  const label = getLabel(control);
  if (!label) return null;

  const bounds = control.getBoundingClientRect();
  const halfWidth = Math.min(120, Math.max(70, label.length * 3.6), Math.max(40, window.innerWidth / 2 - 12));
  const center = bounds.left + bounds.width / 2;
  const left = Math.max(halfWidth + 8, Math.min(window.innerWidth - halfWidth - 8, center));
  const placement = window.innerHeight - bounds.bottom >= 58 ? 'below' : 'above';
  const top = placement === 'below' ? bounds.bottom + 8 : bounds.top - 8;

  return {
    label,
    left,
    top,
    placement,
    container: control.closest('dialog') ?? document.body,
  };
}

export function ButtonTooltips() {
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);

  useEffect(() => {
    let hovered: HTMLElement | null = null;
    let focused: HTMLElement | null = null;
    let pointerInteraction = false;

    function refresh() {
      const control = focused ?? hovered;
      setTooltip(control ? tooltipFor(control) : null);
    }

    function handlePointerOver(event: PointerEvent) {
      if (event.pointerType === 'touch') return;
      pointerInteraction = true;
      focused = null;
      const control = getControl(event.target);
      if (control === hovered) return;
      hovered = control;
      refresh();
    }

    function handlePointerDown() {
      pointerInteraction = true;
      focused = null;
      setTooltip(null);
    }

    function handlePointerOut(event: PointerEvent) {
      const leaving = getControl(event.target);
      const entering = getControl(event.relatedTarget);
      if (leaving && leaving === entering) return;
      if (leaving === hovered) hovered = null;
      refresh();
    }

    function handleFocusIn(event: FocusEvent) {
      if (pointerInteraction) return;
      focused = getControl(event.target);
      refresh();
    }

    function handleFocusOut(event: FocusEvent) {
      const leaving = getControl(event.target);
      const entering = getControl(event.relatedTarget);
      if (leaving && leaving === entering) return;
      if (leaving === focused) focused = null;
      refresh();
    }

    function handleKeyDown() {
      pointerInteraction = false;
    }

    function handleClick() {
      hovered = null;
      focused = null;
      setTooltip(null);
    }

    function hideOnScrollOrResize() {
      hovered = null;
      focused = null;
      setTooltip(null);
    }

    document.addEventListener('pointerover', handlePointerOver);
    document.addEventListener('pointerout', handlePointerOut);
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('focusin', handleFocusIn);
    document.addEventListener('focusout', handleFocusOut);
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('click', handleClick);
    window.addEventListener('scroll', hideOnScrollOrResize, true);
    window.addEventListener('resize', hideOnScrollOrResize);
    return () => {
      document.removeEventListener('pointerover', handlePointerOver);
      document.removeEventListener('pointerout', handlePointerOut);
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('focusin', handleFocusIn);
      document.removeEventListener('focusout', handleFocusOut);
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('click', handleClick);
      window.removeEventListener('scroll', hideOnScrollOrResize, true);
      window.removeEventListener('resize', hideOnScrollOrResize);
    };
  }, []);

  if (!tooltip) return null;
  return createPortal(
    <div aria-hidden="true" className={`global-button-tooltip is-${tooltip.placement}`} style={{ left: tooltip.left, top: tooltip.top }}>
      {tooltip.label}
    </div>,
    tooltip.container,
  );
}
