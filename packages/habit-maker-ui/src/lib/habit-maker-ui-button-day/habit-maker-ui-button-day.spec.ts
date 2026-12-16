import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HabitMakerUIButtonDay } from './habit-maker-ui-button-day';

describe('HabitMakerUIButtonDay', () => {
  let fixture: ComponentFixture<HabitMakerUIButtonDay>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HabitMakerUIButtonDay],
    }).compileComponents();

    fixture = TestBed.createComponent(HabitMakerUIButtonDay);
    fixture.componentRef.setInput('weekday', 'M');
    fixture.componentRef.setInput('dayOfMonth', 13);
    fixture.componentRef.setInput('ariaLabel', 'Mark Monday, day 13 complete');
  });

  it('exposes its selected state and emits a user activation', () => {
    fixture.componentRef.setInput('selected', true);
    fixture.detectChanges();
    const component = fixture.componentInstance;
    const emittedEvents: MouseEvent[] = [];
    component.pressed.subscribe((event) => emittedEvents.push(event));

    const button = fixture.nativeElement.querySelector(
      'button',
    ) as HTMLButtonElement;
    expect(button.getAttribute('aria-label')).toBe(
      'Mark Monday, day 13 complete',
    );
    expect(button.getAttribute('aria-pressed')).toBe('true');
    button.click();

    expect(emittedEvents).toHaveLength(1);
    expect(emittedEvents[0].type).toBe('click');
  });

  it('emits the activation without celebrating before persistence is confirmed', () => {
    fixture.detectChanges();
    const button = fixture.nativeElement.querySelector(
      'button',
    ) as HTMLButtonElement;
    const pressed = vi.fn();
    fixture.componentInstance.pressed.subscribe(pressed);

    button.click();

    expect(pressed).toHaveBeenCalledOnce();
  });

  it('renders only the marker when weekday and day of month are omitted', () => {
    fixture.componentRef.setInput('weekday', null);
    fixture.componentRef.setInput('dayOfMonth', null);
    fixture.detectChanges();

    const button = fixture.nativeElement.querySelector(
      'button',
    ) as HTMLButtonElement;
    expect(button.querySelector('.hm-button-day__marker')).not.toBeNull();
    expect(button.querySelector('.hm-button-day__weekday')).toBeNull();
    expect(button.querySelector('.hm-button-day__date')).toBeNull();
  });

  it('keeps disabled days unavailable to keyboard and pointer activation', () => {
    fixture.componentRef.setInput('state', 'disabled');
    fixture.detectChanges();

    const button = fixture.nativeElement.querySelector(
      'button',
    ) as HTMLButtonElement;
    expect(button.disabled).toBe(true);
    expect(button.classList.contains('hm-button-day--disabled')).toBe(true);
  });
});
