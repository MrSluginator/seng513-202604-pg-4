import { Sort } from '../../../models/filters.schema';
import {
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { Router } from '@angular/router';
import { EventGrid } from '../../components/event-grid/event-grid';
import { FilterService } from '../../services/filter-service';
import { FilterButton } from '../../molecules/filter-button/filter-button';
import { Widget } from '../../atoms/widget/widget';
import { EventService } from '../../services/event-service';
import { Divider } from '../../atoms/divider/divider';
import {
  MenuButton,
  MenuOption,
} from '../../molecules/menu-button/menu-button';
import { SORT_OPTIONS } from '../../../models/filters.schema';
import { NavbarService } from '../../services/navbar-service';
import {
  SearchResult,
  SearchBar,
  SearchFn,
  SearchResultTemplate,
} from '../../molecules/search-bar/search-bar';
import { Footer } from '../../components/footer/footer';
import { AllCategories } from '../../molecules/category/all-categories';
import { Event } from '../../../models/event.schema';
import { SavedEventService } from '../../services/saved-event-service';
import { scoreEventRelevance } from '../../../utils/search-score';

@Component({
  imports: [
    EventGrid,
    FilterButton,
    Widget,
    Divider,
    MenuButton,
    SearchBar,
    Footer,
    AllCategories,
    SearchResultTemplate,
  ],
  selector: 'f-landing',
  styleUrl: './landing.css',
  templateUrl: './landing.html',
})
export class Landing {
  private readonly filterSvc = inject(FilterService);
  private readonly eventApi = inject(EventService);
  private readonly savedEventApi = inject(SavedEventService);
  private readonly navbarSvc = inject(NavbarService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  private readonly desktopQuery = window.matchMedia('(min-width: 768px)');
  private readonly isDesktop = signal(this.desktopQuery.matches);

  private readonly _featured = this.eventApi.getFeatured();
  private readonly _feed = this.eventApi.listEvents(this.filterSvc.filters);

  protected readonly featured = computed(() => {
    const items =
      this._featured.value().items.map((event) => ({
        ...event,
        is_saved: this.savedEventApi.isSaved(event.id),
      })) || [];
    return this.isDesktop() ? items : items.slice(0, 5);
  });
  protected readonly feed = computed(
    () =>
      this._feed.value().items.map((event) => ({
        ...event,
        is_saved: this.savedEventApi.isSaved(event.id),
      })) || []
  );

  private readonly feedSection =
    viewChild.required<ElementRef<HTMLElement>>('feedSection');

  protected readonly sortOptions: MenuOption[] = SORT_OPTIONS;

  protected readonly search: SearchFn<Event> = async (query) => {
    const response = await this.eventApi.fetchEvents({
      ...this.filterSvc.filters(),
      query,
    });
    return response.items
      .sort(
        (a, b) => scoreEventRelevance(b, query) - scoreEventRelevance(a, query)
      )
      .map((event) => ({ label: event.title, value: event }));
  };

  constructor() {
    const onMediaChange = (event: MediaQueryListEvent) => {
      this.isDesktop.set(event.matches);
    };
    this.desktopQuery.addEventListener('change', onMediaChange);
    this.destroyRef.onDestroy(() => {
      this.desktopQuery.removeEventListener('change', onMediaChange);
    });

    this.navbarSvc.setSearch<Event>({
      placeholder: 'Search events...',
      search: this.search,
      onSelect: (event) => this.selectEvent(event),
    });
  }

  protected onSortSelected(value: string): void {
    this.filterSvc.patch({ sort: value as Sort });
  }

  protected selectEvent(result: SearchResult<Event>): void {
    this.router.navigate(['/event', result.value.id]);
  }

  protected onSearchSubmitted(query: string): void {
    const trimmed = query.trim();
    if (!trimmed) return;
    this.router.navigate(['/search'], { queryParams: { q: trimmed } });
  }

  private scrollToFeed(): void {
    this.feedSection().nativeElement.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  }
}
