import { Telegraf, Context } from 'telegraf';
import { ICommand } from './ICommand';
import { ILoggerService } from '../services/LoggerService';

export class CommandRegistry {
	private readonly commands: Map<string, ICommand> = new Map();

	constructor(private readonly logger: ILoggerService) {}

	public register(command: ICommand): void {
		const key = command.name();
		if (this.commands.has(key)) {
			throw new Error(`Command with name ${key} already registered`);
		}
		this.commands.set(key, command);
		this.logger.info(`Registered command: ${key}`);
	}

	public apply(bot: Telegraf<Context>): void {
		for (const command of this.commands.values()) {
			command.apply(bot);
		}
		// Register /help metadata for Telegram clients
		bot.telegram.setMyCommands(
			Array.from(this.commands.values())
			.map((c) => ({ command: c.name(), description: c.description() })),
		).catch((err) => this.logger.warn(`Failed to set bot command list: ${String(err)}`));
	}
}


