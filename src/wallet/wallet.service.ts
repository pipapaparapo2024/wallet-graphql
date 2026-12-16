import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  MonthlyStat,
  WalletAccount,
  WalletTransaction,
  WalletUser,
} from './graphql.types.js';

type MovementSpec = {
  accountFromId: number | null;
  accountToId: number | null;
  amount: number;
  idempotencyKey?: string;
};

type TransactionRow = {
  id: number;
  accountFromId: number | null;
  accountToId: number | null;
  amount: Prisma.Decimal;
  status: string;
  createdAt: Date;
};

type TransactionSummary = Pick<
  TransactionRow,
  'id' | 'accountFromId' | 'accountToId' | 'amount' | 'status' | 'createdAt'
>;

type StatAccumulator = {
  month: string;
  currency: string;
  incomeCents: bigint;
  expenseCents: bigint;
  count: number;
};

function amountToCents(value: number): bigint {
  if (!Number.isFinite(value) || value <= 0) {
    throw new BadRequestException('Amount must be a positive finite number');
  }

  const scaled = value * 100;
  const rounded = Math.round(scaled);
  if (!Number.isSafeInteger(rounded) || Math.abs(scaled - rounded) > 0.000001) {
    throw new BadRequestException(
      'Amount must have at most two decimal places',
    );
  }

  return BigInt(rounded);
}

function decimalToCents(value: Prisma.Decimal): bigint {
  const fixed = value.toFixed(2);
  const [whole = '0', fraction = '00'] = fixed.split('.');
  return BigInt(whole) * 100n + BigInt(fraction.padEnd(2, '0').slice(0, 2));
}

function centsToDecimal(cents: bigint): Prisma.Decimal {
  const whole = cents / 100n;
  const fraction = (cents % 100n).toString().padStart(2, '0');
  return new Prisma.Decimal(whole.toString() + '.' + fraction);
}

function centsToNumber(cents: bigint): number {
  return Number(cents) / 100;
}

function transactionAmountToNumber(value: Prisma.Decimal): number {
  return Number(value.toFixed(2));
}

function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 'P2002'
  );
}

@Injectable()
export class WalletService {
  constructor(private readonly prisma: PrismaService) {}

  async getUser(name: string): Promise<WalletUser | null> {
    const user = await this.prisma.user.findUnique({
      where: { name },
      include: {
        accounts: {
          include: {
            incoming: true,
            outgoing: {
              include: {
                children: {
                  select: { status: true },
                },
              },
            },
          },
        },
      },
    });

    if (!user) {
      return null;
    }

    const ownAccountIds = new Set(user.accounts.map((account) => account.id));
    const transactionById = new Map<number, TransactionSummary>();
    const accounts: WalletAccount[] = user.accounts.map((account) => {
      for (const transaction of [...account.incoming, ...account.outgoing]) {
        transactionById.set(transaction.id, transaction);
      }

      const completedIncoming = account.incoming
        .filter((transaction) => transaction.status === 'COMPLETED')
        .reduce(
          (sum, transaction) => sum + decimalToCents(transaction.amount),
          0n,
        );
      const completedOutgoing = account.outgoing
        .filter((transaction) => transaction.status === 'COMPLETED')
        .reduce(
          (sum, transaction) => sum + decimalToCents(transaction.amount),
          0n,
        );
      const heldOutgoing = account.outgoing
        .filter(
          (transaction) =>
            transaction.status === 'HELD' &&
            !transaction.children.some(
              (child) =>
                child.status === 'COMPLETED' || child.status === 'FAILED',
            ),
        )
        .reduce(
          (sum, transaction) => sum + decimalToCents(transaction.amount),
          0n,
        );
      const balanceCents = completedIncoming - completedOutgoing;

      return {
        id: account.id,
        currency: account.currency.trim(),
        balance: centsToNumber(balanceCents),
        available: centsToNumber(balanceCents - heldOutgoing),
        transactions: [...account.incoming, ...account.outgoing]
          .sort(
            (left, right) =>
              right.createdAt.getTime() - left.createdAt.getTime() ||
              right.id - left.id,
          )
          .map((transaction) => this.toGraphqlTransaction(transaction)),
      };
    });

    return {
      name: user.name,
      accounts,
      monthlyStats: this.calculateMonthlyStats(
        [...transactionById.values()],
        ownAccountIds,
        new Map(
          user.accounts.map((account) => [account.id, account.currency.trim()]),
        ),
      ),
    };
  }

