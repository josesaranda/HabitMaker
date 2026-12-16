import confetti from '@hiseb/confetti';
import { ConfettiService } from './confetti.service';

vi.mock('@hiseb/confetti', () => ({ default: vi.fn() }));

describe('ConfettiService', () => {
  let service: ConfettiService;
  let matchMedia: ReturnType<typeof vi.fn>;
  let originalMatchMediaDescriptor: PropertyDescriptor | undefined;

  beforeEach(() => {
    vi.useFakeTimers();
    service = new ConfettiService();
    matchMedia = vi.fn().mockReturnValue({ matches: false });
    originalMatchMediaDescriptor = Object.getOwnPropertyDescriptor(
      window,
      'matchMedia',
    );
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: matchMedia,
    });
    vi.mocked(confetti).mockClear();
  });

  afterEach(() => {
    vi.useRealTimers();
    if (originalMatchMediaDescriptor) {
      Object.defineProperty(window, 'matchMedia', originalMatchMediaDescriptor);
    } else {
      Reflect.deleteProperty(window, 'matchMedia');
    }
  });

  it('does not launch confetti when reduced motion is enabled', () => {
    matchMedia.mockReturnValue({ matches: true });

    service.launch();
    vi.runAllTimers();

    expect(matchMedia).toHaveBeenCalledWith('(prefers-reduced-motion: reduce)');
    expect(confetti).not.toHaveBeenCalled();
  });

  it('launches confetti when reduced motion is not enabled', () => {
    service.launch();
    vi.runAllTimers();

    expect(confetti).toHaveBeenCalledTimes(7);
  });
});
