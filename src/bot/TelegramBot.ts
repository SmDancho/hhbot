import { Telegraf, Context } from 'telegraf';
import { ConfigService } from '../config/ConfigService';
import { LoggerService } from '../services/LoggerService';
import { CommandRegistry } from '../commands/CommandRegistry';

export class TelegramBot {
	private readonly telegraf: Telegraf<Context>;

	constructor(
		private readonly config: ConfigService,
		private readonly logger: LoggerService,
		private readonly commands: CommandRegistry,
	) {
		const token = this.config.getBotToken();
		this.telegraf = new Telegraf(token);
	}

	public async launch(): Promise<void> {
		this.setupMiddlewares();
		this.commands.apply(this.telegraf);

		await this.telegraf.launch();
		this.logger.info('Bot successfully launched');

		process.once('SIGINT', () => this.shutdown('SIGINT'));
		process.once('SIGTERM', () => this.shutdown('SIGTERM'));
	}

	private setupMiddlewares(): void {
		this.telegraf.use(async (ctx, next) => {
			const start = Date.now();
			try {
				await next();
			} finally {
				const ms = Date.now() - start;
				this.logger.debug(`Update ${ctx.update.update_id} processed in ${ms}ms`);
			}
		});
	}

	private async shutdown(signal: string): Promise<void> {
		this.logger.warn(`Received ${signal}. Stopping bot...`);
		await this.telegraf.stop();
		this.logger.info('Bot stopped');
	}

	public getTelegraf(): Telegraf<Context> {
		return this.telegraf;
	}
}