  deposit(
    accountId: number,
    amount: number,
    idempotencyKey?: string,
  ): Promise<WalletTransaction> {
    return this.createMovement({
      accountFromId: null,
      accountToId: accountId,
      amount,
      ...(idempotencyKey === undefined ? {} : { idempotencyKey }),
    });
  }

  withdraw(
    accountId: number,
    amount: number,
    idempotencyKey?: string,
  ): Promise<WalletTransaction> {
    return this.createMovement({
      accountFromId: accountId,
      accountToId: null,
      amount,
      ...(idempotencyKey === undefined ? {} : { idempotencyKey }),
    });
  }

  transfer(
    accountFromId: number,
    accountToId: number,
    amount: number,
    idempotencyKey?: string,
  ): Promise<WalletTransaction> {
    return this.createMovement({
      accountFromId,
      accountToId,
      amount,
      ...(idempotencyKey === undefined ? {} : { idempotencyKey }),
    });
  }

  private async createMovement(spec: MovementSpec): Promise<WalletTransaction> {
    const amountCents = amountToCents(spec.amount);
    if (spec.accountFromId === null && spec.accountToId === null) {
      throw new BadRequestException(
        'A movement must reference at least one account',
      );
    }
    if (
      spec.accountFromId !== null &&
      spec.accountFromId === spec.accountToId
    ) {
      throw new BadRequestException(
        'Source and destination accounts must be different',
      );
    }
    this.validateIdempotencyKey(spec.idempotencyKey);

    const accountIds = [spec.accountFromId, spec.accountToId].filter(
      (id): id is number => id !== null,
    );

    try {
      const transaction = await this.prisma.$transaction(async (tx) => {
        const duplicate = await this.findDuplicate(tx, spec, amountCents);
        if (duplicate) {
          return duplicate;
        }

        await this.lockAccounts(tx, accountIds);

        const retryDuplicate = await this.findDuplicate(tx, spec, amountCents);
        if (retryDuplicate) {
          return retryDuplicate;
        }

        const accounts = await tx.account.findMany({
          where: { id: { in: accountIds } },
          select: { id: true, currency: true },
        });
        if (accounts.length !== accountIds.length) {
          throw new NotFoundException('Account not found');
        }

        const accountsById = new Map(
          accounts.map((account) => [account.id, account]),
        );
        const source =
          spec.accountFromId === null
            ? null
            : accountsById.get(spec.accountFromId);
        const destination =
          spec.accountToId === null ? null : accountsById.get(spec.accountToId);

        if (
          source &&
          destination &&
          source.currency.trim() !== destination.currency.trim()
        ) {
          throw new BadRequestException(
            'Transfers require matching account currencies',
          );
        }

        if (source) {
          const availableCents = await this.getAvailableCents(tx, source.id);
          if (availableCents < amountCents) {
            throw new BadRequestException('Insufficient available funds');
          }
        }

        return tx.transaction.create({
          data: {
            accountFromId: spec.accountFromId,
            accountToId: spec.accountToId,
            amount: centsToDecimal(amountCents),
            status: 'COMPLETED',
            ...(spec.idempotencyKey === undefined
              ? {}
              : { idempotencyKey: spec.idempotencyKey }),
          },
        });
      });

      return this.toGraphqlTransaction(transaction);
    } catch (error: unknown) {
      if (spec.idempotencyKey && isUniqueViolation(error)) {
        const duplicate = await this.prisma.transaction.findUnique({
          where: { idempotencyKey: spec.idempotencyKey },
        });
        if (duplicate) {
          this.assertSameRequest(duplicate, spec, amountCents);
          return this.toGraphqlTransaction(duplicate);
        }
      }
      throw error;
    }
  }

  private async lockAccounts(
    tx: Prisma.TransactionClient,
    accountIds: number[],
  ): Promise<void> {
    for (const accountId of [...new Set(accountIds)].sort(
      (left, right) => left - right,
    )) {
      const rows = await tx.$queryRawUnsafe<Array<{ id: number }>>(
        'SELECT id FROM accounts WHERE id = $1 FOR UPDATE',
        accountId,
      );
      if (rows.length === 0) {
        throw new NotFoundException('Account not found');
      }
    }
  }

