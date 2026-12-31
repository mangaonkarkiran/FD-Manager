import { CurrencyPipe, DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { jsPDF } from 'jspdf';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { calculateMaturityValue, Deposit } from '../deposits/deposit.model';
import { DepositsService } from '../deposits/deposits.service';
import { DepositDataStatusComponent } from '../deposits/deposit-data-status.component';
import { DepositLoadingSkeletonComponent } from '../deposits/deposit-loading-skeleton.component';
import { PageHeaderComponent } from '../../shared/page-header/page-header.component';

interface MonthlyMaturityReport {
  key: string;
  label: string;
  deposits: Deposit[];
  maturityValue: number;
}

function dateKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

function addCalendarMonths(date: Date, months: number): Date {
  const result = new Date(date.getFullYear(), date.getMonth() + months, 1);
  const lastDay = new Date(result.getFullYear(), result.getMonth() + 1, 0).getDate();
  result.setDate(Math.min(date.getDate(), lastDay));
  return result;
}

export function groupUpcomingMaturities(
  deposits: readonly Deposit[],
  startDate: string,
  endDate: string,
): MonthlyMaturityReport[] {
  const groups = new Map<string, Deposit[]>();

  for (const deposit of deposits) {
    if (
      deposit.status !== 'Active' ||
      deposit.maturityDate < startDate ||
      deposit.maturityDate > endDate
    ) {
      continue;
    }

    const key = deposit.maturityDate.slice(0, 7);
    const group = groups.get(key) ?? [];
    group.push(deposit);
    groups.set(key, group);
  }

  return [...groups.entries()]
    .sort(([first], [second]) => first.localeCompare(second))
    .map(([key, maturities]) => {
      const [year, month] = key.split('-').map(Number);
      const depositsForMonth = maturities.sort((first, second) =>
        first.maturityDate.localeCompare(second.maturityDate),
      );

      return {
        key,
        label: new Date(year, month - 1, 1).toLocaleDateString('en-IN', {
          month: 'long',
          year: 'numeric',
        }),
        deposits: depositsForMonth,
        maturityValue: depositsForMonth.reduce(
          (total, deposit) => total + calculateMaturityValue(deposit),
          0,
        ),
      };
    });
}

@Component({
  selector: 'app-reports',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CurrencyPipe,
    DatePipe,
    RouterLink,
    MatSnackBarModule,
    DepositDataStatusComponent,
    DepositLoadingSkeletonComponent,
    PageHeaderComponent,
  ],
  templateUrl: './reports.component.html',
  styleUrl: './reports.component.scss',
})
export class ReportsComponent {
  readonly depositsService = inject(DepositsService);
  private readonly snackBar = inject(MatSnackBar);
  readonly deposits = this.depositsService.deposits;
  readonly reportStartDate = new Date();
  readonly reportEndDate = addCalendarMonths(
    new Date(
      this.reportStartDate.getFullYear(),
      this.reportStartDate.getMonth(),
      this.reportStartDate.getDate(),
    ),
    12,
  );
  readonly monthlyMaturities = computed(() =>
    groupUpcomingMaturities(
      this.deposits(),
      dateKey(this.reportStartDate),
      dateKey(this.reportEndDate),
    ),
  );
  readonly upcomingMaturityCount = computed(() =>
    this.monthlyMaturities().reduce(
      (total, month) => total + month.deposits.length,
      0,
    ),
  );
  readonly upcomingMaturityValue = computed(() =>
    this.monthlyMaturities().reduce(
      (total, month) => total + month.maturityValue,
      0,
    ),
  );

  valueAtMaturity(deposit: Deposit): number {
    return calculateMaturityValue(deposit);
  }

