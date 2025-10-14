import { Telegraf, Context } from 'telegraf';

export interface ICommand {
	name(): string;
	description(): string;
	apply(bot: Telegraf<Context>): void;
}


