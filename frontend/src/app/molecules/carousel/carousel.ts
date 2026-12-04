import {
  afterRenderEffect,
  Component,
  computed,
  contentChild,
  DestroyRef,
  ElementRef,
  inject,
  input,
  signal,
  TemplateRef,
  viewChild,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { Button } from '../../atoms/button/button';
import { clamp } from '../../../utils/math';

interface RenderedSlide<T> {
  key: string;
  item: T;
  realIndex: number;
  isClone: boolean;
}

@Component({
  selector: 'f-carousel',
  imports: [Button, NgTemplateOutlet],
  templateUrl: './carousel.html',
  styleUrl: './carousel.css',
})
export class Carousel<T> {
  private readonly destroyRef = inject(DestroyRef);

  items = input.required<T[]>();
  getKey = input<(item: T, index: number) => unknown>((_, i) => i);
  overlay = input(true);
  label = input<string>();
  itemLabel = input('item');
  showControls = input(true);
  loop = input(false);

  /** Slide template: <ng-template let-item let-i="index">...</ng-template> */
  protected template = contentChild.required(TemplateRef);

  private track = viewChild<ElementRef<HTMLElement>>('track');

  protected index = signal(0);
  private domTarget: number | null = null;
  private settleTimer: ReturnType<typeof setTimeout> | null = null;
  private lastLoopLen = 0;

  protected isLooping = computed(() => this.loop() && this.items().length > 1);

  protected renderedSlides = computed<RenderedSlide<T>[]>(() => {
    const list = this.items();
    const keyFn = this.getKey();
    const real: RenderedSlide<T>[] = list.map((item, i) => ({
      key: `item-${String(keyFn(item, i))}`,
      item,
      realIndex: i,
      isClone: false,
    }));

    if (!this.isLooping()) return real;

    const lastIdx = list.length - 1;
    const leadingClone: RenderedSlide<T> = {
      key: `clone-start-${String(keyFn(list[lastIdx], lastIdx))}`,
      item: list[lastIdx],
      realIndex: lastIdx,
      isClone: true,
    };
    const trailingClone: RenderedSlide<T> = {
      key: `clone-end-${String(keyFn(list[0], 0))}`,
      item: list[0],
      realIndex: 0,
      isClone: true,
    };
    return [leadingClone, ...real, trailingClone];
  });

  protected isFirst = computed(() => this.index() === 0);
  protected isLast = computed(() => this.index() === this.items().length - 1);
  protected prevDisabled = computed(
    () => this.items().length <= 1 || (!this.isLooping() && this.isFirst())
  );
  protected nextDisabled = computed(
    () => this.items().length <= 1 || (!this.isLooping() && this.isLast())
  );

  constructor() {
    afterRenderEffect(() => {
      const looping = this.isLooping();
      const len = this.items().length;
      const el = this.track()?.nativeElement;

      if (!looping || !el) {
        this.lastLoopLen = 0;
        return;
      }

      if (len !== this.lastLoopLen) {
        this.lastLoopLen = len;
        this.index.set(0);
        this.domTarget = null;
        this.jumpToDomIndex(1);
      }
    });

    this.destroyRef.onDestroy(() => {
      if (this.settleTimer !== null) {
        clearTimeout(this.settleTimer);
      }
    });
  }

  private centerScrollLeft(el: HTMLElement, slide: HTMLElement): number {
    return slide.offsetLeft + slide.offsetWidth / 2 - el.clientWidth / 2;
  }

  private jumpToDomIndex(domIdx: number): void {
    const el = this.track()?.nativeElement;
    const slide = el?.children[domIdx] as HTMLElement | undefined;
    if (!el || !slide) return;
    el.style.scrollSnapType = 'none';
    el.scrollLeft = this.centerScrollLeft(el, slide);
    void el.offsetHeight;
    el.style.scrollSnapType = '';
  }

  private scrollToDomIndex(domIdx: number): void {
    const el = this.track()?.nativeElement;
    const slide = el?.children[domIdx] as HTMLElement | undefined;
    if (!el || !slide) return;
    this.domTarget = domIdx;
    el.scrollTo({
      left: this.centerScrollLeft(el, slide),
      behavior: 'smooth',
    });
  }

  protected goTo(realIndex: number): void {
    const len = this.items().length;
    if (len === 0) return;
    const clamped = clamp(0, len - 1, realIndex);
    const domIdx = this.isLooping() ? clamped + 1 : clamped;
    this.scrollToDomIndex(domIdx);
  }

  protected step(delta: number): void {
    const len = this.items().length;
    if (len === 0) return;

    if (!this.isLooping()) {
      const current = this.domTarget ?? this.index();
      this.scrollToDomIndex(clamp(0, len - 1, current + delta));
      return;
    }

    // If we are currently on or heading to a clone, snap to its real counterpart first
    // so rapid clicks keep moving smoothly in the same direction.
    let currentDom = this.domTarget ?? this.index() + 1;
    if (currentDom === 0) {
      this.jumpToDomIndex(len);
      currentDom = len;
    } else if (currentDom === len + 1) {
      this.jumpToDomIndex(1);
      currentDom = 1;
    }

    const nextDom = clamp(0, len + 1, currentDom + delta);
    this.scrollToDomIndex(nextDom);
  }

  private closestDomIndex(el: HTMLElement): number {
    const center = el.scrollLeft + el.clientWidth / 2;
    let closest = 0;
    let minDist = Infinity;
    Array.from(el.children).forEach((child, i) => {
      const c = child as HTMLElement;
      const dist = Math.abs(c.offsetLeft + c.offsetWidth / 2 - center);
      if (dist < minDist) {
        minDist = dist;
        closest = i;
      }
    });
    return closest;
  }

  private settleLoopPosition(): void {
    if (this.settleTimer !== null) {
      clearTimeout(this.settleTimer);
      this.settleTimer = null;
    }
    if (!this.isLooping()) return;
    const el = this.track()?.nativeElement;
    if (!el) return;

    const len = this.items().length;
    const closest = this.closestDomIndex(el);
    if (closest === 0) {
      this.domTarget = null;
      this.jumpToDomIndex(len);
      this.index.set(len - 1);
    } else if (closest === len + 1) {
      this.domTarget = null;
      this.jumpToDomIndex(1);
      this.index.set(0);
    }
  }

  protected onScroll(event: Event): void {
    const el = event.currentTarget as HTMLElement;
    const slides = this.renderedSlides();
    if (slides.length === 0) return;

    const closest = this.closestDomIndex(el);
    const slide = slides[closest];
    if (slide) {
      this.index.set(slide.realIndex);
    }
    if (closest === this.domTarget) {
      this.domTarget = null;
    }

    if (this.isLooping()) {
      if (this.settleTimer !== null) {
        clearTimeout(this.settleTimer);
      }
      this.settleTimer = setTimeout(() => this.settleLoopPosition(), 120);
    }
  }

  protected onScrollEnd(): void {
    this.settleLoopPosition();
  }

  protected cancelTarget(): void {
    this.domTarget = null;
  }
}
