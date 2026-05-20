import { describe, it, expect, beforeEach } from 'vitest';
import { TestBed, fakeAsync, tick } from '@angular/core/testing';
import { Meta, Title } from '@angular/platform-browser';
import { Router } from '@angular/router';
import { of } from 'rxjs';
import { MetaService } from './meta.service';

describe('MetaService', () => {
  let service: MetaService;
  let meta: Meta;
  let title: Title;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        MetaService,
        {
          provide: Router,
          useValue: {
            url: '/',
            events: of({}),
          },
        },
      ],
    });

    service = TestBed.inject(MetaService);
    meta = TestBed.inject(Meta);
    title = TestBed.inject(Title);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should set document title for home route', () => {
    service.setMeta({
      title: 'CineVerse — Home',
      description: 'Discover the best movies, series, anime, and cartoons all in one place.',
    });
    expect(title.getTitle()).toBe('CineVerse — Home');
  });

  it('should set meta description', () => {
    service.setMeta({
      title: 'CineVerse — Movies',
      description: 'Explore popular movies, new releases, and timeless classics.',
    });
    const descriptionTag = meta.getTag('name="description"');
    expect(descriptionTag?.content).toBe(
      'Explore popular movies, new releases, and timeless classics.',
    );
  });

  it('should set Open Graph tags', () => {
    service.setMeta({
      title: 'CineVerse — Series',
      description: 'Discover trending TV series and binge-worthy shows.',
      image: 'https://cineverse.app/custom-image.jpg',
      url: 'https://cineverse.app/series',
    });

    expect(meta.getTag('property="og:title"')?.content).toBe('CineVerse — Series');
    expect(meta.getTag('property="og:description"')?.content).toBe(
      'Discover trending TV series and binge-worthy shows.',
    );
    expect(meta.getTag('property="og:image"')?.content).toBe(
      'https://cineverse.app/custom-image.jpg',
    );
    expect(meta.getTag('property="og:url"')?.content).toBe('https://cineverse.app/series');
    expect(meta.getTag('property="og:type"')?.content).toBe('website');
  });

  it('should set Twitter Card tags', () => {
    service.setMeta({
      title: 'CineVerse — Anime',
      description: 'Find the best anime series and movies for every taste.',
    });

    expect(meta.getTag('name="twitter:card"')?.content).toBe('summary_large_image');
    expect(meta.getTag('name="twitter:title"')?.content).toBe('CineVerse — Anime');
    expect(meta.getTag('name="twitter:description"')?.content).toBe(
      'Find the best anime series and movies for every taste.',
    );
  });

  it('should use default image when none provided', () => {
    service.setMeta({
      title: 'CineVerse — News',
      description: 'Latest entertainment news.',
    });

    expect(meta.getTag('property="og:image"')?.content).toBe(
      'https://cineverse.app/assets/img/hero.jpg',
    );
    expect(meta.getTag('name="twitter:image"')?.content).toBe(
      'https://cineverse.app/assets/img/hero.jpg',
    );
  });

  it('should update existing tags on subsequent calls', () => {
    service.setMeta({
      title: 'CineVerse — Movies',
      description: 'Movies description',
    });
    expect(title.getTitle()).toBe('CineVerse — Movies');

    service.setMeta({
      title: 'CineVerse — Series',
      description: 'Series description',
    });
    expect(title.getTitle()).toBe('CineVerse — Series');
    expect(meta.getTag('name="description"')?.content).toBe('Series description');
  });

  it('should set dynamic meta with partial config', () => {
    service.setDynamicMeta({
      title: 'CineVerse — The Matrix',
      description: 'A computer hacker learns about the true nature of reality.',
      image: 'https://image.tmdb.org/matrix.jpg',
    });

    expect(title.getTitle()).toBe('CineVerse — The Matrix');
    expect(meta.getTag('property="og:image"')?.content).toBe('https://image.tmdb.org/matrix.jpg');
  });
});