  private async getAvailableCents(
    tx: Prisma.TransactionClient,
    accountId: number,
  ): Promise<bigint> {
    const transactions = await tx.transaction.findMany({
      where: {
        OR: [{ accountFromId: accountId }, { accountToId: accountId }],
        status: { in: ['COMPLETED', 'HELD'] },
      },
      select: {
        accountFromId: true,
        accountToId: true,
        amount: true,
        status: true,
        children: {
          select: { status: true },
        },
      },
    });

    let balanceCents = 0n;
    let heldOutgoingCents = 0n;
    for (const transaction of transactions) {
      const amountCents = decimalToCents(transaction.amount);
      if (transaction.status === 'COMPLETED') {
        if (transaction.accountToId === accountId) {
          balanceCents += amountCents;
        }
        if (transaction.accountFromId === accountId) {
          balanceCents -= amountCents;
        }
      } else if (
        transaction.status === 'HELD' &&
        transaction.accountFromId === accountId &&
        !transaction.children.some(
          (child) => child.status === 'COMPLETED' || child.status === 'FAILED',
        )
      ) {
        heldOutgoingCents += amountCents;
      }
    }

    return balanceCents - heldOutgoingCents;
  }

  private async findDuplicate(
    tx: Prisma.TransactionClient,
    spec: MovementSpec,
    amountCents: bigint,
  ) {
    if (!spec.idempotencyKey) {
      return null;
    }

    const existing = await tx.transaction.findUnique({
      where: { idempotencyKey: spec.idempotencyKey },
    });
    if (existing) {
      this.assertSameRequest(existing, spec, amountCents);
    }
    return existing;
  }

  private assertSameRequest(
    existing: TransactionRow,
    spec: MovementSpec,
    amountCents: bigint,
  ): void {
    if (
      existing.accountFromId !== spec.accountFromId ||
      existing.accountToId !== spec.accountToId ||
      decimalToCents(existing.amount) !== amountCents
    ) {
      throw new ConflictException(
        'Idempotency key was already used for a different request',
      );
    }
  }

  private validateIdempotencyKey(key: string | undefined): void {
    if (key !== undefined && (key.trim().length === 0 || key.length > 128)) {
      throw new BadRequestException(
        'Idempotency key must be 1 to 128 characters',
      );
    }
  }

  private calculateMonthlyStats(
    transactions: TransactionSummary[],
    ownAccountIds: Set<number>,
    currencyByAccount: Map<number, string>,
  ): MonthlyStat[] {
    const stats = new Map<string, StatAccumulator>();
    const rows = transactions
      .filter((transaction) => transaction.status === 'COMPLETED')
      .sort(
        (left, right) => left.createdAt.getTime() - right.createdAt.getTime(),
      );

    for (const transaction of rows) {
      const sourceIsOwn =
        transaction.accountFromId !== null &&
        ownAccountIds.has(transaction.accountFromId);
      const destinationIsOwn =
        transaction.accountToId !== null &&
        ownAccountIds.has(transaction.accountToId);
      if (sourceIsOwn && destinationIsOwn) {
        continue;
      }

      const accountId = destinationIsOwn
        ? transaction.accountToId
        : transaction.accountFromId;
      if (accountId === null) {
        continue;
      }

      const currency = currencyByAccount.get(accountId);
      if (!currency) {
        continue;
      }
      const month = transaction.createdAt.toISOString().slice(0, 7);
      const key = month + ':' + currency;
      const accumulator = stats.get(key) ?? {
        month,
        currency,
        incomeCents: 0n,
        expenseCents: 0n,
        count: 0,
      };
      const amountCents = decimalToCents(transaction.amount);

      if (destinationIsOwn) {
        accumulator.incomeCents += amountCents;
      } else {
        accumulator.expenseCents += amountCents;
      }
      accumulator.count += 1;
      stats.set(key, accumulator);
    }

    return [...stats.values()]
      .sort(
        (left, right) =>
          left.month.localeCompare(right.month) ||
          left.currency.localeCompare(right.currency),
      )
      .map((stat) => ({
        month: stat.month,
        currency: stat.currency,
        income: centsToNumber(stat.incomeCents),
        expense: centsToNumber(stat.expenseCents),
        count: stat.count,
      }));
  }

  private toGraphqlTransaction(transaction: TransactionRow): WalletTransaction {
    return {
      id: transaction.id,
      amount: transactionAmountToNumber(transaction.amount),
      status: transaction.status,
      createdAt: transaction.createdAt,
      accountFromId: transaction.accountFromId,
      accountToId: transaction.accountToId,
    };
  }
}
