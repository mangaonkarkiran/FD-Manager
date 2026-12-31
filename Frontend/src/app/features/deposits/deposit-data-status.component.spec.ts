import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DepositsService } from './deposits.service';
import { DepositDataStatusComponent } from './deposit-data-status.component';

describe('DepositDataStatusComponent', () => {
  let fixture: ComponentFixture<DepositDataStatusComponent>;
  let depositsService: {
    loading: ReturnType<typeof signal<boolean>>;
    loaded: ReturnType<typeof signal<boolean>>;
    error: ReturnType<typeof signal<string | null>>;
    load: jasmine.Spy;
  };

  beforeEach(() => {
    depositsService = {
      loading: signal(false),
      loaded: signal(false),
      error: signal(null),
      load: jasmine.createSpy('load').and.resolveTo(),
    };

    TestBed.configureTestingModule({
      imports: [DepositDataStatusComponent],
      providers: [{ provide: DepositsService, useValue: depositsService }],
    });

    fixture = TestBed.createComponent(DepositDataStatusComponent);
  });

  it('reloads deposits when the service was reset and has no load in progress', () => {
    fixture.detectChanges();

    expect(depositsService.load).toHaveBeenCalledTimes(1);
  });

  it('does not start another load when data is already loading', () => {
    depositsService.loading.set(true);

    fixture.detectChanges();

    expect(depositsService.load).not.toHaveBeenCalled();
  });
});
