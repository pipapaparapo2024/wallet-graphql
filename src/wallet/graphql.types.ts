import {
  Field,
  Float,
  GraphQLISODateTime,
  Int,
  ObjectType,
} from '@nestjs/graphql';

@ObjectType()
export class WalletTransaction {
  @Field(() => Int)
  id!: number;

  @Field(() => Float)
  amount!: number;

  @Field(() => String)
  status!: string;

  @Field(() => GraphQLISODateTime)
  createdAt!: Date;

  @Field(() => Int, { nullable: true })
  accountFromId!: number | null;

  @Field(() => Int, { nullable: true })
  accountToId!: number | null;
}

@ObjectType()
export class WalletAccount {
  @Field(() => Int)
  id!: number;

  @Field(() => String)
  currency!: string;

  @Field(() => Float)
  balance!: number;

  @Field(() => Float)
  available!: number;

  @Field(() => [WalletTransaction])
  transactions!: WalletTransaction[];
}

@ObjectType()
export class MonthlyStat {
  @Field(() => String)
  month!: string;

  @Field(() => String)
  currency!: string;

  @Field(() => Float)
  income!: number;

  @Field(() => Float)
  expense!: number;

  @Field(() => Int)
  count!: number;
}

@ObjectType()
export class WalletUser {
  @Field(() => String)
  name!: string;

  @Field(() => [WalletAccount])
  accounts!: WalletAccount[];

  @Field(() => [MonthlyStat])
  monthlyStats!: MonthlyStat[];
}