  downloadReport(): void {
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 15;
    const contentWidth = pageWidth - margin * 2;
    let y = 0;

    const drawFirstPageHeader = (): void => {
      doc.setFillColor(36, 66, 178);
      doc.rect(0, 0, pageWidth, 28, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(17);
      doc.setTextColor(255, 255, 255);
      doc.text('FD Manager - Portfolio Report', margin, 13);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.text(`Generated ${this.formatDate(new Date())}`, margin, 21);
      y = 37;
    };

    const drawContinuationHeader = (): void => {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(36, 66, 178);
      doc.text('FD Manager - Portfolio Report (continued)', margin, 13);
      doc.setDrawColor(233, 237, 245);
      doc.line(margin, 17, pageWidth - margin, 17);
      y = 24;
    };

    const ensureSpace = (height: number): void => {
      if (y + height > pageHeight - margin - 8) {
        doc.addPage();
        drawContinuationHeader();
      }
    };

    const writeSectionHeading = (heading: string): void => {
      ensureSpace(16);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(13);
      doc.setTextColor(36, 66, 178);
      doc.text(heading, margin, y);
      y += 5;
      doc.setDrawColor(233, 237, 245);
      doc.line(margin, y, pageWidth - margin, y);
      y += 6;
    };

    const writeEntry = (title: string, details: string[]): void => {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      const titleLines = doc.splitTextToSize(title, contentWidth);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      const detailLines = details.flatMap((detail) =>
        doc.splitTextToSize(detail, contentWidth),
      );
      const titleHeight = titleLines.length * 4.5;
      const detailHeight = detailLines.length * 4;
      ensureSpace(titleHeight + detailHeight + 5);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(23, 29, 45);
      doc.text(titleLines, margin, y);
      y += titleHeight;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(104, 113, 134);
      for (const line of detailLines) {
        doc.text(line, margin, y);
        y += 4;
      }
      doc.setDrawColor(233, 237, 245);
      doc.line(margin, y, pageWidth - margin, y);
      y += 5;
    };

    drawFirstPageHeader();
    writeSectionHeading('Portfolio overview');
    writeEntry(
      `${this.deposits().length} tracked ${this.deposits().length === 1 ? 'deposit' : 'deposits'}`,
      ['This report includes the fixed deposits currently in your FD Manager account.'],
    );

    if (this.deposits().length === 0) {
      writeEntry('No deposits to report', ['Add a fixed deposit to include it in your next report.']);
    } else {
      for (const deposit of this.deposits()) {
        writeEntry(`${deposit.institution} - ${deposit.kind}`, [
          `Principal: ${this.formatAmount(deposit.principal)} | Rate: ${deposit.annualRate}% p.a.`,
          `Started: ${this.formatDate(deposit.startDate)} | Matures: ${this.formatDate(deposit.maturityDate)}`,
          `Account: ${deposit.accountNumber} | Auto-renew: ${deposit.autoRenew ? 'Yes' : 'No'} | Status: ${deposit.status}`,
        ]);
      }
    }

    writeSectionHeading('Month-by-Month Maturity Report');
    writeEntry(
      'Next 12 months',
      [
        `Active deposits maturing from ${this.formatDate(dateKey(this.reportStartDate))} through ${this.formatDate(dateKey(this.reportEndDate))}, inclusive.`,
        `${this.upcomingMaturityCount()} ${this.upcomingMaturityCount() === 1 ? 'deposit' : 'deposits'} | Estimated maturity value: ${this.formatAmount(this.upcomingMaturityValue())}`,
      ],
    );

    if (this.monthlyMaturities().length === 0) {
      writeEntry('No maturities scheduled', [
        'There are no active fixed deposits maturing during this 12-month period.',
      ]);
    } else {
      for (const month of this.monthlyMaturities()) {
        writeSectionHeading(
          `${month.label} - ${month.deposits.length} ${month.deposits.length === 1 ? 'deposit' : 'deposits'} - ${this.formatAmount(month.maturityValue)}`,
        );
        for (const deposit of month.deposits) {
          writeEntry(`${this.formatDate(deposit.maturityDate)} - ${deposit.institution}`, [
            `${deposit.kind} | Principal: ${this.formatAmount(deposit.principal)} | Rate: ${deposit.annualRate}% p.a.`,
            `Estimated maturity value: ${this.formatAmount(this.valueAtMaturity(deposit))}`,
          ]);
        }
      }
    }

    const totalPages = doc.getNumberOfPages();
    for (let page = 1; page <= totalPages; page += 1) {
      doc.setPage(page);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(155, 163, 180);
      doc.text(`Page ${page} of ${totalPages}`, pageWidth - margin, pageHeight - 8, {
        align: 'right',
      });
    }

    doc.save(`fd-manager-report-${dateKey(new Date())}.pdf`);
    this.snackBar.open('Your PDF report is ready.', 'Dismiss', { duration: 3000 });
  }

  private formatAmount(amount: number): string {
    return `INR ${new Intl.NumberFormat('en-IN', {
      maximumFractionDigits: 0,
    }).format(amount)}`;
  }

  private formatDate(value: string | Date): string {
    let date: Date;
    if (typeof value === 'string') {
      const [year, month, day] = value.split('-').map(Number);
      date = new Date(year, month - 1, day);
    } else {
      date = value;
    }

    return date.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  }
}
