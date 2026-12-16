import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HabitMakerUICalendar } from './habit-maker-ui-calendar';

describe('HabitMakerUICalendar', () => {
  let fixture: ComponentFixture<HabitMakerUICalendar>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HabitMakerUICalendar],
    }).compileComponents();

    fixture = TestBed.createComponent(HabitMakerUICalendar);
    fixture.componentRef.setInput('month', '2020-03-01');
  });

  it('localizes dates, weekdays, and navigation labels in Spanish', () => {
    fixture.componentRef.setInput('locale', 'es-ES');
    fixture.componentRef.setInput('localeDays', [
      'L',
      'M',
      'X',
      'J',
      'V',
      'S',
      'D',
    ]);
    fixture.componentRef.setInput('previousLabel', 'Mostrar el mes anterior');
    fixture.componentRef.setInput('nextLabel', 'Mostrar el mes siguiente');
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const formattedDate = new Intl.DateTimeFormat('es-ES', {
      dateStyle: 'full',
    }).format(new Date(2020, 2, 2));
    const dayButton = [
      ...compiled.querySelectorAll<HTMLButtonElement>('hm-button-day button'),
    ].find(
      (button) =>
        button.getAttribute('aria-label') ===
        `Marcar como completado el ${formattedDate}`,
    );

    expect(
      compiled.querySelector('.hm-calendar__title')?.textContent,
    ).toContain('marzo');
    expect(
      [...compiled.querySelectorAll('.hm-calendar__weekday')]
        .map((weekday) => weekday.textContent)
        .join(''),
    ).toBe('LMXJVSD');
    expect(dayButton).toBeDefined();
    expect(
      compiled.querySelector('[aria-label="Mostrar el mes anterior"]'),
    ).not.toBeNull();
    expect(
      compiled.querySelector('[aria-label="Mostrar el mes siguiente"]'),
    ).not.toBeNull();
    expect(
      compiled.querySelector(
        'hm-button-day button[aria-label*="mes anterior"]',
      ),
    ).not.toBeNull();
  });

  it('keeps full English date labels when using an English locale', () => {
    fixture.componentRef.setInput('locale', 'en-US');
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const formattedDate = new Intl.DateTimeFormat('en-US', {
      dateStyle: 'full',
    }).format(new Date(2020, 2, 2));

    expect(
      compiled.querySelector(
        `[aria-label="Mark ${formattedDate} as complete"]`,
      ),
    ).not.toBeNull();
  });
});
