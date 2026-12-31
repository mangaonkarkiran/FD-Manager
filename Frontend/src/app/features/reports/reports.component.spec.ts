import { Deposit } from '../deposits/deposit.model';
import { groupUpcomingMaturities } from './reports.component';

function makeDeposit(
  id: string,
  maturityDate: string,
  status: Deposit['status'] = 'Active',
): Deposit {
  return {
    id,
    institution: 'Example Bank',
    customerName: 'Test User',
    kind: 'Fixed deposit',
    principal: 10000,
    annualRate: 7,
    startDate: '2026-01-01',
    maturityDate,
    accountNumber: '123456',
    hasNominee: false,
    nomineeName: null,
    autoRenew: false,
    status,
  };
}

describe('groupUpcomingMaturities', () => {
  it('groups active deposits within the inclusive 12-month date window', () => {
    const groups = groupUpcomingMaturities(
      [
        makeDeposit('today', '2026-12-31'),
        makeDeposit('january', '2027-01-15'),
        makeDeposit('last-day', '2027-12-31'),
        makeDeposit('before', '2026-12-30'),
        makeDeposit('after', '2028-01-01'),
        makeDeposit('matured', '2027-02-01', 'Matured'),
      ],
      '2026-12-31',
      '2027-12-31',
    );

    expect(groups.map((group) => group.key)).toEqual([
      '2026-12',
      '2027-01',
      '2027-12',
    ]);
    expect(groups.flatMap((group) => group.deposits.map((deposit) => deposit.id)))
      .toEqual(['today', 'january', 'last-day']);
  });
});
