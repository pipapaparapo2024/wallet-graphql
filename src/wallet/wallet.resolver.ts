import { Args, Float, Int, Mutation, Query, Resolver } from '@nestjs/graphql';
import { WalletTransaction, WalletUser } from './graphql.types.js';
import { WalletService } from './wallet.service.js';

@Resolver(() => WalletUser)
export class WalletResolver {
  constructor(private readonly walletService: WalletService) {}

  @Query(() => WalletUser, { nullable: true })
  user(
    @Args('name', { type: () => String }) name: string,
  ): Promise<WalletUser | null> {
    return this.walletService.getUser(name);
  }

  @Mutation(() => WalletTransaction)
  deposit(
    @Args('accountId', { type: () => Int }) accountId: number,
    @Args('amount', { type: () => Float }) amount: number,
    @Args('idempotencyKey', { type: () => String, nullable: true })
    idempotencyKey?: string,
  ): Promise<WalletTransaction> {
    return this.walletService.deposit(accountId, amount, idempotencyKey);
  }

  @Mutation(() => WalletTransaction)
  withdraw(
    @Args('accountId', { type: () => Int }) accountId: number,
    @Args('amount', { type: () => Float }) amount: number,
    @Args('idempotencyKey', { type: () => String, nullable: true })
    idempotencyKey?: string,
  ): Promise<WalletTransaction> {
    return this.walletService.withdraw(accountId, amount, idempotencyKey);
  }

  @Mutation(() => WalletTransaction)
  transfer(
    @Args('accountFromId', { type: () => Int }) accountFromId: number,
    @Args('accountToId', { type: () => Int }) accountToId: number,
    @Args('amount', { type: () => Float }) amount: number,
    @Args('idempotencyKey', { type: () => String, nullable: true })
    idempotencyKey?: string,
  ): Promise<WalletTransaction> {
    return this.walletService.transfer(
      accountFromId,
      accountToId,
      amount,
      idempotencyKey,
    );
  }
}
